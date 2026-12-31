const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('node:crypto');
const db = require('./db');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Active JV Tracker login sessions: token -> { username, expiresAt }
const jvSessions = new Map();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function getAdminSession(req) {
  const token = String(req.headers['x-admin-token'] || req.headers['x-jv-token'] || '').trim();
  if (!token) return null;
  const sess = jvSessions.get(token);
  if (!sess) return null;
  if (Date.now() > sess.expiresAt) {
    jvSessions.delete(token);
    return null;
  }
  return { token, ...sess };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const sseClients = new Set();

function broadcastUpdate(updatedAt) {
  const payload = `data: ${JSON.stringify({ type: 'state_updated', updatedAt })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function getLocalNetworkUrls() {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${PORT}`);
      }
    }
  }
  return urls;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 10 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (pathname === '/api/state' && req.method === 'GET') {
    try {
      const state = db.getFullState();
      // Never expose adminPin or sensitive fields in public state
      const publicSettings = { companyName: state.settings?.companyName || 'Tracking Operations Scheduler' };
      const sess = getAdminSession(req);
      return sendJson(res, 200, {
        ...state,
        settings: publicSettings,
        auth: sess ? { authenticated: true, username: sess.username, unreadUpdates: db.getUnreadUpdateCount() } : { authenticated: false },
        serverInfo: {
          port: PORT,
          dbPath: db.DB_PATH,
          networkUrls: getLocalNetworkUrls(),
        },
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  if (pathname === '/api/state' && req.method === 'PUT') {
    const sess = getAdminSession(req);
    if (!sess) {
      return sendJson(res, 401, { error: 'Admin login required to edit schedule' });
    }
    try {
      const raw = await readBody(req);
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.boxes) || !Array.isArray(parsed.staff) || !Array.isArray(parsed.equipment)) {
        return sendJson(res, 400, { error: 'Invalid state payload' });
      }
      const updatedAt = db.saveFullState(parsed);
      broadcastUpdate(updatedAt);
      return sendJson(res, 200, { ok: true, updatedAt });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/events' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  if (pathname === '/api/equipment/checkin' && req.method === 'POST') {
    try {
      const parsed = JSON.parse(await readBody(req));
      const updatedAt = db.checkinUserEquipment(parsed);
      broadcastUpdate(updatedAt);
      return sendJson(res, 200, { ok: true, updatedAt });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Crew Job Equipment Request (available to Foremen & Techs without Admin login)
  if (pathname === '/api/requests' && req.method === 'POST') {
    try {
      const parsed = JSON.parse(await readBody(req));
      const updatedAt = db.submitCrewJobRequest(parsed);
      broadcastUpdate(updatedAt);
      return sendJson(res, 200, { ok: true, updatedAt });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Admin Updates & Crew Requests inbox (requires Admin login)
  if (pathname === '/api/admin/updates') {
    const sess = getAdminSession(req);
    if (!sess) return sendJson(res, 401, { error: 'Admin login required' });
    if (req.method === 'GET') {
      return sendJson(res, 200, { updates: db.getCrewUpdates(), unreadCount: db.getUnreadUpdateCount() });
    }
    if (req.method === 'POST') {
      try {
        const parsed = JSON.parse(await readBody(req));
        const updates = db.markCrewUpdatesRead(parsed.ids || null);
        return sendJson(res, 200, { ok: true, updates, unreadCount: db.getUnreadUpdateCount() });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }
  }

  if (pathname === '/api/reset' && req.method === 'POST') {
    const sess = getAdminSession(req);
    if (!sess) {
      return sendJson(res, 401, { error: 'Admin login required' });
    }
    try {
      const state = db.resetToExcelData();
      broadcastUpdate(state.updatedAt);
      return sendJson(res, 200, { ok: true, state });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // Admin Login / Logout / Session endpoints (protects both Schedule Editing & Private JV Tracker)
  if ((pathname === '/api/auth/login' || pathname === '/api/jv/login') && req.method === 'POST') {
    try {
      const { username, password } = JSON.parse(await readBody(req));
      const user = db.verifyJvLogin(username, password);
      if (!user) {
        return sendJson(res, 401, { error: 'Invalid username or password' });
      }
      const token = crypto.randomBytes(32).toString('hex');
      jvSessions.set(token, { username: user.username, expiresAt: Date.now() + SESSION_TTL_MS });
      return sendJson(res, 200, { ok: true, token, username: user.username });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if ((pathname === '/api/auth/logout' || pathname === '/api/jv/logout') && req.method === 'POST') {
    const token = String(req.headers['x-admin-token'] || req.headers['x-jv-token'] || '').trim();
    if (token) jvSessions.delete(token);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/jv/users') {
    const sess = getAdminSession(req);
    if (!sess) return sendJson(res, 401, { error: 'Admin login required' });
    if (req.method === 'GET') {
      return sendJson(res, 200, { users: db.listJvUsers(), currentUser: sess.username });
    }
    if (req.method === 'POST') {
      try {
        const { username, password } = JSON.parse(await readBody(req));
        if (!username || !password || String(password).length < 4) {
          return sendJson(res, 400, { error: 'Username and password (min 4 chars) required' });
        }
        const users = db.upsertJvUser(username, password);
        return sendJson(res, 200, { ok: true, users });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }
    if (req.method === 'DELETE') {
      try {
        const { username } = JSON.parse(await readBody(req));
        const users = db.deleteJvUser(username);
        return sendJson(res, 200, { ok: true, users });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }
  }

  // Private Admin-Only JV Tracker data endpoints (requires active Admin login token)
  if (pathname === '/api/jv') {
    const sess = getAdminSession(req);
    if (!sess) {
      return sendJson(res, 401, { error: 'Admin login required' });
    }
    if (req.method === 'GET') {
      try {
        return sendJson(res, 200, { ...db.getJvData(), currentUser: sess.username });
      } catch (err) {
        return sendJson(res, 500, { error: err.message });
      }
    }
    if (req.method === 'PUT') {
      try {
        const raw = await readBody(req);
        const parsed = JSON.parse(raw);
        const updatedAt = db.saveJvData(parsed);
        return sendJson(res, 200, { ok: true, updatedAt });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }
  }

  // Static files
  let filePath = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(filePath).replace(/^(\.\.[\/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404);
        return res.end('Not found');
      }
      res.writeHead(500);
      return res.end('Server error');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(content);
  });
});

// Initialize SQLite database on startup
db.openDb();

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n========================================`);
  console.log(`  BoxSched SQLite Dispatch running!`);
  console.log(`  Database:   ${db.DB_PATH}`);
  console.log(`  Admin URL:  http://localhost:${PORT}`);
  console.log(`  Guest URL:  http://localhost:${PORT}/?mode=guest`);
  const lan = getLocalNetworkUrls();
  if (lan.length > 0) {
    console.log(`  LAN Guest:  ${lan[0]}/?mode=guest`);
  }
  console.log(`========================================\n`);
});

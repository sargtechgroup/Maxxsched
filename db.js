const fs = require('fs');
const path = require('path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { JV_AWARDED_SEED, JV_ESTIMATED_SEED } = require('./jv-seed');

const IS_AZURE = Boolean(process.env.WEBSITE_SITE_NAME);
const BUNDLED_DB_PATH = path.join(__dirname, 'data', 'boxsched.db');
const DATA_DIR = process.env.DB_DIR || (IS_AZURE ? '/home/data' : path.join(__dirname, 'data'));
const DB_PATH = path.join(DATA_DIR, 'boxsched.db');

// Real operational jobs & activities imported from "Tracking Operations Scheduler.xlsx"
const EXCEL_JOBS = [
  {
    boxNumber: 1,
    jobCode: 'J001',
    client: 'Onstream',
    title: 'Spread 3',
    status: 'scheduled',
    vendor: '',
    notes: '',
    startDate: '2027-01-01',
    endDate: '2027-01-07',
    activities: [
      { seq: 1, title: 'Spread 3 operations', startDate: '2027-01-01', endDate: '2027-01-07', notes: '' },
    ],
  },
  {
    boxNumber: 2,
    jobCode: 'J002',
    client: 'TC Energy',
    title: 'Lone Pine Creek',
    status: 'scheduled',
    vendor: '',
    notes: '',
    startDate: '2027-01-07',
    endDate: '2027-01-17',
    activities: [
      { seq: 1, title: 'Travel & Set Up', startDate: '2027-01-07', endDate: '2027-01-08', notes: '' },
      { seq: 2, title: 'Gauge', startDate: '2027-01-09', endDate: '2027-01-09', notes: '' },
      { seq: 3, title: 'Cleaner', startDate: '2027-01-09', endDate: '2027-01-09', notes: '' },
      { seq: 4, title: 'Cleaner x 3', startDate: '2027-01-10', endDate: '2027-01-10', notes: '' },
      { seq: 5, title: 'Cleaner x 3', startDate: '2027-01-11', endDate: '2027-01-11', notes: '' },
      { seq: 6, title: 'Cleaner x 3', startDate: '2027-01-12', endDate: '2027-01-12', notes: '' },
      { seq: 7, title: 'Cleaner x 3', startDate: '2027-01-13', endDate: '2027-01-13', notes: '' },
      { seq: 8, title: 'Novitech AMFL', startDate: '2027-01-14', endDate: '2027-01-14', notes: '' },
      { seq: 9, title: 'Novitech CMFL', startDate: '2027-01-15', endDate: '2027-01-15', notes: '' },
      { seq: 10, title: 'AFD', startDate: '2027-01-16', endDate: '2027-01-16', notes: '' },
      { seq: 11, title: 'EMAT', startDate: '2027-01-16', endDate: '2027-01-16', notes: '' },
      { seq: 12, title: 'Demobilization', startDate: '2027-01-17', endDate: '2027-01-17', notes: '' },
    ],
  },
  {
    boxNumber: 3,
    jobCode: 'J003',
    client: 'Onstream',
    title: 'Spread 1',
    status: 'scheduled',
    vendor: '',
    notes: '',
    startDate: '2027-01-09',
    endDate: '2027-01-12',
    activities: [
      { seq: 1, title: 'Mobilization', startDate: '2027-01-09', endDate: '2027-01-09', notes: '' },
      { seq: 2, title: 'Survey', startDate: '2027-01-10', endDate: '2027-01-10', notes: '' },
      { seq: 3, title: 'Tracking', startDate: '2027-01-11', endDate: '2027-01-11', notes: '' },
      { seq: 4, title: 'Tracking', startDate: '2027-01-12', endDate: '2027-01-12', notes: '' },
    ],
  },
  {
    boxNumber: 4,
    jobCode: 'J004',
    client: 'Keyera',
    title: 'Inhibitor Runs',
    status: 'scheduled',
    vendor: 'Maxx / Step; Purechem',
    notes: 'Purechem tanker delivers inhibitor and biocide Jan 12',
    startDate: '2027-01-10',
    endDate: '2027-01-15',
    activities: [
      { seq: 1, title: 'Maxx and Step mobilization', startDate: '2027-01-10', endDate: '2027-01-10', notes: '' },
      { seq: 2, title: 'Rig in 400 bbls, confirm separator', startDate: '2027-01-11', endDate: '2027-01-11', notes: '' },
      { seq: 3, title: '12 in inhibitor run; Purechem delivery', startDate: '2027-01-12', endDate: '2027-01-12', notes: '' },
      { seq: 4, title: '10 in inhibitor run', startDate: '2027-01-13', endDate: '2027-01-13', notes: '' },
      { seq: 5, title: 'Demob 400 bbls and separator, rig out barrels', startDate: '2027-01-14', endDate: '2027-01-14', notes: '' },
      { seq: 6, title: 'Demobilize to base', startDate: '2027-01-15', endDate: '2027-01-15', notes: '' },
    ],
  },
  {
    boxNumber: 5,
    jobCode: 'J005',
    client: 'Onstream',
    title: 'Spread 2',
    status: 'scheduled',
    vendor: '',
    notes: '',
    startDate: '2027-01-23',
    endDate: '2027-01-30',
    activities: [
      { seq: 1, title: 'Spread 2 operations', startDate: '2027-01-23', endDate: '2027-01-30', notes: '' },
    ],
  },
  {
    boxNumber: 6,
    jobCode: 'J006',
    client: 'TC Energy',
    title: 'Edson ML ILI',
    status: 'scheduled',
    vendor: '',
    notes: '',
    startDate: '2027-01-26',
    endDate: '2027-02-13',
    activities: [
      { seq: 1, title: 'Mobilization', startDate: '2027-01-26', endDate: '2027-01-26', notes: '' },
      { seq: 2, title: 'Setup', startDate: '2027-01-27', endDate: '2027-01-31', notes: '' },
      { seq: 3, title: 'Tool runs', startDate: '2027-02-01', endDate: '2027-02-11', notes: '' },
      { seq: 4, title: 'Pick up AGMs', startDate: '2027-02-12', endDate: '2027-02-12', notes: '' },
      { seq: 5, title: 'Demobilization', startDate: '2027-02-13', endDate: '2027-02-13', notes: '' },
    ],
  },
  {
    boxNumber: 7,
    jobCode: 'J007',
    client: 'TC Energy',
    title: 'Forstburg',
    status: 'pending',
    vendor: '',
    notes: '1 setup day, 4 tracking days, 1 demob day; dates unknown',
    startDate: '',
    endDate: '',
    activities: [
      { seq: 1, title: 'Setup (1 day)', startDate: '', endDate: '', notes: '' },
      { seq: 2, title: 'Tracking (4 days)', startDate: '', endDate: '', notes: '' },
      { seq: 3, title: 'Demobilization (1 day)', startDate: '', endDate: '', notes: '' },
    ],
  },
  {
    boxNumber: 8,
    jobCode: 'J008',
    client: 'Keyera',
    title: 'S3 Purge / Inhib Batches',
    status: 'pending',
    vendor: '',
    notes: 'Purge and inhibitor batch for 12 in and 10 in; dates unknown',
    startDate: '',
    endDate: '',
    activities: [
      { seq: 1, title: 'Purge 12 in', startDate: '', endDate: '', notes: '' },
      { seq: 2, title: 'Inhib Batch 12 in', startDate: '', endDate: '', notes: '' },
      { seq: 3, title: 'Purge 10 in', startDate: '', endDate: '', notes: '' },
      { seq: 4, title: 'Inhib Batch 10 in', startDate: '', endDate: '', notes: '' },
    ],
  },
  {
    boxNumber: 9,
    jobCode: 'J009',
    client: 'Keyera',
    title: 'S1 Purge / Inhib Batches',
    status: 'pending',
    vendor: '',
    notes: 'Purge and inhibitor batch for 12 in and 10 in; dates unknown',
    startDate: '',
    endDate: '',
    activities: [
      { seq: 1, title: 'Purge 12 in', startDate: '', endDate: '', notes: '' },
      { seq: 2, title: 'Inhib Batch 12 in', startDate: '', endDate: '', notes: '' },
      { seq: 3, title: 'Purge 10 in', startDate: '', endDate: '', notes: '' },
      { seq: 4, title: 'Inhib Batch 10 in', startDate: '', endDate: '', notes: '' },
    ],
  },
  {
    boxNumber: 10,
    jobCode: 'J010',
    client: 'Keyera',
    title: 'S2 Purge / Inhib Batches',
    status: 'pending',
    vendor: '',
    notes: 'Purge and inhibitor batch for 12 in and 10 in; dates unknown',
    startDate: '',
    endDate: '',
    activities: [
      { seq: 1, title: 'Purge 12 in', startDate: '', endDate: '', notes: '' },
      { seq: 2, title: 'Inhib Batch 12 in', startDate: '', endDate: '', notes: '' },
      { seq: 3, title: 'Purge 10 in', startDate: '', endDate: '', notes: '' },
      { seq: 4, title: 'Inhib Batch 10 in', startDate: '', endDate: '', notes: '' },
    ],
  },
];

let db = null;

function openDb() {
  if (db) return db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  // On Azure App Service, seed persistent /home/data/boxsched.db from bundled DB on first boot
  // (or if an earlier empty DB was deployed with 0 staff & 0 equipment)
  if (IS_AZURE && fs.existsSync(BUNDLED_DB_PATH)) {
    let shouldCopy = !fs.existsSync(DB_PATH);
    if (!shouldCopy) {
      try {
        const probe = new DatabaseSync(DB_PATH);
        const sCnt = probe.prepare('SELECT COUNT(*) AS c FROM staff').get()?.c || 0;
        const eCnt = probe.prepare('SELECT COUNT(*) AS c FROM equipment').get()?.c || 0;
        probe.close();
        if (sCnt === 0 && eCnt === 0) shouldCopy = true;
      } catch {
        shouldCopy = true;
      }
    }
    if (shouldCopy) {
      fs.copyFileSync(BUNDLED_DB_PATH, DB_PATH);
    }
  }
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');
  // Use single-file DELETE journal mode so boxsched.db is always self-contained (safe for git & Azure /home)
  try {
    db.exec('PRAGMA journal_mode = DELETE;');
  } catch { /* ignore if another connection holds WAL lock temporarily */ }
  initSchema(db);
  seedIfEmpty(db);
  return db;
}

function initSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      phone TEXT DEFAULT '',
      skills TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS equipment (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT DEFAULT '',
      tag TEXT DEFAULT '',
      status TEXT DEFAULT 'operational',
      assigned_staff_id TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS equipment_groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      notes TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS equipment_group_items (
      group_id TEXT NOT NULL,
      equipment_id TEXT NOT NULL,
      PRIMARY KEY (group_id, equipment_id),
      FOREIGN KEY (group_id) REFERENCES equipment_groups(id) ON DELETE CASCADE,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS boxes (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      box_number INTEGER NOT NULL,
      job_code TEXT DEFAULT '',
      title TEXT DEFAULT '',
      client TEXT DEFAULT '',
      location TEXT DEFAULT '',
      vendor TEXT DEFAULT '',
      status TEXT DEFAULT 'open',
      priority TEXT DEFAULT 'normal',
      start_date TEXT DEFAULT '',
      end_date TEXT DEFAULT '',
      sow_summary TEXT DEFAULT '',
      sow_safety TEXT DEFAULT '',
      sow_updated_at TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      box_id TEXT NOT NULL,
      seq INTEGER NOT NULL,
      title TEXT NOT NULL,
      start_date TEXT DEFAULT '',
      end_date TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      done INTEGER DEFAULT 0,
      FOREIGN KEY (box_id) REFERENCES boxes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS box_staff (
      box_id TEXT NOT NULL,
      staff_id TEXT NOT NULL,
      role TEXT NOT NULL,
      PRIMARY KEY (box_id, staff_id, role),
      FOREIGN KEY (box_id) REFERENCES boxes(id) ON DELETE CASCADE,
      FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS box_equipment (
      box_id TEXT NOT NULL,
      equipment_id TEXT NOT NULL,
      assigned_staff_id TEXT DEFAULT '',
      PRIMARY KEY (box_id, equipment_id),
      FOREIGN KEY (box_id) REFERENCES boxes(id) ON DELETE CASCADE,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS box_required_equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      box_id TEXT NOT NULL,
      name TEXT NOT NULL,
      qty INTEGER DEFAULT 1,
      notes TEXT DEFAULT '',
      FOREIGN KEY (box_id) REFERENCES boxes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS jv_awarded (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      date_added TEXT DEFAULT '',
      client TEXT DEFAULT '',
      location TEXT DEFAULT '',
      job_description TEXT DEFAULT '',
      maxx_job_no TEXT DEFAULT '',
      start_date TEXT DEFAULT '',
      agms_required REAL DEFAULT 0,
      days_required REAL DEFAULT 0,
      sell_per_day REAL DEFAULT 0,
      status TEXT DEFAULT 'Pending',
      prs_invoice_no TEXT DEFAULT '',
      sent_for_approval TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      archived INTEGER DEFAULT 0,
      paid_date TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS jv_estimated (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL,
      date_added TEXT DEFAULT '',
      client TEXT DEFAULT '',
      location TEXT DEFAULT '',
      job_description TEXT DEFAULT '',
      potential_start TEXT DEFAULT '',
      agms_required REAL DEFAULT 0,
      days_required REAL DEFAULT 0,
      sell_per_day REAL DEFAULT 0,
      awarded TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS jv_users (
      username TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crew_updates (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      box_id TEXT DEFAULT '',
      staff_id TEXT DEFAULT '',
      staff_name TEXT DEFAULT '',
      summary TEXT NOT NULL,
      items_json TEXT DEFAULT '[]',
      notes TEXT DEFAULT '',
      is_read INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  // Safe migrations for existing SQLite databases
  const eqCols = database.prepare('PRAGMA table_info(equipment)').all().map((c) => c.name);
  if (!eqCols.includes('assigned_staff_id')) {
    database.exec("ALTER TABLE equipment ADD COLUMN assigned_staff_id TEXT DEFAULT ''");
  }
  const beCols = database.prepare('PRAGMA table_info(box_equipment)').all().map((c) => c.name);
  if (!beCols.includes('assigned_staff_id')) {
    database.exec("ALTER TABLE box_equipment ADD COLUMN assigned_staff_id TEXT DEFAULT ''");
  }
  const jvaCols = database.prepare('PRAGMA table_info(jv_awarded)').all().map((c) => c.name);
  if (!jvaCols.includes('archived')) {
    database.exec('ALTER TABLE jv_awarded ADD COLUMN archived INTEGER DEFAULT 0');
  }
  if (!jvaCols.includes('paid_date')) {
    database.exec("ALTER TABLE jv_awarded ADD COLUMN paid_date TEXT DEFAULT ''");
  }
}

function seedFromExcel(database) {
  const now = new Date().toISOString();
  database.exec('BEGIN');
  try {
    database.exec(`
      DELETE FROM box_required_equipment;
      DELETE FROM box_equipment;
      DELETE FROM box_staff;
      DELETE FROM activities;
      DELETE FROM boxes;
      DELETE FROM equipment_group_items;
      DELETE FROM equipment_groups;
      DELETE FROM staff;
      DELETE FROM equipment;
      DELETE FROM settings;
    `);

    const insSetting = database.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    insSetting.run('companyName', 'Tracking Operations Scheduler');
    insSetting.run('adminPin', '1234');
    insSetting.run('updatedAt', now);

    const insBox = database.prepare(`
      INSERT INTO boxes (
        id, sort_order, box_number, job_code, title, client, location, vendor,
        status, priority, start_date, end_date, sow_summary, sow_safety, sow_updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insAct = database.prepare(`
      INSERT INTO activities (box_id, seq, title, start_date, end_date, notes, done)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const excelMap = new Map(EXCEL_JOBS.map((j) => [j.boxNumber, j]));

    // Seed J001–J010 from Excel + open slots J011–J050 (50 boxes total, zero fake data)
    for (let i = 1; i <= 50; i++) {
      const boxId = `box-${i}`;
      if (excelMap.has(i)) {
        const j = excelMap.get(i);
        insBox.run(
          boxId, i, i, j.jobCode, j.title, j.client, '', j.vendor || '',
          j.status, 'normal', j.startDate, j.endDate, j.notes || '', '', now
        );
        for (const a of j.activities) {
          insAct.run(boxId, a.seq, a.title, a.startDate || '', a.endDate || '', a.notes || '', 0);
        }
      } else {
        insBox.run(
          boxId, i, i, `J${String(i).padStart(3, '0')}`, '', '', '', '',
          'open', 'normal', '', '', '', '', ''
        );
      }
    }

    database.exec('COMMIT');
  } catch (err) {
    database.exec('ROLLBACK');
    throw err;
  }
}

function seedIfEmpty(database) {
  const row = database.prepare('SELECT COUNT(*) AS cnt FROM boxes').get();
  if (!row || row.cnt === 0) {
    seedFromExcel(database);
  }
  const jvAw = database.prepare('SELECT COUNT(*) AS cnt FROM jv_awarded').get();
  const jvEs = database.prepare('SELECT COUNT(*) AS cnt FROM jv_estimated').get();
  if ((!jvAw || jvAw.cnt === 0) && (!jvEs || jvEs.cnt === 0)) {
    seedJvFromExcel(database);
  }
  const jvUsers = database.prepare('SELECT COUNT(*) AS cnt FROM jv_users').get();
  if (!jvUsers || jvUsers.cnt === 0) {
    createOrUpdateJvUserInternal(database, 'admin', 'maxx2026');
  }
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), String(salt), 32).toString('hex');
}

function createOrUpdateJvUserInternal(database, username, password) {
  const uname = String(username || '').trim().toLowerCase();
  if (!uname || !password) throw new Error('Username and password are required');
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  database.prepare(`
    INSERT INTO jv_users (username, password_hash, salt, created_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, salt = excluded.salt
  `).run(uname, hash, salt, new Date().toISOString());
}

function verifyJvLogin(username, password) {
  const database = openDb();
  const uname = String(username || '').trim().toLowerCase();
  const row = database.prepare('SELECT username, password_hash, salt FROM jv_users WHERE username = ?').get(uname);
  if (!row) return null;
  const candidate = hashPassword(password, row.salt);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(row.password_hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return { username: row.username };
}

function listJvUsers() {
  const database = openDb();
  return database.prepare('SELECT username, created_at AS createdAt FROM jv_users ORDER BY username ASC').all();
}

function upsertJvUser(username, password) {
  const database = openDb();
  createOrUpdateJvUserInternal(database, username, password);
  return listJvUsers();
}

function deleteJvUser(username) {
  const database = openDb();
  const uname = String(username || '').trim().toLowerCase();
  const cnt = database.prepare('SELECT COUNT(*) AS c FROM jv_users').get().c;
  if (cnt <= 1) throw new Error('Cannot delete the last JV admin account');
  database.prepare('DELETE FROM jv_users WHERE username = ?').run(uname);
  return listJvUsers();
}

function checkinUserEquipment({ staffId, claimIds = [], releaseIds = [], newItem = null }) {
  const database = openDb();
  const staffRow = database.prepare('SELECT id, name FROM staff WHERE id = ?').get(String(staffId || ''));
  if (!staffRow) throw new Error('Valid crew member is required');

  const now = new Date().toISOString();
  database.exec('BEGIN');
  try {
    const updOwner = database.prepare('UPDATE equipment SET assigned_staff_id = ? WHERE id = ?');
    for (const eid of releaseIds) {
      database.prepare("UPDATE equipment SET assigned_staff_id = '' WHERE id = ? AND assigned_staff_id = ?").run(String(eid), staffRow.id);
    }
    for (const eid of claimIds) {
      updOwner.run(staffRow.id, String(eid));
    }
    if (newItem && newItem.name && String(newItem.name).trim()) {
      const newId = `eq-${Date.now()}`;
      database.prepare(
        'INSERT INTO equipment (id, name, category, tag, status, assigned_staff_id) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        newId,
        String(newItem.name).trim(),
        String(newItem.category || 'Field Gear').trim(),
        String(newItem.tag || '').trim(),
        'operational',
        staffRow.id
      );
      if (newItem.groupId) {
        const grp = database.prepare('SELECT id FROM equipment_groups WHERE id = ?').get(String(newItem.groupId));
        if (grp) {
          database.prepare('INSERT OR IGNORE INTO equipment_group_items (group_id, equipment_id) VALUES (?, ?)').run(grp.id, newId);
        }
      }
    }

    // Record an admin-visible update for this crew equipment check-in
    const parts = [];
    if (claimIds.length) parts.push(`checked out ${claimIds.length} item${claimIds.length === 1 ? '' : 's'}`);
    if (releaseIds.length) parts.push(`returned ${releaseIds.length} item${releaseIds.length === 1 ? '' : 's'}`);
    if (newItem && newItem.name) parts.push(`added "${String(newItem.name).trim()}"`);
    if (parts.length) {
      database.prepare(`
        INSERT INTO crew_updates (id, type, box_id, staff_id, staff_name, summary, items_json, notes, is_read, created_at)
        VALUES (?, 'checkin', '', ?, ?, ?, ?, '', 0, ?)
      `).run(`upd-${Date.now()}`, staffRow.id, staffRow.name, `${staffRow.name} ${parts.join(', ')}`, JSON.stringify({ claimIds, releaseIds, newItem }), now);
    }

    database.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('updatedAt', now);
    database.exec('COMMIT');
    return now;
  } catch (err) {
    database.exec('ROLLBACK');
    throw err;
  }
}

function submitCrewJobRequest({ boxId, staffId, items = [], notes = '', addToSow = true }) {
  const database = openDb();
  const staffRow = database.prepare('SELECT id, name FROM staff WHERE id = ?').get(String(staffId || ''));
  if (!staffRow) throw new Error('Valid foreman or technician is required');
  const boxRow = database.prepare('SELECT id, box_number, job_code, title FROM boxes WHERE id = ?').get(String(boxId || ''));
  if (!boxRow) throw new Error('Valid job box is required');

  const cleanItems = (items || [])
    .filter((i) => i && String(i.name || '').trim())
    .map((i) => ({ name: String(i.name).trim(), qty: Math.max(1, Number(i.qty) || 1), notes: String(i.notes || '').trim() }));

  if (cleanItems.length === 0 && !String(notes || '').trim()) {
    throw new Error('Select at least one equipment item or enter notes');
  }

  const now = new Date().toISOString();
  const jobLabel = `${boxRow.job_code || `Box #${boxRow.box_number}`}${boxRow.title ? ` — ${boxRow.title}` : ''}`;
  const summary = `${staffRow.name} requested ${cleanItems.length ? `${cleanItems.length} item(s)` : 'equipment'} for ${jobLabel}`;

  database.exec('BEGIN');
  try {
    database.prepare(`
      INSERT INTO crew_updates (id, type, box_id, staff_id, staff_name, summary, items_json, notes, is_read, created_at)
      VALUES (?, 'job_request', ?, ?, ?, ?, ?, ?, 0, ?)
    `).run(`req-${Date.now()}`, boxRow.id, staffRow.id, staffRow.name, summary, JSON.stringify(cleanItems), String(notes || '').trim(), now);

    if (addToSow && cleanItems.length > 0) {
      const insReq = database.prepare('INSERT INTO box_required_equipment (box_id, name, qty, notes) VALUES (?, ?, ?, ?)');
      for (const it of cleanItems) {
        const noteText = [it.notes, `Requested by ${staffRow.name}`].filter(Boolean).join(' • ');
        insReq.run(boxRow.id, it.name, it.qty, noteText);
      }
    }

    database.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('updatedAt', now);
    database.exec('COMMIT');
    return now;
  } catch (err) {
    database.exec('ROLLBACK');
    throw err;
  }
}

function getCrewUpdates() {
  const database = openDb();
  const rows = database.prepare('SELECT * FROM crew_updates ORDER BY is_read ASC, created_at DESC LIMIT 100').all();
  return rows.map((r) => {
    let items = [];
    try { items = JSON.parse(r.items_json || '[]'); } catch { items = []; }
    return {
      id: r.id,
      type: r.type,
      boxId: r.box_id || '',
      staffId: r.staff_id || '',
      staffName: r.staff_name || '',
      summary: r.summary,
      items,
      notes: r.notes || '',
      isRead: Boolean(r.is_read),
      createdAt: r.created_at,
    };
  });
}

function getUnreadUpdateCount() {
  const database = openDb();
  const row = database.prepare('SELECT COUNT(*) AS c FROM crew_updates WHERE is_read = 0').get();
  return row ? Number(row.c) : 0;
}

function markCrewUpdatesRead(ids = null) {
  const database = openDb();
  if (Array.isArray(ids) && ids.length > 0) {
    const stmt = database.prepare('UPDATE crew_updates SET is_read = 1 WHERE id = ?');
    for (const id of ids) stmt.run(String(id));
  } else {
    database.prepare('UPDATE crew_updates SET is_read = 1').run();
  }
  return getCrewUpdates();
}

function seedJvFromExcel(database) {
  database.exec('BEGIN');
  try {
    database.exec('DELETE FROM jv_awarded; DELETE FROM jv_estimated;');
    const insAw = database.prepare(`
      INSERT INTO jv_awarded (
        id, sort_order, date_added, client, location, job_description, maxx_job_no,
        start_date, agms_required, days_required, sell_per_day, status,
        prs_invoice_no, sent_for_approval, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    JV_AWARDED_SEED.forEach((r, idx) => {
      insAw.run(
        `jva-${idx + 1}`, idx + 1, r.dateAdded || '', r.client || '', r.location || '',
        r.jobDescription || '', r.maxxJobNo || '', r.startDate || '',
        Number(r.agmsRequired) || 0, Number(r.daysRequired) || 0, Number(r.sellPerDay) || 0,
        r.status || 'Pending', r.prsInvoiceNo || '', r.sentForApproval || '', r.notes || ''
      );
    });

    const insEs = database.prepare(`
      INSERT INTO jv_estimated (
        id, sort_order, date_added, client, location, job_description, potential_start,
        agms_required, days_required, sell_per_day, awarded
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    JV_ESTIMATED_SEED.forEach((r, idx) => {
      insEs.run(
        `jve-${idx + 1}`, idx + 1, r.dateAdded || '', r.client || '', r.location || '',
        r.jobDescription || '', r.potentialStart || '',
        Number(r.agmsRequired) || 0, Number(r.daysRequired) || 0, Number(r.sellPerDay) || 0,
        r.awarded || ''
      );
    });

    database.exec('COMMIT');
  } catch (err) {
    database.exec('ROLLBACK');
    throw err;
  }
}

function getAdminPin() {
  const database = openDb();
  const row = database.prepare("SELECT value FROM settings WHERE key = 'adminPin'").get();
  return row ? String(row.value) : '1234';
}

function getJvData() {
  const database = openDb();
  const awarded = database.prepare('SELECT * FROM jv_awarded ORDER BY sort_order ASC').all().map((r) => ({
    id: r.id,
    dateAdded: r.date_added || '',
    client: r.client || '',
    location: r.location || '',
    jobDescription: r.job_description || '',
    maxxJobNo: r.maxx_job_no || '',
    startDate: r.start_date || '',
    agmsRequired: Number(r.agms_required) || 0,
    daysRequired: Number(r.days_required) || 0,
    sellPerDay: Number(r.sell_per_day) || 0,
    status: r.status || 'Pending',
    prsInvoiceNo: r.prs_invoice_no || '',
    sentForApproval: r.sent_for_approval || '',
    notes: r.notes || '',
    archived: Boolean(r.archived),
    paidDate: r.paid_date || '',
  }));

  const estimated = database.prepare('SELECT * FROM jv_estimated ORDER BY sort_order ASC').all().map((r) => ({
    id: r.id,
    dateAdded: r.date_added || '',
    client: r.client || '',
    location: r.location || '',
    jobDescription: r.job_description || '',
    potentialStart: r.potential_start || '',
    agmsRequired: Number(r.agms_required) || 0,
    daysRequired: Number(r.days_required) || 0,
    sellPerDay: Number(r.sell_per_day) || 0,
    awarded: r.awarded || '',
  }));

  return { awarded, estimated };
}

function saveJvData({ awarded = [], estimated = [] }) {
  const database = openDb();
  database.exec('BEGIN');
  try {
    database.exec('DELETE FROM jv_awarded; DELETE FROM jv_estimated;');
    const insAw = database.prepare(`
      INSERT INTO jv_awarded (
        id, sort_order, date_added, client, location, job_description, maxx_job_no,
        start_date, agms_required, days_required, sell_per_day, status,
        prs_invoice_no, sent_for_approval, notes, archived, paid_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    awarded.forEach((r, idx) => {
      if (!r || !r.id) return;
      insAw.run(
        r.id, idx + 1, r.dateAdded || '', r.client || '', r.location || '',
        r.jobDescription || '', r.maxxJobNo || '', r.startDate || '',
        Number(r.agmsRequired) || 0, Number(r.daysRequired) || 0, Number(r.sellPerDay) || 0,
        r.status || '', r.prsInvoiceNo || '', r.sentForApproval || '', r.notes || '',
        r.archived ? 1 : 0, r.paidDate || ''
      );
    });

    const insEs = database.prepare(`
      INSERT INTO jv_estimated (
        id, sort_order, date_added, client, location, job_description, potential_start,
        agms_required, days_required, sell_per_day, awarded
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    estimated.forEach((r, idx) => {
      if (!r || !r.id) return;
      insEs.run(
        r.id, idx + 1, r.dateAdded || '', r.client || '', r.location || '',
        r.jobDescription || '', r.potentialStart || '',
        Number(r.agmsRequired) || 0, Number(r.daysRequired) || 0, Number(r.sellPerDay) || 0,
        r.awarded || ''
      );
    });
    database.exec('COMMIT');
    return new Date().toISOString();
  } catch (err) {
    database.exec('ROLLBACK');
    throw err;
  }
}

function getFullState() {
  const database = openDb();

  const settingsRows = database.prepare('SELECT key, value FROM settings').all();
  const settings = { companyName: 'Tracking Operations Scheduler', adminPin: '1234' };
  let updatedAt = new Date().toISOString();
  for (const r of settingsRows) {
    if (r.key === 'updatedAt') updatedAt = r.value;
    else settings[r.key] = r.value;
  }

  const staff = database.prepare('SELECT id, name, role, phone, skills FROM staff ORDER BY role, name').all();
  const equipment = database.prepare('SELECT id, name, category, tag, status, assigned_staff_id AS assignedStaffId FROM equipment ORDER BY category, name').all();
  const groupRows = database.prepare('SELECT id, name, notes FROM equipment_groups ORDER BY name').all();
  const groupItemRows = database.prepare('SELECT group_id, equipment_id FROM equipment_group_items').all();
  const boxRows = database.prepare('SELECT * FROM boxes ORDER BY sort_order ASC, box_number ASC').all();
  const actRows = database.prepare('SELECT * FROM activities ORDER BY box_id, seq ASC, id ASC').all();
  const bsRows = database.prepare('SELECT box_id, staff_id, role FROM box_staff').all();
  const beRows = database.prepare('SELECT box_id, equipment_id, assigned_staff_id FROM box_equipment').all();
  const reqRows = database.prepare('SELECT box_id, name, qty, notes FROM box_required_equipment ORDER BY id ASC').all();

  const itemsByGroup = new Map();
  for (const gi of groupItemRows) {
    if (!itemsByGroup.has(gi.group_id)) itemsByGroup.set(gi.group_id, []);
    itemsByGroup.get(gi.group_id).push(gi.equipment_id);
  }
  const equipmentGroups = groupRows.map((g) => ({
    id: g.id,
    name: g.name,
    notes: g.notes || '',
    equipmentIds: itemsByGroup.get(g.id) || [],
  }));

  const actsByBox = new Map();
  for (const a of actRows) {
    if (!actsByBox.has(a.box_id)) actsByBox.set(a.box_id, []);
    actsByBox.get(a.box_id).push({
      text: a.title,
      startDate: a.start_date || '',
      endDate: a.end_date || '',
      notes: a.notes || '',
      done: Boolean(a.done),
    });
  }

  const foremenByBox = new Map();
  const techsByBox = new Map();
  for (const r of bsRows) {
    const map = r.role === 'foreman' ? foremenByBox : techsByBox;
    if (!map.has(r.box_id)) map.set(r.box_id, []);
    map.get(r.box_id).push(r.staff_id);
  }

  const equipByBox = new Map();
  const equipStaffByBox = new Map();
  for (const r of beRows) {
    if (!equipByBox.has(r.box_id)) equipByBox.set(r.box_id, []);
    equipByBox.get(r.box_id).push(r.equipment_id);
    if (r.assigned_staff_id) {
      if (!equipStaffByBox.has(r.box_id)) equipStaffByBox.set(r.box_id, {});
      equipStaffByBox.get(r.box_id)[r.equipment_id] = r.assigned_staff_id;
    }
  }

  const reqByBox = new Map();
  for (const r of reqRows) {
    if (!reqByBox.has(r.box_id)) reqByBox.set(r.box_id, []);
    reqByBox.get(r.box_id).push({
      name: r.name,
      qty: r.qty || 1,
      notes: r.notes || '',
    });
  }

  const boxes = boxRows.map((b) => ({
    id: b.id,
    boxNumber: b.box_number,
    jobCode: b.job_code || '',
    title: b.title || '',
    client: b.client || '',
    location: b.location || '',
    vendor: b.vendor || '',
    status: b.status || 'open',
    priority: b.priority || 'normal',
    startDate: b.start_date || '',
    endDate: b.end_date || '',
    foremen: foremenByBox.get(b.id) || [],
    technicians: techsByBox.get(b.id) || [],
    equipment: equipByBox.get(b.id) || [],
    equipmentAssignees: equipStaffByBox.get(b.id) || {},
    sow: {
      summary: b.sow_summary || '',
      deliverables: actsByBox.get(b.id) || [],
      requiredEquipment: reqByBox.get(b.id) || [],
      safetyNotes: b.sow_safety || '',
      updatedAt: b.sow_updated_at || null,
    },
  }));

  return { settings, staff, equipment, equipmentGroups, boxes, updatedAt };
}

function saveFullState(newState) {
  const database = openDb();
  const now = new Date().toISOString();

  database.exec('BEGIN');
  try {
    database.exec(`
      DELETE FROM box_required_equipment;
      DELETE FROM box_equipment;
      DELETE FROM box_staff;
      DELETE FROM activities;
      DELETE FROM boxes;
      DELETE FROM equipment_group_items;
      DELETE FROM equipment_groups;
      DELETE FROM staff;
      DELETE FROM equipment;
      DELETE FROM settings;
    `);

    const insSetting = database.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    const settings = newState.settings || {};
    insSetting.run('companyName', String(settings.companyName || 'Tracking Operations Scheduler'));
    insSetting.run('adminPin', String(settings.adminPin || '1234'));
    insSetting.run('updatedAt', now);

    const insStaff = database.prepare('INSERT INTO staff (id, name, role, phone, skills) VALUES (?, ?, ?, ?, ?)');
    const validStaffIds = new Set();
    for (const s of newState.staff || []) {
      if (!s || !s.id) continue;
      validStaffIds.add(s.id);
      insStaff.run(s.id, s.name || '', s.role || 'technician', s.phone || '', s.skills || '');
    }

    const insEquip = database.prepare('INSERT INTO equipment (id, name, category, tag, status, assigned_staff_id) VALUES (?, ?, ?, ?, ?, ?)');
    const validEquipIds = new Set();
    for (const e of newState.equipment || []) {
      if (!e || !e.id) continue;
      validEquipIds.add(e.id);
      const assignedStaffId = e.assignedStaffId && validStaffIds.has(e.assignedStaffId) ? e.assignedStaffId : '';
      insEquip.run(e.id, e.name || '', e.category || '', e.tag || '', e.status || 'operational', assignedStaffId);
    }

    const insGroup = database.prepare('INSERT INTO equipment_groups (id, name, notes) VALUES (?, ?, ?)');
    const insGroupItem = database.prepare('INSERT OR IGNORE INTO equipment_group_items (group_id, equipment_id) VALUES (?, ?)');
    for (const g of newState.equipmentGroups || []) {
      if (!g || !g.id || !g.name) continue;
      insGroup.run(g.id, g.name, g.notes || '');
      for (const eid of g.equipmentIds || []) {
        if (validEquipIds.has(eid)) insGroupItem.run(g.id, eid);
      }
    }

    const insBox = database.prepare(`
      INSERT INTO boxes (
        id, sort_order, box_number, job_code, title, client, location, vendor,
        status, priority, start_date, end_date, sow_summary, sow_safety, sow_updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insAct = database.prepare(`
      INSERT INTO activities (box_id, seq, title, start_date, end_date, notes, done)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insBS = database.prepare('INSERT OR IGNORE INTO box_staff (box_id, staff_id, role) VALUES (?, ?, ?)');
    const insBE = database.prepare('INSERT OR IGNORE INTO box_equipment (box_id, equipment_id, assigned_staff_id) VALUES (?, ?, ?)');
    const insReq = database.prepare('INSERT INTO box_required_equipment (box_id, name, qty, notes) VALUES (?, ?, ?, ?)');

    const boxes = newState.boxes || [];
    for (let idx = 0; idx < boxes.length; idx++) {
      const b = boxes[idx];
      if (!b || !b.id) continue;
      const sow = b.sow || {};
      insBox.run(
        b.id,
        idx + 1,
        Number(b.boxNumber) || (idx + 1),
        b.jobCode || '',
        b.title || '',
        b.client || '',
        b.location || '',
        b.vendor || '',
        b.status || 'open',
        b.priority || 'normal',
        b.startDate || '',
        b.endDate || '',
        sow.summary || '',
        sow.safetyNotes || '',
        sow.updatedAt || ''
      );

      for (const fid of b.foremen || []) {
        if (validStaffIds.has(fid)) insBS.run(b.id, fid, 'foreman');
      }
      for (const tid of b.technicians || []) {
        if (validStaffIds.has(tid)) insBS.run(b.id, tid, 'technician');
      }
      const eqAssignees = b.equipmentAssignees || {};
      for (const eid of b.equipment || []) {
        if (validEquipIds.has(eid)) {
          const sid = eqAssignees[eid] && validStaffIds.has(eqAssignees[eid]) ? eqAssignees[eid] : '';
          insBE.run(b.id, eid, sid);
        }
      }

      const dels = sow.deliverables || [];
      for (let i = 0; i < dels.length; i++) {
        const d = dels[i];
        if (!d || !d.text) continue;
        insAct.run(b.id, i + 1, d.text, d.startDate || '', d.endDate || '', d.notes || '', d.done ? 1 : 0);
      }

      for (const r of sow.requiredEquipment || []) {
        if (!r || !r.name) continue;
        insReq.run(b.id, r.name, Math.max(1, Number(r.qty) || 1), r.notes || '');
      }
    }

    database.exec('COMMIT');
    return now;
  } catch (err) {
    database.exec('ROLLBACK');
    throw err;
  }
}

function resetToExcelData() {
  const database = openDb();
  seedFromExcel(database);
  return getFullState();
}

module.exports = {
  DB_PATH,
  openDb,
  getFullState,
  saveFullState,
  resetToExcelData,
  getAdminPin,
  getJvData,
  saveJvData,
  verifyJvLogin,
  listJvUsers,
  upsertJvUser,
  deleteJvUser,
  checkinUserEquipment,
  submitCrewJobRequest,
  getCrewUpdates,
  getUnreadUpdateCount,
  markCrewUpdatesRead,
};

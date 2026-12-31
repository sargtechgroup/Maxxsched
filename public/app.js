(() => {
  'use strict';

  let state = null;
  let jvData = null;
  let jvToken = sessionStorage.getItem('boxsched_jv_token') || '';
  let jvUsername = sessionStorage.getItem('boxsched_jv_user') || '';
  // Everyone starts in Read-Only Viewer mode unless signed in as Admin
  let isGuestMode = !jvToken;
  let pendingLoginView = null;
  let activeJvSheet = 'awarded'; // 'awarded' | 'estimated' | 'archived'
  let jvStatusFilter = 'all';
  let jvSortCol = '';
  let jvSortDir = 1;
  let jvSaveTimer = null;
  let activeDockTab = 'crew';
  const openEquipFolderIds = new Set(); // Collapsible folder state for Equipment Groups
  let statusFilter = 'all';
  let activeView = 'gantt'; // 'gantt' | 'calendar' | 'jv'
  const expandedEquipBoxIds = new Set();

  // Custom inline SVG icons (zero Unicode emojis)
  const IC = {
    eye: '<svg class="ic" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    unlock: '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>',
    lock: '<svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    foreman: '<svg class="ic ic-xs" viewBox="0 0 24 24"><path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v2z"/><path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/><path d="M4 15v-3a6 6 0 0 1 6-6h0"/><path d="M14 6h0a6 6 0 0 1 6 6v3"/></svg>',
    tech: '<svg class="ic ic-xs" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
    equip: '<svg class="ic ic-xs" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    folder: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    folderOpen: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg>',
    user: '<svg class="ic ic-xs" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    sow: '<svg class="ic ic-xs" viewBox="0 0 24 24"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>',
    download: '<svg class="ic ic-xs" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    users: '<svg class="ic ic-xs" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    logout: '<svg class="ic ic-xs" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  };
  let activeSowBoxId = null;
  let activeEditBoxId = null;
  let dragPayload = null;
  let saveTimer = null;
  let lastLocalSaveAt = null;
  const selectedEquipIds = new Set();
  let lastClickedEquipId = null;
  let visibleDockEquipIds = [];

  // Date navigation state
  const GANTT_DAYS = 21;
  const DAY_WIDTH = 38;
  let ganttStartDate = new Date(2027, 0, 1);
  let calendarMonthDate = new Date(2027, 0, 1);
  let hasInitializedDateWindow = false;
  const expandedBoxIds = new Set(['box-2', 'box-4']); // Expand multi-activity examples by default

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // Date Helpers
  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function addDays(d, n) {
    const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    out.setDate(out.getDate() + n);
    return out;
  }

  function toISO(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseISO(str) {
    if (!str) return null;
    const parts = str.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function diffDays(a, b) {
    const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
    return Math.round(ms / 86400000);
  }

  function formatShortDate(d) {
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function setSyncStatus(text, isWarning = false) {
    const el = $('#sync-status');
    el.textContent = text;
    el.style.color = isWarning ? '#d97706' : '#059669';
  }

  // API & Persistence
  async function loadState() {
    const headers = jvToken ? { 'X-Admin-Token': jvToken } : {};
    const res = await fetch('/api/state', { cache: 'no-store', headers });
    if (!res.ok) throw new Error('Failed to load schedule');
    state = await res.json();

    // Verify server agrees our Admin session token is still valid (e.g. after server restart)
    if (jvToken && !state.auth?.authenticated) {
      jvToken = '';
      jvUsername = '';
      sessionStorage.removeItem('boxsched_jv_token');
      sessionStorage.removeItem('boxsched_jv_user');
    }
    isGuestMode = !jvToken;

    if (!hasInitializedDateWindow && state.boxes) {
      const dated = state.boxes
        .map((b) => parseISO(b.startDate))
        .filter(Boolean)
        .sort((a, b) => a - b);
      if (dated.length > 0) {
        ganttStartDate = startOfDay(dated[0]);
        calendarMonthDate = new Date(dated[0].getFullYear(), dated[0].getMonth(), 1);
      }
      hasInitializedDateWindow = true;
    }
    renderAll();
  }

  function scheduleSave() {
    if (isGuestMode || !jvToken) return;
    setSyncStatus('Saving...', true);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveStateNow, 180);
  }

  async function saveStateNow() {
    if (isGuestMode || !state || !jvToken) return;
    try {
      const payload = {
        settings: state.settings,
        staff: state.staff,
        equipment: state.equipment,
        equipmentGroups: state.equipmentGroups || [],
        boxes: state.boxes,
      };
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Token': jvToken,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        signOutAdmin('Admin session expired — please sign in again');
        return;
      }
      if (!res.ok) throw new Error('Save failed');
      const data = await res.json();
      lastLocalSaveAt = data.updatedAt;
      state.updatedAt = data.updatedAt;
      setSyncStatus('Saved');
    } catch (err) {
      console.error(err);
      setSyncStatus('Save error', true);
      showToast('Failed to save changes to server');
    }
  }

  function signOutAdmin(toastMsg = 'Signed out — Read-Only Viewer mode') {
    const tok = jvToken;
    jvToken = '';
    jvUsername = '';
    jvData = null;
    isGuestMode = true;
    sessionStorage.removeItem('boxsched_jv_token');
    sessionStorage.removeItem('boxsched_jv_user');
    if (tok) fetch('/api/auth/logout', { method: 'POST', headers: { 'X-Admin-Token': tok } }).catch(() => {});
    if (activeView === 'jv') {
      activeView = 'gantt';
      $$('.view-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === 'gantt'));
    }
    renderAll();
    showToast(toastMsg);
  }

  function connectLiveEvents() {
    try {
      const es = new EventSource('/api/events');
      es.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'state_updated' && msg.updatedAt !== lastLocalSaveAt) {
            loadState().then(() => {
              if (isGuestMode) showToast('Schedule updated live');
            });
          }
        } catch { /* ignore */ }
      };
    } catch { /* ignore */ }
  }

  // Lookups
  function getStaffById(id) {
    return state.staff.find((s) => s.id === id);
  }

  function getEquipById(id) {
    return state.equipment.find((e) => e.id === id);
  }

  function getGroupById(id) {
    return (state.equipmentGroups || []).find((g) => g.id === id);
  }

  function getEquipForStaff(staffId) {
    return state.equipment.filter((e) => e.assignedStaffId === staffId);
  }

  function getBoxById(id) {
    return state.boxes.find((b) => b.id === id);
  }

  function getResourceAssignments() {
    const staffMap = new Map();
    const equipMap = new Map();
    for (const box of state.boxes) {
      if (box.status === 'completed') continue;
      for (const fid of box.foremen) {
        if (!staffMap.has(fid)) staffMap.set(fid, []);
        staffMap.get(fid).push(box.boxNumber);
      }
      for (const tid of box.technicians) {
        if (!staffMap.has(tid)) staffMap.set(tid, []);
        staffMap.get(tid).push(box.boxNumber);
      }
      for (const eid of box.equipment) {
        if (!equipMap.has(eid)) equipMap.set(eid, []);
        equipMap.get(eid).push(box.boxNumber);
      }
    }
    return { staffMap, equipMap };
  }

  function checkRequiredEquipmentFulfillment(box) {
    const reqs = box.sow?.requiredEquipment || [];
    if (reqs.length === 0) return { total: 0, met: 0, details: [] };

    const assignedObjs = box.equipment.map(getEquipById).filter(Boolean);
    let metCount = 0;
    const details = reqs.map((req) => {
      const needle = (req.name || '').trim().toLowerCase();
      const matched = assignedObjs.filter((eq) =>
        eq.name.toLowerCase().includes(needle) ||
        needle.includes(eq.name.toLowerCase()) ||
        (eq.category && eq.category.toLowerCase() === needle)
      );
      const qtyNeeded = Math.max(1, Number(req.qty) || 1);
      const isMet = needle.length > 0 && matched.length >= qtyNeeded;
      if (isMet) metCount++;
      return { req, matchedCount: matched.length, qtyNeeded, isMet };
    });

    return { total: reqs.length, met: metCount, details };
  }

  function getFilteredBoxes() {
    const q = ($('#board-search').value || '').trim().toLowerCase();
    const hideEmpty = $('#hide-empty-boxes').checked;

    return state.boxes.filter((box) => {
      if (statusFilter !== 'all' && box.status !== statusFilter) return false;
      const isEmpty = !box.title && box.foremen.length === 0 && box.technicians.length === 0 && box.equipment.length === 0;
      if (hideEmpty && isEmpty) return false;

      if (q) {
        const names = [
          `box ${box.boxNumber}`,
          `#${box.boxNumber}`,
          box.jobCode,
          box.title,
          box.client,
          box.location,
          box.sow?.summary || '',
          ...box.foremen.map((id) => getStaffById(id)?.name || ''),
          ...box.technicians.map((id) => getStaffById(id)?.name || ''),
          ...box.equipment.map((id) => getEquipById(id)?.name || ''),
        ].join(' ').toLowerCase();
        if (!names.includes(q)) return false;
      }
      return true;
    });
  }

  // Mode handling
  function applyModeUI() {
    document.body.classList.toggle('guest-mode', isGuestMode);
    $('#guest-banner').classList.toggle('hidden', !isGuestMode);
    const modeBtn = $('#btn-mode-toggle');
    if (isGuestMode) {
      modeBtn.className = 'btn btn-primary';
      modeBtn.innerHTML = `${IC.lock} Admin Login`;
      modeBtn.title = 'Sign in as Admin to edit schedule';
    } else {
      modeBtn.className = 'btn btn-outline';
      modeBtn.innerHTML = `${IC.logout} Sign Out (${esc(jvUsername || 'admin')})`;
      modeBtn.title = 'Sign out and return to Read-Only mode';
    }
    updateAdminUnreadBadge(state?.auth?.unreadUpdates || 0);
    setSyncStatus(isGuestMode ? 'Read-Only Live View' : `Admin: ${jvUsername || 'admin'}`);
  }

  function updateAdminUnreadBadge(count) {
    const badge = $('#admin-unread-badge');
    const btn = $('#btn-admin-updates');
    if (!badge || !btn) return;
    if (!isGuestMode && count > 0) {
      badge.textContent = String(count);
      badge.classList.remove('hidden');
      btn.classList.add('btn-has-updates');
    } else {
      badge.classList.add('hidden');
      btn.classList.remove('btn-has-updates');
    }
  }

  function renderAll() {
    if (!state) return;
    applyModeUI();
    $('#company-name').textContent = state.settings?.companyName || 'BoxSched Dispatch';
    renderKPIs();
    renderDock();
    renderScheduleView();
    if (activeSowBoxId && !$('#modal-sow').classList.contains('hidden')) {
      renderSowModal(activeSowBoxId);
    }
  }

  function renderKPIs() {
    const totalBoxes = state.boxes.length;
    const activeBoxes = state.boxes.filter((b) => b.status === 'active' || b.status === 'scheduled').length;
    const { staffMap, equipMap } = getResourceAssignments();

    let foremenOut = 0;
    let techsOut = 0;
    for (const s of state.staff) {
      if (staffMap.has(s.id)) {
        if (s.role === 'foreman') foremenOut++;
        else techsOut++;
      }
    }

    $('#kpi-boxes').textContent = `${activeBoxes}/${totalBoxes}`;
    $('#kpi-foremen').textContent = `${foremenOut}/${state.staff.filter((s) => s.role === 'foreman').length}`;
    $('#kpi-techs').textContent = `${techsOut}/${state.staff.filter((s) => s.role === 'technician').length}`;
    $('#kpi-equip').textContent = `${equipMap.size}/${state.equipment.length}`;

    $('#count-crew').textContent = state.staff.length;
    $('#count-foreman').textContent = state.staff.filter((s) => s.role === 'foreman').length;
    $('#count-technician').textContent = state.staff.filter((s) => s.role === 'technician').length;
    $('#count-equipment').textContent = state.equipment.length + (state.equipmentGroups || []).length;
  }

  function renderDockEquipCard(item, showOwnerBadge = true) {
    const assignedText = item.boxes.length ? item.boxes.map((n) => `Box #${n}`).join(', ') : 'Available';
    const badgeClass = item.boxes.length ? 'busy' : 'free';
    const isChecked = selectedEquipIds.has(item.id);
    const ownerHtml = showOwnerBadge && item.ownerName
      ? `<span class="owner-inline-pill" title="Currently held by ${esc(item.ownerName)}">${IC.user} ${esc(item.ownerName)}</span>`
      : '';
    return `
      <div class="resource-card type-equipment ${isChecked ? 'is-selected' : ''}"
           draggable="${!isGuestMode}"
           data-drag-type="equipment"
           data-drag-id="${esc(item.id)}">
        <div class="res-card-top">
          <div class="res-check-wrap">
            <input type="checkbox" class="eq-select-cb admin-only" data-select-eq="${esc(item.id)}" ${isChecked ? 'checked' : ''} />
            <span class="res-name">${esc(item.name)} ${ownerHtml}</span>
          </div>
          <span class="assign-badge ${badgeClass}">${esc(assignedText)}</span>
        </div>
        ${item.sub ? `<div class="res-sub">${esc(item.sub)}</div>` : ''}
      </div>
    `;
  }

  function renderDock() {
    const listEl = $('#dock-list');
    const q = ($('#dock-search').value || '').trim().toLowerCase();
    const freeOnly = $('#dock-available-only').checked;
    const { staffMap, equipMap } = getResourceAssignments();

    // Hide the old sub-tabs bar since groups are now collapsible folders right in the list
    $('#dock-group-tabs').classList.add('hidden');

    let htmlParts = [];
    if (activeDockTab === 'crew' || activeDockTab === 'foreman' || activeDockTab === 'technician') {
      let items = state.staff
        .filter((s) => activeDockTab === 'crew' || s.role === activeDockTab)
        .map((s) => {
          const linkedEq = getEquipForStaff(s.id);
          const eqNote = linkedEq.length ? `${linkedEq.length} equip` : '';
          return {
            id: s.id,
            type: s.role,
            name: s.name,
            roleLabel: s.role === 'foreman' ? 'Foreman' : 'Tech',
            sub: [s.skills, eqNote, s.phone].filter(Boolean).join(' • '),
            boxes: staffMap.get(s.id) || [],
          };
        })
        .filter((item) => {
          if (freeOnly && item.boxes.length > 0) return false;
          if (q && !(`${item.name} ${item.sub}`.toLowerCase().includes(q))) return false;
          return true;
        });

      htmlParts = items.map((item) => {
        const assignedText = item.boxes.length ? item.boxes.map((n) => `Box #${n}`).join(', ') : 'Available';
        const badgeClass = item.boxes.length ? 'busy' : 'free';
        return `
          <div class="resource-card type-${item.type}"
               draggable="${!isGuestMode}"
               data-drag-type="${item.type}"
               data-drag-id="${esc(item.id)}">
            <div class="res-card-top">
              <span class="res-name">${esc(item.name)} <span class="role-pill ${item.type}">${item.roleLabel}</span></span>
              <span class="assign-badge ${badgeClass}">${esc(assignedText)}</span>
            </div>
            ${item.sub ? `<div class="res-sub">${esc(item.sub)}</div>` : ''}
          </div>
        `;
      });
    } else {
      const groups = state.equipmentGroups || [];
      const groupedEquipIds = new Set();
      const visibleIdsCollector = [];

      const mapEquipItem = (e) => {
        const owner = e.assignedStaffId ? getStaffById(e.assignedStaffId) : null;
        return {
          id: e.id,
          type: 'equipment',
          name: e.name,
          ownerName: owner ? owner.name : '',
          sub: [e.tag, e.category].filter(Boolean).join(' • '),
          boxes: equipMap.get(e.id) || [],
        };
      };

      const matchesFilter = (item) => {
        if (freeOnly && item.boxes.length > 0) return false;
        if (q && !(`${item.name} ${item.ownerName} ${item.sub}`.toLowerCase().includes(q))) return false;
        return true;
      };

      if (!isGuestMode) {
        htmlParts.push(`
          <div class="dock-folders-toolbar">
            <span class="text-muted">Click folder to open, or drag folder to job</span>
            <button type="button" class="link-btn" data-open-groups-manager="1">+ New Folder</button>
          </div>
        `);
      }

      // Render each Equipment Group as a collapsible, draggable folder
      for (const g of groups) {
        const memberObjs = (g.equipmentIds || []).map(getEquipById).filter(Boolean);
        memberObjs.forEach((e) => groupedEquipIds.add(e.id));

        const mapped = memberObjs.map(mapEquipItem);
        const filteredMembers = mapped.filter(matchesFilter);
        const folderNameMatches = !q || `${g.name} ${g.notes || ''}`.toLowerCase().includes(q);

        if (q && !folderNameMatches && filteredMembers.length === 0) continue;

        // Auto-expand folder while searching if items inside match
        const isOpen = openEquipFolderIds.has(g.id) || (Boolean(q) && filteredMembers.length > 0);
        if (isOpen) {
          filteredMembers.forEach((it) => visibleIdsCollector.push(it.id));
        }

        const freeCount = mapped.filter((it) => it.boxes.length === 0).length;

        htmlParts.push(`
          <div class="equip-folder" data-folder-drop="${esc(g.id)}">
            <div class="equip-folder-header"
                 draggable="${!isGuestMode}"
                 data-drag-type="equipment-group"
                 data-drag-id="${esc(g.id)}"
                 data-toggle-folder="${esc(g.id)}"
                 title="Click to open/close folder, drag equipment here to add to folder, or drag folder onto a job row">
              <div class="equip-folder-left">
                <span class="equip-folder-chevron">${isOpen ? '▾' : '▸'}</span>
                <span>${isOpen ? IC.folderOpen : IC.folder}</span>
                <span class="equip-folder-name">${esc(g.name)}</span>
              </div>
              <div class="equip-folder-right">
                ${isOpen && !isGuestMode && filteredMembers.length > 0 ? `<button type="button" class="link-btn" data-select-folder-all="${esc(g.id)}" title="Select all visible items in this folder">All</button>` : ''}
                <span class="assign-badge ${freeCount > 0 ? 'free' : 'busy'}">${freeOnly ? filteredMembers.length : mapped.length}</span>
                ${!isGuestMode ? `<button type="button" class="folder-del-btn" data-dock-delete-folder="${esc(g.id)}" title="Delete folder (keeps equipment)">&times;</button>` : ''}
              </div>
            </div>
            ${isOpen ? `
              <div class="equip-folder-body">
                ${filteredMembers.length
                  ? filteredMembers.map(renderDockEquipCard).join('')
                  : `<div class="equip-folder-empty">${mapped.length ? 'No matching items in folder' : 'Drop equipment here to add to folder'}</div>`
                }
              </div>
            ` : ''}
          </div>
        `);
      }

      // Render Ungrouped Equipment below folders
      const ungrouped = state.equipment
        .filter((e) => !groupedEquipIds.has(e.id))
        .map(mapEquipItem)
        .filter(matchesFilter);

      ungrouped.forEach((it) => visibleIdsCollector.push(it.id));

      if (ungrouped.length > 0) {
        if (groups.length > 0) {
          htmlParts.push(`<div class="dock-section-hdr">Ungrouped Equipment (${ungrouped.length})</div>`);
        }
        ungrouped.forEach((it) => htmlParts.push(renderDockEquipCard(it, true)));
      }

      // Render Per-Person Equipment Folders (one collapsible folder per crew member)
      if (state.staff.length > 0) {
        htmlParts.push(`<div class="dock-section-hdr" style="margin-top:6px;">Crew Equipment Folders</div>`);
        for (const person of state.staff) {
          const pFolderKey = `person:${person.id}`;
          const heldEquip = getEquipForStaff(person.id).map(mapEquipItem);
          const filteredHeld = heldEquip.filter(matchesFilter);
          const personMatches = !q || person.name.toLowerCase().includes(q);
          if (q && !personMatches && filteredHeld.length === 0) continue;

          const isOpen = openEquipFolderIds.has(pFolderKey) || (Boolean(q) && filteredHeld.length > 0);
          if (isOpen) filteredHeld.forEach((it) => visibleIdsCollector.push(it.id));

          htmlParts.push(`
            <div class="equip-folder person-folder" data-person-folder-drop="${esc(person.id)}">
              <div class="equip-folder-header"
                   draggable="${!isGuestMode}"
                   data-drag-type="${esc(person.role)}"
                   data-drag-id="${esc(person.id)}"
                   data-toggle-folder="${esc(pFolderKey)}"
                   title="Click to see ${esc(person.name)}'s equipment, drag equipment here to assign to ${esc(person.name)}, or drag folder onto a job row">
                <div class="equip-folder-left">
                  <span class="equip-folder-chevron">${isOpen ? '▾' : '▸'}</span>
                  <span>${isOpen ? IC.folderOpen : IC.folder}</span>
                  <span class="equip-folder-name">${esc(person.name)}</span>
                </div>
                <div class="equip-folder-right">
                  <span class="assign-badge ${heldEquip.length > 0 ? 'busy' : 'free'}">${heldEquip.length}</span>
                </div>
              </div>
              ${isOpen ? `
                <div class="equip-folder-body">
                  ${filteredHeld.length
                    ? filteredHeld.map((it) => renderDockEquipCard(it, false)).join('')
                    : `<div class="equip-folder-empty">No equipment assigned to ${esc(person.name)}</div>`
                  }
                </div>
              ` : ''}
            </div>
          `);
        }
      }

      visibleDockEquipIds = visibleIdsCollector;
    }

    renderMultiSelectBar();

    if (htmlParts.length === 0) {
      listEl.innerHTML = `<div class="text-muted" style="padding:12px;text-align:center;">No matching items</div>`;
      return;
    }
    listEl.innerHTML = htmlParts.join('');
  }

  function renderMultiSelectBar() {
    const bar = $('#dock-multi-bar');
    if (isGuestMode || activeDockTab !== 'equipment' || selectedEquipIds.size === 0) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    $('#dock-multi-count').textContent = `${selectedEquipIds.size} selected`;

    const boxSel = $('#multi-target-box');
    const prevBox = boxSel.value;
    boxSel.innerHTML = `<option value="">Select Job Box...</option>` +
      state.boxes.map((b) => {
        const label = b.title ? `#${b.boxNumber} ${b.jobCode} — ${b.title}` : `#${b.boxNumber} ${b.jobCode || ''} (Open)`;
        return `<option value="${esc(b.id)}">${esc(label)}</option>`;
      }).join('');
    if (prevBox) boxSel.value = prevBox;

    const pSel = $('#multi-target-person');
    const prevPerson = pSel.value;
    pSel.innerHTML = `<option value="">Assign to Person (optional)</option>` +
      state.staff.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${s.role === 'foreman' ? 'Foreman' : 'Tech'})</option>`).join('');
    if (prevPerson) pSel.value = prevPerson;
  }

  function assignMultipleEquipmentToBox(targetBoxId, eqIds, overrideStaffId = null, keepPrevious = false) {
    if (isGuestMode || !eqIds || eqIds.length === 0) return;
    const targetBox = getBoxById(targetBoxId);
    if (!targetBox) return;
    if (!targetBox.equipmentAssignees) targetBox.equipmentAssignees = {};

    let count = 0;
    for (const eid of eqIds) {
      const eq = getEquipById(eid);
      if (!eq) continue;
      if (!keepPrevious) {
        for (const b of state.boxes) {
          if (b.id !== targetBoxId && b.status !== 'completed' && b.equipment.includes(eid)) {
            b.equipment = b.equipment.filter((id) => id !== eid);
            if (b.equipmentAssignees) delete b.equipmentAssignees[eid];
          }
        }
      }
      if (!targetBox.equipment.includes(eid)) {
        targetBox.equipment.push(eid);
      }
      if (overrideStaffId) {
        eq.assignedStaffId = overrideStaffId;
        targetBox.equipmentAssignees[eid] = overrideStaffId;
      } else if (eq.assignedStaffId) {
        targetBox.equipmentAssignees[eid] = eq.assignedStaffId;
      }
      count++;
    }

    if (targetBox.status === 'open') targetBox.status = 'scheduled';
    const pName = overrideStaffId ? ` (${getStaffById(overrideStaffId)?.name || ''})` : '';
    showToast(`Assigned ${count} equipment items${pName} to Box #${targetBox.boxNumber}`);
    selectedEquipIds.clear();
    renderAll();
    scheduleSave();
  }

  function renderScheduleView() {
    const ganttWrap = $('#gantt-wrapper');
    const calWrap = $('#calendar-wrapper');
    const jvWrap = $('#jv-wrapper');

    ganttWrap.classList.toggle('hidden', activeView !== 'gantt');
    calWrap.classList.toggle('hidden', activeView !== 'calendar');
    jvWrap.classList.toggle('hidden', activeView !== 'jv' || isGuestMode);

    if (activeView === 'gantt') {
      renderGanttSheet();
    } else if (activeView === 'calendar') {
      renderCalendar();
    } else if (activeView === 'jv' && !isGuestMode) {
      if (!jvData) {
        loadJvData();
      } else {
        renderJvTracker();
      }
    }
  }

  // ==========================================================
  // PRIVATE ADMIN-ONLY JV TRACKER (MAXX PIGRUN TRACKER)
  // ==========================================================
  function fmtMoney(n) {
    const val = Number(n) || 0;
    const abs = Math.abs(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return val < 0 ? `$(${abs})` : `$${abs}`;
  }

  function calcJvRow(row) {
    const agms = Number(row.agmsRequired) || 0;
    const days = Number(row.daysRequired) || 0;
    const sell = Number(row.sellPerDay) || 0;
    const totalAgmDays = agms * days;
    const potentialRev = totalAgmDays * sell;
    const trackingCost = totalAgmDays * 7;
    const maxxSplit = (potentialRev - trackingCost) / 2;
    const pigrunSplit = potentialRev - maxxSplit;
    return { totalAgmDays, potentialRev, trackingCost, pigrunSplit, maxxSplit };
  }

  async function loadJvData() {
    if (isGuestMode || !state) return;
    if (!jvToken) {
      openJvLoginModal();
      return;
    }
    const wrap = $('#jv-wrapper');
    wrap.innerHTML = `<div class="text-muted" style="padding:20px;">Loading private JV Tracker...</div>`;
    try {
      const res = await fetch('/api/jv', {
        headers: { 'X-JV-Token': jvToken },
        cache: 'no-store',
      });
      if (res.status === 401) {
        jvToken = '';
        jvUsername = '';
        sessionStorage.removeItem('boxsched_jv_token');
        sessionStorage.removeItem('boxsched_jv_user');
        openJvLoginModal();
        return;
      }
      if (!res.ok) throw new Error('JV access denied');
      jvData = await res.json();
      if (jvData.currentUser) jvUsername = jvData.currentUser;
      renderJvTracker();
    } catch (err) {
      wrap.innerHTML = `<div class="error-text" style="padding:20px;">Unable to load JV Tracker: ${esc(err.message)}</div>`;
    }
  }

  function openJvLoginModal() {
    $('#jv-login-error').classList.add('hidden');
    $('#jv-login-user').value = jvUsername || 'admin';
    $('#jv-login-pass').value = '';
    $('#modal-jv-login').classList.remove('hidden');
    setTimeout(() => $('#jv-login-pass').focus(), 50);
  }

  async function openJvUsersModal() {
    if (!jvToken) return openJvLoginModal();
    try {
      const res = await fetch('/api/jv/users', { headers: { 'X-JV-Token': jvToken } });
      if (!res.ok) return openJvLoginModal();
      const data = await res.json();
      renderJvUsersList(data.users || [], data.currentUser || jvUsername);
      $('#modal-jv-users').classList.remove('hidden');
    } catch {
      showToast('Failed to load JV users');
    }
  }

  function renderJvUsersList(users, current) {
    $('#jv-users-list').innerHTML = users.map((u) => `
      <div class="manage-row">
        <div>
          <strong>${esc(u.username)}</strong>
          ${u.username === current ? `<span class="mini-pill ok">Signed in</span>` : ''}
        </div>
        <button type="button" class="btn btn-danger-outline btn-xs" data-jv-del-user="${esc(u.username)}">Remove</button>
      </div>
    `).join('');
  }

  function scheduleJvSave() {
    if (isGuestMode || !jvData || !jvToken) return;
    setSyncStatus('Saving JV...', true);
    clearTimeout(jvSaveTimer);
    jvSaveTimer = setTimeout(async () => {
      try {
        const res = await fetch('/api/jv', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'X-JV-Token': jvToken,
          },
          body: JSON.stringify(jvData),
        });
        if (res.status === 401) {
          openJvLoginModal();
          return;
        }
        if (!res.ok) throw new Error('Save failed');
        setSyncStatus('Saved');
      } catch (err) {
        console.error(err);
        setSyncStatus('JV Save Error', true);
      }
    }, 250);
  }

  function getVisibleJvRows() {
    if (!jvData) return [];
    const q = ($('#board-search').value || '').trim().toLowerCase();
    let rows;
    if (activeJvSheet === 'awarded') {
      rows = jvData.awarded.filter((r) => !r.archived);
    } else if (activeJvSheet === 'archived') {
      rows = jvData.awarded.filter((r) => Boolean(r.archived));
    } else {
      rows = jvData.estimated;
    }

    let filtered = rows.filter((r) => {
      if (activeJvSheet === 'awarded' && jvStatusFilter !== 'all' && (r.status || 'Pending') !== jvStatusFilter) {
        return false;
      }
      if (q) {
        const hay = Object.values(r).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (jvSortCol) {
      filtered = [...filtered].sort((a, b) => {
        const ca = calcJvRow(a);
        const cb = calcJvRow(b);
        const getVal = (row, calc) => {
          if (jvSortCol in calc) return calc[jvSortCol];
          return row[jvSortCol] ?? '';
        };
        const va = getVal(a, ca);
        const vb = getVal(b, cb);
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * jvSortDir;
        return String(va).localeCompare(String(vb), undefined, { numeric: true }) * jvSortDir;
      });
    }
    return filtered;
  }

  function updateJvTotalsLive() {
    const filtered = getVisibleJvRows();
    let sumAgms = 0, sumDays = 0, sumRev = 0, sumCost = 0, sumPigrun = 0, sumMaxx = 0;
    for (const r of filtered) {
      const c = calcJvRow(r);
      sumAgms += Number(r.agmsRequired) || 0;
      sumDays += c.totalAgmDays;
      sumRev += c.potentialRev;
      sumCost += c.trackingCost;
      sumPigrun += c.pigrunSplit;
      sumMaxx += c.maxxSplit;
    }
    const setTxt = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    setTxt('#jv-tot-rows', String(filtered.length));
    setTxt('#jv-tot-days', sumDays.toLocaleString());
    setTxt('#jv-tot-rev', fmtMoney(sumRev));
    setTxt('#jv-tot-cost', fmtMoney(sumCost));
    setTxt('#jv-tot-pigrun', fmtMoney(sumPigrun));
    setTxt('#jv-tot-maxx', fmtMoney(sumMaxx));

    setTxt('#jv-foot-agms', sumAgms.toLocaleString());
    setTxt('#jv-foot-days', sumDays.toLocaleString());
    setTxt('#jv-foot-rev', fmtMoney(sumRev));
    setTxt('#jv-foot-cost', fmtMoney(sumCost));
    setTxt('#jv-foot-pigrun', fmtMoney(sumPigrun));
    setTxt('#jv-foot-maxx', fmtMoney(sumMaxx));
  }

  function renderJvTracker() {
    if (isGuestMode || !jvData) return;
    const wrap = $('#jv-wrapper');
    const activeAwardedCount = jvData.awarded.filter((r) => !r.archived).length;
    const archivedCount = jvData.awarded.filter((r) => Boolean(r.archived)).length;
    const paidReadyToArchive = jvData.awarded.filter((r) => !r.archived && r.status === 'Paid & Complete').length;
    const filtered = getVisibleJvRows();

    let sumAgms = 0, sumDays = 0, sumRev = 0, sumCost = 0, sumPigrun = 0, sumMaxx = 0;
    for (const r of filtered) {
      const c = calcJvRow(r);
      sumAgms += Number(r.agmsRequired) || 0;
      sumDays += c.totalAgmDays;
      sumRev += c.potentialRev;
      sumCost += c.trackingCost;
      sumPigrun += c.pigrunSplit;
      sumMaxx += c.maxxSplit;
    }

    const statusOptions = ['Pending', 'On Going', 'Completed', 'Ready for Invoicing', 'Invoiced', 'Paid & Complete'];
    const sortArrow = (col) => jvSortCol === col ? (jvSortDir === 1 ? ' ▲' : ' ▼') : '';

    const topBarHtml = `
      <div class="jv-topbar">
        <div class="jv-topbar-left">
          <span class="jv-private-badge">${IC.lock} Private JV Tracker (${esc(jvUsername || 'admin')})</span>
          <div class="jv-subtabs">
            <button type="button" class="jv-subtab ${activeJvSheet === 'awarded' ? 'active' : ''}" data-jv-sheet="awarded">JV Awarded (${activeAwardedCount})</button>
            <button type="button" class="jv-subtab ${activeJvSheet === 'estimated' ? 'active' : ''}" data-jv-sheet="estimated">JV Estimated (${jvData.estimated.length})</button>
            <button type="button" class="jv-subtab ${activeJvSheet === 'archived' ? 'active' : ''}" data-jv-sheet="archived">Archived Paid (${archivedCount})</button>
          </div>
          ${activeJvSheet === 'awarded' ? `
            <select id="jv-status-filter" class="input-sm" style="width:155px;">
              <option value="all">All Statuses</option>
              ${statusOptions.map((st) => `<option value="${st}" ${jvStatusFilter === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          ` : ''}
        </div>
        <div class="jv-topbar-right">
          ${activeJvSheet === 'awarded' && paidReadyToArchive > 0 ? `<button type="button" id="btn-jv-archive-paid" class="btn btn-secondary btn-xs">Archive All Paid (${paidReadyToArchive})</button>` : ''}
          ${activeJvSheet !== 'archived' ? `<button type="button" id="btn-jv-add-row" class="btn btn-primary btn-xs">+ Add Row</button>` : ''}
          <button type="button" id="btn-jv-export-csv" class="btn btn-outline btn-xs">${IC.download} Export CSV</button>
          <button type="button" id="btn-jv-manage-users" class="btn btn-outline btn-xs">${IC.users} Accounts</button>
          <button type="button" id="btn-jv-logout" class="btn btn-danger-outline btn-xs">${IC.logout} Sign Out</button>
        </div>
      </div>

      <div class="jv-totals-strip">
        <div class="jv-kpi"><span>Showing Rows</span><strong id="jv-tot-rows">${filtered.length}</strong></div>
        <div class="jv-kpi"><span>Total AGM Days</span><strong id="jv-tot-days">${sumDays.toLocaleString()}</strong></div>
        <div class="jv-kpi"><span>${activeJvSheet === 'archived' ? 'Paid JV Revenue' : 'Potential JV Revenue'}</span><strong id="jv-tot-rev">${fmtMoney(sumRev)}</strong></div>
        <div class="jv-kpi"><span>Pigrun Tracking Cost ($7/d)</span><strong id="jv-tot-cost">${fmtMoney(sumCost)}</strong></div>
        <div class="jv-kpi highlight"><span>Pigrun JV Split</span><strong id="jv-tot-pigrun">${fmtMoney(sumPigrun)}</strong></div>
        <div class="jv-kpi highlight"><span>Maxx JV Split</span><strong id="jv-tot-maxx">${fmtMoney(sumMaxx)}</strong></div>
      </div>
    `;

    let tableHtml = '';
    if (activeJvSheet === 'awarded' || activeJvSheet === 'archived') {
      const isArch = activeJvSheet === 'archived';
      tableHtml = `
        <table class="jv-table">
          <thead>
            <tr>
              <th class="jv-col-idx">#</th>
              <th class="jv-col-client jv-sortable" data-jv-sort="client">Client${sortArrow('client')}</th>
              <th class="jv-sortable" data-jv-sort="dateAdded">Date Added${sortArrow('dateAdded')}</th>
              <th class="jv-sortable" data-jv-sort="location">Location${sortArrow('location')}</th>
              <th>Job Description</th>
              <th class="jv-sortable" data-jv-sort="maxxJobNo">Maxx Job#${sortArrow('maxxJobNo')}</th>
              <th class="jv-sortable" data-jv-sort="startDate">Start Date${sortArrow('startDate')}</th>
              <th># AGMs</th>
              <th># Days</th>
              <th class="jv-sortable" data-jv-sort="totalAgmDays">Total AGM Days${sortArrow('totalAgmDays')}</th>
              <th>Sell / Day ($)</th>
              <th class="jv-sortable" data-jv-sort="potentialRev">JV Revenue${sortArrow('potentialRev')}</th>
              <th>Pigrun Cost ($7)</th>
              <th class="jv-sortable" data-jv-sort="pigrunSplit">Pigrun Split${sortArrow('pigrunSplit')}</th>
              <th class="jv-sortable" data-jv-sort="maxxSplit">Maxx Split${sortArrow('maxxSplit')}</th>
              <th class="jv-sortable" data-jv-sort="status">Status${sortArrow('status')}</th>
              <th class="jv-th-inv">PRS Invoice #</th>
              <th class="jv-th-app">${isArch ? 'Paid Date' : 'Sent For Approval'}</th>
              <th class="jv-th-notes">NOTES</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((r, idx) => {
              const c = calcJvRow(r);
              const rowCls = r.status === 'Paid & Complete' ? 'jv-row-paid' : r.status === 'Completed' ? 'jv-row-completed' : r.status === 'Invoiced' ? 'jv-row-invoiced' : '';
              return `
                <tr class="${rowCls}" data-jv-id="${esc(r.id)}">
                  <td class="jv-col-idx">${idx + 1}</td>
                  <td class="jv-col-client"><input class="jv-input jv-input-md" data-jv-field="client" value="${esc(r.client)}" /></td>
                  <td><input class="jv-input jv-input-sm" data-jv-field="dateAdded" value="${esc(r.dateAdded)}" /></td>
                  <td><input class="jv-input jv-input-md" data-jv-field="location" value="${esc(r.location)}" /></td>
                  <td><input class="jv-input jv-input-lg" data-jv-field="jobDescription" value="${esc(r.jobDescription)}" /></td>
                  <td><input class="jv-input jv-input-sm" data-jv-field="maxxJobNo" value="${esc(r.maxxJobNo)}" /></td>
                  <td><input class="jv-input jv-input-sm" data-jv-field="startDate" value="${esc(r.startDate)}" /></td>
                  <td><input type="number" class="jv-input jv-input-num" data-jv-field="agmsRequired" value="${r.agmsRequired}" /></td>
                  <td><input type="number" class="jv-input jv-input-num" data-jv-field="daysRequired" value="${r.daysRequired}" /></td>
                  <td class="jv-calc" data-jv-calc="totalAgmDays">${c.totalAgmDays}</td>
                  <td><input type="number" step="0.01" class="jv-input jv-input-num" data-jv-field="sellPerDay" value="${r.sellPerDay}" /></td>
                  <td class="jv-calc" data-jv-calc="potentialRev">${fmtMoney(c.potentialRev)}</td>
                  <td class="jv-calc" data-jv-calc="trackingCost">${fmtMoney(c.trackingCost)}</td>
                  <td class="jv-calc ${c.pigrunSplit < 0 ? 'neg' : ''}" data-jv-calc="pigrunSplit">${fmtMoney(c.pigrunSplit)}</td>
                  <td class="jv-calc ${c.maxxSplit < 0 ? 'neg' : ''}" data-jv-calc="maxxSplit">${fmtMoney(c.maxxSplit)}</td>
                  <td>
                    <select class="jv-status-sel" data-jv-field="status">
                      ${statusOptions.map((st) => `<option value="${st}" ${(r.status || 'Pending') === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  </td>
                  <td><input class="jv-input jv-input-sm" data-jv-field="prsInvoiceNo" value="${esc(r.prsInvoiceNo)}" /></td>
                  <td><input class="jv-input jv-input-sm" data-jv-field="${isArch ? 'paidDate' : 'sentForApproval'}" value="${esc(isArch ? (r.paidDate || '') : (r.sentForApproval || ''))}" /></td>
                  <td><input class="jv-input jv-input-md" data-jv-field="notes" value="${esc(r.notes)}" /></td>
                  <td>
                    <div class="jv-row-actions">
                      ${isArch
                        ? `<button type="button" class="btn btn-outline btn-xs" data-jv-unarchive="${esc(r.id)}" title="Restore back to Active Awarded">Restore</button>`
                        : `<button type="button" class="btn btn-secondary btn-xs" data-jv-archive="${esc(r.id)}" title="Mark Paid & Complete and move to Archive">Archive</button>
                           <button type="button" class="btn btn-outline btn-xs" data-jv-dup="${esc(r.id)}" title="Duplicate row">Copy</button>`
                      }
                      <button type="button" class="btn btn-danger-outline btn-xs" data-jv-del="${esc(r.id)}" title="Delete row">&times;</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="7">TOTAL (${filtered.length} jobs)</td>
              <td id="jv-foot-agms">${sumAgms.toLocaleString()}</td>
              <td></td>
              <td id="jv-foot-days">${sumDays.toLocaleString()}</td>
              <td></td>
              <td id="jv-foot-rev">${fmtMoney(sumRev)}</td>
              <td id="jv-foot-cost">${fmtMoney(sumCost)}</td>
              <td id="jv-foot-pigrun">${fmtMoney(sumPigrun)}</td>
              <td id="jv-foot-maxx">${fmtMoney(sumMaxx)}</td>
              <td colspan="5"></td>
            </tr>
          </tfoot>
        </table>
      `;
    } else {
      tableHtml = `
        <table class="jv-table">
          <thead>
            <tr>
              <th class="jv-col-idx">#</th>
              <th class="jv-col-client jv-sortable" data-jv-sort="client">Client${sortArrow('client')}</th>
              <th class="jv-sortable" data-jv-sort="dateAdded">Date Added${sortArrow('dateAdded')}</th>
              <th class="jv-sortable" data-jv-sort="location">Location${sortArrow('location')}</th>
              <th>Job Description</th>
              <th>Potential Start</th>
              <th># AGMs</th>
              <th># Days</th>
              <th class="jv-sortable" data-jv-sort="totalAgmDays">Total AGM Days${sortArrow('totalAgmDays')}</th>
              <th>Sell / Day ($)</th>
              <th class="jv-sortable" data-jv-sort="potentialRev">Potential JV Rev${sortArrow('potentialRev')}</th>
              <th>Pigrun Cost ($7)</th>
              <th class="jv-sortable" data-jv-sort="pigrunSplit">Pigrun Split${sortArrow('pigrunSplit')}</th>
              <th class="jv-sortable" data-jv-sort="maxxSplit">Maxx Split${sortArrow('maxxSplit')}</th>
              <th>Awarded (YES/NO)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((r, idx) => {
              const c = calcJvRow(r);
              const rowCls = (r.awarded || '').toUpperCase() === 'NO' ? 'jv-row-no' : (r.awarded || '').toUpperCase() === 'YES' ? 'jv-row-completed' : '';
              return `
                <tr class="${rowCls}" data-jv-id="${esc(r.id)}">
                  <td class="jv-col-idx">${idx + 1}</td>
                  <td class="jv-col-client"><input class="jv-input jv-input-md" data-jv-field="client" value="${esc(r.client)}" /></td>
                  <td><input class="jv-input jv-input-sm" data-jv-field="dateAdded" value="${esc(r.dateAdded)}" /></td>
                  <td><input class="jv-input jv-input-md" data-jv-field="location" value="${esc(r.location)}" /></td>
                  <td><input class="jv-input jv-input-lg" data-jv-field="jobDescription" value="${esc(r.jobDescription)}" /></td>
                  <td><input class="jv-input jv-input-sm" data-jv-field="potentialStart" value="${esc(r.potentialStart)}" /></td>
                  <td><input type="number" class="jv-input jv-input-num" data-jv-field="agmsRequired" value="${r.agmsRequired}" /></td>
                  <td><input type="number" class="jv-input jv-input-num" data-jv-field="daysRequired" value="${r.daysRequired}" /></td>
                  <td class="jv-calc" data-jv-calc="totalAgmDays">${c.totalAgmDays}</td>
                  <td><input type="number" step="0.01" class="jv-input jv-input-num" data-jv-field="sellPerDay" value="${r.sellPerDay}" /></td>
                  <td class="jv-calc" data-jv-calc="potentialRev">${fmtMoney(c.potentialRev)}</td>
                  <td class="jv-calc" data-jv-calc="trackingCost">${fmtMoney(c.trackingCost)}</td>
                  <td class="jv-calc ${c.pigrunSplit < 0 ? 'neg' : ''}" data-jv-calc="pigrunSplit">${fmtMoney(c.pigrunSplit)}</td>
                  <td class="jv-calc ${c.maxxSplit < 0 ? 'neg' : ''}" data-jv-calc="maxxSplit">${fmtMoney(c.maxxSplit)}</td>
                  <td>
                    <select class="jv-status-sel" data-jv-field="awarded">
                      <option value="" ${!r.awarded ? 'selected' : ''}>Pending</option>
                      <option value="YES" ${(r.awarded || '').toUpperCase() === 'YES' ? 'selected' : ''}>YES</option>
                      <option value="NO" ${(r.awarded || '').toUpperCase() === 'NO' ? 'selected' : ''}>NO</option>
                    </select>
                  </td>
                  <td>
                    <div class="jv-row-actions">
                      <button type="button" class="btn btn-primary btn-xs" data-jv-promote="${esc(r.id)}" title="Copy into JV Awarded Projects">Award</button>
                      <button type="button" class="btn btn-danger-outline btn-xs" data-jv-del="${esc(r.id)}" title="Delete row">&times;</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="6">TOTAL (${filtered.length} estimates)</td>
              <td id="jv-foot-agms">${sumAgms.toLocaleString()}</td>
              <td></td>
              <td id="jv-foot-days">${sumDays.toLocaleString()}</td>
              <td></td>
              <td id="jv-foot-rev">${fmtMoney(sumRev)}</td>
              <td id="jv-foot-cost">${fmtMoney(sumCost)}</td>
              <td id="jv-foot-pigrun">${fmtMoney(sumPigrun)}</td>
              <td id="jv-foot-maxx">${fmtMoney(sumMaxx)}</td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        </table>
      `;
    }

    wrap.innerHTML = `${topBarHtml}<div class="jv-table-scroll">${tableHtml}</div>`;
  }

  function exportJvCsv() {
    if (!jvData) return;
    const isAw = activeJvSheet === 'awarded' || activeJvSheet === 'archived';
    const rows = getVisibleJvRows();
    const headers = isAw
      ? ['Date Added', 'Client', 'Location', 'Job Description', 'Maxx Job#', 'Start Date', '# AGMs', '# Days', 'Total AGM Days', 'Sell/Day', 'Potential JV Revenue', 'Pigrun Tracking Cost', 'Pigrun JV Split', 'Maxx JV Split', 'Status', 'PRS Invoice #', 'Sent For Approval', 'NOTES']
      : ['Date Added', 'Client', 'Location', 'Job Description', 'Potential Start', '# AGMs', '# Days', 'Total AGM Days', 'Sell/Day', 'Potential JV Revenue', 'Pigrun Tracking Cost', 'Pigrun JV Split', 'Maxx JV Split', 'Awarded'];
    const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [headers.map(csvEsc).join(',')];
    for (const r of rows) {
      const c = calcJvRow(r);
      const vals = isAw
        ? [r.dateAdded, r.client, r.location, r.jobDescription, r.maxxJobNo, r.startDate, r.agmsRequired, r.daysRequired, c.totalAgmDays, r.sellPerDay, c.potentialRev.toFixed(2), c.trackingCost.toFixed(2), c.pigrunSplit.toFixed(2), c.maxxSplit.toFixed(2), r.status, r.prsInvoiceNo, r.sentForApproval, r.notes]
        : [r.dateAdded, r.client, r.location, r.jobDescription, r.potentialStart, r.agmsRequired, r.daysRequired, c.totalAgmDays, r.sellPerDay, c.potentialRev.toFixed(2), c.trackingCost.toFixed(2), c.pigrunSplit.toFixed(2), c.maxxSplit.toFixed(2), r.awarded];
      lines.push(vals.map(csvEsc).join(','));
    }
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MAXX-PIGRUN-${activeJvSheet}-${toISO(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ==========================================================
  // SPREADSHEET + GANTT VIEW
  // ==========================================================
  function renderGanttSheet() {
    const wrap = $('#gantt-wrapper');
    const boxes = getFilteredBoxes();
    const todayISO = toISO(new Date());

    const days = [];
    for (let i = 0; i < GANTT_DAYS; i++) {
      const d = addDays(ganttStartDate, i);
      const dow = d.getDay();
      days.push({
        date: d,
        iso: toISO(d),
        dayNum: d.getDate(),
        dowLabel: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
        isWeekend: dow === 0 || dow === 6,
        isToday: toISO(d) === todayISO,
      });
    }

    const endLabelDate = days[days.length - 1].date;
    $('#date-range-label').textContent = `${formatShortDate(ganttStartDate)} – ${formatShortDate(endLabelDate)}, ${endLabelDate.getFullYear()}`;

    const dayHeaders = days.map((d) => `
      <th class="gantt-day-th ${d.isWeekend ? 'is-weekend' : ''} ${d.isToday ? 'is-today' : ''}" title="${d.iso}">
        <span class="gantt-day-dow">${d.dowLabel}</span>
        <span class="gantt-day-num">${d.dayNum}</span>
      </th>
    `).join('');

    const rowsHtml = boxes.map((box) => {
      const foremenChips = box.foremen.map((id) => {
        const p = getStaffById(id);
        if (!p) return '';
        return `<span class="chip chip-foreman" draggable="${!isGuestMode}" data-drag-type="foreman" data-drag-id="${esc(id)}" data-from-box="${esc(box.id)}">${IC.foreman} ${esc(p.name)}<button class="chip-remove" data-unassign="foreman" data-box="${esc(box.id)}" data-id="${esc(id)}">&times;</button></span>`;
      }).join('');

      const techChips = box.technicians.map((id) => {
        const p = getStaffById(id);
        if (!p) return '';
        return `<span class="chip chip-technician" draggable="${!isGuestMode}" data-drag-type="technician" data-drag-id="${esc(id)}" data-from-box="${esc(box.id)}">${IC.tech} ${esc(p.name)}<button class="chip-remove" data-unassign="technician" data-box="${esc(box.id)}" data-id="${esc(id)}">&times;</button></span>`;
      }).join('');

      const showAllEq = expandedEquipBoxIds.has(box.id);
      const visibleEqIds = showAllEq ? box.equipment : box.equipment.slice(0, 3);
      const hiddenEqCount = box.equipment.length - visibleEqIds.length;
      const equipChips = visibleEqIds.map((id) => {
        const e = getEquipById(id);
        if (!e) return '';
        const staffId = (box.equipmentAssignees && box.equipmentAssignees[id]) || e.assignedStaffId || '';
        const person = staffId ? getStaffById(staffId) : null;
        const personBadge = `<span class="person-tag" data-cycle-eq-person="${esc(box.id)}" data-eq-id="${esc(id)}" title="${isGuestMode ? '' : 'Click to assign/change person for this equipment on this job'}">${IC.user} ${esc(person ? person.name : 'Assign')}</span>`;
        return `<span class="chip chip-equipment" draggable="${!isGuestMode}" data-drag-type="equipment" data-drag-id="${esc(id)}" data-from-box="${esc(box.id)}">${IC.equip} ${esc(e.name)} ${personBadge}<button class="chip-remove" data-unassign="equipment" data-box="${esc(box.id)}" data-id="${esc(id)}">&times;</button></span>`;
      }).join('') + (hiddenEqCount > 0
        ? `<button type="button" class="equip-more-btn" data-toggle-equip-expand="${esc(box.id)}">+${hiddenEqCount} more</button>`
        : (showAllEq && box.equipment.length > 3 ? `<button type="button" class="equip-more-btn" data-toggle-equip-expand="${esc(box.id)}">Show less</button>` : ''));

      const reqCheck = checkRequiredEquipmentFulfillment(box);
      const reqPill = reqCheck.total > 0
        ? `<span class="mini-pill ${reqCheck.met === reqCheck.total ? 'ok' : 'warn'}">Req ${reqCheck.met}/${reqCheck.total}</span>`
        : '';

      const statusCell = isGuestMode
        ? `<span class="status-tag ${esc(box.status)}">${esc(box.status)}</span>`
        : `<select class="inline-status-select status-${esc(box.status)}" data-inline-status="${esc(box.id)}">
             <option value="open" ${box.status === 'open' ? 'selected' : ''}>Open</option>
             <option value="pending" ${box.status === 'pending' ? 'selected' : ''}>Pending</option>
             <option value="scheduled" ${box.status === 'scheduled' ? 'selected' : ''}>Scheduled</option>
             <option value="active" ${box.status === 'active' ? 'selected' : ''}>Active</option>
             <option value="hold" ${box.status === 'hold' ? 'selected' : ''}>On Hold</option>
             <option value="completed" ${box.status === 'completed' ? 'selected' : ''}>Completed</option>
           </select>`;

      // Calculate Gantt bar span within visible window
      let barHtml = '';
      const hasJob = Boolean(box.title || box.status !== 'open' || box.foremen.length || box.technicians.length || box.equipment.length);
      const sDate = parseISO(box.startDate);
      const eDate = parseISO(box.endDate) || sDate;

      if (hasJob && sDate && eDate) {
        const startOffset = diffDays(ganttStartDate, sDate);
        const endOffset = diffDays(ganttStartDate, eDate);
        const visStart = Math.max(0, startOffset);
        const visEnd = Math.min(GANTT_DAYS - 1, endOffset);

        if (visEnd >= visStart) {
          const leftPx = visStart * DAY_WIDTH + 2;
          const widthPx = (visEnd - visStart + 1) * DAY_WIDTH - 4;
          const label = box.title || box.jobCode || `Box #${box.boxNumber}`;
          const foremanNames = box.foremen.map((id) => getStaffById(id)?.name).filter(Boolean).join(', ');
          const tooltip = `Box #${box.boxNumber}: ${label}\n${box.startDate} → ${box.endDate}\nForeman: ${foremanNames || 'None'}\nTechs: ${box.technicians.length} | Equip: ${box.equipment.length}`;
          barHtml = `
            <div class="gantt-bar status-${esc(box.status)}"
                 style="left:${leftPx}px;width:${widthPx}px;"
                 data-gantt-bar="${esc(box.id)}"
                 title="${esc(tooltip)}">
              <span class="gantt-bar-label">#${box.boxNumber} ${esc(label)}</span>
            </div>
          `;
        }
      }

      const bgCells = days.map((d) => `
        <div class="gantt-cell-bg ${d.isWeekend ? 'is-weekend' : ''} ${d.isToday ? 'is-today' : ''}"
             data-gantt-day="${d.iso}"
             data-gantt-box="${esc(box.id)}"
             title="${isGuestMode ? d.iso : `Click to set Box #${box.boxNumber} start date to ${d.iso}`}"></div>
      `).join('');

      const activities = box.sow?.deliverables || [];
      const hasActivities = activities.length > 0;
      const isExpanded = hasActivities && expandedBoxIds.has(box.id);

      const activitySubRows = isExpanded ? activities.map((act) => {
        const aStart = parseISO(act.startDate);
        const aEnd = parseISO(act.endDate) || aStart;
        let actBar = '';
        if (aStart && aEnd) {
          const sOff = diffDays(ganttStartDate, aStart);
          const eOff = diffDays(ganttStartDate, aEnd);
          const vStart = Math.max(0, sOff);
          const vEnd = Math.min(GANTT_DAYS - 1, eOff);
          if (vEnd >= vStart) {
            const leftPx = vStart * DAY_WIDTH + 2;
            const widthPx = (vEnd - vStart + 1) * DAY_WIDTH - 4;
            actBar = `<div class="gantt-bar gantt-bar-activity" style="left:${leftPx}px;width:${widthPx}px;" data-open-sow="${esc(box.id)}" title="${esc(act.text)} (${act.startDate} → ${act.endDate})"><span class="gantt-bar-label">${esc(act.text)}</span></div>`;
          }
        }
        const dateRangeTxt = act.startDate
          ? (act.endDate && act.endDate !== act.startDate ? `${act.startDate.slice(5)} → ${act.endDate.slice(5)}` : act.startDate.slice(5))
          : 'TBD';
        return `
          <tr class="activity-subrow" data-box-id="${esc(box.id)}">
            <td class="col-box"></td>
            <td class="col-job" colspan="6">
              <div class="activity-indent">
                <span>↳ ${esc(act.text)}</span>
                <span class="activity-dates-pill">${esc(dateRangeTxt)}</span>
              </div>
            </td>
            <td class="gantt-timeline-td" colspan="${GANTT_DAYS}">
              <div class="gantt-track" style="width:${GANTT_DAYS * DAY_WIDTH}px;">
                ${days.map((d) => `<div class="gantt-cell-bg ${d.isWeekend ? 'is-weekend' : ''} ${d.isToday ? 'is-today' : ''}"></div>`).join('')}
                ${actBar}
              </div>
            </td>
          </tr>
        `;
      }).join('') : '';

      return `
        <tr data-box-id="${esc(box.id)}">
          <td class="col-box">
            <div class="box-cell-inner">
              ${hasActivities
                ? `<button type="button" class="expand-btn" data-toggle-expand="${esc(box.id)}" title="Expand/collapse ${activities.length} activities">${isExpanded ? '▾' : '▸'}</button>`
                : `<span class="box-drag-handle" draggable="${!isGuestMode}" data-drag-type="box" data-drag-id="${esc(box.id)}" title="Drag to reorder row">⋮⋮</span>`
              }
              <span class="box-num-badge">#${box.boxNumber}</span>
            </div>
          </td>
          <td class="col-job">
            ${box.title
              ? `<div class="job-cell-title" data-row-open="${esc(box.id)}" title="${esc(box.title)}">${esc(box.title)}</div>
                 <div class="job-cell-sub">${esc([box.jobCode, box.client, box.vendor].filter(Boolean).join(' • '))}</div>`
              : `<div class="job-cell-empty" data-row-open="${esc(box.id)}">${isGuestMode ? `${esc(box.jobCode || `Box #${box.boxNumber}`)} (Open)` : `+ Click to add job...`}</div>`
            }
          </td>
          <td class="col-status">${statusCell}</td>
          <td class="col-crew"><div class="chip-group">${foremenChips || `<span class="text-muted">—</span>`}</div></td>
          <td class="col-techs"><div class="chip-group">${techChips || `<span class="text-muted">—</span>`}</div></td>
          <td class="col-equip"><div class="chip-group">${equipChips || `<span class="text-muted">—</span>`}</div></td>
          <td class="col-sow">
            <div class="sow-cell-stack">
              <button class="btn btn-outline btn-xs" data-open-sow="${esc(box.id)}">${IC.sow} ${isGuestMode ? 'View' : 'SOW'}${hasActivities ? ` (${activities.length})` : ''}</button>
              ${reqPill}
            </div>
          </td>
          <td class="gantt-timeline-td" colspan="${GANTT_DAYS}">
            <div class="gantt-track" style="width:${GANTT_DAYS * DAY_WIDTH}px;">
              ${bgCells}
              ${barHtml}
            </div>
          </td>
        </tr>
        ${activitySubRows}
      `;
    }).join('');

    wrap.innerHTML = `
      <table class="sheet-table">
        <thead>
          <tr>
            <th class="col-box">Box</th>
            <th class="col-job">Job / Client</th>
            <th class="col-status">Status</th>
            <th class="col-crew">Foreman</th>
            <th class="col-techs">Technicians</th>
            <th class="col-equip">Equipment</th>
            <th class="col-sow">SOW / Req</th>
            ${dayHeaders}
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || `<tr><td colspan="${7 + GANTT_DAYS}" style="padding:24px;text-align:center;" class="text-muted">No boxes match your filter.</td></tr>`}
        </tbody>
      </table>
    `;
  }

  // ==========================================================
  // MONTH CALENDAR VIEW
  // ==========================================================
  function renderCalendar() {
    const wrap = $('#calendar-wrapper');
    const boxes = getFilteredBoxes().filter((b) => b.title || b.status !== 'open' || b.foremen.length || b.technicians.length || b.equipment.length);

    const year = calendarMonthDate.getFullYear();
    const month = calendarMonthDate.getMonth();
    $('#date-range-label').textContent = calendarMonthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1);
    const startDow = firstDay.getDay();
    const gridStart = addDays(firstDay, -startDow);
    const todayISO = toISO(new Date());

    const dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const headerHtml = dows.map((d) => `<div class="cal-dow">${d}</div>`).join('');

    const cellsHtml = [];
    for (let i = 0; i < 42; i++) {
      const cellDate = addDays(gridStart, i);
      const iso = toISO(cellDate);
      const isOther = cellDate.getMonth() !== month;
      const isToday = iso === todayISO;

      const dayBoxes = boxes.filter((b) => {
        const s = b.startDate || '';
        const e = b.endDate || s;
        return s && iso >= s && iso <= e;
      });

      const eventsHtml = dayBoxes.map((b) => {
        const label = `#${b.boxNumber} ${b.title || b.jobCode || 'Job'}`;
        const fCount = b.foremen.length;
        const tCount = b.technicians.length;
        const eCount = b.equipment.length;
        const tip = `${label}\nForemen: ${fCount} | Techs: ${tCount} | Equip: ${eCount}\n${b.client || ''}`;
        return `
          <div class="cal-event status-${esc(b.status)}"
               data-cal-box="${esc(b.id)}"
               data-box-id="${esc(b.id)}"
               title="${esc(tip)}">
            ${esc(label)}
          </div>
        `;
      }).join('');

      cellsHtml.push(`
        <div class="cal-cell ${isOther ? 'other-month' : ''} ${isToday ? 'is-today' : ''}">
          <div class="cal-date-num">${cellDate.getDate()}</div>
          ${eventsHtml}
        </div>
      `);
    }

    wrap.innerHTML = `<div class="cal-grid">${headerHtml}${cellsHtml.join('')}</div>`;
  }

  // Assignment Helpers
  function assignToBox(targetBoxId, type, resourceId, fromBoxId = null, keepPrevious = false, overrideStaffId = null) {
    if (isGuestMode) return;
    const targetBox = getBoxById(targetBoxId);
    if (!targetBox) return;
    if (!targetBox.equipmentAssignees) targetBox.equipmentAssignees = {};

    // Handle dropping an entire Equipment Group
    if (type === 'equipment-group') {
      const group = getGroupById(resourceId);
      if (!group || !group.equipmentIds?.length) {
        showToast('This equipment group has no items yet');
        return;
      }
      let added = 0;
      for (const eid of group.equipmentIds) {
        const eq = getEquipById(eid);
        if (!eq) continue;
        if (!keepPrevious) {
          for (const b of state.boxes) {
            if (b.id !== targetBoxId && b.status !== 'completed' && b.equipment.includes(eid)) {
              b.equipment = b.equipment.filter((id) => id !== eid);
              if (b.equipmentAssignees) delete b.equipmentAssignees[eid];
            }
          }
        }
        if (!targetBox.equipment.includes(eid)) {
          targetBox.equipment.push(eid);
          added++;
        }
        const sid = overrideStaffId || eq.assignedStaffId || '';
        if (sid) targetBox.equipmentAssignees[eid] = sid;
      }
      if (targetBox.status === 'open') targetBox.status = 'scheduled';
      showToast(`Assigned group "${group.name}" (${group.equipmentIds.length} items) to Box #${targetBox.boxNumber}`);
      renderAll();
      scheduleSave();
      return;
    }

    const field = type === 'foreman' ? 'foremen' : type === 'technician' ? 'technicians' : 'equipment';

    if (fromBoxId && fromBoxId !== targetBoxId) {
      const srcBox = getBoxById(fromBoxId);
      if (srcBox) {
        srcBox[field] = srcBox[field].filter((id) => id !== resourceId);
        if (field === 'equipment' && srcBox.equipmentAssignees) {
          delete srcBox.equipmentAssignees[resourceId];
        }
      }
    }

    let movedFrom = null;
    if (!keepPrevious && !fromBoxId && type === 'equipment') {
      for (const b of state.boxes) {
        if (b.id !== targetBoxId && b.status !== 'completed' && b.equipment.includes(resourceId)) {
          b.equipment = b.equipment.filter((id) => id !== resourceId);
          if (b.equipmentAssignees) delete b.equipmentAssignees[resourceId];
          movedFrom = b.boxNumber;
        }
      }
    }

    if (!targetBox[field].includes(resourceId)) {
      targetBox[field].push(resourceId);
    }

    // If equipment is assigned to a person (either override or default owner), record it on the box
    if (type === 'equipment') {
      const eq = getEquipById(resourceId);
      const sid = overrideStaffId || (eq && eq.assignedStaffId) || '';
      if (sid) targetBox.equipmentAssignees[resourceId] = sid;
    }

    // If a person has equipment assigned to them, bring their linked equipment onto this job box too
    let broughtEquipCount = 0;
    if ((type === 'foreman' || type === 'technician') && !fromBoxId) {
      const linked = getEquipForStaff(resourceId);
      for (const eq of linked) {
        if (!targetBox.equipment.includes(eq.id)) {
          targetBox.equipment.push(eq.id);
          broughtEquipCount++;
        }
        targetBox.equipmentAssignees[eq.id] = resourceId;
      }
    }

    if (targetBox.status === 'open') {
      targetBox.status = 'scheduled';
    }

    const resObj = type === 'equipment' ? getEquipById(resourceId) : getStaffById(resourceId);
    if (movedFrom) {
      showToast(`Moved ${resObj?.name || 'item'} from Box #${movedFrom} to Box #${targetBox.boxNumber}`);
    } else if (broughtEquipCount > 0) {
      showToast(`Assigned ${resObj?.name || 'person'} (+ ${broughtEquipCount} linked equip) to Box #${targetBox.boxNumber}`);
    } else if (fromBoxId && fromBoxId !== targetBoxId) {
      showToast(`Moved ${resObj?.name || 'item'} to Box #${targetBox.boxNumber}`);
    } else {
      showToast(`Assigned ${resObj?.name || 'item'} to Box #${targetBox.boxNumber}`);
    }

    renderAll();
    scheduleSave();
  }

  function unassignFromBox(boxId, type, resourceId) {
    if (isGuestMode) return;
    const box = getBoxById(boxId);
    if (!box) return;
    const field = type === 'foreman' ? 'foremen' : type === 'technician' ? 'technicians' : 'equipment';
    box[field] = box[field].filter((id) => id !== resourceId);
    if (field === 'equipment' && box.equipmentAssignees) {
      delete box.equipmentAssignees[resourceId];
    }
    renderAll();
    scheduleSave();
  }

  function reorderBoxes(sourceBoxId, targetBoxId) {
    if (isGuestMode || sourceBoxId === targetBoxId) return;
    const fromIdx = state.boxes.findIndex((b) => b.id === sourceBoxId);
    const toIdx = state.boxes.findIndex((b) => b.id === targetBoxId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = state.boxes.splice(fromIdx, 1);
    state.boxes.splice(toIdx, 0, moved);
    showToast(`Reordered Box #${moved.boxNumber}`);
    renderAll();
    scheduleSave();
  }

  // Edit Box Modal
  function openEditBoxModal(boxId) {
    if (isGuestMode) {
      openSowModal(boxId);
      return;
    }
    const box = getBoxById(boxId);
    if (!box) return;
    activeEditBoxId = boxId;

    $('#modal-box-title').textContent = `Edit Box #${box.boxNumber}`;
    $('#box-id').value = box.id;
    $('#box-number').value = box.boxNumber;
    $('#box-code').value = box.jobCode || '';
    $('#box-title').value = box.title || '';
    $('#box-client').value = box.client || '';
    $('#box-location').value = box.location || '';
    $('#box-status').value = box.status || 'open';
    $('#box-priority').value = box.priority || 'normal';
    $('#box-start').value = box.startDate || '';
    $('#box-end').value = box.endDate || '';

    populateQuickAssignSelects(box);
    $('#modal-box').classList.remove('hidden');
  }

  function populateQuickAssignSelects(box) {
    const fSel = $('#quick-add-foreman');
    const tSel = $('#quick-add-tech');
    const eSel = $('#quick-add-equip');

    fSel.innerHTML = `<option value="">+ Add foreman...</option>` +
      state.staff.filter((s) => s.role === 'foreman').map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    tSel.innerHTML = `<option value="">+ Add technician...</option>` +
      state.staff.filter((s) => s.role === 'technician').map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    const groupOpts = (state.equipmentGroups || []).length
      ? `<optgroup label="Equipment Groups (Kits)">` +
        state.equipmentGroups.map((g) => `<option value="group:${esc(g.id)}">[Group] ${esc(g.name)} (${(g.equipmentIds || []).length} items)</option>`).join('') +
        `</optgroup>`
      : '';
    const eqOpts = `<optgroup label="Individual Equipment">` +
      state.equipment.map((e) => `<option value="${esc(e.id)}">${esc(e.name)}${e.tag ? ` (${esc(e.tag)})` : ''}</option>`).join('') +
      `</optgroup>`;
    eSel.innerHTML = `<option value="">+ Add equipment / group...</option>${groupOpts}${eqOpts}`;

    const preview = $('#box-modal-assigned-preview');
    const chips = [
      ...box.foremen.map((id) => ({ type: 'foreman', id, icon: IC.foreman, label: getStaffById(id)?.name || id, cls: 'chip-foreman' })),
      ...box.technicians.map((id) => ({ type: 'technician', id, icon: IC.tech, label: getStaffById(id)?.name || id, cls: 'chip-technician' })),
      ...box.equipment.map((id) => ({ type: 'equipment', id, icon: IC.equip, label: getEquipById(id)?.name || id, cls: 'chip-equipment' })),
    ];
    preview.innerHTML = chips.length
      ? chips.map((c) => `<span class="chip ${c.cls}">${c.icon} ${esc(c.label)}<button type="button" class="chip-remove" data-modal-unassign="${c.type}" data-id="${esc(c.id)}">&times;</button></span>`).join('')
      : `<span class="text-muted">No crew or equipment assigned yet.</span>`;
  }

  // SOW Modal
  function openSowModal(boxId) {
    activeSowBoxId = boxId;
    renderSowModal(boxId);
    $('#modal-sow').classList.remove('hidden');
  }

  function renderSowModal(boxId) {
    const box = getBoxById(boxId);
    if (!box) return;
    if (!box.sow) {
      box.sow = { summary: '', deliverables: [], requiredEquipment: [], safetyNotes: '', updatedAt: null };
    }

    $('#sow-modal-heading').textContent = `SOW — Box #${box.boxNumber}${box.jobCode ? ` (${box.jobCode})` : ''}`;
    $('#sow-modal-sub').textContent = box.title || 'Untitled Job Box';

    const foremenNames = box.foremen.map((id) => getStaffById(id)?.name).filter(Boolean).join(', ') || 'None assigned';
    const techNames = box.technicians.map((id) => getStaffById(id)?.name).filter(Boolean).join(', ') || 'None assigned';
    const equipNames = box.equipment.map((id) => getEquipById(id)?.name).filter(Boolean).join(', ') || 'None assigned';

    $('#sow-meta-strip').innerHTML = `
      <div class="sow-meta-block"><strong>Client / Location</strong><span>${esc(box.client || '—')} ${box.location ? `• ${esc(box.location)}` : ''}</span></div>
      <div class="sow-meta-block"><strong>Schedule</strong><span>${esc(box.startDate || '—')} to ${esc(box.endDate || '—')}</span></div>
      <div class="sow-meta-block"><strong>Foreman</strong><span>${esc(foremenNames)}</span></div>
      <div class="sow-meta-block"><strong>Technicians</strong><span>${esc(techNames)}</span></div>
      <div class="sow-meta-block"><strong>Assigned Equipment</strong><span>${esc(equipNames)}</span></div>
    `;

    const summaryEl = $('#sow-summary');
    summaryEl.value = box.sow.summary || '';
    summaryEl.readOnly = isGuestMode;

    const safetyEl = $('#sow-safety');
    safetyEl.value = box.sow.safetyNotes || '';
    safetyEl.readOnly = isGuestMode;

    $('#equipment-suggestions').innerHTML = state.equipment.map((e) => `<option value="${esc(e.name)}"></option>`).join('');

    const tasks = box.sow.deliverables || [];
    const doneCount = tasks.filter((t) => t.done).length;
    $('#sow-task-progress').textContent = `${doneCount}/${tasks.length} done`;

    $('#sow-deliverables-list').innerHTML = tasks.length
      ? tasks.map((t, idx) => `
          <div class="sow-task-row ${t.done ? 'done' : ''}">
            <label>
              <input type="checkbox" data-sow-toggle-task="${idx}" ${t.done ? 'checked' : ''} ${isGuestMode ? 'disabled' : ''} />
              <span>${esc(t.text)}</span>
              ${t.startDate ? `<span class="activity-dates-pill">${esc(t.startDate)}${t.endDate && t.endDate !== t.startDate ? ` → ${esc(t.endDate)}` : ''}</span>` : ''}
            </label>
            <button type="button" class="btn btn-danger-outline btn-xs admin-only" data-sow-del-task="${idx}">&times;</button>
          </div>
        `).join('')
      : `<div class="text-muted">No activities listed yet.</div>`;

    const reqCheck = checkRequiredEquipmentFulfillment(box);
    $('#sow-equip-status').textContent = reqCheck.total
      ? `${reqCheck.met}/${reqCheck.total} requirements fulfilled`
      : 'No required equipment listed';

    const { equipMap } = getResourceAssignments();
    $('#sow-req-equip-list').innerHTML = reqCheck.details.length
      ? reqCheck.details.map((d, idx) => {
          let matchBtn = '';
          if (!d.isMet && !isGuestMode) {
            const needle = (d.req.name || '').toLowerCase();
            const availMatch = state.equipment.find((e) =>
              !box.equipment.includes(e.id) &&
              !equipMap.has(e.id) &&
              (e.name.toLowerCase().includes(needle) || needle.includes(e.name.toLowerCase()))
            );
            if (availMatch) {
              matchBtn = `<button type="button" class="btn btn-primary btn-xs" data-sow-assign-equip="${esc(availMatch.id)}">+ Assign ${esc(availMatch.tag || availMatch.name)}</button>`;
            }
          }
          return `
            <div class="req-equip-row">
              <div class="req-equip-info">
                <strong>${esc(d.req.name)} <span class="badge-muted">(Qty: ${d.qtyNeeded})</span></strong>
                ${d.req.notes ? `<span class="text-muted">${esc(d.req.notes)}</span>` : ''}
              </div>
              <div class="req-equip-actions">
                <span class="mini-pill ${d.isMet ? 'ok' : 'warn'}">${d.isMet ? '✓ Assigned' : `Assigned ${d.matchedCount}/${d.qtyNeeded}`}</span>
                ${matchBtn}
                <button type="button" class="btn btn-danger-outline btn-xs admin-only" data-sow-del-req="${idx}">&times;</button>
              </div>
            </div>
          `;
        }).join('')
      : `<div class="text-muted">No required equipment added yet.</div>`;

    $('#sow-updated-at').textContent = box.sow.updatedAt
      ? `Last saved: ${new Date(box.sow.updatedAt).toLocaleString()}`
      : '';
  }

  function printActiveSow() {
    const box = getBoxById(activeSowBoxId);
    if (!box) return;
    const foremen = box.foremen.map((id) => getStaffById(id)?.name).filter(Boolean).join(', ') || 'Unassigned';
    const techs = box.technicians.map((id) => getStaffById(id)?.name).filter(Boolean).join(', ') || 'Unassigned';
    const equip = box.equipment.map((id) => getEquipById(id)?.name).filter(Boolean).join(', ') || 'None';
    const tasks = box.sow?.deliverables || [];
    const reqs = box.sow?.requiredEquipment || [];

    $('#print-sow-container').innerHTML = `
      <div class="print-sow">
        <h1>SCOPE OF WORK — Box #${box.boxNumber} ${box.jobCode ? `(${esc(box.jobCode)})` : ''}</h1>
        <div><strong>${esc(box.title || 'Untitled Job')}</strong> — ${esc(state.settings?.companyName || 'BoxSched')}</div>
        <div class="print-meta">
          <div><strong>Client:</strong> ${esc(box.client || '—')}</div>
          <div><strong>Location:</strong> ${esc(box.location || '—')}</div>
          <div><strong>Dates:</strong> ${esc(box.startDate || '—')} to ${esc(box.endDate || '—')}</div>
          <div><strong>Status / Priority:</strong> ${esc(box.status)} / ${esc(box.priority)}</div>
          <div><strong>Foreman:</strong> ${esc(foremen)}</div>
          <div><strong>Technicians:</strong> ${esc(techs)}</div>
          <div style="grid-column:1/-1;"><strong>Assigned Equipment:</strong> ${esc(equip)}</div>
        </div>
        <h3>Scope Summary</h3>
        <p style="white-space:pre-wrap;font-size:12px;">${esc($('#sow-summary').value || 'No scope description provided.')}</p>
        <h3>Work Tasks & Deliverables</h3>
        ${tasks.length ? `<ul>${tasks.map((t) => `<li>[${t.done ? 'X' : ' '}] ${esc(t.text)}</li>`).join('')}</ul>` : '<p style="font-size:12px;">None listed.</p>'}
        <h3>Equipment Required</h3>
        ${reqs.length ? `<table><thead><tr><th>Equipment</th><th>Qty</th><th>Notes</th></tr></thead><tbody>${reqs.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.qty || 1)}</td><td>${esc(r.notes || '')}</td></tr>`).join('')}</tbody></table>` : '<p style="font-size:12px;">None listed.</p>'}
        <h3>Safety, Permits & Special Notes</h3>
        <p style="white-space:pre-wrap;font-size:12px;">${esc($('#sow-safety').value || 'Standard site PPE and safety protocols apply.')}</p>
      </div>
    `;
    window.print();
  }

  // Manage Staff & Equipment Modal
  function openResourcesModal(initialTab = 'staff') {
    if (isGuestMode) return;
    $$('.res-tab').forEach((b) => b.classList.toggle('active', b.dataset.restab === initialTab));
    $('#res-panel-staff').classList.toggle('hidden', initialTab !== 'staff');
    $('#res-panel-equipment').classList.toggle('hidden', initialTab !== 'equipment');
    $('#res-panel-groups').classList.toggle('hidden', initialTab !== 'groups');
    renderResourcesManager();
    $('#modal-resources').classList.remove('hidden');
  }

  function renderResourcesManager() {
    const staffOptionsHtml = `<option value="">Unassigned</option>` +
      state.staff.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${s.role === 'foreman' ? 'Foreman' : 'Tech'})</option>`).join('');

    $('#new-equip-staff').innerHTML = `<option value="">Assigned Person (optional)</option>` +
      state.staff.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');

    const prevGroupVal = $('#new-equip-group').value;
    $('#new-equip-group').innerHTML = `<option value="">Add to Group (optional)</option>` +
      (state.equipmentGroups || []).map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
    if (prevGroupVal) $('#new-equip-group').value = prevGroupVal;

    $('#manage-staff-list').innerHTML = state.staff.length
      ? state.staff.map((s) => {
          const eqCount = getEquipForStaff(s.id).length;
          return `
            <div class="manage-row">
              <div>
                <strong>${esc(s.name)}</strong>
                <span class="mini-pill">${esc(s.role)}</span>
                ${eqCount ? `<span class="mini-pill ok">${IC.equip} ${eqCount} equip</span>` : ''}
                <span class="text-muted">${esc([s.skills, s.phone].filter(Boolean).join(' • '))}</span>
              </div>
              <button class="btn btn-danger-outline btn-xs" data-delete-staff="${esc(s.id)}">Remove</button>
            </div>
          `;
        }).join('')
      : `<div class="text-muted">No staff added yet.</div>`;

    const eqFilter = ($('#manage-equip-search')?.value || '').trim().toLowerCase();
    const filteredEquip = state.equipment.filter((e) => {
      if (!eqFilter) return true;
      return `${e.name} ${e.tag || ''} ${e.category || ''}`.toLowerCase().includes(eqFilter);
    });

    $('#manage-equip-list').innerHTML = filteredEquip.length
      ? filteredEquip.map((e) => {
          const memberGroups = (state.equipmentGroups || []).filter((g) => (g.equipmentIds || []).includes(e.id));
          const groupBadges = memberGroups.map((g) => `<span class="mini-pill" style="background:#eef2ff;color:#4338ca;">${IC.folder} ${esc(g.name)}</span>`).join(' ');
          return `
            <div class="manage-row">
              <div>
                <strong>${esc(e.name)}</strong>
                ${e.tag ? `<span class="mini-pill">${esc(e.tag)}</span>` : ''}
                ${groupBadges}
                <span class="text-muted">${esc(e.category || '')}</span>
              </div>
              <div class="manage-row-actions">
                <select class="inline-person-select" data-equip-owner="${esc(e.id)}" title="Assign this equipment to a person">
                  ${staffOptionsHtml.replace(`value="${esc(e.assignedStaffId || '')}"`, `value="${esc(e.assignedStaffId || '')}" selected`)}
                </select>
                <button type="button" class="btn btn-outline btn-xs" data-edit-equip="${esc(e.id)}">Edit</button>
                <button class="btn btn-danger-outline btn-xs" data-delete-equip="${esc(e.id)}">Remove</button>
              </div>
            </div>
          `;
        }).join('')
      : `<div class="text-muted">${state.equipment.length ? 'No matching equipment.' : 'No equipment added yet.'}</div>`;

    renderGroupEquipCheckboxes();

    const groups = state.equipmentGroups || [];
    $('#manage-groups-list').innerHTML = groups.length
      ? groups.map((g) => {
          const validCount = (g.equipmentIds || []).filter((id) => getEquipById(id)).length;
          const previewNames = (g.equipmentIds || []).slice(0, 6).map((id) => getEquipById(id)?.name).filter(Boolean).join(', ');
          const extraTxt = validCount > 6 ? ` +${validCount - 6} more` : '';
          return `
            <div class="manage-row">
              <div>
                <strong>${IC.folder} ${esc(g.name)}</strong>
                <span class="mini-pill">${validCount} items</span>
                <div class="text-muted">${esc(previewNames || 'No items')}${extraTxt} ${g.notes ? `• ${esc(g.notes)}` : ''}</div>
              </div>
              <div class="manage-row-actions">
                <select class="inline-person-select" data-group-assign-person="${esc(g.id)}" title="Assign all items in this group to a person">
                  <option value="">Assign group to person...</option>
                  ${state.staff.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}
                </select>
                <button type="button" class="btn btn-outline btn-xs" data-edit-group="${esc(g.id)}">Edit</button>
                <button type="button" class="btn btn-danger-outline btn-xs" data-delete-group="${esc(g.id)}">Remove</button>
              </div>
            </div>
          `;
        }).join('')
      : `<div class="text-muted">No equipment groups created yet.</div>`;
  }

  function renderGroupEquipCheckboxes(preCheckedIds = null) {
    const q = ($('#group-equip-search')?.value || '').trim().toLowerCase();
    const currentlyChecked = preCheckedIds
      ? new Set(preCheckedIds)
      : new Set(Array.from(document.querySelectorAll('input[name="group-eq"]:checked')).map((el) => el.value));

    const filtered = state.equipment.filter((e) => {
      if (!q) return true;
      return `${e.name} ${e.tag || ''} ${e.category || ''}`.toLowerCase().includes(q);
    });

    $('#group-equip-checkboxes').innerHTML = filtered.length
      ? filtered.map((e) => `
          <label class="group-check-pill">
            <input type="checkbox" name="group-eq" value="${esc(e.id)}" ${currentlyChecked.has(e.id) ? 'checked' : ''} />
            <span>${esc(e.name)}${e.tag ? ` (${esc(e.tag)})` : ''}</span>
          </label>
        `).join('')
      : `<span class="text-muted">${state.equipment.length ? 'No matching equipment.' : 'Add equipment in Equipment Inventory first.'}</span>`;
  }

  // Foreman / Tech Job Equipment Request Modal (available to all users)
  let pendingJobRequestItems = [];

  function openJobRequestModal(preselectedBoxId = '') {
    if (!state) return;
    pendingJobRequestItems = [];
    const staffSel = $('#req-staff-select');
    const prevStaff = staffSel.value || sessionStorage.getItem('boxsched_checkin_staff') || '';
    staffSel.innerHTML = state.staff.length
      ? state.staff.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${s.role === 'foreman' ? 'Foreman' : 'Tech'})</option>`).join('')
      : `<option value="">No crew members in system yet</option>`;
    if (prevStaff && state.staff.some((s) => s.id === prevStaff)) staffSel.value = prevStaff;

    const boxSel = $('#req-box-select');
    const activeBoxes = state.boxes.filter((b) => b.title || b.status !== 'open');
    const listToShow = activeBoxes.length ? activeBoxes : state.boxes;
    boxSel.innerHTML = listToShow.map((b) => {
      const label = b.title ? `#${b.boxNumber} ${b.jobCode} — ${b.title}` : `#${b.boxNumber} ${b.jobCode || ''} (Open)`;
      return `<option value="${esc(b.id)}">${esc(label)}</option>`;
    }).join('');
    if (preselectedBoxId) boxSel.value = preselectedBoxId;

    // Suggestions from groups + equipment categories + equipment names
    const suggestions = new Set();
    (state.equipmentGroups || []).forEach((g) => suggestions.add(g.name));
    state.equipment.forEach((e) => {
      if (e.category) suggestions.add(e.category);
      suggestions.add(e.name);
    });
    $('#req-equip-suggestions').innerHTML = Array.from(suggestions).map((n) => `<option value="${esc(n)}"></option>`).join('');

    // Quick-add pills for each equipment group
    $('#req-quick-groups').innerHTML = (state.equipmentGroups || []).map((g) => `
      <button type="button" class="btn btn-outline btn-xs" data-req-quick-group="${esc(g.name)}">+ ${esc(g.name)}</button>
    `).join('');

    $('#req-item-name').value = '';
    $('#req-item-qty').value = '1';
    $('#req-item-notes').value = '';
    $('#req-notes').value = '';
    renderJobRequestItems();
    $('#modal-job-request').classList.remove('hidden');
  }

  function renderJobRequestItems() {
    $('#req-items-count').textContent = `${pendingJobRequestItems.length} item${pendingJobRequestItems.length === 1 ? '' : 's'}`;
    $('#req-items-list').innerHTML = pendingJobRequestItems.length
      ? pendingJobRequestItems.map((it, idx) => `
          <div class="sow-task-row">
            <div>
              <strong>${esc(it.name)}</strong>
              <span class="mini-pill">Qty: ${it.qty}</span>
              ${it.notes ? `<span class="text-muted">${esc(it.notes)}</span>` : ''}
            </div>
            <button type="button" class="btn btn-danger-outline btn-xs" data-req-remove-item="${idx}">&times;</button>
          </div>
        `).join('')
      : `<div class="text-muted">No items added yet. Pick a quick group above or type an item and click + Add Item.</div>`;
  }

  // Admin Updates & Crew Requests Inbox
  async function openAdminUpdatesModal() {
    if (isGuestMode || !jvToken) return;
    try {
      const res = await fetch('/api/admin/updates', {
        headers: { 'X-Admin-Token': jvToken },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      renderAdminUpdatesList(data.updates || [], data.unreadCount || 0);
      $('#modal-admin-updates').classList.remove('hidden');
    } catch {
      showToast('Failed to load updates');
    }
  }

  function renderAdminUpdatesList(updates, unreadCount) {
    updateAdminUnreadBadge(unreadCount);
    if (state?.auth) state.auth.unreadUpdates = unreadCount;
    $('#admin-updates-summary').textContent = `${unreadCount} unread of ${updates.length} total updates`;

    $('#admin-updates-list').innerHTML = updates.length
      ? updates.map((u) => {
          const timeStr = u.createdAt ? new Date(u.createdAt).toLocaleString() : '';
          const typeLabel = u.type === 'job_request' ? 'Job Request' : 'Equipment Check-In';
          const itemsHtml = Array.isArray(u.items) && u.items.length
            ? `<div class="update-card-items">${u.items.map((it) => `<span class="mini-pill">${esc(it.name)} (x${it.qty || 1})${it.notes ? ` — ${esc(it.notes)}` : ''}</span>`).join('')}</div>`
            : '';
          return `
            <div class="update-card ${u.isRead ? '' : 'is-unread'}">
              <div class="update-card-top">
                <div>
                  <span class="mini-pill ${u.isRead ? '' : 'warn'}">${u.isRead ? 'Reviewed' : 'NEW'}</span>
                  <span class="mini-pill">${typeLabel}</span>
                  <strong>${esc(u.summary)}</strong>
                </div>
                <span class="text-muted" style="font-size:11px;">${esc(timeStr)}</span>
              </div>
              ${itemsHtml}
              ${u.notes ? `<div class="text-muted">Note: ${esc(u.notes)}</div>` : ''}
              <div style="display:flex;gap:6px;margin-top:2px;">
                ${u.boxId ? `<button type="button" class="btn btn-outline btn-xs" data-open-sow-from-update="${esc(u.boxId)}">Open Job SOW</button>` : ''}
                ${!u.isRead ? `<button type="button" class="btn btn-secondary btn-xs" data-mark-update-read="${esc(u.id)}">Mark Read</button>` : ''}
              </div>
            </div>
          `;
        }).join('')
      : `<div class="text-muted" style="padding:16px;text-align:center;">No crew updates or equipment requests yet.</div>`;
  }

  // User Equipment Check-In Modal (available to all users, including Read-Only viewers)
  let checkinPendingRelease = new Set();

  function openUserCheckinModal() {
    if (!state) return;
    checkinPendingRelease.clear();
    const sel = $('#checkin-staff-select');
    const prev = sel.value || sessionStorage.getItem('boxsched_checkin_staff') || '';
    sel.innerHTML = state.staff.length
      ? state.staff.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${s.role === 'foreman' ? 'Foreman' : 'Tech'})</option>`).join('')
      : `<option value="">No crew members in system yet</option>`;
    if (prev && state.staff.some((s) => s.id === prev)) sel.value = prev;

    $('#checkin-new-group').innerHTML = `<option value="">Group (optional)</option>` +
      (state.equipmentGroups || []).map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
    $('#checkin-equip-search').value = '';
    $('#checkin-new-name').value = '';
    $('#checkin-new-cat').value = '';
    $('#checkin-new-tag').value = '';

    renderUserCheckinLists();
    $('#modal-user-checkin').classList.remove('hidden');
  }

  function renderUserCheckinLists() {
    const staffId = $('#checkin-staff-select').value;
    if (staffId) sessionStorage.setItem('boxsched_checkin_staff', staffId);
    const q = ($('#checkin-equip-search').value || '').trim().toLowerCase();

    const currentItems = state.equipment.filter((e) => e.assignedStaffId === staffId && !checkinPendingRelease.has(e.id));
    $('#checkin-current-count').textContent = `${currentItems.length} item${currentItems.length === 1 ? '' : 's'}`;
    $('#checkin-current-list').innerHTML = currentItems.length
      ? currentItems.map((e) => `
          <span class="chip chip-equipment">
            ${IC.equip} ${esc(e.name)}
            <button type="button" class="chip-remove" data-checkin-release="${esc(e.id)}" title="Return / release this item">&times;</button>
          </span>
        `).join('')
      : `<span class="text-muted">No equipment currently checked out to this person.</span>`;

    const availableOrOther = state.equipment.filter((e) => {
      if (e.assignedStaffId === staffId && !checkinPendingRelease.has(e.id)) return false;
      if (!q) return true;
      const ownerName = e.assignedStaffId ? (getStaffById(e.assignedStaffId)?.name || '') : '';
      return `${e.name} ${e.tag || ''} ${e.category || ''} ${ownerName}`.toLowerCase().includes(q);
    });

    $('#checkin-equip-picker').innerHTML = availableOrOther.length
      ? availableOrOther.map((e) => {
          const owner = e.assignedStaffId ? getStaffById(e.assignedStaffId) : null;
          return `
            <label class="checkin-item-row">
              <div class="checkin-item-left">
                <input type="checkbox" name="checkin-claim" value="${esc(e.id)}" />
                <span class="checkin-item-name" title="${esc(e.name)}">${esc(e.name)}</span>
              </div>
              ${owner ? `<span class="owner-inline-pill">${IC.user} ${esc(owner.name)}</span>` : `<span class="assign-badge free">Free</span>`}
            </label>
          `;
        }).join('')
      : `<span class="text-muted">No matching equipment items.</span>`;
  }

  function openShareModal() {
    const base = `${window.location.origin}${window.location.pathname}`;
    $('#guest-url-input').value = base;
    const lanUrls = state.serverInfo?.networkUrls || [];
    $('#lan-urls-container').innerHTML = lanUrls.length
      ? `<strong>Office / Local Network Link (opens Read-Only):</strong><br/><code>${esc(lanUrls[0])}</code>`
      : '';
    $('#setting-company-name').value = state.settings?.companyName || 'Tracking Operations Scheduler';
    $('#modal-share').classList.remove('hidden');
  }

  // Event Binding
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const closeId = e.target.dataset?.close;
      if (closeId) $(`#${closeId}`).classList.add('hidden');

      const expandId = e.target.closest('[data-toggle-expand]')?.dataset.toggleExpand;
      if (expandId) {
        if (expandedBoxIds.has(expandId)) expandedBoxIds.delete(expandId);
        else expandedBoxIds.add(expandId);
        renderScheduleView();
        return;
      }

      const eqExpandId = e.target.closest('[data-toggle-equip-expand]')?.dataset.toggleEquipExpand;
      if (eqExpandId) {
        if (expandedEquipBoxIds.has(eqExpandId)) expandedEquipBoxIds.delete(eqExpandId);
        else expandedEquipBoxIds.add(eqExpandId);
        renderScheduleView();
        return;
      }

      const selFolderAll = e.target.closest('[data-select-folder-all]')?.dataset.selectFolderAll;
      if (selFolderAll && !isGuestMode) {
        e.stopPropagation();
        const grp = getGroupById(selFolderAll);
        const freeOnly = $('#dock-available-only').checked;
        const { equipMap } = getResourceAssignments();
        if (grp) {
          for (const eid of grp.equipmentIds || []) {
            if (!getEquipById(eid)) continue;
            if (freeOnly && (equipMap.get(eid) || []).length > 0) continue;
            selectedEquipIds.add(eid);
          }
          renderDock();
        }
        return;
      }

      const quickGrp = e.target.closest('[data-req-quick-group]')?.dataset.reqQuickGroup;
      if (quickGrp) {
        $('#req-item-name').value = quickGrp;
        $('#req-item-qty').focus();
        $('#req-item-qty').select();
        return;
      }

      const remReqIdx = e.target.closest('[data-req-remove-item]')?.dataset.reqRemoveItem;
      if (remReqIdx !== undefined) {
        pendingJobRequestItems.splice(Number(remReqIdx), 1);
        renderJobRequestItems();
        return;
      }

      const openSowUpd = e.target.closest('[data-open-sow-from-update]')?.dataset.openSowFromUpdate;
      if (openSowUpd) {
        $('#modal-admin-updates').classList.add('hidden');
        openSowModal(openSowUpd);
        return;
      }

      const markReadId = e.target.closest('[data-mark-update-read]')?.dataset.markUpdateRead;
      if (markReadId && jvToken) {
        fetch('/api/admin/updates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Admin-Token': jvToken },
          body: JSON.stringify({ ids: [markReadId] }),
        })
          .then((r) => r.json())
          .then((d) => renderAdminUpdatesList(d.updates || [], d.unreadCount || 0));
        return;
      }

      const releaseId = e.target.closest('[data-checkin-release]')?.dataset.checkinRelease;
      if (releaseId) {
        checkinPendingRelease.add(releaseId);
        renderUserCheckinLists();
        return;
      }

      const dockDelFolder = e.target.closest('[data-dock-delete-folder]')?.dataset.dockDeleteFolder;
      if (dockDelFolder && !isGuestMode) {
        e.stopPropagation();
        const grp = getGroupById(dockDelFolder);
        if (!grp) return;
        if (!confirm(`Delete folder "${grp.name}"? (Equipment inside will remain in your inventory as ungrouped.)`)) return;
        state.equipmentGroups = (state.equipmentGroups || []).filter((g) => g.id !== dockDelFolder);
        openEquipFolderIds.delete(dockDelFolder);
        renderAll();
        scheduleSave();
        showToast(`Deleted folder "${grp.name}"`);
        return;
      }

      const toggleFolderId = e.target.closest('[data-toggle-folder]')?.dataset.toggleFolder;
      if (toggleFolderId) {
        if (openEquipFolderIds.has(toggleFolderId)) openEquipFolderIds.delete(toggleFolderId);
        else openEquipFolderIds.add(toggleFolderId);
        renderDock();
        return;
      }

      if (e.target.closest('[data-open-groups-manager]')) {
        openResourcesModal('groups');
        return;
      }

      const editEqId = e.target.closest('[data-edit-equip]')?.dataset.editEquip;
      if (editEqId) {
        const eq = getEquipById(editEqId);
        if (eq) {
          $('#edit-equip-id').value = eq.id;
          $('#new-equip-name').value = eq.name;
          $('#new-equip-category').value = eq.category || '';
          $('#new-equip-tag').value = eq.tag || '';
          $('#new-equip-staff').value = eq.assignedStaffId || '';
          $('#new-equip-group').classList.add('hidden');
          $('#btn-save-equip').textContent = 'Save Equipment';
          $('#btn-cancel-edit-equip').classList.remove('hidden');

          const groups = state.equipmentGroups || [];
          const wrap = $('#edit-equip-groups-wrap');
          if (groups.length > 0) {
            wrap.classList.remove('hidden');
            $('#edit-equip-groups-checks').innerHTML = groups.map((g) => {
              const checked = (g.equipmentIds || []).includes(eq.id);
              return `
                <label class="group-check-pill">
                  <input type="checkbox" name="edit-eq-grp" value="${esc(g.id)}" ${checked ? 'checked' : ''} />
                  <span>${IC.folder} ${esc(g.name)}</span>
                </label>
              `;
            }).join('');
          } else {
            wrap.classList.add('hidden');
          }
          $('#new-equip-name').focus();
        }
        return;
      }

      const editGrpId = e.target.closest('[data-edit-group]')?.dataset.editGroup;
      if (editGrpId) {
        const g = getGroupById(editGrpId);
        if (g) {
          $('#edit-group-id').value = g.id;
          $('#new-group-name').value = g.name;
          $('#new-group-notes').value = g.notes || '';
          $('#btn-save-group').textContent = 'Save Group';
          $('#btn-cancel-edit-group').classList.remove('hidden');
          $('#group-equip-search').value = '';
          renderGroupEquipCheckboxes(g.equipmentIds || []);
        }
        return;
      }

      // Multi-select equipment checkbox (supports Shift+Click range selection)
      const eqCb = e.target.closest('[data-select-eq]');
      if (eqCb && !isGuestMode) {
        const eqId = eqCb.dataset.selectEq;
        if (e.shiftKey && lastClickedEquipId && visibleDockEquipIds.includes(lastClickedEquipId)) {
          const i1 = visibleDockEquipIds.indexOf(lastClickedEquipId);
          const i2 = visibleDockEquipIds.indexOf(eqId);
          const [lo, hi] = i1 < i2 ? [i1, i2] : [i2, i1];
          for (let i = lo; i <= hi; i++) {
            if (eqCb.checked) selectedEquipIds.add(visibleDockEquipIds[i]);
            else selectedEquipIds.delete(visibleDockEquipIds[i]);
          }
        } else {
          if (eqCb.checked) selectedEquipIds.add(eqId);
          else selectedEquipIds.delete(eqId);
        }
        lastClickedEquipId = eqId;
        renderDock();
        return;
      }

      // Private JV Tracker actions
      const jvSheetBtn = e.target.closest('[data-jv-sheet]')?.dataset.jvSheet;
      if (jvSheetBtn) {
        activeJvSheet = jvSheetBtn;
        jvSortCol = '';
        renderJvTracker();
        return;
      }

      const jvSortBtn = e.target.closest('[data-jv-sort]')?.dataset.jvSort;
      if (jvSortBtn) {
        if (jvSortCol === jvSortBtn) jvSortDir *= -1;
        else { jvSortCol = jvSortBtn; jvSortDir = 1; }
        renderJvTracker();
        return;
      }

      const jvArchiveId = e.target.closest('[data-jv-archive]')?.dataset.jvArchive;
      if (jvArchiveId && jvData && !isGuestMode) {
        const row = jvData.awarded.find((r) => r.id === jvArchiveId);
        if (row) {
          row.status = 'Paid & Complete';
          row.archived = true;
          if (!row.paidDate) row.paidDate = new Date().toLocaleDateString('en-US');
          renderJvTracker();
          scheduleJvSave();
          showToast(`Archived "${row.jobDescription || row.client || 'Job'}" as Paid & Complete`);
        }
        return;
      }

      const jvUnarchiveId = e.target.closest('[data-jv-unarchive]')?.dataset.jvUnarchive;
      if (jvUnarchiveId && jvData && !isGuestMode) {
        const row = jvData.awarded.find((r) => r.id === jvUnarchiveId);
        if (row) {
          row.archived = false;
          renderJvTracker();
          scheduleJvSave();
          showToast(`Restored "${row.jobDescription || row.client || 'Job'}" to Active Awarded`);
        }
        return;
      }

      if (e.target.closest('#btn-jv-archive-paid') && jvData && !isGuestMode) {
        const toArch = jvData.awarded.filter((r) => !r.archived && r.status === 'Paid & Complete');
        if (toArch.length === 0) return;
        if (!confirm(`Archive all ${toArch.length} Paid & Complete job(s)?`)) return;
        const todayStr = new Date().toLocaleDateString('en-US');
        toArch.forEach((r) => {
          r.archived = true;
          if (!r.paidDate) r.paidDate = todayStr;
        });
        renderJvTracker();
        scheduleJvSave();
        showToast(`Archived ${toArch.length} Paid & Complete job(s)`);
        return;
      }

      const jvDupId = e.target.closest('[data-jv-dup]')?.dataset.jvDup;
      if (jvDupId && jvData && !isGuestMode) {
        const src = jvData.awarded.find((r) => r.id === jvDupId);
        if (src) {
          const idx = jvData.awarded.indexOf(src);
          const copy = { ...src, id: `jva-${Date.now()}`, dateAdded: new Date().toLocaleDateString('en-US'), archived: false };
          jvData.awarded.splice(idx + 1, 0, copy);
          renderJvTracker();
          scheduleJvSave();
          showToast('Duplicated row');
        }
        return;
      }

      if (e.target.closest('#btn-jv-add-row') && jvData && !isGuestMode) {
        const todayStr = new Date().toLocaleDateString('en-US');
        if (activeJvSheet === 'awarded') {
          jvData.awarded.unshift({
            id: `jva-${Date.now()}`, dateAdded: todayStr, client: '', location: '', jobDescription: '',
            maxxJobNo: 'Pending', startDate: '', agmsRequired: 0, daysRequired: 0, sellPerDay: 105,
            status: 'Pending', prsInvoiceNo: '', sentForApproval: '', notes: '',
          });
        } else {
          jvData.estimated.unshift({
            id: `jve-${Date.now()}`, dateAdded: todayStr, client: '', location: '', jobDescription: '',
            potentialStart: '', agmsRequired: 0, daysRequired: 0, sellPerDay: 105, awarded: '',
          });
        }
        renderJvTracker();
        scheduleJvSave();
        return;
      }

      if (e.target.closest('#btn-jv-export-csv')) {
        exportJvCsv();
        return;
      }

      if (e.target.closest('#btn-jv-manage-users')) {
        openJvUsersModal();
        return;
      }

      if (e.target.closest('#btn-jv-logout')) {
        signOutAdmin('Signed out of Admin mode');
        return;
      }

      const jvDelUser = e.target.closest('[data-jv-del-user]')?.dataset.jvDelUser;
      if (jvDelUser && jvToken) {
        if (!confirm(`Delete JV admin account "${jvDelUser}"?`)) return;
        fetch('/api/jv/users', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json', 'X-JV-Token': jvToken },
          body: JSON.stringify({ username: jvDelUser }),
        })
          .then((r) => r.json())
          .then((res) => {
            if (res.error) return showToast(res.error);
            renderJvUsersList(res.users || [], jvUsername);
            showToast(`Removed user "${jvDelUser}"`);
          });
        return;
      }

      const jvDelId = e.target.closest('[data-jv-del]')?.dataset.jvDel;
      if (jvDelId && jvData && !isGuestMode) {
        if (!confirm('Delete this row from the JV Tracker?')) return;
        if (activeJvSheet === 'awarded' || activeJvSheet === 'archived') {
          jvData.awarded = jvData.awarded.filter((r) => r.id !== jvDelId);
        } else {
          jvData.estimated = jvData.estimated.filter((r) => r.id !== jvDelId);
        }
        renderJvTracker();
        scheduleJvSave();
        return;
      }

      const jvPromoteId = e.target.closest('[data-jv-promote]')?.dataset.jvPromote;
      if (jvPromoteId && jvData && !isGuestMode) {
        const est = jvData.estimated.find((r) => r.id === jvPromoteId);
        if (est) {
          est.awarded = 'YES';
          jvData.awarded.unshift({
            id: `jva-${Date.now()}`,
            dateAdded: new Date().toLocaleDateString('en-US'),
            client: est.client,
            location: est.location,
            jobDescription: est.jobDescription,
            maxxJobNo: 'Pending',
            startDate: est.potentialStart || '',
            agmsRequired: est.agmsRequired,
            daysRequired: est.daysRequired,
            sellPerDay: est.sellPerDay,
            status: 'Pending',
            prsInvoiceNo: '',
            sentForApproval: '',
            notes: 'Promoted from Estimated',
          });
          activeJvSheet = 'awarded';
          renderJvTracker();
          scheduleJvSave();
          showToast(`Promoted "${est.jobDescription || est.client}" to JV Awarded Projects!`);
        }
        return;
      }

      const sowBoxId = e.target.closest('[data-open-sow]')?.dataset.openSow;
      if (sowBoxId) return openSowModal(sowBoxId);

      const rowOpen = e.target.closest('[data-row-open]')?.dataset.rowOpen;
      if (rowOpen) return openEditBoxModal(rowOpen);

      const ganttBar = e.target.closest('[data-gantt-bar]')?.dataset.ganttBar;
      if (ganttBar) return openEditBoxModal(ganttBar);

      const calBox = e.target.closest('[data-cal-box]')?.dataset.calBox;
      if (calBox) return openEditBoxModal(calBox);

      // Click empty Gantt day cell to quickly schedule/move box start date
      const ganttDayEl = e.target.closest('[data-gantt-day]');
      if (ganttDayEl && !isGuestMode) {
        const box = getBoxById(ganttDayEl.dataset.ganttBox);
        const clickedISO = ganttDayEl.dataset.ganttDay;
        if (box && clickedISO) {
          const oldStart = parseISO(box.startDate);
          const oldEnd = parseISO(box.endDate);
          const duration = (oldStart && oldEnd && oldEnd >= oldStart) ? diffDays(oldStart, oldEnd) : 2;
          const newStart = parseISO(clickedISO);
          box.startDate = clickedISO;
          box.endDate = toISO(addDays(newStart, duration));
          if (box.status === 'open') box.status = 'scheduled';
          renderAll();
          scheduleSave();
          showToast(`Scheduled Box #${box.boxNumber}: ${box.startDate} → ${box.endDate}`);
        }
        return;
      }

      const unassignBtn = e.target.closest('[data-unassign]');
      if (unassignBtn) {
        e.stopPropagation();
        unassignFromBox(unassignBtn.dataset.box, unassignBtn.dataset.unassign, unassignBtn.dataset.id);
        return;
      }

      // Click person badge on an equipment chip on a job box to cycle/assign person
      const cycleEqPerson = e.target.closest('[data-cycle-eq-person]');
      if (cycleEqPerson && !isGuestMode) {
        e.stopPropagation();
        const box = getBoxById(cycleEqPerson.dataset.cycleEqPerson);
        const eqId = cycleEqPerson.dataset.eqId;
        if (box && eqId) {
          if (!box.equipmentAssignees) box.equipmentAssignees = {};
          const boxCrewIds = [...box.foremen, ...box.technicians];
          const pool = boxCrewIds.length ? boxCrewIds : state.staff.map((s) => s.id);
          const choices = ['', ...pool];
          const eq = getEquipById(eqId);
          const curr = box.equipmentAssignees[eqId] || (eq && eq.assignedStaffId) || '';
          const nextIdx = (choices.indexOf(curr) + 1) % choices.length;
          const nextStaffId = choices[nextIdx];
          if (nextStaffId) box.equipmentAssignees[eqId] = nextStaffId;
          else delete box.equipmentAssignees[eqId];
          if (eq) eq.assignedStaffId = nextStaffId;
          const nextPerson = nextStaffId ? getStaffById(nextStaffId)?.name : 'Unassigned';
          showToast(`${eq?.name || 'Equipment'} → ${nextPerson}`);
          renderAll();
          scheduleSave();
        }
        return;
      }

      const modalUnassign = e.target.closest('[data-modal-unassign]');
      if (modalUnassign && activeEditBoxId) {
        unassignFromBox(activeEditBoxId, modalUnassign.dataset.modalUnassign, modalUnassign.dataset.id);
        populateQuickAssignSelects(getBoxById(activeEditBoxId));
        return;
      }

      const delTask = e.target.closest('[data-sow-del-task]');
      if (delTask && activeSowBoxId && !isGuestMode) {
        const box = getBoxById(activeSowBoxId);
        box.sow.deliverables.splice(Number(delTask.dataset.sowDelTask), 1);
        renderSowModal(activeSowBoxId);
        renderScheduleView();
        scheduleSave();
        return;
      }

      const delReq = e.target.closest('[data-sow-del-req]');
      if (delReq && activeSowBoxId && !isGuestMode) {
        const box = getBoxById(activeSowBoxId);
        box.sow.requiredEquipment.splice(Number(delReq.dataset.sowDelReq), 1);
        renderSowModal(activeSowBoxId);
        renderScheduleView();
        scheduleSave();
        return;
      }

      const assignEq = e.target.closest('[data-sow-assign-equip]');
      if (assignEq && activeSowBoxId && !isGuestMode) {
        assignToBox(activeSowBoxId, 'equipment', assignEq.dataset.sowAssignEquip);
        renderSowModal(activeSowBoxId);
        return;
      }

      const delStaff = e.target.closest('[data-delete-staff]');
      if (delStaff) {
        const id = delStaff.dataset.deleteStaff;
        state.staff = state.staff.filter((s) => s.id !== id);
        state.boxes.forEach((b) => {
          b.foremen = b.foremen.filter((x) => x !== id);
          b.technicians = b.technicians.filter((x) => x !== id);
        });
        renderResourcesManager();
        renderAll();
        scheduleSave();
        return;
      }

      const delEq = e.target.closest('[data-delete-equip]');
      if (delEq) {
        const id = delEq.dataset.deleteEquip;
        state.equipment = state.equipment.filter((eq) => eq.id !== id);
        (state.equipmentGroups || []).forEach((g) => {
          g.equipmentIds = (g.equipmentIds || []).filter((x) => x !== id);
        });
        state.boxes.forEach((b) => {
          b.equipment = b.equipment.filter((x) => x !== id);
          if (b.equipmentAssignees) delete b.equipmentAssignees[id];
        });
        renderResourcesManager();
        renderAll();
        scheduleSave();
        return;
      }

      const delGroup = e.target.closest('[data-delete-group]');
      if (delGroup) {
        const gid = delGroup.dataset.deleteGroup;
        state.equipmentGroups = (state.equipmentGroups || []).filter((g) => g.id !== gid);
        renderResourcesManager();
        renderAll();
        scheduleSave();
      }
    });

    // Inline JV Tracker edits (live formula recalc + live totals + auto-save)
    document.addEventListener('input', (e) => {
      const field = e.target.dataset?.jvField;
      if (!field || !jvData || isGuestMode) return;
      const tr = e.target.closest('tr[data-jv-id]');
      if (!tr) return;
      const list = (activeJvSheet === 'awarded' || activeJvSheet === 'archived') ? jvData.awarded : jvData.estimated;
      const row = list.find((r) => r.id === tr.dataset.jvId);
      if (!row) return;
      const isNum = field === 'agmsRequired' || field === 'daysRequired' || field === 'sellPerDay';
      row[field] = isNum ? (Number(e.target.value) || 0) : e.target.value;
      if (isNum) {
        const c = calcJvRow(row);
        const setCalc = (k, txt, neg = false) => {
          const td = tr.querySelector(`[data-jv-calc="${k}"]`);
          if (td) { td.textContent = txt; td.classList.toggle('neg', neg); }
        };
        setCalc('totalAgmDays', c.totalAgmDays);
        setCalc('potentialRev', fmtMoney(c.potentialRev));
        setCalc('trackingCost', fmtMoney(c.trackingCost));
        setCalc('pigrunSplit', fmtMoney(c.pigrunSplit), c.pigrunSplit < 0);
        setCalc('maxxSplit', fmtMoney(c.maxxSplit), c.maxxSplit < 0);
        updateJvTotalsLive();
      }
      scheduleJvSave();
    });

    // Excel-style Enter / ArrowUp / ArrowDown navigation inside JV Spreadsheet
    document.addEventListener('keydown', (e) => {
      if (!e.target.classList?.contains('jv-input')) return;
      if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const field = e.target.dataset.jvField;
      const tr = e.target.closest('tr[data-jv-id]');
      if (!tr || !field) return;
      const nextTr = e.key === 'ArrowUp' ? tr.previousElementSibling : tr.nextElementSibling;
      const nextInput = nextTr?.querySelector(`[data-jv-field="${field}"]`);
      if (nextInput) {
        e.preventDefault();
        nextInput.focus();
        if (nextInput.select) nextInput.select();
      }
    });

    // Inline status change, equipment owner assignment, group-to-person, & SOW task checkbox
    document.addEventListener('change', (e) => {
      if (e.target.id === 'jv-status-filter') {
        jvStatusFilter = e.target.value;
        renderJvTracker();
        return;
      }
      if (e.target.dataset?.jvField && e.target.tagName === 'SELECT' && jvData && !isGuestMode) {
        const tr = e.target.closest('tr[data-jv-id]');
        const list = (activeJvSheet === 'awarded' || activeJvSheet === 'archived') ? jvData.awarded : jvData.estimated;
        const row = list.find((r) => r.id === tr?.dataset.jvId);
        if (row) {
          row[e.target.dataset.jvField] = e.target.value;
          if (e.target.dataset.jvField === 'status' && e.target.value === 'Paid & Complete' && !row.paidDate) {
            row.paidDate = new Date().toLocaleDateString('en-US');
          }
          renderJvTracker();
          scheduleJvSave();
        }
        return;
      }
      if (e.target.dataset?.inlineStatus && !isGuestMode) {
        const box = getBoxById(e.target.dataset.inlineStatus);
        if (box) {
          box.status = e.target.value;
          renderAll();
          scheduleSave();
        }
        return;
      }
      if (e.target.dataset?.equipOwner && !isGuestMode) {
        const eq = getEquipById(e.target.dataset.equipOwner);
        if (eq) {
          eq.assignedStaffId = e.target.value || '';
          renderResourcesManager();
          renderAll();
          scheduleSave();
          const pName = eq.assignedStaffId ? getStaffById(eq.assignedStaffId)?.name : 'Unassigned';
          showToast(`${eq.name} assigned to ${pName}`);
        }
        return;
      }
      if (e.target.dataset?.groupAssignPerson && !isGuestMode) {
        const staffId = e.target.value;
        const group = getGroupById(e.target.dataset.groupAssignPerson);
        if (group && staffId) {
          for (const eid of group.equipmentIds || []) {
            const eq = getEquipById(eid);
            if (eq) eq.assignedStaffId = staffId;
          }
          const pName = getStaffById(staffId)?.name || 'person';
          showToast(`Assigned all ${(group.equipmentIds || []).length} items in "${group.name}" to ${pName}`);
          renderResourcesManager();
          renderAll();
          scheduleSave();
        }
        return;
      }
      if (e.target.dataset?.sowToggleTask !== undefined && activeSowBoxId && !isGuestMode) {
        const idx = Number(e.target.dataset.sowToggleTask);
        const box = getBoxById(activeSowBoxId);
        box.sow.deliverables[idx].done = e.target.checked;
        renderSowModal(activeSowBoxId);
        renderScheduleView();
        scheduleSave();
      }
    });

    // Drag & Drop onto Spreadsheet Rows or Calendar Events
    document.addEventListener('dragstart', (e) => {
      if (isGuestMode) return;
      const el = e.target.closest('[data-drag-type]');
      if (!el) return;
      const type = el.dataset.dragType;
      const id = el.dataset.dragId;
      const fromBox = el.dataset.fromBox || null;

      // If dragging a checked equipment item from the dock, drag ALL selected equipment together!
      if (type === 'equipment' && !fromBox && selectedEquipIds.has(id) && selectedEquipIds.size > 1) {
        dragPayload = {
          type: 'equipment-multi',
          ids: Array.from(selectedEquipIds),
          fromBox: null,
        };
      } else {
        dragPayload = { type, id, fromBox };
      }
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', JSON.stringify(dragPayload));
    });

    document.addEventListener('dragend', () => {
      dragPayload = null;
      $$('.row-drag-over').forEach((el) => el.classList.remove('row-drag-over'));
      $$('.cal-drag-over').forEach((el) => el.classList.remove('cal-drag-over'));
      $$('.folder-drag-over').forEach((el) => el.classList.remove('folder-drag-over'));
    });

    document.addEventListener('dragover', (e) => {
      if (isGuestMode || !dragPayload) return;

      // Allow dragging equipment / multi-selected equipment into a group folder OR a person's folder
      const folderTarget = e.target.closest('.equip-folder[data-folder-drop], .equip-folder[data-person-folder-drop]');
      if (folderTarget && (dragPayload.type === 'equipment' || dragPayload.type === 'equipment-multi')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        folderTarget.classList.add('folder-drag-over');
        return;
      }

      const target = e.target.closest('tr[data-box-id], .cal-event[data-box-id]');
      if (!target) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (target.tagName === 'TR') target.classList.add('row-drag-over');
      else target.classList.add('cal-drag-over');
    });

    document.addEventListener('dragleave', (e) => {
      const folderTarget = e.target.closest('.equip-folder[data-folder-drop], .equip-folder[data-person-folder-drop]');
      if (folderTarget && !folderTarget.contains(e.relatedTarget)) {
        folderTarget.classList.remove('folder-drag-over');
      }
      const target = e.target.closest('tr[data-box-id], .cal-event[data-box-id]');
      if (target && !target.contains(e.relatedTarget)) {
        target.classList.remove('row-drag-over', 'cal-drag-over');
      }
    });

    document.addEventListener('drop', (e) => {
      if (isGuestMode || !dragPayload) return;

      // Drop equipment or multi-selected equipment into a Person's Equipment Folder
      const personFolderTarget = e.target.closest('.equip-folder[data-person-folder-drop]');
      if (personFolderTarget && (dragPayload.type === 'equipment' || dragPayload.type === 'equipment-multi')) {
        e.preventDefault();
        personFolderTarget.classList.remove('folder-drag-over');
        const staffId = personFolderTarget.dataset.personFolderDrop;
        const person = getStaffById(staffId);
        if (person) {
          const idsToAssign = dragPayload.type === 'equipment-multi' ? dragPayload.ids : [dragPayload.id];
          for (const eid of idsToAssign) {
            const eq = getEquipById(eid);
            if (eq) eq.assignedStaffId = staffId;
          }
          openEquipFolderIds.add(`person:${staffId}`);
          if (dragPayload.type === 'equipment-multi') selectedEquipIds.clear();
          renderAll();
          scheduleSave();
          showToast(`Assigned ${idsToAssign.length} item${idsToAssign.length === 1 ? '' : 's'} to ${person.name}`);
        }
        dragPayload = null;
        return;
      }

      // Drop equipment or multi-selected equipment into a folder
      const folderTarget = e.target.closest('.equip-folder[data-folder-drop]');
      if (folderTarget && (dragPayload.type === 'equipment' || dragPayload.type === 'equipment-multi')) {
        e.preventDefault();
        folderTarget.classList.remove('folder-drag-over');
        const groupId = folderTarget.dataset.folderDrop;
        const group = getGroupById(groupId);
        if (group) {
          if (!group.equipmentIds) group.equipmentIds = [];
          const idsToAdd = dragPayload.type === 'equipment-multi' ? dragPayload.ids : [dragPayload.id];
          for (const eid of idsToAdd) {
            // Remove from other folders unless Shift is held (move into target folder)
            if (!e.shiftKey) {
              for (const g of state.equipmentGroups || []) {
                if (g.id !== groupId && g.equipmentIds) {
                  g.equipmentIds = g.equipmentIds.filter((x) => x !== eid);
                }
              }
            }
            if (!group.equipmentIds.includes(eid)) {
              group.equipmentIds.push(eid);
            }
          }
          openEquipFolderIds.add(groupId);
          if (dragPayload.type === 'equipment-multi') selectedEquipIds.clear();
          renderAll();
          scheduleSave();
          showToast(`Added ${idsToAdd.length} item${idsToAdd.length === 1 ? '' : 's'} into "${group.name}"`);
        }
        dragPayload = null;
        return;
      }

      // Allow dropping equipment, multi-selected equipment, or a group directly onto a person chip on a job box
      const personChip = e.target.closest('.chip-foreman, .chip-technician');
      if (personChip && (dragPayload.type === 'equipment' || dragPayload.type === 'equipment-group' || dragPayload.type === 'equipment-multi')) {
        const boxRow = personChip.closest('tr[data-box-id]');
        const staffId = personChip.dataset.dragId;
        if (boxRow && staffId) {
          e.preventDefault();
          boxRow.classList.remove('row-drag-over');
          if (dragPayload.type === 'equipment-multi') {
            assignMultipleEquipmentToBox(boxRow.dataset.boxId, dragPayload.ids, staffId, e.shiftKey);
          } else {
            if (dragPayload.type === 'equipment') {
              const eq = getEquipById(dragPayload.id);
              if (eq) eq.assignedStaffId = staffId;
            } else {
              const grp = getGroupById(dragPayload.id);
              (grp?.equipmentIds || []).forEach((eid) => {
                const eq = getEquipById(eid);
                if (eq) eq.assignedStaffId = staffId;
              });
            }
            assignToBox(boxRow.dataset.boxId, dragPayload.type, dragPayload.id, dragPayload.fromBox, e.shiftKey, staffId);
          }
          dragPayload = null;
          return;
        }
      }

      const target = e.target.closest('tr[data-box-id], .cal-event[data-box-id]');
      if (!target) return;
      e.preventDefault();
      target.classList.remove('row-drag-over', 'cal-drag-over');
      const targetBoxId = target.dataset.boxId;

      if (dragPayload.type === 'box') {
        reorderBoxes(dragPayload.id, targetBoxId);
      } else if (dragPayload.type === 'equipment-multi') {
        assignMultipleEquipmentToBox(targetBoxId, dragPayload.ids, null, e.shiftKey);
      } else {
        assignToBox(targetBoxId, dragPayload.type, dragPayload.id, dragPayload.fromBox, e.shiftKey);
      }
      dragPayload = null;
    });

    // View switcher
    $$('.view-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetView = btn.dataset.view;
        if (targetView === 'jv') {
          if (isGuestMode) return;
          if (!jvToken) {
            openJvLoginModal();
            return;
          }
        }
        activeView = targetView;
        $$('.view-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderScheduleView();
      });
    });

    // Admin Login & User Management forms
    $('#form-jv-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('#jv-login-error').classList.add('hidden');
      const username = $('#jv-login-user').value.trim();
      const password = $('#jv-login-pass').value;
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.token) {
          $('#jv-login-error').textContent = data.error || 'Invalid username or password.';
          $('#jv-login-error').classList.remove('hidden');
          return;
        }
        jvToken = data.token;
        jvUsername = data.username;
        isGuestMode = false;
        sessionStorage.setItem('boxsched_jv_token', jvToken);
        sessionStorage.setItem('boxsched_jv_user', jvUsername);
        $('#modal-jv-login').classList.add('hidden');
        if (pendingLoginView) {
          activeView = pendingLoginView;
          pendingLoginView = null;
          $$('.view-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === activeView));
        }
        await loadState();
        const unread = state?.auth?.unreadUpdates || 0;
        if (unread > 0) {
          showToast(`Signed in as ${jvUsername} — ${unread} new crew update${unread === 1 ? '' : 's'} waiting!`);
          openAdminUpdatesModal();
        } else {
          showToast(`Signed in as Admin (${jvUsername})`);
        }
      } catch {
        $('#jv-login-error').textContent = 'Login failed. Check server connection.';
        $('#jv-login-error').classList.remove('hidden');
      }
    });

    $('#form-jv-user').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!jvToken) return;
      const username = $('#jv-new-username').value.trim();
      const password = $('#jv-new-password').value;
      const res = await fetch('/api/jv/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-JV-Token': jvToken },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || 'Failed to save user');
      e.target.reset();
      renderJvUsersList(data.users || [], jvUsername);
      showToast(`Saved JV account "${username}"`);
    });

    // Date navigation
    $('#btn-date-prev').addEventListener('click', () => {
      if (activeView === 'gantt') {
        ganttStartDate = addDays(ganttStartDate, -7);
      } else {
        calendarMonthDate = new Date(calendarMonthDate.getFullYear(), calendarMonthDate.getMonth() - 1, 1);
      }
      renderScheduleView();
    });

    $('#btn-date-next').addEventListener('click', () => {
      if (activeView === 'gantt') {
        ganttStartDate = addDays(ganttStartDate, 7);
      } else {
        calendarMonthDate = new Date(calendarMonthDate.getFullYear(), calendarMonthDate.getMonth() + 1, 1);
      }
      renderScheduleView();
    });

    $('#btn-date-today').addEventListener('click', () => {
      ganttStartDate = startOfDay(addDays(new Date(), -2));
      calendarMonthDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      renderScheduleView();
    });

    // Dock tabs & filters
    $$('.dock-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeDockTab = btn.dataset.tab;
        $$('.dock-tab').forEach((b) => b.classList.toggle('active', b === btn));
        renderDock();
      });
    });

    // Multi-Select Equipment Bar buttons
    $('#btn-multi-select-all').addEventListener('click', () => {
      visibleDockEquipIds.forEach((id) => selectedEquipIds.add(id));
      renderDock();
    });

    $('#btn-multi-clear').addEventListener('click', () => {
      selectedEquipIds.clear();
      renderDock();
    });

    $('#btn-multi-assign-job').addEventListener('click', () => {
      const boxId = $('#multi-target-box').value;
      if (!boxId) {
        showToast('Select a Job Box first');
        $('#multi-target-box').focus();
        return;
      }
      const staffId = $('#multi-target-person').value || null;
      assignMultipleEquipmentToBox(boxId, Array.from(selectedEquipIds), staffId);
    });

    $('#btn-multi-make-group').addEventListener('click', () => {
      if (selectedEquipIds.size === 0) return;
      const boxId = $('#multi-target-box').value;
      const box = boxId ? getBoxById(boxId) : null;
      const suggested = box ? `${box.jobCode || `Box #${box.boxNumber}`} AGM Kit` : `AGM Group ${(state.equipmentGroups || []).length + 1}`;
      const name = prompt('Name for this Equipment Group:', suggested);
      if (!name || !name.trim()) return;
      if (!state.equipmentGroups) state.equipmentGroups = [];
      const ids = Array.from(selectedEquipIds);
      const gid = `grp-${Date.now()}`;
      state.equipmentGroups.push({
        id: gid,
        name: name.trim(),
        notes: `${ids.length} items`,
        equipmentIds: ids,
      });
      openEquipFolderIds.add(gid);
      const staffId = $('#multi-target-person').value || null;
      if (boxId) {
        assignMultipleEquipmentToBox(boxId, ids, staffId);
        showToast(`Created group "${name.trim()}" & assigned ${ids.length} items to Box #${box.boxNumber}`);
      } else {
        if (staffId) {
          ids.forEach((eid) => {
            const eq = getEquipById(eid);
            if (eq) eq.assignedStaffId = staffId;
          });
        }
        selectedEquipIds.clear();
        renderAll();
        scheduleSave();
        showToast(`Created equipment group "${name.trim()}" (${ids.length} items)`);
      }
    });

    $('#dock-search').addEventListener('input', renderDock);
    $('#dock-available-only').addEventListener('change', renderDock);
    $('#board-search').addEventListener('input', renderScheduleView);
    $('#hide-empty-boxes').addEventListener('change', renderScheduleView);

    $$('#status-pills .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.status;
        $$('#status-pills .pill').forEach((b) => b.classList.toggle('active', b === btn));
        renderScheduleView();
      });
    });

    // Topbar buttons
    $('#btn-job-request').addEventListener('click', () => openJobRequestModal());
    $('#btn-admin-updates').addEventListener('click', openAdminUpdatesModal);
    $('#btn-mark-all-read').addEventListener('click', async () => {
      if (!jvToken) return;
      const res = await fetch('/api/admin/updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': jvToken },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const d = await res.json();
        renderAdminUpdatesList(d.updates || [], d.unreadCount || 0);
        showToast('All updates marked as read');
      }
    });

    $('#btn-req-add-item').addEventListener('click', () => {
      const name = $('#req-item-name').value.trim();
      if (!name) return;
      const qty = Math.max(1, Number($('#req-item-qty').value) || 1);
      const notes = $('#req-item-notes').value.trim();
      pendingJobRequestItems.push({ name, qty, notes });
      $('#req-item-name').value = '';
      $('#req-item-qty').value = '1';
      $('#req-item-notes').value = '';
      renderJobRequestItems();
    });

    $('#btn-submit-job-request').addEventListener('click', async () => {
      const staffId = $('#req-staff-select').value;
      const boxId = $('#req-box-select').value;
      if (!staffId) return showToast('Select your name first');
      if (!boxId) return showToast('Select a job first');

      // If user typed an item in the box but forgot to click "+ Add Item", include it automatically
      const typedName = $('#req-item-name').value.trim();
      if (typedName) {
        pendingJobRequestItems.push({
          name: typedName,
          qty: Math.max(1, Number($('#req-item-qty').value) || 1),
          notes: $('#req-item-notes').value.trim(),
        });
      }

      const notes = $('#req-notes').value.trim();
      if (pendingJobRequestItems.length === 0 && !notes) {
        return showToast('Add at least one equipment item or note');
      }

      try {
        const res = await fetch('/api/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ staffId, boxId, items: pendingJobRequestItems, notes, addToSow: true }),
        });
        const data = await res.json();
        if (!res.ok) return showToast(data.error || 'Failed to submit request');
        sessionStorage.setItem('boxsched_checkin_staff', staffId);
        $('#modal-job-request').classList.add('hidden');
        await loadState();
        showToast('Job equipment request submitted — Admin will be notified!');
      } catch {
        showToast('Could not submit request');
      }
    });

    $('#btn-user-checkin').addEventListener('click', openUserCheckinModal);
    $('#checkin-staff-select').addEventListener('change', () => {
      checkinPendingRelease.clear();
      renderUserCheckinLists();
    });
    $('#checkin-equip-search').addEventListener('input', renderUserCheckinLists);
    $('#btn-save-user-checkin').addEventListener('click', async () => {
      const staffId = $('#checkin-staff-select').value;
      if (!staffId) return showToast('Select your name first');
      const claimIds = Array.from(document.querySelectorAll('input[name="checkin-claim"]:checked')).map((el) => el.value);
      const releaseIds = Array.from(checkinPendingRelease);
      const newName = $('#checkin-new-name').value.trim();
      const newItem = newName ? {
        name: newName,
        category: $('#checkin-new-cat').value.trim() || 'Field Gear',
        tag: $('#checkin-new-tag').value.trim(),
        groupId: $('#checkin-new-group').value || '',
      } : null;

      if (claimIds.length === 0 && releaseIds.length === 0 && !newItem) {
        $('#modal-user-checkin').classList.add('hidden');
        return;
      }

      try {
        const res = await fetch('/api/equipment/checkin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ staffId, claimIds, releaseIds, newItem }),
        });
        const data = await res.json();
        if (!res.ok) return showToast(data.error || 'Failed to update equipment');
        $('#modal-user-checkin').classList.add('hidden');
        openEquipFolderIds.add(`person:${staffId}`);
        await loadState();
        const pName = getStaffById(staffId)?.name || 'User';
        showToast(`Updated equipment for ${pName}`);
      } catch {
        showToast('Could not save equipment check-in');
      }
    });

    $('#btn-mode-toggle').addEventListener('click', () => {
      if (isGuestMode) {
        pendingLoginView = null;
        openJvLoginModal();
      } else {
        signOutAdmin('Signed out — Read-Only Viewer mode');
      }
    });

    $('#btn-admin-accounts').addEventListener('click', openJvUsersModal);

    $('#btn-share-guest').addEventListener('click', openShareModal);
    $('#btn-manage-resources').addEventListener('click', () => openResourcesModal('staff'));
    $('#btn-quick-add-resource').addEventListener('click', () => {
      openResourcesModal(activeDockTab === 'equipment' ? 'equipment' : 'staff');
    });

    $('#btn-add-box').addEventListener('click', () => {
      if (isGuestMode) return;
      const maxNum = state.boxes.reduce((m, b) => Math.max(m, Number(b.boxNumber) || 0), 0);
      const nextNum = maxNum + 1;
      const today = toISO(new Date());
      const newBox = {
        id: `box-${Date.now()}`,
        boxNumber: nextNum,
        jobCode: `BOX-${String(nextNum).padStart(2, '0')}`,
        title: '',
        client: '',
        location: '',
        status: 'open',
        priority: 'normal',
        startDate: today,
        endDate: today,
        foremen: [],
        technicians: [],
        equipment: [],
        sow: { summary: '', deliverables: [], requiredEquipment: [], safetyNotes: '', updatedAt: null },
      };
      state.boxes.push(newBox);
      renderAll();
      scheduleSave();
      openEditBoxModal(newBox.id);
    });

    $('#quick-add-foreman').addEventListener('change', (e) => {
      if (e.target.value && activeEditBoxId) {
        assignToBox(activeEditBoxId, 'foreman', e.target.value);
        populateQuickAssignSelects(getBoxById(activeEditBoxId));
      }
    });
    $('#quick-add-tech').addEventListener('change', (e) => {
      if (e.target.value && activeEditBoxId) {
        assignToBox(activeEditBoxId, 'technician', e.target.value);
        populateQuickAssignSelects(getBoxById(activeEditBoxId));
      }
    });
    $('#quick-add-equip').addEventListener('change', (e) => {
      const val = e.target.value;
      if (val && activeEditBoxId) {
        if (val.startsWith('group:')) {
          assignToBox(activeEditBoxId, 'equipment-group', val.slice(6));
        } else {
          assignToBox(activeEditBoxId, 'equipment', val);
        }
        populateQuickAssignSelects(getBoxById(activeEditBoxId));
      }
    });

    $('#form-box').addEventListener('submit', (e) => {
      e.preventDefault();
      const box = getBoxById($('#box-id').value);
      if (!box) return;
      box.boxNumber = Number($('#box-number').value) || box.boxNumber;
      box.jobCode = $('#box-code').value.trim();
      box.title = $('#box-title').value.trim();
      box.client = $('#box-client').value.trim();
      box.location = $('#box-location').value.trim();
      box.status = $('#box-status').value;
      box.priority = $('#box-priority').value;
      box.startDate = $('#box-start').value;
      box.endDate = $('#box-end').value;

      $('#modal-box').classList.add('hidden');
      renderAll();
      scheduleSave();
      showToast(`Saved Box #${box.boxNumber}`);
    });

    $('#btn-clear-box').addEventListener('click', () => {
      const box = getBoxById(activeEditBoxId);
      if (!box) return;
      if (!confirm(`Clear all job details, crew, equipment, and SOW from Box #${box.boxNumber}?`)) return;
      box.title = '';
      box.client = '';
      box.location = '';
      box.status = 'open';
      box.priority = 'normal';
      box.foremen = [];
      box.technicians = [];
      box.equipment = [];
      box.sow = { summary: '', deliverables: [], requiredEquipment: [], safetyNotes: '', updatedAt: null };
      $('#modal-box').classList.add('hidden');
      renderAll();
      scheduleSave();
      showToast(`Cleared Box #${box.boxNumber}`);
    });

    $('#btn-delete-box').addEventListener('click', () => {
      const box = getBoxById(activeEditBoxId);
      if (!box) return;
      if (!confirm(`Permanently delete Box #${box.boxNumber}?`)) return;
      state.boxes = state.boxes.filter((b) => b.id !== box.id);
      $('#modal-box').classList.add('hidden');
      renderAll();
      scheduleSave();
      showToast(`Deleted Box #${box.boxNumber}`);
    });

    // SOW Creator
    $('#btn-sow-add-task').addEventListener('click', () => {
      const input = $('#sow-new-task');
      const startEl = $('#sow-new-task-start');
      const endEl = $('#sow-new-task-end');
      const text = input.value.trim();
      if (!text || !activeSowBoxId) return;
      const box = getBoxById(activeSowBoxId);
      const sDate = startEl.value || '';
      const eDate = endEl.value || sDate;
      box.sow.deliverables.push({ text, startDate: sDate, endDate: eDate, notes: '', done: false });
      input.value = '';
      startEl.value = '';
      endEl.value = '';
      renderSowModal(activeSowBoxId);
      renderScheduleView();
      scheduleSave();
    });

    $('#btn-sow-add-req').addEventListener('click', () => {
      const nameEl = $('#sow-req-name');
      const qtyEl = $('#sow-req-qty');
      const notesEl = $('#sow-req-notes');
      const name = nameEl.value.trim();
      if (!name || !activeSowBoxId) return;
      const box = getBoxById(activeSowBoxId);
      box.sow.requiredEquipment.push({
        name,
        qty: Math.max(1, Number(qtyEl.value) || 1),
        notes: notesEl.value.trim(),
      });
      nameEl.value = '';
      qtyEl.value = '1';
      notesEl.value = '';
      renderSowModal(activeSowBoxId);
      renderScheduleView();
      scheduleSave();
    });

    $('#btn-save-sow').addEventListener('click', () => {
      if (!activeSowBoxId || isGuestMode) return;
      const box = getBoxById(activeSowBoxId);
      box.sow.summary = $('#sow-summary').value.trim();
      box.sow.safetyNotes = $('#sow-safety').value.trim();
      box.sow.updatedAt = new Date().toISOString();
      renderSowModal(activeSowBoxId);
      renderScheduleView();
      scheduleSave();
      showToast(`Saved SOW for Box #${box.boxNumber}`);
    });

    $('#btn-print-sow').addEventListener('click', printActiveSow);

    // Resource Manager
    $$('.res-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.restab;
        $$('.res-tab').forEach((b) => b.classList.toggle('active', b === btn));
        $('#res-panel-staff').classList.toggle('hidden', tab !== 'staff');
        $('#res-panel-equipment').classList.toggle('hidden', tab !== 'equipment');
        $('#res-panel-groups').classList.toggle('hidden', tab !== 'groups');
        renderResourcesManager();
      });
    });

    $('#form-add-staff').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#new-staff-name').value.trim();
      if (!name) return;
      const role = $('#new-staff-role').value;
      state.staff.push({
        id: `${role[0]}-${Date.now()}`,
        name,
        role,
        skills: $('#new-staff-skills').value.trim(),
        phone: $('#new-staff-phone').value.trim(),
      });
      e.target.reset();
      renderResourcesManager();
      renderAll();
      scheduleSave();
      showToast(`Added ${name}`);
    });

    function resetEquipForm() {
      $('#edit-equip-id').value = '';
      $('#form-add-equip').reset();
      $('#new-equip-group').classList.remove('hidden');
      $('#btn-save-equip').textContent = '+ Add Equipment';
      $('#btn-cancel-edit-equip').classList.add('hidden');
      $('#edit-equip-groups-wrap').classList.add('hidden');
    }

    $('#form-add-equip').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#new-equip-name').value.trim();
      if (!name) return;
      const editId = $('#edit-equip-id').value;
      const category = $('#new-equip-category').value.trim() || 'General';
      const tag = $('#new-equip-tag').value.trim();
      const assignedStaffId = $('#new-equip-staff').value || '';

      if (editId) {
        const eq = getEquipById(editId);
        if (eq) {
          eq.name = name;
          eq.category = category;
          eq.tag = tag;
          eq.assignedStaffId = assignedStaffId;
          // Update group memberships from checkboxes
          const checkedGroupIds = new Set(Array.from(document.querySelectorAll('input[name="edit-eq-grp"]:checked')).map((el) => el.value));
          for (const g of state.equipmentGroups || []) {
            if (!g.equipmentIds) g.equipmentIds = [];
            if (checkedGroupIds.has(g.id)) {
              if (!g.equipmentIds.includes(eq.id)) g.equipmentIds.push(eq.id);
            } else {
              g.equipmentIds = g.equipmentIds.filter((id) => id !== eq.id);
            }
          }
          showToast(`Updated ${name}`);
        }
      } else {
        const newId = `eq-${Date.now()}`;
        state.equipment.push({
          id: newId,
          name,
          category,
          tag,
          status: 'operational',
          assignedStaffId,
        });
        const targetGroupId = $('#new-equip-group').value;
        if (targetGroupId) {
          const grp = getGroupById(targetGroupId);
          if (grp) {
            if (!grp.equipmentIds) grp.equipmentIds = [];
            if (!grp.equipmentIds.includes(newId)) grp.equipmentIds.push(newId);
          }
        }
        showToast(`Added ${name}${targetGroupId ? ` to ${getGroupById(targetGroupId)?.name || 'group'}` : ''}`);
      }

      resetEquipForm();
      renderResourcesManager();
      renderAll();
      scheduleSave();
    });

    $('#btn-cancel-edit-equip').addEventListener('click', resetEquipForm);
    $('#manage-equip-search').addEventListener('input', renderResourcesManager);

    $('#form-add-group').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#new-group-name').value.trim();
      if (!name) return;
      const editId = $('#edit-group-id').value;
      const checked = Array.from(document.querySelectorAll('input[name="group-eq"]:checked')).map((el) => el.value);
      if (!state.equipmentGroups) state.equipmentGroups = [];

      if (editId) {
        const existing = getGroupById(editId);
        if (existing) {
          existing.name = name;
          existing.notes = $('#new-group-notes').value.trim();
          existing.equipmentIds = checked;
          showToast(`Updated group "${name}" (${checked.length} items)`);
        }
      } else {
        const newId = `grp-${Date.now()}`;
        state.equipmentGroups.push({
          id: newId,
          name,
          notes: $('#new-group-notes').value.trim(),
          equipmentIds: checked,
        });
        openEquipFolderIds.add(newId);
        showToast(`Created folder "${name}" (${checked.length} items)`);
      }

      $('#edit-group-id').value = '';
      $('#btn-save-group').textContent = '+ Create Group';
      $('#btn-cancel-edit-group').classList.add('hidden');
      e.target.reset();
      renderResourcesManager();
      renderAll();
      scheduleSave();
    });

    $('#btn-cancel-edit-group').addEventListener('click', () => {
      $('#edit-group-id').value = '';
      $('#form-add-group').reset();
      $('#btn-save-group').textContent = '+ Create Group';
      $('#btn-cancel-edit-group').classList.add('hidden');
      renderGroupEquipCheckboxes([]);
    });

    $('#group-equip-search').addEventListener('input', () => renderGroupEquipCheckboxes());
    $('#btn-group-check-all').addEventListener('click', () => {
      $$('input[name="group-eq"]').forEach((cb) => { cb.checked = true; });
    });
    $('#btn-group-check-none').addEventListener('click', () => {
      $$('input[name="group-eq"]').forEach((cb) => { cb.checked = false; });
    });

    // Bulk Add Toggles & Logic (Staff + Equipment Series & Paste)
    $('#btn-toggle-bulk-staff').addEventListener('click', () => {
      $('#bulk-staff-panel').classList.toggle('hidden');
    });
    $('#btn-toggle-bulk-equip').addEventListener('click', () => {
      $('#bulk-equip-panel').classList.toggle('hidden');
      updateBulkSeriesPreview();
    });

    $$('.bulk-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.bulkmode;
        $$('.bulk-mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
        $('#bulk-equip-series').classList.toggle('hidden', mode !== 'series');
        $('#bulk-equip-paste').classList.toggle('hidden', mode !== 'paste');
      });
    });

    function updateBulkSeriesPreview() {
      const base = $('#bulk-series-name').value.trim() || 'Item';
      const qty = Math.min(500, Math.max(1, Number($('#bulk-series-qty').value) || 1));
      const start = Math.max(1, Number($('#bulk-series-start').value) || 1);
      const end = start + qty - 1;
      const pad = Math.max(2, String(end).length);
      const first = `${base} #${String(start).padStart(pad, '0')}`;
      const last = `${base} #${String(end).padStart(pad, '0')}`;
      $('#bulk-series-preview').textContent = qty === 1
        ? `Will create 1 item: ${first}`
        : `Will create ${qty} items: ${first} … ${last}`;
    }

    ['#bulk-series-name', '#bulk-series-qty', '#bulk-series-start'].forEach((sel) => {
      $(sel).addEventListener('input', updateBulkSeriesPreview);
    });

    $('#bulk-paste-text').addEventListener('input', () => {
      const lines = $('#bulk-paste-text').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      $('#bulk-paste-preview').textContent = `${lines.length} item${lines.length === 1 ? '' : 's'} ready`;
    });

    $('#bulk-staff-text').addEventListener('input', () => {
      const lines = $('#bulk-staff-text').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      $('#bulk-staff-preview').textContent = `${lines.length} ${lines.length === 1 ? 'person' : 'people'} ready`;
    });

    $('#btn-run-bulk-series').addEventListener('click', () => {
      const base = $('#bulk-series-name').value.trim();
      if (!base) {
        showToast('Enter a Base Name (e.g. AGM Box)');
        $('#bulk-series-name').focus();
        return;
      }
      const cat = $('#bulk-series-category').value.trim() || 'General';
      const tagPrefix = $('#bulk-series-tag').value.trim();
      const qty = Math.min(500, Math.max(1, Number($('#bulk-series-qty').value) || 1));
      const start = Math.max(1, Number($('#bulk-series-start').value) || 1);
      const groupName = $('#bulk-series-group').value.trim();
      const pad = Math.max(2, String(start + qty - 1).length);
      const now = Date.now();
      const createdIds = [];

      for (let i = 0; i < qty; i++) {
        const numStr = String(start + i).padStart(pad, '0');
        const id = `eq-${now}-${i}`;
        createdIds.push(id);
        state.equipment.push({
          id,
          name: `${base} #${numStr}`,
          category: cat,
          tag: tagPrefix ? `${tagPrefix}${numStr}` : '',
          status: 'operational',
          assignedStaffId: '',
        });
      }

      if (groupName) {
        if (!state.equipmentGroups) state.equipmentGroups = [];
        state.equipmentGroups.push({
          id: `grp-${now}`,
          name: groupName,
          notes: `Bulk generated (${qty} items)`,
          equipmentIds: createdIds,
        });
      }

      $('#bulk-series-name').value = '';
      $('#bulk-series-tag').value = '';
      $('#bulk-series-group').value = '';
      $('#bulk-equip-panel').classList.add('hidden');
      renderResourcesManager();
      renderAll();
      scheduleSave();
      showToast(`Added ${qty} equipment items${groupName ? ` into group "${groupName}"` : ''}!`);
    });

    $('#btn-run-bulk-paste').addEventListener('click', () => {
      const lines = $('#bulk-paste-text').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) return;
      const defaultCat = $('#bulk-paste-category').value.trim() || 'General';
      const groupName = $('#bulk-paste-group').value.trim();
      const now = Date.now();
      const createdIds = [];

      lines.forEach((line, i) => {
        const parts = line.includes('\t') ? line.split('\t') : line.split(',');
        const name = (parts[0] || '').trim();
        if (!name) return;
        const category = (parts[1] || '').trim() || defaultCat;
        const tag = (parts[2] || '').trim();
        const id = `eq-${now}-${i}`;
        createdIds.push(id);
        state.equipment.push({
          id,
          name,
          category,
          tag,
          status: 'operational',
          assignedStaffId: '',
        });
      });

      if (groupName && createdIds.length > 0) {
        if (!state.equipmentGroups) state.equipmentGroups = [];
        state.equipmentGroups.push({
          id: `grp-${now}`,
          name: groupName,
          notes: `Imported (${createdIds.length} items)`,
          equipmentIds: createdIds,
        });
      }

      $('#bulk-paste-text').value = '';
      $('#bulk-paste-group').value = '';
      $('#bulk-paste-preview').textContent = '0 items ready';
      $('#bulk-equip-panel').classList.add('hidden');
      renderResourcesManager();
      renderAll();
      scheduleSave();
      showToast(`Imported ${createdIds.length} equipment items${groupName ? ` into "${groupName}"` : ''}!`);
    });

    $('#btn-run-bulk-staff').addEventListener('click', () => {
      const lines = $('#bulk-staff-text').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) return;
      const defaultRole = $('#bulk-staff-default-role').value;
      const defaultSkills = $('#bulk-staff-default-skills').value.trim();
      const now = Date.now();
      let added = 0;

      lines.forEach((line, i) => {
        const parts = line.includes('\t') ? line.split('\t') : line.split(',');
        const name = (parts[0] || '').trim();
        if (!name) return;
        const rawRole = (parts[1] || '').trim().toLowerCase();
        const role = rawRole.startsWith('f') ? 'foreman' : rawRole.startsWith('t') ? 'technician' : defaultRole;
        const skills = (parts[2] || '').trim() || defaultSkills;
        const phone = (parts[3] || '').trim();
        state.staff.push({
          id: `${role[0]}-${now}-${i}`,
          name,
          role,
          skills,
          phone,
        });
        added++;
      });

      $('#bulk-staff-text').value = '';
      $('#bulk-staff-preview').textContent = '0 people ready';
      $('#bulk-staff-panel').classList.add('hidden');
      renderResourcesManager();
      renderAll();
      scheduleSave();
      showToast(`Added ${added} crew members!`);
    });

    // Share & Backup
    $('#btn-copy-guest-url').addEventListener('click', async () => {
      const val = $('#guest-url-input').value;
      try {
        await navigator.clipboard.writeText(val);
        showToast('Guest Viewer link copied!');
      } catch {
        $('#guest-url-input').select();
        document.execCommand('copy');
        showToast('Guest Viewer link copied!');
      }
    });

    $('#btn-save-settings').addEventListener('click', () => {
      state.settings.companyName = $('#setting-company-name').value.trim() || 'Tracking Operations Scheduler';
      renderAll();
      scheduleSave();
      showToast('Settings saved');
    });

    $('#btn-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `boxsched-backup-${toISO(new Date())}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    $('#input-import-json').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed.boxes) || !Array.isArray(parsed.staff) || !Array.isArray(parsed.equipment)) {
          throw new Error('Invalid backup file format');
        }
        state = { ...state, ...parsed };
        renderAll();
        await saveStateNow();
        showToast('Backup imported successfully');
      } catch (err) {
        alert(`Import failed: ${err.message}`);
      }
      e.target.value = '';
    });

    $('#btn-reset-demo').addEventListener('click', async () => {
      if (!confirm('Reset the SQLite database back to the imported Excel schedule (Tracking Operations Scheduler.xlsx)?')) return;
      const res = await fetch('/api/reset', {
        method: 'POST',
        headers: { 'X-Admin-Token': jvToken },
      });
      if (res.ok) {
        await loadState();
        $('#modal-share').classList.add('hidden');
        showToast('Database reset to Excel schedule');
      }
    });
  }

  // Mobile Drawer, Floating Circle Action Button (FAB), & PWA Install / Service Worker
  let deferredInstallPrompt = null;

  function closeMobileDock() {
    $('#resource-dock')?.classList.remove('mobile-open');
    $('#mobile-dock-backdrop')?.classList.add('hidden');
  }

  function closeMobileFab() {
    $('#mobile-fab-menu')?.classList.add('hidden');
    $('#mobile-fab-backdrop')?.classList.add('hidden');
    $('#btn-mobile-fab')?.classList.remove('is-open');
  }

  function buildMobileFabMenu() {
    const menu = $('#mobile-fab-menu');
    if (!menu) return;
    const unread = state?.auth?.unreadUpdates || 0;
    const items = [];

    if (isGuestMode) {
      items.push(`<button type="button" class="btn btn-primary" data-fab-click="#btn-mode-toggle">${IC.lock} Admin Login</button>`);
    } else {
      items.push(`<button type="button" class="btn btn-primary" data-fab-click="#btn-add-box">+ Add Box</button>`);
      items.push(`<button type="button" class="btn btn-secondary" data-fab-click="#btn-manage-resources">Crew &amp; Equip</button>`);
      items.push(`<button type="button" class="btn btn-outline" data-fab-click="#btn-admin-updates">Updates${unread > 0 ? ` (${unread})` : ''}</button>`);
      items.push(`<button type="button" class="btn btn-outline" data-fab-click="#btn-admin-accounts">${IC.users} Accounts</button>`);
    }

    items.push(`<button type="button" class="btn btn-outline" data-fab-click="#btn-job-request">${IC.sow} Job Needs</button>`);
    items.push(`<button type="button" class="btn btn-outline" data-fab-click="#btn-user-checkin">${IC.equip} My Equipment</button>`);
    items.push(`<button type="button" class="btn btn-outline" data-fab-click="#btn-share-guest">Share Link</button>`);

    if (deferredInstallPrompt) {
      items.push(`<button type="button" class="btn btn-outline" data-fab-click="#btn-install-pwa">${IC.download} Install App</button>`);
    }
    if (!isGuestMode) {
      items.push(`<button type="button" class="btn btn-danger-outline" data-fab-click="#btn-mode-toggle">${IC.logout} Sign Out</button>`);
    }

    menu.innerHTML = items.join('');
  }

  $('#btn-mobile-fab')?.addEventListener('click', () => {
    const menu = $('#mobile-fab-menu');
    const opening = menu.classList.contains('hidden');
    if (opening) {
      buildMobileFabMenu();
      menu.classList.remove('hidden');
      $('#mobile-fab-backdrop')?.classList.remove('hidden');
      $('#btn-mobile-fab')?.classList.add('is-open');
    } else {
      closeMobileFab();
    }
  });

  $('#mobile-fab-backdrop')?.addEventListener('click', closeMobileFab);

  $('#mobile-fab-menu')?.addEventListener('click', (e) => {
    const targetSel = e.target.closest('[data-fab-click]')?.dataset.fabClick;
    if (!targetSel) return;
    closeMobileFab();
    $(targetSel)?.click();
  });

  $('#btn-mobile-dock')?.addEventListener('click', () => {
    closeMobileFab();
    const dock = $('#resource-dock');
    const backdrop = $('#mobile-dock-backdrop');
    const opening = !dock.classList.contains('mobile-open');
    dock.classList.toggle('mobile-open', opening);
    backdrop.classList.toggle('hidden', !opening);
  });

  $('#mobile-dock-backdrop')?.addEventListener('click', closeMobileDock);

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    $('#btn-install-pwa')?.classList.remove('hidden');
  });

  $('#btn-install-pwa')?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    $('#btn-install-pwa')?.classList.add('hidden');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  // Boot
  bindEvents();
  loadState().then(connectLiveEvents).catch((err) => {
    console.error(err);
    showToast('Could not connect to BoxSched server');
  });
})();

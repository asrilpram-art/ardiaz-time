(() => {
  'use strict';

  /* =========================================================
     KONFIGURASI ALAT & TARGET
  ========================================================= */
  const TOOLS = {
    ARKICK: {
      name: 'ARKICK',
      period: 'daily',
      periodLabel: 'Target Harian',
      image: './assets/arkick.svg',
      color: '#3168F5',
      description: 'Latihan passing, shooting, kontrol bola, dan sundulan.',
      exercises: [
        { id: 'arkick_passing', name: 'Passing', target: 220 },
        { id: 'arkick_shooting', name: 'Shooting', target: 30 },
        { id: 'arkick_lutut', name: 'Kontrol Lutut', target: 10 },
        { id: 'arkick_kaki_luar', name: 'Kontrol Kaki Luar', target: 10 },
        { id: 'arkick_neymar', name: 'Kontrol Neymar', target: 10 },
        { id: 'arkick_kaki_dalam', name: 'Kontrol Kaki Dalam', target: 10 },
        { id: 'arkick_dada', name: 'Kontrol Dada', target: 10 },
        { id: 'arkick_sundulan', name: 'Sundulan', target: 5 },
        { id: 'arkick_half_volley', name: 'Half Volley', target: 10 }
      ]
    },
    ARSPEED: {
      name: 'ARSPEED',
      period: 'weekly',
      periodLabel: 'Target Mingguan (Senin–Minggu)',
      image: './assets/arspeed.svg',
      color: '#FF914D',
      description: 'Latihan kecepatan sprint dengan pencatatan waktu dalam detik.',
      exercises: [
        { id: 'arspeed_sprint_lurus', name: 'Sprint Lurus 20 Meter', target: 5, hasTime: true },
        { id: 'arspeed_sprint_zigzag', name: 'Sprint Zigzag', target: 3, hasTime: true }
      ]
    },
    ARPUNCH: {
      name: 'ARPUNCH',
      period: 'daily',
      periodLabel: 'Target Harian',
      image: './assets/arpunch.svg',
      color: '#19A875',
      description: 'Latihan variasi pukulan untuk kecepatan dan daya tahan.',
      exercises: [
        { id: 'arpunch_lurus', name: 'Tinju Lurus', target: 50 },
        { id: 'arpunch_double', name: 'Tinju Double', target: 20 },
        { id: 'arpunch_duduk', name: 'Tinju Sambil Duduk', target: 50 },
        { id: 'arpunch_berlutut', name: 'Tinju Sambil Berlutut', target: 50 },
        { id: 'arpunch_bergerak', name: 'Tinju Sambil Bergerak', target: 50 }
      ]
    },
    ARSHOOT: {
      name: 'ARSHOOT',
      period: 'daily',
      periodLabel: 'Target Harian',
      image: './assets/arshoot.svg',
      color: '#3168F5',
      description: 'Latihan akurasi passing, shooting, freekick, dan bola chip.',
      exercises: [
        { id: 'arshoot_pass_dalam', name: 'Passing Kaki Dalam', target: 30 },
        { id: 'arshoot_pass_punggung', name: 'Passing Punggung Kaki', target: 20 },
        { id: 'arshoot_shooting', name: 'Shooting', target: 60 },
        { id: 'arshoot_freekick', name: 'Freekick', target: 20 },
        { id: 'arshoot_chip', name: 'Bola Chip', target: 20 }
      ]
    }
  };

  const DAILY_QUOTES = [
    'Konsistensi kecil setiap hari menghasilkan peningkatan besar di lapangan.',
    'Latihan keras mengalahkan bakat ketika bakat tidak berlatih keras.',
    'Setiap repetisi membawa kamu selangkah lebih dekat ke performa terbaik.',
    'Disiplin adalah jembatan antara target dan pencapaian.',
    'Fokus pada progres hari ini, hasil besar akan mengikuti.',
    'Train Smart. Track Progress. Achieve More.',
    'Kecepatan, akurasi, dan ketahanan dibangun dari kebiasaan harian.'
  ];

  /* =========================================================
     UTILITAS TANGGAL & FORMAT
  ========================================================= */
  function toDateStr(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDateStr(str) {
    const [y, m, d] = String(str || '').split('-').map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
  }

  function getWeekBounds(dateObj = new Date()) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const day = d.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const start = new Date(d);
    start.setDate(d.getDate() + diffToMonday);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start: toDateStr(start), end: toDateStr(end), startDate: start, endDate: end };
  }

  function formatDateID(str) {
    const d = parseDateStr(str);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function monthLabelID(year, month) {
    return new Date(year, month, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  /* =========================================================
     PENYIMPANAN (IndexedDB + Fallback Memori/LocalStorage)
  ========================================================= */
  const DB_NAME = 'ArdiazTimeDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'sessions';
  const FALLBACK_KEY = 'ardiaz_sessions_fallback';
  let dbInstance = null;
  let memorySessions = [];

  function readFallbackSessions() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return memorySessions.slice();
    }
  }

  function writeFallbackSessions(list) {
    memorySessions = list.slice();
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(list));
    } catch (_) {
      // Abaikan jika storage penuh atau diblokir
    }
  }

  function openDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('IndexedDB tidak tersedia'));
    }
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
            store.createIndex('date', 'date', { unique: false });
            store.createIndex('tool', 'tool', { unique: false });
          }
        };
        req.onsuccess = (e) => {
          dbInstance = e.target.result;
          resolve(dbInstance);
        };
        req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB'));
      } catch (err) {
        reject(err);
      }
    });
  }

  async function dbGetAll() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return readFallbackSessions();
    }
  }

  async function dbAdd(record) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).add(record);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      const list = readFallbackSessions();
      const nextId = list.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
      const item = Object.assign({}, record, { id: nextId });
      list.push(item);
      writeFallbackSessions(list);
      return nextId;
    }
  }

  async function dbPut(record) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).put(record);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      const list = readFallbackSessions().map((x) => (x.id === record.id ? record : x));
      writeFallbackSessions(list);
      return record.id;
    }
  }

  async function dbDelete(id) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      const list = readFallbackSessions().filter((x) => x.id !== id);
      writeFallbackSessions(list);
    }
  }

  async function dbClearAndBulkAdd(items) {
    const cleanItems = items.map((item, idx) => ({
      id: idx + 1,
      date: item.date,
      tool: item.tool,
      exerciseId: item.exerciseId,
      exerciseName: item.exerciseName,
      reps: Number(item.reps) || 0,
      sprintTime: item.sprintTime !== null && item.sprintTime !== undefined && item.sprintTime !== '' ? Number(item.sprintTime) : null,
      note: item.note || '',
      createdAt: item.createdAt || new Date().toISOString()
    }));

    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.clear();
        for (const item of cleanItems) {
          const copy = Object.assign({}, item);
          delete copy.id;
          store.add(copy);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      writeFallbackSessions(cleanItems);
    }
  }

  /* =========================================================
     STATE
  ========================================================= */
  let sessions = [];
  let draftCounts = {};
  let draftDates = {};
  let trendMode = 'weekly';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let chart7 = null;
  let chartTools = null;
  let chartTrend = null;
  let deferredInstallPrompt = null;
  let lastReminderDate = '';

  /* =========================================================
     TOAST & MODALS
  ========================================================= */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  document.addEventListener('click', (e) => {
    const closeId = e.target.getAttribute('data-close');
    if (closeId) closeModal(closeId);
    if (e.target.classList.contains('modal-backdrop')) {
      e.target.classList.remove('open');
    }
  });

  /* =========================================================
     THEME
  ========================================================= */
  function initTheme() {
    let saved = 'light';
    try {
      saved = localStorage.getItem('ardiaz_theme') || 'light';
    } catch (_) {
      saved = 'light';
    }
    document.documentElement.setAttribute('data-theme', saved);
    const themeBtn = document.getElementById('themeBtn');
    if (themeBtn) themeBtn.textContent = saved === 'dark' ? '☀️' : '🌙';
  }

  const themeBtnEl = document.getElementById('themeBtn');
  if (themeBtnEl) {
    themeBtnEl.addEventListener('click', () => {
      const curr = document.documentElement.getAttribute('data-theme');
      const next = curr === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('ardiaz_theme', next);
      } catch (_) {}
      themeBtnEl.textContent = next === 'dark' ? '☀️' : '🌙';
      renderCharts();
    });
  }

  /* =========================================================
     NAVIGATION
  ========================================================= */
  function switchView(viewName) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === viewName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (viewName === 'home') renderHome();
    else renderToolView(viewName);
  }

  window.__switchView = switchView;

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  const goHistoryBtnEl = document.getElementById('goHistoryBtn');
  if (goHistoryBtnEl) {
    goHistoryBtnEl.addEventListener('click', () => {
      const sec = document.getElementById('historySection');
      if (sec) sec.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* =========================================================
     HITUNG STATISTIK
  ========================================================= */
  function getDailyTotalForExercise(exerciseId, dateStr) {
    return sessions
      .filter((s) => s.exerciseId === exerciseId && s.date === dateStr)
      .reduce((acc, s) => acc + Number(s.reps || 0), 0);
  }

  function getWeeklyTotalForExercise(exerciseId, refDate = new Date()) {
    const { start, end } = getWeekBounds(refDate);
    return sessions
      .filter((s) => s.exerciseId === exerciseId && s.date >= start && s.date <= end)
      .reduce((acc, s) => acc + Number(s.reps || 0), 0);
  }

  function getToolCompletion(toolKey, dateStr = toDateStr()) {
    const tool = TOOLS[toolKey];
    let pctSum = 0;
    let metCount = 0;
    tool.exercises.forEach((ex) => {
      const done = tool.period === 'weekly'
        ? getWeeklyTotalForExercise(ex.id, parseDateStr(dateStr))
        : getDailyTotalForExercise(ex.id, dateStr);
      const pct = Math.min(100, (done / ex.target) * 100);
      pctSum += pct;
      if (done >= ex.target) metCount++;
    });
    const avgPct = Math.round(pctSum / tool.exercises.length);
    return { avgPct, metCount, totalEx: tool.exercises.length };
  }

  function isDailyTargetAchieved(dateStr) {
    const dailyTools = ['ARKICK', 'ARPUNCH', 'ARSHOOT'];
    return dailyTools.every((tk) => getToolCompletion(tk, dateStr).avgPct >= 100);
  }

  function isAnyDailyTargetAchieved(dateStr) {
    const dailyTools = ['ARKICK', 'ARPUNCH', 'ARSHOOT'];
    return dailyTools.some((tk) => {
      const hasReps = sessions.some((s) => s.tool === tk && s.date === dateStr);
      return hasReps && getToolCompletion(tk, dateStr).avgPct >= 100;
    });
  }

  function getActiveDatesSet() {
    return new Set(sessions.map((s) => s.date));
  }

  function computeStreak() {
    const active = getActiveDatesSet();
    let streak = 0;
    let cursor = new Date();
    const todayStr = toDateStr(cursor);
    if (!active.has(todayStr)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (active.has(toDateStr(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function computeBestDailyRecord() {
    const byDate = {};
    sessions.forEach((s) => {
      byDate[s.date] = (byDate[s.date] || 0) + Number(s.reps || 0);
    });
    let bestDate = null;
    let bestReps = 0;
    for (const [d, r] of Object.entries(byDate)) {
      if (r > bestReps) {
        bestReps = r;
        bestDate = d;
      }
    }
    return { bestDate, bestReps };
  }

  /* =========================================================
     RENDER TOOL VIEW
  ========================================================= */
  function renderToolView(toolKey) {
    const tool = TOOLS[toolKey];
    const container = document.getElementById(`view-${toolKey}`);
    if (!tool || !container) return;

    const today = toDateStr();
    const week = getWeekBounds(new Date());
    const completion = getToolCompletion(toolKey, today);

    let html = `
      <div class="product-hero">
        <img src="${tool.image}" alt="Foto produk ${tool.name}" />
        <div class="product-hero-meta">
          <div>
            <h2 style="font-size:20px;font-weight:800;">${tool.name}</h2>
            <div class="card-subtitle">${tool.description}</div>
          </div>
          <span class="badge ${tool.period === 'weekly' ? 'badge-orange' : 'badge-blue'}">
            ${tool.periodLabel}: ${completion.avgPct}%
          </span>
        </div>
      </div>

      <div class="exercise-grid">
    `;

    tool.exercises.forEach((ex) => {
      const done = tool.period === 'weekly'
        ? getWeeklyTotalForExercise(ex.id, new Date())
        : getDailyTotalForExercise(ex.id, today);
      const rawPct = Math.round((done / ex.target) * 100);
      const barPct = Math.min(100, rawPct);
      const draft = draftCounts[ex.id] ?? 0;
      const chosenDate = draftDates[ex.id] || today;
      const isDone = done >= ex.target;
      const barClass = isDone ? 'green' : (tool.period === 'weekly' ? 'orange' : '');

      html += `
        <div class="exercise-card ${isDone ? 'done' : ''}">
          <div class="exercise-top">
            <div>
              <div class="exercise-name">${ex.name}</div>
              <div class="exercise-target">Target ${tool.period === 'weekly' ? 'Mingguan' : 'Harian'}: <strong>${ex.target}</strong> kali</div>
            </div>
            <span class="badge ${isDone ? 'badge-green' : 'badge-blue'}">${rawPct}%</span>
          </div>

          <div class="progress-wrap">
            <div class="progress-row">
              <span>Tercapai (${tool.period === 'weekly' ? 'Minggu Ini' : 'Hari Ini'}): <strong>${done}</strong> / ${ex.target}</span>
              <span>${isDone ? 'Target Tercapai ✓' : `Sisa ${Math.max(0, ex.target - done)}`}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${barClass}" style="width:${barPct}%"></div>
            </div>
          </div>

          <div class="counter-row">
            <button class="counter-btn minus" type="button" data-action="dec" data-ex="${ex.id}" aria-label="Kurangi">−</button>
            <input class="counter-input" type="number" min="0" step="1" id="input-${ex.id}" data-ex="${ex.id}" value="${draft}" aria-label="Jumlah repetisi ${ex.name}" />
            <button class="counter-btn plus" type="button" data-action="inc" data-ex="${ex.id}" aria-label="Tambah">+</button>
          </div>

          <div class="extra-inputs">
            <input class="input" type="date" id="date-${ex.id}" data-date-ex="${ex.id}" value="${chosenDate}" max="${today}" aria-label="Tanggal latihan ${ex.name}" />
          </div>

          <div class="extra-inputs ${ex.hasTime ? 'two-col' : ''}">
            ${ex.hasTime ? `<input class="input" type="number" min="0" step="0.01" id="time-${ex.id}" placeholder="Waktu sprint (detik)" />` : ''}
            <input class="input" type="text" id="note-${ex.id}" placeholder="Catatan sesi (mis: Pagi / Sore)" />
          </div>

          <div class="btn-row">
            <button class="btn btn-primary" type="button" data-action="save" data-tool="${toolKey}" data-ex="${ex.id}">💾 Simpan Sesi</button>
            <button class="btn btn-ghost" type="button" data-action="reset" data-ex="${ex.id}">Reset</button>
          </div>
        </div>
      `;
    });

    html += `</div>`;

    const periodSessions = sessions
      .filter((s) => s.tool === toolKey && (tool.period === 'weekly' ? (s.date >= week.start && s.date <= week.end) : s.date === today))
      .sort((a, b) => (b.id || 0) - (a.id || 0));

    html += `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Sesi ${tool.name} (${tool.period === 'weekly' ? 'Minggu Ini' : 'Hari Ini'})</h3>
            <div class="card-subtitle">Setiap sesi disimpan terpisah dan dijumlahkan otomatis ke total</div>
          </div>
          <span class="badge">${periodSessions.length} sesi</span>
        </div>
        <div class="session-list">
    `;

    if (periodSessions.length === 0) {
      html += `<div class="muted-empty">Belum ada sesi ${tool.name} tercatat pada periode ini.</div>`;
    } else {
      periodSessions.forEach((s) => {
        const timeText = s.sprintTime !== null && s.sprintTime !== undefined ? ` • ⏱ ${s.sprintTime} dtk` : '';
        const noteText = s.note ? ` • ${escapeHtml(s.note)}` : '';
        html += `
          <div class="session-item">
            <div>
              <strong>${escapeHtml(s.exerciseName)}</strong> — <span style="color:var(--blue);font-weight:800;">${s.reps} rep</span>${timeText}
              <div style="font-size:11px;color:var(--text-muted);">${formatDateID(s.date)}${noteText}</div>
            </div>
            <div class="btn-row">
              <button class="btn btn-ghost btn-sm" type="button" data-action="edit-session" data-id="${s.id}">Edit</button>
              <button class="btn btn-danger btn-sm" type="button" data-action="delete-session" data-id="${s.id}">Hapus</button>
            </div>
          </div>
        `;
      });
    }

    html += `</div></div>`;
    container.innerHTML = html;
  }

  /* =========================================================
     EVENT DELEGATION AKSI LATIHAN
  ========================================================= */
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'inc' || action === 'dec') {
      const exId = btn.dataset.ex;
      const inp = document.getElementById(`input-${exId}`);
      if (!inp) return;
      let val = Number(inp.value) || 0;
      val = action === 'inc' ? val + 1 : Math.max(0, val - 1);
      inp.value = val;
      draftCounts[exId] = val;
    } else if (action === 'reset') {
      const exId = btn.dataset.ex;
      const today = toDateStr();
      const inp = document.getElementById(`input-${exId}`);
      if (inp) inp.value = 0;
      const dInp = document.getElementById(`date-${exId}`);
      if (dInp) dInp.value = today;
      const tInp = document.getElementById(`time-${exId}`);
      if (tInp) tInp.value = '';
      const nInp = document.getElementById(`note-${exId}`);
      if (nInp) nInp.value = '';
      draftCounts[exId] = 0;
      draftDates[exId] = today;
    } else if (action === 'save') {
      const toolKey = btn.dataset.tool;
      const exId = btn.dataset.ex;
      const tool = TOOLS[toolKey];
      const ex = tool && tool.exercises.find((x) => x.id === exId);
      const inp = document.getElementById(`input-${exId}`);
      if (!ex || !inp) return;

      const reps = Math.floor(Number(inp.value) || 0);
      if (reps <= 0) {
        showToast('Masukkan jumlah repetisi minimal 1.');
        inp.focus();
        return;
      }
      const dInp = document.getElementById(`date-${exId}`);
      const chosenDate = (dInp && dInp.value) ? dInp.value : toDateStr();
      const tInp = document.getElementById(`time-${exId}`);
      const sprintTime = tInp && tInp.value !== '' ? Number(tInp.value) : null;
      const nInp = document.getElementById(`note-${exId}`);
      const note = nInp ? nInp.value.trim() : '';

      const record = {
        date: chosenDate,
        tool: toolKey,
        exerciseId: ex.id,
        exerciseName: ex.name,
        reps,
        sprintTime,
        note,
        createdAt: new Date().toISOString()
      };

      await dbAdd(record);
      draftCounts[exId] = 0;
      delete draftDates[exId];
      await reloadAndRender(toolKey);
      showToast(`Tersimpan (${formatDateID(chosenDate)}): ${ex.name} (${reps} rep)`);
    } else if (action === 'delete-session') {
      const id = Number(btn.dataset.id);
      if (confirm('Hapus sesi latihan ini?')) {
        await dbDelete(id);
        const activeNav = document.querySelector('.nav-item.active');
        const activeView = activeNav ? activeNav.dataset.view : 'home';
        await reloadAndRender(activeView);
        showToast('Sesi dihapus.');
      }
    } else if (action === 'edit-session') {
      const id = Number(btn.dataset.id);
      const s = sessions.find((x) => x.id === id);
      if (!s) return;
      document.getElementById('editId').value = s.id;
      document.getElementById('editDate').value = s.date;
      document.getElementById('editReps').value = s.reps;
      document.getElementById('editNote').value = s.note || '';
      const sprintGrp = document.getElementById('editSprintGroup');
      if (s.tool === 'ARSPEED') {
        sprintGrp.style.display = 'block';
        document.getElementById('editSprintTime').value = s.sprintTime ?? '';
      } else {
        sprintGrp.style.display = 'none';
      }
      openModal('editModal');
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.classList.contains('counter-input')) {
      const exId = e.target.dataset.ex;
      draftCounts[exId] = Math.max(0, Math.floor(Number(e.target.value) || 0));
    }
  });

  document.addEventListener('change', (e) => {
    const exId = e.target.dataset.dateEx;
    if (exId) {
      draftDates[exId] = e.target.value || toDateStr();
    }
  });

  const editFormEl = document.getElementById('editForm');
  if (editFormEl) {
    editFormEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = Number(document.getElementById('editId').value);
      const existing = sessions.find((x) => x.id === id);
      if (!existing) return;
      existing.date = document.getElementById('editDate').value;
      existing.reps = Math.max(1, Math.floor(Number(document.getElementById('editReps').value) || 1));
      existing.note = document.getElementById('editNote').value.trim();
      if (existing.tool === 'ARSPEED') {
        const tv = document.getElementById('editSprintTime').value;
        existing.sprintTime = tv !== '' ? Number(tv) : null;
      }
      await dbPut(existing);
      closeModal('editModal');
      const activeNav = document.querySelector('.nav-item.active');
      const activeView = activeNav ? activeNav.dataset.view : 'home';
      await reloadAndRender(activeView);
      showToast('Perubahan disimpan.');
    });
  }

  /* =========================================================
     HOME DASHBOARD
  ========================================================= */
  function renderHome() {
    const today = toDateStr();
    const week = getWeekBounds(new Date());
    const monthPrefix = today.slice(0, 7);

    const todaySessions = sessions.filter((s) => s.date === today);
    const todayReps = todaySessions.reduce((a, s) => a + Number(s.reps || 0), 0);
    const weekReps = sessions.filter((s) => s.date >= week.start && s.date <= week.end).reduce((a, s) => a + Number(s.reps || 0), 0);
    const monthReps = sessions.filter((s) => s.date.startsWith(monthPrefix)).reduce((a, s) => a + Number(s.reps || 0), 0);

    const pcts = Object.keys(TOOLS).map((tk) => getToolCompletion(tk, today).avgPct);
    const avgPct = Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
    const streak = computeStreak();

    const setText = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setText('kpiTodayReps', todayReps.toLocaleString('id-ID'));
    setText('kpiTodaySessions', String(todaySessions.length));
    setText('kpiTargetPct', `${avgPct}%`);
    setText('kpiStreak', `${streak} hari`);
    setText('kpiWeekReps', weekReps.toLocaleString('id-ID'));
    setText('kpiMonthReps', monthReps.toLocaleString('id-ID'));

    const dayIdx = new Date().getDate() % DAILY_QUOTES.length;
    setText('dailyQuote', DAILY_QUOTES[dayIdx]);
    const statusEl = document.getElementById('motivationStatus');
    if (statusEl) {
      if (avgPct >= 100) statusEl.textContent = 'Luar biasa! Seluruh target alat tercapai! 🏆';
      else if (todayReps > 0) statusEl.textContent = `Bagus! Kamu sudah mencatat ${todayReps} repetisi hari ini. Teruskan!`;
      else statusEl.textContent = 'Mulai sesi latihan pertamamu hari ini!';
    }

    const listEl = document.getElementById('toolProgressList');
    if (listEl) {
      listEl.innerHTML = Object.keys(TOOLS).map((tk) => {
        const tool = TOOLS[tk];
        const comp = getToolCompletion(tk, today);
        const fillClass = comp.avgPct >= 100 ? 'green' : (tool.period === 'weekly' ? 'orange' : '');
        return `
          <div class="stat-tile" style="cursor:pointer;" onclick="window.__switchView('${tk}')">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <strong>${tool.name}</strong>
              <span class="badge ${comp.avgPct >= 100 ? 'badge-green' : 'badge-blue'}">${comp.avgPct}%</span>
            </div>
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px;">
              ${comp.metCount}/${comp.totalEx} gerakan tercapai (${tool.period === 'weekly' ? 'Mingguan' : 'Harian'})
            </div>
            <div class="progress-track">
              <div class="progress-fill ${fillClass}" style="width:${Math.min(100, comp.avgPct)}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    renderCharts();
    renderCalendar();
    renderAchievements();
    renderAnalytics();
    populateExerciseFilter();
    renderHistory();
  }

  /* =========================================================
     CHARTS (Chart.js)
  ========================================================= */
  function renderCharts() {
    if (typeof Chart === 'undefined') return;
    const c7El = document.getElementById('chart7Days');
    const cToolsEl = document.getElementById('chartTools');
    const cTrendEl = document.getElementById('chartTrend');
    if (!c7El || !cToolsEl || !cTrendEl) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#CBD5E1' : '#475569';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(16,28,53,0.07)';

    const labels7 = [];
    const data7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = toDateStr(d);
      labels7.push(d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' }));
      data7.push(sessions.filter((s) => s.date === ds).reduce((a, s) => a + Number(s.reps || 0), 0));
    }

    if (chart7) chart7.destroy();
    chart7 = new Chart(c7El, {
      type: 'bar',
      data: {
        labels: labels7,
        datasets: [{
          label: 'Repetisi',
          data: data7,
          backgroundColor: '#3168F5',
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
        }
      }
    });

    const monthPrefix = toDateStr().slice(0, 7);
    const toolKeys = Object.keys(TOOLS);
    const toolTotals = toolKeys.map((tk) =>
      sessions.filter((s) => s.tool === tk && s.date.startsWith(monthPrefix)).reduce((a, s) => a + Number(s.reps || 0), 0)
    );

    if (chartTools) chartTools.destroy();
    chartTools = new Chart(cToolsEl, {
      type: 'doughnut',
      data: {
        labels: toolKeys,
        datasets: [{
          data: toolTotals.some((v) => v > 0) ? toolTotals : [1, 1, 1, 1],
          backgroundColor: toolTotals.some((v) => v > 0)
            ? ['#3168F5', '#FF914D', '#19A875', '#101C35']
            : ['#CBD5E1', '#CBD5E1', '#CBD5E1', '#CBD5E1'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: textColor, boxWidth: 12 } }
        }
      }
    });

    const tLabels = [];
    const tData = [];
    if (trendMode === 'weekly') {
      for (let w = 5; w >= 0; w--) {
        const ref = new Date();
        ref.setDate(ref.getDate() - w * 7);
        const wb = getWeekBounds(ref);
        tLabels.push(`M-${w === 0 ? 'Ini' : w}`);
        tData.push(sessions.filter((s) => s.date >= wb.start && s.date <= wb.end).reduce((a, s) => a + Number(s.reps || 0), 0));
      }
    } else {
      for (let m = 5; m >= 0; m--) {
        const ref = new Date();
        ref.setMonth(ref.getMonth() - m, 1);
        const prefix = toDateStr(ref).slice(0, 7);
        tLabels.push(ref.toLocaleDateString('id-ID', { month: 'short' }));
        tData.push(sessions.filter((s) => s.date.startsWith(prefix)).reduce((a, s) => a + Number(s.reps || 0), 0));
      }
    }

    if (chartTrend) chartTrend.destroy();
    chartTrend = new Chart(cTrendEl, {
      type: 'line',
      data: {
        labels: tLabels,
        datasets: [{
          label: trendMode === 'weekly' ? 'Repetisi Mingguan' : 'Repetisi Bulanan',
          data: tData,
          borderColor: '#19A875',
          backgroundColor: 'rgba(25, 168, 117, 0.16)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#19A875'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
        }
      }
    });
  }

  const trendWeeklyBtnEl = document.getElementById('trendWeeklyBtn');
  const trendMonthlyBtnEl = document.getElementById('trendMonthlyBtn');
  if (trendWeeklyBtnEl && trendMonthlyBtnEl) {
    trendWeeklyBtnEl.addEventListener('click', () => {
      trendMode = 'weekly';
      trendWeeklyBtnEl.className = 'btn btn-primary btn-sm';
      trendMonthlyBtnEl.className = 'btn btn-ghost btn-sm';
      renderCharts();
    });
    trendMonthlyBtnEl.addEventListener('click', () => {
      trendMode = 'monthly';
      trendMonthlyBtnEl.className = 'btn btn-primary btn-sm';
      trendWeeklyBtnEl.className = 'btn btn-ghost btn-sm';
      renderCharts();
    });
  }

  /* =========================================================
     CALENDAR
  ========================================================= */
  function renderCalendar() {
    const labelEl = document.getElementById('calMonthLabel');
    const grid = document.getElementById('calendarGrid');
    if (!labelEl || !grid) return;

    labelEl.textContent = monthLabelID(calYear, calMonth);
    const heads = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    let html = heads.map((h) => `<div class="cal-head">${h}</div>`).join('');

    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const todayStr = toDateStr();

    for (let i = 0; i < offset; i++) {
      html += `<div class="cal-day empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const ds = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const daySessions = sessions.filter((s) => s.date === ds);
      let cls = 'status-none';
      if (daySessions.length > 0) {
        cls = isAnyDailyTargetAchieved(ds) ? 'status-done' : 'status-partial';
      }
      if (ds === todayStr) cls += ' today';
      html += `<button class="cal-day ${cls}" type="button" data-cal-date="${ds}">${day}</button>`;
    }

    grid.innerHTML = html;
  }

  const calPrevBtnEl = document.getElementById('calPrevBtn');
  const calNextBtnEl = document.getElementById('calNextBtn');
  if (calPrevBtnEl) {
    calPrevBtnEl.addEventListener('click', () => {
      calMonth--;
      if (calMonth < 0) { calMonth = 11; calYear--; }
      renderCalendar();
    });
  }
  if (calNextBtnEl) {
    calNextBtnEl.addEventListener('click', () => {
      calMonth++;
      if (calMonth > 11) { calMonth = 0; calYear++; }
      renderCalendar();
    });
  }

  const calGridEl = document.getElementById('calendarGrid');
  if (calGridEl) {
    calGridEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-cal-date]');
      if (!btn) return;
      const ds = btn.dataset.calDate;
      const list = sessions.filter((s) => s.date === ds);
      document.getElementById('dayModalTitle').textContent = `Aktivitas ${formatDateID(ds)}`;
      const body = document.getElementById('dayModalBody');
      if (list.length === 0) {
        body.innerHTML = `<div class="muted-empty">Belum ada latihan tercatat pada tanggal ini.</div>`;
      } else {
        const total = list.reduce((a, s) => a + Number(s.reps || 0), 0);
        body.innerHTML = `
          <div style="margin-bottom:10px;font-size:13px;">Total Repetisi: <strong>${total}</strong> (${list.length} sesi)</div>
          <div class="session-list">
            ${list.map((s) => `
              <div class="session-item">
                <div>
                  <span class="badge badge-blue">${s.tool}</span> <strong>${escapeHtml(s.exerciseName)}</strong>
                  <div style="font-size:12px;color:var(--text-muted);">${s.reps} rep${s.sprintTime !== null && s.sprintTime !== undefined ? ` • ${s.sprintTime} dtk` : ''}${s.note ? ` • ${escapeHtml(s.note)}` : ''}</div>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }
      openModal('dayModal');
    });
  }

  /* =========================================================
     ACHIEVEMENTS & ANALYTICS
  ========================================================= */
  function renderAchievements() {
    const badgeLabel = document.getElementById('badgeCountLabel');
    const achGrid = document.getElementById('achievementGrid');
    if (!badgeLabel || !achGrid) return;

    const active = getActiveDatesSet();
    const streak = computeStreak();
    const monthPrefix = toDateStr().slice(0, 7);
    const activeDaysThisMonth = Array.from(active).filter((d) => d.startsWith(monthPrefix)).length;
    const best = computeBestDailyRecord();

    const badges = [
      { icon: '🏅', title: 'First Workout', desc: 'Simpan sesi latihan pertama', unlocked: sessions.length >= 1 },
      { icon: '🔥', title: 'Daily Champion', desc: 'Capai 100% target harian', unlocked: Array.from(active).some((d) => isDailyTargetAchieved(d)) },
      { icon: '⚡', title: 'Three-Day Streak', desc: '3 hari aktif berturut-turut', unlocked: streak >= 3 },
      { icon: '🌟', title: 'Seven-Day Streak', desc: '7 hari aktif berturut-turut', unlocked: streak >= 7 },
      { icon: '📅', title: 'Monthly Consistency', desc: 'Minimal 20 hari aktif/bulan', unlocked: activeDaysThisMonth >= 20 },
      { icon: '🏆', title: 'Weekly Champion', desc: 'Target mingguan ARSPEED 100%', unlocked: getToolCompletion('ARSPEED', toDateStr()).avgPct >= 100 },
      { icon: '🚀', title: 'Personal Record', desc: best.bestReps > 0 ? `Rekor: ${best.bestReps} rep/hari` : 'Belum ada rekor', unlocked: best.bestReps > 0 }
    ];

    const unlockedCount = badges.filter((b) => b.unlocked).length;
    badgeLabel.textContent = `${unlockedCount} / ${badges.length} Terbuka`;
    achGrid.innerHTML = badges.map((b) => `
      <div class="achievement-card ${b.unlocked ? 'unlocked' : ''}">
        <div class="achievement-icon">${b.icon}</div>
        <div class="achievement-title">${b.title}</div>
        <div class="achievement-desc">${b.desc}</div>
      </div>
    `).join('');
  }

  function renderAnalytics() {
    const grid = document.getElementById('analyticsGrid');
    if (!grid) return;

    const thisWeek = getWeekBounds(new Date());
    const prevRef = new Date();
    prevRef.setDate(prevRef.getDate() - 7);
    const prevWeek = getWeekBounds(prevRef);

    const wThis = sessions.filter((s) => s.date >= thisWeek.start && s.date <= thisWeek.end).reduce((a, s) => a + Number(s.reps || 0), 0);
    const wPrev = sessions.filter((s) => s.date >= prevWeek.start && s.date <= prevWeek.end).reduce((a, s) => a + Number(s.reps || 0), 0);
    const diff = wThis - wPrev;
    const diffText = diff >= 0 ? `+${diff} vs minggu lalu` : `${diff} vs minggu lalu`;

    const exCount = {};
    sessions.forEach((s) => {
      exCount[s.exerciseName] = (exCount[s.exerciseName] || 0) + Number(s.reps || 0);
    });
    let topEx = '-';
    let topVal = 0;
    for (const [k, v] of Object.entries(exCount)) {
      if (v > topVal) { topVal = v; topEx = k; }
    }

    const totalByTool = Object.keys(TOOLS).map((tk) => {
      const sum = sessions.filter((s) => s.tool === tk).reduce((a, s) => a + Number(s.reps || 0), 0);
      return `${tk}: ${sum}`;
    }).join(' • ');

    const activeDays = getActiveDatesSet().size;
    const avgPct = Math.round(Object.keys(TOOLS).map((tk) => getToolCompletion(tk, toDateStr()).avgPct).reduce((a, b) => a + b, 0) / 4);

    grid.innerHTML = `
      <div class="stat-tile">
        <div class="stat-tile-label">Minggu Ini vs Lalu</div>
        <div class="stat-tile-value">${wThis} rep</div>
        <div style="font-size:11px;color:${diff >= 0 ? 'var(--green)' : 'var(--orange)'};font-weight:700;">${diffText}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">Gerakan Terbanyak</div>
        <div class="stat-tile-value" style="font-size:15px;">${escapeHtml(topEx)}</div>
        <div style="font-size:11px;color:var(--text-muted);">${topVal} repetisi total</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">Jumlah Hari Aktif</div>
        <div class="stat-tile-value">${activeDays} hari</div>
        <div style="font-size:11px;color:var(--text-muted);">Seluruh riwayat</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">Pencapaian Target</div>
        <div class="stat-tile-value">${avgPct}%</div>
        <div style="font-size:11px;color:var(--text-muted);">Rata-rata 4 alat</div>
      </div>
      <div class="stat-tile" style="grid-column: span 2;">
        <div class="stat-tile-label">Total Repetisi per Alat</div>
        <div class="stat-tile-value" style="font-size:14px;">${totalByTool}</div>
      </div>
    `;
  }

  /* =========================================================
     RIWAYAT & BACKUP
  ========================================================= */
  function populateExerciseFilter() {
    const toolEl = document.getElementById('filterTool');
    const sel = document.getElementById('filterExercise');
    if (!toolEl || !sel) return;

    const toolVal = toolEl.value;
    const prev = sel.value;
    const opts = ['<option value="">Semua Gerakan</option>'];
    const keys = toolVal ? [toolVal] : Object.keys(TOOLS);
    keys.forEach((tk) => {
      TOOLS[tk].exercises.forEach((ex) => {
        opts.push(`<option value="${ex.id}">${ex.name} (${tk})</option>`);
      });
    });
    sel.innerHTML = opts.join('');
    if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
  }

  function renderHistory() {
    const tbody = document.getElementById('historyTableBody');
    if (!tbody) return;

    const fTool = document.getElementById('filterTool')?.value || '';
    const fEx = document.getElementById('filterExercise')?.value || '';
    const fDate = document.getElementById('filterDate')?.value || '';

    const filtered = sessions
      .filter((s) => (!fTool || s.tool === fTool) && (!fEx || s.exerciseId === fEx) && (!fDate || s.date === fDate))
      .sort((a, b) => (b.date.localeCompare(a.date)) || ((b.id || 0) - (a.id || 0)));

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="muted-empty">Tidak ada data latihan yang cocok.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map((s) => `
      <tr>
        <td>${formatDateID(s.date)}</td>
        <td><span class="badge badge-blue">${s.tool}</span></td>
        <td><strong>${escapeHtml(s.exerciseName)}</strong></td>
        <td>${s.reps}</td>
        <td>${s.sprintTime !== null && s.sprintTime !== undefined ? s.sprintTime : '-'}</td>
        <td>${escapeHtml(s.note || '-')}</td>
        <td>
          <button class="btn btn-ghost btn-sm" type="button" data-action="edit-session" data-id="${s.id}">Edit</button>
          <button class="btn btn-danger btn-sm" type="button" data-action="delete-session" data-id="${s.id}">Hapus</button>
        </td>
      </tr>
    `).join('');
  }

  document.getElementById('filterTool')?.addEventListener('change', () => {
    populateExerciseFilter();
    renderHistory();
  });
  document.getElementById('filterExercise')?.addEventListener('change', renderHistory);
  document.getElementById('filterDate')?.addEventListener('change', renderHistory);
  document.getElementById('clearFiltersBtn')?.addEventListener('click', () => {
    const ft = document.getElementById('filterTool');
    const fd = document.getElementById('filterDate');
    if (ft) ft.value = '';
    if (fd) fd.value = '';
    populateExerciseFilter();
    const fe = document.getElementById('filterExercise');
    if (fe) fe.value = '';
    renderHistory();
  });

  function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
    const headers = ['tanggal', 'alat', 'gerakan', 'repetisi', 'waktu_detik', 'catatan'];
    const rows = sessions.map((s) => [
      s.date,
      s.tool,
      `"${String(s.exerciseName || '').replace(/"/g, '""')}"`,
      s.reps,
      s.sprintTime ?? '',
      `"${String(s.note || '').replace(/"/g, '""')}"`
    ].join(','));
    downloadFile([headers.join(','), ...rows].join('\n'), `ardiaz-time-${toDateStr()}.csv`, 'text/csv;charset=utf-8');
    showToast('Ekspor CSV berhasil!');
  });

  document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
    const payload = {
      app: 'ARDIAZ Time',
      exportedAt: new Date().toISOString(),
      version: 1,
      sessions
    };
    downloadFile(JSON.stringify(payload, null, 2), `ardiaz-time-backup-${toDateStr()}.json`, 'application/json');
    showToast('Backup JSON berhasil!');
  });

  document.getElementById('importJsonBtn')?.addEventListener('click', () => {
    document.getElementById('importJsonInput')?.click();
  });

  document.getElementById('importJsonInput')?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : parsed.sessions;
      if (!Array.isArray(items)) throw new Error('Format JSON tidak valid');
      await dbClearAndBulkAdd(items);
      const activeNav = document.querySelector('.nav-item.active');
      await reloadAndRender(activeNav ? activeNav.dataset.view : 'home');
      showToast(`Restore berhasil: ${items.length} sesi dimuat.`);
    } catch (err) {
      alert('Gagal mengimpor JSON: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  /* =========================================================
     REMINDER & NOTIFIKASI
  ========================================================= */
  function loadReminderSettings() {
    let enabled = false;
    let time = '16:00';
    try {
      enabled = localStorage.getItem('ardiaz_rem_enabled') === '1';
      time = localStorage.getItem('ardiaz_rem_time') || '16:00';
    } catch (_) {}
    const enEl = document.getElementById('reminderEnabled');
    const tmEl = document.getElementById('reminderTime');
    if (enEl) enEl.checked = enabled;
    if (tmEl) tmEl.value = time;
  }

  document.getElementById('reminderBtn')?.addEventListener('click', () => {
    loadReminderSettings();
    openModal('reminderModal');
  });

  document.getElementById('saveReminderBtn')?.addEventListener('click', async () => {
    const enabled = Boolean(document.getElementById('reminderEnabled')?.checked);
    const time =

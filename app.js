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
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function getWeekBounds(dateObj = new Date()) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const day = d.getDay(); // 0=Minggu, 1=Senin...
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

  /* =========================================================
     INDEXEDDB HELPER
  ========================================================= */
  const DB_NAME = 'ArdiazTimeDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'sessions';
  let dbInstance = null;

  function openDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    return new Promise((resolve, reject) => {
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
      req.onerror = () => reject(req.error);
    });
  }

  async function dbGetAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbAdd(record) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).add(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbPut(record) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbDelete(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function dbClearAndBulkAdd(items) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const item of items) {
        const clean = {
          date: item.date,
          tool: item.tool,
          exerciseId: item.exerciseId,
          exerciseName: item.exerciseName,
          reps: Number(item.reps) || 0,
          sprintTime: item.sprintTime !== null && item.sprintTime !== undefined && item.sprintTime !== '' ? Number(item.sprintTime) : null,
          note: item.note || '',
          createdAt: item.createdAt || new Date().toISOString()
        };
        store.add(clean);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  /* =========================================================
     STATE
  ========================================================= */
  let sessions = [];
  let draftCounts = {}; // temporary counter values per exercise
  let draftDates = {}; // temporary chosen date per exercise
  let trendMode = 'weekly';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let chart7 = null, chartTools = null, chartTrend = null;
  let deferredInstallPrompt = null;
  let lastReminderDate = '';

  /* =========================================================
     TOAST & MODALS
  ========================================================= */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function openModal(id) {
    document.getElementById(id).classList.add('open');
  }
  function closeModal(id) {
    document.getElementById(id).classList.remove('open');
  }

  document.addEventListener('click', (e) => {
    const closeId = e.target.getAttribute('data-close');
    if (closeId) closeModal(closeId);
    if (e.target.classList.contains('modal-backdrop')) {
      e.target.classList.remove('open');
    }
  });

  /* =========================================================
     THEME (LocalStorage)
  ========================================================= */
  function initTheme() {
    const saved = localStorage.getItem('ardiaz_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    document.getElementById('themeBtn').textContent = saved === 'dark' ? '☀️' : '🌙';
  }

  document.getElementById('themeBtn').addEventListener('click', () => {
    const curr = document.documentElement.getAttribute('data-theme');
    const next = curr === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('ardiaz_theme', next);
    document.getElementById('themeBtn').textContent = next === 'dark' ? '☀️' : '🌙';
    renderCharts();
  });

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

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('goHistoryBtn').addEventListener('click', () => {
    document.getElementById('historySection').scrollIntoView({ behavior: 'smooth' });
  });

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
    let bestDate = null, bestReps = 0;
    for (const [d, r] of Object.entries(byDate)) {
      if (r > bestReps) {
        bestReps = r;
        bestDate = d;
      }
    }
    return { bestDate, bestReps };
  }

  /* =========================================================
     RENDER TOOL VIEW (ARKICK, ARSPEED, ARPUNCH, ARSHOOT)
  ========================================================= */
  function renderToolView(toolKey) {
    const tool = TOOLS[toolKey];
    const container = document.getElementById(`view-${toolKey}`);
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

    // List of sessions for this period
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

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // Event delegation for tool views
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'inc' || action === 'dec') {
      const exId = btn.dataset.ex;
      const inp = document.getElementById(`input-${exId}`);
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
      const ex = tool.exercises.find((x) => x.id === exId);
      const inp = document.getElementById(`input-${exId}`);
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
        const activeView = document.querySelector('.nav-item.active').dataset.view;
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
      draftDates

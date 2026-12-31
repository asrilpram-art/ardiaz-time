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
              <span>Tercapai: <strong>${done}</strong> / ${ex.target}</span>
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
      const inp = document.getElementById(`input-${exId}`);
      if (inp) inp.value = 0;
      const tInp = document.getElementById(`time-${exId}`);
      if (tInp) tInp.value = '';
      const nInp = document.getElementById(`note-${exId}`);
      if (nInp) nInp.value = '';
      draftCounts[exId] = 0;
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
      const tInp = document.getElementById(`time-${exId}`);
      const sprintTime = tInp && tInp.value !== '' ? Number(tInp.value) : null;
      const nInp = document.getElementById(`note-${exId}`);
      const note = nInp ? nInp.value.trim() : '';

      const record = {
        date: toDateStr(),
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
      await reloadAndRender(toolKey);
      showToast(`Tersimpan: ${ex.name} (${reps} rep)`);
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

  document.getElementById('editForm').addEventListener('submit', async (e) => {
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
    const activeView = document.querySelector('.nav-item.active').dataset.view;
    await reloadAndRender(activeView);
    showToast('Perubahan disimpan.');
  });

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

    document.getElementById('kpiTodayReps').textContent = todayReps.toLocaleString('id-ID');
    document.getElementById('kpiTodaySessions').textContent = todaySessions.length;
    document.getElementById('kpiTargetPct').textContent = `${avgPct}%`;
    document.getElementById('kpiStreak').textContent = `${streak} hari`;
    document.getElementById('kpiWeekReps').textContent = weekReps.toLocaleString('id-ID');
    document.getElementById('kpiMonthReps').textContent = monthReps.toLocaleString('id-ID');

    // Quote & status
    const dayIdx = new Date().getDate() % DAILY_QUOTES.length;
    document.getElementById('dailyQuote').textContent = DAILY_QUOTES[dayIdx];
    const statusEl = document.getElementById('motivationStatus');
    if (avgPct >= 100) statusEl.textContent = 'Luar biasa! Seluruh target alat tercapai! 🏆';
    else if (todayReps > 0) statusEl.textContent = `Bagus! Kamu sudah mencatat ${todayReps} repetisi hari ini. Teruskan!`;
    else statusEl.textContent = 'Mulai sesi latihan pertamamu hari ini!';

    // Progress per tool
    const listEl = document.getElementById('toolProgressList');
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
    window.__switchView = switchView;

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
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#CBD5E1' : '#475569';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(16,28,53,0.07)';

    // 1. 7 Hari Terakhir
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
    chart7 = new Chart(document.getElementById('chart7Days'), {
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

    // 2. Perbandingan 4 Alat (Bulan Ini)
    const monthPrefix = toDateStr().slice(0, 7);
    const toolKeys = Object.keys(TOOLS);
    const toolTotals = toolKeys.map((tk) =>
      sessions.filter((s) => s.tool === tk && s.date.startsWith(monthPrefix)).reduce((a, s) => a + Number(s.reps || 0), 0)
    );

    if (chartTools) chartTools.destroy();
    chartTools = new Chart(document.getElementById('chartTools'), {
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

    // 3. Tren Mingguan / Bulanan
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
    chartTrend = new Chart(document.getElementById('chartTrend'), {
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

  document.getElementById('trendWeeklyBtn').addEventListener('click', () => {
    trendMode = 'weekly';
    document.getElementById('trendWeeklyBtn').className = 'btn btn-primary btn-sm';
    document.getElementById('trendMonthlyBtn').className = 'btn btn-ghost btn-sm';
    renderCharts();
  });
  document.getElementById('trendMonthlyBtn').addEventListener('click', () => {
    trendMode = 'monthly';
    document.getElementById('trendMonthlyBtn').className = 'btn btn-primary btn-sm';
    document.getElementById('trendWeeklyBtn').className = 'btn btn-ghost btn-sm';
    renderCharts();
  });

  /* =========================================================
     CALENDAR
  ========================================================= */
  function renderCalendar() {
    document.getElementById('calMonthLabel').textContent = monthLabelID(calYear, calMonth);
    const grid = document.getElementById('calendarGrid');
    const heads = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    let html = heads.map((h) => `<div class="cal-head">${h}</div>`).join('');

    const firstDay = new Date(calYear, calMonth, 1).getDay(); // 0=Min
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

  document.getElementById('calPrevBtn').addEventListener('click', () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById('calNextBtn').addEventListener('click', () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });

  document.getElementById('calendarGrid').addEventListener('click', (e) => {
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
                <div style="font-size:12px;color:var(--text-muted);">${s.reps} rep${s.sprintTime !== null ? ` • ${s.sprintTime} dtk` : ''}${s.note ? ` • ${escapeHtml(s.note)}` : ''}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
    openModal('dayModal');
  });

  /* =========================================================
     ACHIEVEMENTS
  ========================================================= */
  function renderAchievements() {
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
    document.getElementById('badgeCountLabel').textContent = `${unlockedCount} / ${badges.length} Terbuka`;
    document.getElementById('achievementGrid').innerHTML = badges.map((b) => `
      <div class="achievement-card ${b.unlocked ? 'unlocked' : ''}">
        <div class="achievement-icon">${b.icon}</div>
        <div class="achievement-title">${b.title}</div>
        <div class="achievement-desc">${b.desc}</div>
      </div>
    `).join('');
  }

  /* =========================================================
     ANALYTICS
  ========================================================= */
  function renderAnalytics() {
    const thisWeek = getWeekBounds(new Date());
    const prevRef = new Date();
    prevRef.setDate(prevRef.getDate() - 7);
    const prevWeek = getWeekBounds(prevRef);

    const wThis = sessions.filter((s) => s.date >= thisWeek.start && s.date <= thisWeek.end).reduce((a, s) => a + Number(s.reps || 0), 0);
    const wPrev = sessions.filter((s) => s.date >= prevWeek.start && s.date <= prevWeek.end).reduce((a, s) => a + Number(s.reps || 0), 0);
    const diff = wThis - wPrev;
    const diffText = diff >= 0 ? `+${diff} vs minggu lalu` : `${diff} vs minggu lalu`;

    // Gerakan paling sering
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

    document.getElementById('analyticsGrid').innerHTML = `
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
     RIWAYAT & BACKUP (CSV / JSON)
  ========================================================= */
  function populateExerciseFilter() {
    const toolVal = document.getElementById('filterTool').value;
    const sel = document.getElementById('filterExercise');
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
    const fTool = document.getElementById('filterTool').value;
    const fEx = document.getElementById('filterExercise').value;
    const fDate = document.getElementById('filterDate').value;

    const filtered = sessions
      .filter((s) => (!fTool || s.tool === fTool) && (!fEx || s.exerciseId === fEx) && (!fDate || s.date === fDate))
      .sort((a, b) => (b.date.localeCompare(a.date)) || ((b.id || 0) - (a.id || 0)));

    const tbody = document.getElementById('historyTableBody');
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

  document.getElementById('filterTool').addEventListener('change', () => {
    populateExerciseFilter();
    renderHistory();
  });
  document.getElementById('filterExercise').addEventListener('change', renderHistory);
  document.getElementById('filterDate').addEventListener('change', renderHistory);
  document.getElementById('clearFiltersBtn').addEventListener('click', () => {
    document.getElementById('filterTool').value = '';
    document.getElementById('filterDate').value = '';
    populateExerciseFilter();
    document.getElementById('filterExercise').value = '';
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

  document.getElementById('exportCsvBtn').addEventListener('click', () => {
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

  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const payload = {
      app: 'ARDIAZ Time',
      exportedAt: new Date().toISOString(),
      version: 1,
      sessions
    };
    downloadFile(JSON.stringify(payload, null, 2), `ardiaz-time-backup-${toDateStr()}.json`, 'application/json');
    showToast('Backup JSON berhasil!');
  });

  document.getElementById('importJsonBtn').addEventListener('click', () => {
    document.getElementById('importJsonInput').click();
  });

  document.getElementById('importJsonInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : parsed.sessions;
      if (!Array.isArray(items)) throw new Error('Format JSON tidak valid');
      await dbClearAndBulkAdd(items);
      await reloadAndRender(document.querySelector('.nav-item.active').dataset.view);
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
    const enabled = localStorage.getItem('ardiaz_rem_enabled') === '1';
    const time = localStorage.getItem('ardiaz_rem_time') || '16:00';
    document.getElementById('reminderEnabled').checked = enabled;
    document.getElementById('reminderTime').value = time;
  }

  document.getElementById('reminderBtn').addEventListener('click', () => {
    loadReminderSettings();
    openModal('reminderModal');
  });

  document.getElementById('saveReminderBtn').addEventListener('click', async () => {
    const enabled = document.getElementById('reminderEnabled').checked;
    const time = document.getElementById('reminderTime').value || '16:00';
    localStorage.setItem('ardiaz_rem_enabled', enabled ? '1' : '0');
    localStorage.setItem('ardiaz_rem_time', time);
    if (enabled && 'Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    closeModal('reminderModal');
    showToast(enabled ? `Pengingat aktif pukul ${time}` : 'Pengingat dinonaktifkan');
  });

  document.getElementById('testNotifBtn').addEventListener('click', async () => {
    if (!('Notification' in window)) {
      alert('Browser ini tidak mendukung notifikasi.');
      return;
    }
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        alert('Izin notifikasi belum diberikan.');
        return;
      }
    }
    new Notification('ARDIAZ Time', {
      body: 'Waktunya latihan! Train Smart. Track Progress. Achieve More.',
      icon: './assets/icon-192.svg'
    });
  });

  setInterval(() => {
    const enabled = localStorage.getItem('ardiaz_rem_enabled') === '1';
    if (!enabled) return;
    const targetTime = localStorage.getItem('ardiaz_rem_time') || '16:00';
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = toDateStr(now);
    if (hhmm === targetTime && lastReminderDate !== today) {
      lastReminderDate = today;
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('ARDIAZ Time — Waktunya Latihan!', {
          body: 'Jangan lupa catat sesi ARKICK, ARSPEED, ARPUNCH, atau ARSHOOT hari ini.',
          icon: './assets/icon-192.svg'
        });
      } else {
        showToast('⏰ Waktunya latihan ARDIAZ Time!');
      }
    }
  }, 30000);

  /* =========================================================
     PWA INSTALL & SERVICE WORKER
  ========================================================= */
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    document.getElementById('triggerPromptBtn').style.display = 'inline-flex';
  });

  document.getElementById('installBtn').addEventListener('click', () => {
    openModal('installModal');
  });

  document.getElementById('triggerPromptBtn').addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    document.getElementById('triggerPromptBtn').style.display = 'none';
    closeModal('installModal');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service worker tidak terdaftar:', err);
      });
    });
  }

  /* =========================================================
     INIT
  ========================================================= */
  async function reloadAndRender(viewName = 'home') {
    sessions = await dbGetAll();
    if (viewName === 'home') renderHome();
    else renderToolView(viewName);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    initTheme();
    await reloadAndRender('home');
  });
})();

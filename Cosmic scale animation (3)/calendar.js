/* ============================================================
   calendar.js — Festival calendar (scene 08).
   Renders the dot ring from window.CALENDAR; hover or click a dot
   to update the center readout. When idle, auto-cycles. Listens
   for calendar:update so the tweaks panel can add / edit / delete
   festivals live.
   ============================================================ */
(function () {
  const ring = document.getElementById('cal-ring');
  if (!ring) return;

  const monthEl = document.getElementById('cal-fest-month');
  const nameEl  = document.getElementById('cal-fest-name');
  const locEl   = document.getElementById('cal-fest-loc');
  const dateEl  = document.getElementById('cal-fest-date');
  const eventEl    = document.getElementById('cal-fest-event');
  const deadlineEl = document.getElementById('cal-fest-deadline');
  if (!nameEl) return;

  const DAYS_BEFORE = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const R = 43; // % of ring half-side; sits between the two SVG rings

  function dayOfYear(month, day) {
    const m = Math.max(1, Math.min(12, month | 0));
    const d = Math.max(1, Math.min(31, day | 0));
    return DAYS_BEFORE[m - 1] + d;
  }
  function position(month, day) {
    const doy = dayOfYear(month, day);
    const angle = (doy / 365) * Math.PI * 2;     // 0 = Jan 1, top
    return {
      x: +(R * Math.sin(angle)).toFixed(2),
      y: +(-R * Math.cos(angle)).toFixed(2),
    };
  }
  function autoDate(month, day) {
    return (MONTHS[(month | 0) - 1] || '?') + ' ' + (day | 0);
  }

  let marks = [];
  let activeIdx = 0;
  let cycleTimer = null;
  let userTouchedAt = 0;
  const IDLE_RESUME_MS = 4500;
  const CYCLE_MS = 2400;

  function show(idx) {
    if (!marks.length) return;
    activeIdx = ((idx % marks.length) + marks.length) % marks.length;
    const m = marks[activeIdx];
    const f = m._festival;
    marks.forEach((mm, i) => mm.classList.toggle('is-active', i === activeIdx));
    if (nameEl)  nameEl.textContent  = f.name || '';
    if (locEl)   locEl.textContent   = f.loc  || '';
    if (dateEl)  dateEl.textContent  = f.date || autoDate(f.month, f.day);
    if (monthEl) monthEl.textContent = (f.date || autoDate(f.month, f.day)).split(' ')[0] || '';
    if (eventEl)    eventEl.textContent    = f.eventDate ? '\u25C9  ' + f.eventDate : '';
    if (deadlineEl) deadlineEl.textContent = f.deadline  ? 'Submission deadline ' + f.deadline : '';
  }

  function render() {
    // Clear previous marks
    marks.forEach((m) => m.remove());
    marks = [];

    const data = window.CALENDAR || [];
    data.forEach((f, i) => {
      const { x, y } = position(f.month, f.day);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-mark';
      btn.dataset.name = f.name;
      btn.dataset.loc = f.loc;
      btn.dataset.date = f.date || autoDate(f.month, f.day);
      btn.style.setProperty('--x', x);
      btn.style.setProperty('--y', y);
      btn.setAttribute('aria-label', `${f.name} — ${btn.dataset.date}`);
      btn.innerHTML = '<span class="cal-dot"></span>';
      btn._festival = f;
      btn.addEventListener('mouseenter', () => { userTouchedAt = Date.now(); show(i); });
      btn.addEventListener('focus',      () => { userTouchedAt = Date.now(); show(i); });
      btn.addEventListener('click',      () => { userTouchedAt = Date.now(); show(i); });
      ring.appendChild(btn);
      marks.push(btn);
    });

    if (marks.length) show(Math.min(activeIdx, marks.length - 1));
  }

  function startCycle() {
    stopCycle();
    cycleTimer = setInterval(() => {
      if (Date.now() - userTouchedAt < IDLE_RESUME_MS) return;
      show(activeIdx + 1);
    }, CYCLE_MS);
  }
  function stopCycle() { if (cycleTimer) { clearInterval(cycleTimer); cycleTimer = null; } }

  // Initial render
  render();

  // Live edits from the tweaks panel.
  window.addEventListener('calendar:update', (e) => {
    if (e.detail && Array.isArray(e.detail.calendar)) {
      window.CALENDAR = e.detail.calendar.map(f => ({ ...f }));
    }
    render();
  });

  // Focus a specific index — used by the tweak panel's "Edit pin" select.
  window.addEventListener('calendar:focus', (e) => {
    userTouchedAt = Date.now();
    show(e.detail && typeof e.detail.idx === 'number' ? e.detail.idx : 0);
  });

  if (window.ScrollTrigger) {
    ScrollTrigger.create({
      trigger: '#scene-calendar',
      start: 'top 80%', end: 'bottom 20%',
      onEnter:     () => { startCycle(); },
      onEnterBack: () => { startCycle(); },
      onLeave:     stopCycle,
      onLeaveBack: stopCycle,
    });
  } else {
    startCycle();
  }
})();

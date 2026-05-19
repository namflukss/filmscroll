/* ============================================================
   choreography.js — GSAP + ScrollTrigger for the whole essay.
   ============================================================ */
(function () {
  gsap.registerPlugin(ScrollTrigger);

  /* ---------------- helpers ---------------- */
  // Split a string into per-char spans wrapped in per-line wrappers.
  function splitDisplay(el) {
    // expects child .line elements containing text
    el.querySelectorAll('.line').forEach((line) => {
      const text = line.textContent;
      line.textContent = '';
      const inner = document.createElement('span');
      inner.className = 'word';
      // wrap each char individually to allow stagger
      for (const ch of text) {
        const span = document.createElement('span');
        span.className = 'char';
        span.textContent = ch === ' ' ? '\u00a0' : ch;
        inner.appendChild(span);
      }
      line.appendChild(inner);
    });
    return el.querySelectorAll('.char');
  }

  // wrap text in .split-line spans char-by-char (no .line wrapper)
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = '';
    const wrap = document.createElement('span');
    wrap.className = 'split-line';
    for (const ch of text) {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      wrap.appendChild(s);
    }
    el.appendChild(wrap);
    return wrap.querySelectorAll('span');
  }

  // Scramble effect: cycle through random chars then settle to target
  function scrambleTo(el, target, duration = 1.2) {
    const chars = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const start = performance.now();
    const len = target.length;
    function frame(t) {
      const p = Math.min(1, (t - start) / (duration * 1000));
      let out = '';
      for (let i = 0; i < len; i++) {
        const settle = p * len * 1.2 > i;
        out += settle ? target[i] : chars[Math.floor(Math.random() * chars.length)];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- HUD ---------------- */
  const frameCounter = document.querySelector('.frame-counter');
  const progressFill = document.querySelector('.progress-bar i');
  const sceneLabel = document.querySelector('.scene-label-hud');
  const sceneLabels = ['00 OPEN', '01 GENESIS', '02 TIMELINE', '03 GLOBE', '04 BREAKTHROUGH', '05 ATLAS', '06 TOPICS', '07 SCALE', '08 CALENDAR', '09 OUTRO'];

  let frame = 0;
  function tickHud() {
    frame++;
    if (frameCounter) frameCounter.textContent = String(frame).padStart(6, '0');
    requestAnimationFrame(tickHud);
  }
  tickHud();

  window.addEventListener('scroll', () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const p = Math.max(0, Math.min(1, window.scrollY / max));
    if (progressFill) progressFill.style.width = (p * 100).toFixed(2) + '%';
  }, { passive: true });

  /* ---------------- 00 — Cold open ---------------- */
  {
    const display = document.querySelector('#scene-open .display');
    const chars = splitDisplay(display);
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(chars, { y: 0, duration: 1.1, stagger: 0.014 }, 0.3)
      .from('#scene-open .corner.tl', { opacity: 0, y: 10, duration: 0.9 }, 0.8)
      .from('#scene-open .corner.br', { opacity: 0, y: 10, duration: 0.9 }, 0.95)
      .from('#scene-open .scroll-cue', { opacity: 0, duration: 0.8 }, 1.4)
      .from('.hud', { opacity: 0, duration: 0.6 }, 1.2);

    // scramble counter
    const sc = document.querySelector('#scene-open .scramble-target');
    if (sc) setTimeout(() => scrambleTo(sc, sc.dataset.target || '0000', 1.4), 600);

    // scene label updates on scroll
    ScrollTrigger.create({
      trigger: '#scene-open',
      start: 'top top', end: 'bottom top',
      onUpdate: () => { if (sceneLabel) sceneLabel.textContent = sceneLabels[0]; },
    });
  }

  /* ---------------- 01 — Genesis ---------------- */
  {
    const yearEl = document.querySelector('#scene-genesis .year');
    const yearDigits = yearEl.querySelectorAll('span');
    gsap.set(yearDigits, { y: 200, opacity: 0 });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#scene-genesis',
        start: 'top 70%', end: 'top 10%', scrub: 1,
      },
      defaults: { ease: 'expo.out' },
    });
    tl.to(yearDigits, { y: 0, opacity: 1, stagger: 0.06, duration: 1 }, 0);

    // right side reveal on enter
    gsap.from('#scene-genesis .right > *', {
      scrollTrigger: { trigger: '#scene-genesis', start: 'top 60%' },
      y: 30, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out',
    });

    ScrollTrigger.create({
      trigger: '#scene-genesis', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[1]; },
    });
  }

  /* ---------------- 02 — Timeline ---------------- */
  {
    const track = document.querySelector('#scene-timeline .track');
    const markers = document.querySelectorAll('#scene-timeline .marker');
    const yearReadout = document.querySelector('#scene-timeline .year-readout');
    const axisProgress = document.querySelector('#scene-timeline .axis-progress');
    const readout = document.getElementById('fact-readout');
    const frNum  = readout && readout.querySelector('.fr-num');
    const frName = readout && readout.querySelector('.fr-name');
    const frFact = readout && readout.querySelector('.fr-fact');

    const total = markers.length;
    const years = Array.from(markers).map(m => +m.dataset.year);

    // Measured X-offset of each marker's CENTER within the track. Recomputed
    // on refresh so resizes / font loads don't break alignment.
    let positions = [];
    function measure() {
      // reset any current x transform so offsetLeft is layout-true
      gsap.set(track, { x: 0 });
      positions = Array.from(markers).map(m => m.offsetLeft + m.offsetWidth / 2);
    }

    let lastActive = -1;
    function setReadout(idx) {
      if (idx === lastActive) return;
      lastActive = idx;
      const m = markers[idx];
      if (!m || !readout) return;
      const name = m.querySelector('.name').textContent.trim();
      const year = m.dataset.year;
      const factEl = m.querySelector('.m-fact');
      const fact = factEl ? factEl.textContent.trim() : '';

      // Update text IMMEDIATELY — don't bury it in an onComplete, because
      // fast scrolling kills the prior tween (and its onComplete) before it
      // fires, leaving the readout stuck on whatever marker it last reached.
      frNum.textContent  = String(idx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
      frName.textContent = name + ' \u2014 ' + year;
      frFact.textContent = fact;

      gsap.killTweensOf(readout);
      gsap.fromTo(readout,
        { opacity: 0.25, y: 6 },
        { opacity: 1, y: 0, duration: 0.34, ease: 'expo.out' }
      );
      markers.forEach((mm, i) => mm.classList.toggle('is-active', i === idx));
    }

    ScrollTrigger.create({
      trigger: '#scene-timeline',
      start: 'top top', end: 'bottom bottom', scrub: 0.6,
      invalidateOnRefresh: true,
      onRefresh: measure,
      onUpdate: (self) => {
        const p = self.progress;
        if (!positions.length) measure();

        // map progress 0..1 onto marker indices 0..N-1
        const fIdx = p * (total - 1);
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(total - 1, i0 + 1);
        const local = fIdx - i0;
        // deadzone: marker i0 stays dead-centered while local is in [0, 0.3],
        // marker i1 stays dead-centered while local is in [0.7, 1.0],
        // and we transition smoothly between them in [0.3, 0.7].
        let eased;
        if (local < 0.3) eased = 0;
        else if (local > 0.7) eased = 1;
        else {
          const k = (local - 0.3) / 0.4; // 0..1 inside the transition zone
          eased = k * k * (3 - 2 * k); // smoothstep
        }
        const targetCenter = positions[i0] + (positions[i1] - positions[i0]) * eased;
        gsap.set(track, { x: window.innerWidth / 2 - targetCenter });

        // active marker = whichever half we're in
        const idx = Math.max(0, Math.min(total - 1, Math.round(fIdx)));
        yearReadout.textContent = years[idx];
        axisProgress.style.transform = `scaleX(${p})`;
        setReadout(idx);
      },
    });

    // marker intro scale
    gsap.from(markers, {
      scrollTrigger: { trigger: '#scene-timeline', start: 'top 80%' },
      scale: 0.96, opacity: 0.4, stagger: 0.02, duration: 0.6, ease: 'expo.out',
    });

    ScrollTrigger.create({
      trigger: '#scene-timeline', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[2]; },
    });
  }

  /* ---------------- 03 — Globe ---------------- */
  {
    const canvas = document.querySelector('#globe-canvas');
    const festivals = window.FESTIVALS;
    const globe = window.FestivalGlobe.init(canvas, festivals);

    ScrollTrigger.create({
      trigger: '#scene-globe',
      start: 'top top', end: 'bottom bottom', scrub: 0.4,
      onUpdate: (self) => globe.setProgress(self.progress),
    });

    // active list sync
    const rows = document.querySelectorAll('#scene-globe .right-list .row');
    window.addEventListener('globe:activeChange', (e) => {
      const { activeCount } = e.detail;
      rows.forEach((r, i) => {
        r.classList.toggle('active', i < activeCount);
      });
    });

    // reveal overlay text
    gsap.from('#scene-globe .left-stack > *', {
      scrollTrigger: { trigger: '#scene-globe', start: 'top 60%' },
      y: 24, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out',
    });
    gsap.from('#scene-globe .right-list .row', {
      scrollTrigger: { trigger: '#scene-globe', start: 'top 50%' },
      x: 30, opacity: 0, stagger: 0.04, duration: 0.7, ease: 'expo.out',
    });

    ScrollTrigger.create({
      trigger: '#scene-globe', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[3]; },
    });
  }

  /* ---------------- 04 — Breakthrough (Three.js films) ---------------- */
  {
    const canvas = document.querySelector('#films-canvas');
    const films = window.FILMS;
    if (canvas && films && window.FilmsScene) {
      const scene = window.FilmsScene.init(canvas, films);

      ScrollTrigger.create({
        trigger: '#scene-breakthrough',
        start: 'top top', end: 'bottom bottom', scrub: 0.4,
        onUpdate: (self) => scene.setProgress(self.progress),
      });

      const counter = document.getElementById('films-counter');
      const elTitle = document.getElementById('bt-title');
      const elYear  = document.getElementById('bt-year');
      const elFest  = document.getElementById('bt-fest');
      const elAward = document.getElementById('bt-award');
      const elDir   = document.getElementById('bt-dir');
      let lastFilmIdx = -1;
      window.addEventListener('films:activeChange', (e) => {
        const { film, activeIdx, total, force } = e.detail;
        if (!film) return;
        if (activeIdx === lastFilmIdx && !force) return;
        lastFilmIdx = activeIdx;
        if (counter) counter.textContent =
          String(activeIdx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');

        // brief swap animation — never fully fade out, just a small y-shift
        const hero = document.querySelector('#scene-breakthrough .bt-hero');
        gsap.killTweensOf(hero);
        gsap.fromTo(hero,
          { y: 8 },
          { y: 0, duration: 0.45, ease: 'expo.out' }
        );

        if (elTitle) elTitle.innerHTML = film.title.replace(/,\s*/g, ',<br/>');
        if (elYear)  elYear.textContent  = film.year;
        if (elFest)  elFest.textContent  = film.fest;
        if (elAward) elAward.textContent = film.award;
        if (elDir)   elDir.textContent   = 'dir. ' + film.director;
      });

      // intro reveal of overlay
      gsap.from('#scene-breakthrough .bt-top, #scene-breakthrough .bt-hero, #scene-breakthrough .bt-bottom', {
        scrollTrigger: { trigger: '#scene-breakthrough', start: 'top 70%' },
        y: 24, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out',
      });
    }

    ScrollTrigger.create({
      trigger: '#scene-breakthrough', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[4]; },
    });
  }

  /* ---------------- 05 — Atlas ---------------- */
  {
    const cells = document.querySelectorAll('.atlas-cell');

    // staggered reveal
    gsap.from(cells, {
      scrollTrigger: { trigger: '#scene-atlas', start: 'top 70%' },
      y: 30, opacity: 0, stagger: 0.04, duration: 0.8, ease: 'expo.out',
    });

    // count-up + bar reveal per cell on its own enter
    cells.forEach((cell) => {
      const numEl = cell.querySelector('.num');
      const barFill = cell.querySelector('.bar i');
      const target = +numEl.dataset.target;
      ScrollTrigger.create({
        trigger: cell, start: 'top 85%',
        onEnter: () => {
          const obj = { n: 0 };
          gsap.to(obj, {
            n: target, duration: 1.4, ease: 'expo.out',
            onUpdate: () => { numEl.textContent = Math.round(obj.n).toLocaleString(); },
          });
          // bar already has --w via inline style; trigger its width by toggling a class
          requestAnimationFrame(() => barFill.classList.add('fill'));
        },
      });
    });

    // headline reveal
    const head = document.querySelector('#scene-atlas .display');
    if (head) {
      const chars = splitDisplay(head);
      gsap.to(chars, {
        scrollTrigger: { trigger: '#scene-atlas', start: 'top 75%' },
        y: 0, duration: 1, stagger: 0.012, ease: 'expo.out',
      });
    }
    gsap.from('#scene-atlas .atlas-head .desc, #scene-atlas .eyebrow', {
      scrollTrigger: { trigger: '#scene-atlas', start: 'top 70%' },
      y: 20, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out',
    });

    ScrollTrigger.create({
      trigger: '#scene-atlas', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[5]; },
    });
  }

  /* ---------------- 06 — Topics ---------------- */
  {
    const rows = document.querySelectorAll('.topics-row');

    // staggered row reveal
    gsap.from(rows, {
      scrollTrigger: { trigger: '#scene-topics', start: 'top 75%' },
      y: 30, opacity: 0, stagger: 0.05, duration: 0.8, ease: 'expo.out',
    });

    // count-up + bar fill per row
    rows.forEach((row) => {
      const numEl = row.querySelector('.num');
      const barFill = row.querySelector('.bar i');
      const target = +numEl.dataset.target;
      ScrollTrigger.create({
        trigger: row, start: 'top 90%',
        onEnter: () => {
          const obj = { n: 0 };
          gsap.to(obj, {
            n: target, duration: 1.4, ease: 'expo.out',
            onUpdate: () => { numEl.textContent = Math.round(obj.n).toLocaleString(); },
          });
          requestAnimationFrame(() => barFill.classList.add('fill'));
        },
      });
    });

    // headline reveal
    const head = document.querySelector('#scene-topics .display');
    if (head) {
      const chars = splitDisplay(head);
      gsap.to(chars, {
        scrollTrigger: { trigger: '#scene-topics', start: 'top 75%' },
        y: 0, duration: 1, stagger: 0.012, ease: 'expo.out',
      });
    }
    gsap.from('#scene-topics .topics-head .desc, #scene-topics .topics-head .eyebrow', {
      scrollTrigger: { trigger: '#scene-topics', start: 'top 70%' },
      y: 20, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out',
    });

    ScrollTrigger.create({
      trigger: '#scene-topics', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[6]; },
    });
  }

  /* ---------------- 07 — Stats ---------------- */
  {
    const head = document.querySelector('#scene-stats .stats-head .display');
    if (head) {
      const chars = splitDisplay(head);
      gsap.to(chars, {
        scrollTrigger: { trigger: '#scene-stats', start: 'top 70%' },
        y: 0, duration: 1, stagger: 0.012, ease: 'expo.out',
      });
    }
    gsap.from('#scene-stats .stats-head .desc', {
      scrollTrigger: { trigger: '#scene-stats', start: 'top 65%' },
      y: 20, opacity: 0, duration: 1, ease: 'expo.out',
    });

    // bars animate height when scrolled into view
    const bars = document.querySelectorAll('#scene-stats .bar');
    bars.forEach((bar) => {
      const target = +bar.dataset.h;
      const val = bar.querySelector('.val');
      const num = +bar.dataset.val;
      gsap.fromTo(bar,
        { height: '0%' },
        {
          height: target + '%',
          duration: 1.4, ease: 'expo.out',
          scrollTrigger: { trigger: '#scene-stats .growth', start: 'top 75%' },
        });
      // count up
      ScrollTrigger.create({
        trigger: '#scene-stats .growth', start: 'top 75%',
        onEnter: () => {
          const obj = { n: 0 };
          gsap.to(obj, {
            n: num, duration: 1.4, ease: 'expo.out',
            onUpdate: () => { val.textContent = Math.round(obj.n).toLocaleString(); },
          });
        },
      });
    });

    ScrollTrigger.create({
      trigger: '#scene-stats', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[7]; },
    });
  }

  /* ---------------- 08 — Outro ---------------- */
  {
    const display = document.querySelector('#scene-outro .display');
    if (display) {
      const chars = splitDisplay(display);
      gsap.to(chars, {
        scrollTrigger: { trigger: '#scene-outro', start: 'top 70%' },
        y: 0, duration: 1.2, stagger: 0.014, ease: 'expo.out',
      });
    }
    gsap.from('#scene-outro .sub, #scene-outro .colophon > *', {
      scrollTrigger: { trigger: '#scene-outro', start: 'top 60%' },
      opacity: 0, y: 12, stagger: 0.08, duration: 1, ease: 'expo.out',
    });

    ScrollTrigger.create({
      trigger: '#scene-outro', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[9]; },
    });
  }

  /* ---------------- 08 — Calendar ---------------- */
  {
    ScrollTrigger.create({
      trigger: '#scene-calendar', start: 'top center', end: 'bottom center',
      onToggle: ({ isActive }) => { if (isActive && sceneLabel) sceneLabel.textContent = sceneLabels[8]; },
    });

    // Headline reveal
    const head = document.querySelector('#scene-calendar .display');
    if (head) {
      const chars = splitDisplay(head);
      gsap.to(chars, {
        scrollTrigger: { trigger: '#scene-calendar', start: 'top 75%' },
        y: 0, duration: 1, stagger: 0.012, ease: 'expo.out',
      });
    }
    gsap.from('#scene-calendar .cal-head .desc, #scene-calendar .cal-head .eyebrow', {
      scrollTrigger: { trigger: '#scene-calendar', start: 'top 70%' },
      y: 20, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out',
    });

    // Marks pop in one at a time on first enter
    gsap.from('#scene-calendar .cal-mark', {
      scrollTrigger: { trigger: '#scene-calendar', start: 'top 65%' },
      scale: 0, opacity: 0, stagger: 0.03, duration: 0.5, ease: 'back.out(2)',
      transformOrigin: 'center',
    });

    // Random-festival toast → scroll to globe + show toast
    const toast = document.getElementById('fest-toast');
    function showToast(html) {
      if (!toast) return;
      toast.innerHTML = html;
      toast.classList.add('on');
      clearTimeout(toast._timer);
      toast._timer = setTimeout(() => toast.classList.remove('on'), 3200);
    }
    window.addEventListener('festival:random', () => {
      const festivals = window.FESTIVALS || [];
      if (!festivals.length) return;
      const idx = Math.floor(Math.random() * festivals.length);
      const f = festivals[idx];

      showToast(`Pick: <strong>${f.name}</strong> · ${f.country} · ${f.year}`);

      // Scroll the globe to the chosen festival's progress point so the
      // pin lights up under the user.
      const scene = document.getElementById('scene-globe');
      if (!scene) return;
      const rect = scene.getBoundingClientRect();
      const sceneTop = window.scrollY + rect.top;
      const sceneHeight = scene.offsetHeight;
      const vh = window.innerHeight;
      const progress = (idx + 1) / festivals.length; // +1 so the pin is fully lit
      const targetY = sceneTop + (sceneHeight - vh) * Math.min(0.99, progress);

      // Use Lenis if present (smooth), otherwise native scroll.
      if (window.lenis && typeof window.lenis.scrollTo === 'function') {
        window.lenis.scrollTo(targetY, { duration: 1.4 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    });
  }

  // refresh on full load
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();

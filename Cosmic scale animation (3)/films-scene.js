/* ============================================================
   films-scene.js — Three.js vertical card column.
   Cards stack vertically on the right side of the viewport;
   scroll moves the column upward through a fixed focal band,
   bringing each card to the center one at a time. Cards always
   face the camera squarely — no rotation, no zigzag.
   ============================================================ */
(function () {
  // src → HTMLImageElement once loaded, Promise while loading, null on error.
  const imageCache = {};
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    const cached = imageCache[src];
    if (cached instanceof HTMLImageElement) return Promise.resolve(cached);
    if (cached && typeof cached.then === 'function') return cached;
    const p = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { imageCache[src] = img; resolve(img); };
      img.onerror = () => { imageCache[src] = null; resolve(null); };
      img.src = src;
    });
    imageCache[src] = p;
    return p;
  }

  function makeCardTexture(film, active) {
    const W = 768, H = 432; // 16:9
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // Global card style tweaks (set by tweaks.jsx). Defaults preserve the
    // original yellow-active / dark-idle treatment.
    const style = window.FILM_CARD_STYLE || {};
    // imageOpacity: 1 → image fully visible (no tint); 0 → fully tinted
    const imgOpacity = typeof style.imageOpacity === 'number' ? style.imageOpacity : 0.45;
    const textColor = style.textColor && style.textColor !== 'auto' ? style.textColor : null;

    const img = film.image && imageCache[film.image] instanceof HTMLImageElement
      ? imageCache[film.image] : null;

    if (img) {
      // object-fit: cover
      const ir = img.width / img.height;
      const cr = W / H;
      let dw, dh, dx, dy;
      if (ir > cr) { dh = H; dw = H * ir; dx = (W - dw) / 2; dy = 0; }
      else         { dw = W; dh = W / ir; dx = 0; dy = (H - dh) / 2; }
      ctx.drawImage(img, dx, dy, dw, dh);
      // Tint overlay so text reads. Strength scales with (1 - imgOpacity).
      const tintStrength = Math.max(0, Math.min(1, 1 - imgOpacity));
      const baseAlpha = active ? 0.55 : 0.62;
      const alpha = baseAlpha * tintStrength;
      ctx.fillStyle = active
        ? `rgba(250,199,3,${alpha})`
        : `rgba(13,13,13,${alpha})`;
      ctx.fillRect(0, 0, W, H);
    } else if (active) {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#FAC703');
      grad.addColorStop(1, '#E8B500');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#0d0d0d';
      ctx.fillRect(0, 0, W, H);
    }

    // hairline frame
    ctx.strokeStyle = active ? 'rgba(13,13,13,0.6)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // film index — giant, top-left, lowered contrast on active
    ctx.fillStyle = textColor
      ? textColor + (textColor.length === 7 ? '2e' : '')  // ~18% alpha for big number
      : (active ? 'rgba(13,13,13,0.5)' : 'rgba(255,255,255,0.18)');
    ctx.font = '900 220px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(film.no).padStart(2, '0'), 38, 215);

    // tag, top-right
    ctx.fillStyle = textColor
      ? textColor + (textColor.length === 7 ? 'b3' : '')  // ~70%
      : (active ? '#5F0900' : 'rgba(255,255,255,0.7)');
    ctx.font = '700 22px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText('// PREMIERE ' + film.year, W - 38, 56);

    // title — bottom block, wrapped to 2 lines max
    ctx.fillStyle = textColor || (active ? '#0D0D0D' : '#ffffff');
    ctx.font = '900 56px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    const words = film.title.toUpperCase().split(' ');
    const lines = []; let line = '';
    const maxW = W - 76;
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW) {
        if (line) lines.push(line);
        line = w;
      } else line = test;
    }
    if (line) lines.push(line);
    while (lines.length > 2) lines.pop();
    const lineH = 56;
    const titleY = H - 80 - (lines.length - 1) * lineH;
    lines.forEach((l, i) => ctx.fillText(l, 38, titleY + i * lineH));

    // bottom strip — fest + award
    ctx.fillStyle = textColor
      ? textColor + (textColor.length === 7 ? 'b3' : '')  // ~70%
      : (active ? 'rgba(13,13,13,0.7)' : 'rgba(255,255,255,0.55)');
    ctx.font = '700 18px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(film.fest.toUpperCase() + '   ·   ' + film.award.toUpperCase(), 38, H - 28);

    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function init(canvas, films) {
    films = films.map((f, i, arr) => ({ ...f, no: i + 1, total: arr.length }));

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x000000, 8, 18);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 8);
    camera.lookAt(0, 0, 0);

    const CARD_W = 4.2;
    const CARD_H = CARD_W * 9 / 16;
    const SPACING = CARD_H * 1.45;
    const RIGHT_BIAS = 2.4;
    const N = films.length;

    const stack = new THREE.Group();
    scene.add(stack);

    function rebakeCard(idx) {
      const card = cards[idx];
      if (!card) return;
      card.userData.idleTex.dispose();
      card.userData.activeTex.dispose();
      card.userData.idleTex = makeCardTexture(films[idx], false);
      card.userData.activeTex = makeCardTexture(films[idx], true);
      card.material.map = card.userData.active ? card.userData.activeTex : card.userData.idleTex;
      card.material.needsUpdate = true;
    }

    const cards = films.map((film, i) => {
      const idleTex = makeCardTexture(film, false);
      const activeTex = makeCardTexture(film, true);
      const geo = new THREE.PlaneGeometry(CARD_W, CARD_H);
      const mat = new THREE.MeshBasicMaterial({
        map: idleTex, transparent: true, depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      // stack the cards vertically with most-recent (last) at the TOP
      // first card visible at progress=0 → highest Y, then we travel down
      const baseY = (N - 1 - i) * SPACING;
      mesh.position.set(RIGHT_BIAS, baseY, 0);
      mesh.userData = { idleTex, activeTex, idx: i, active: false, baseY };
      stack.add(mesh);
      return mesh;
    });

    // Preload any images present in defaults; re-bake when each lands.
    films.forEach((film, i) => {
      if (film.image) loadImage(film.image).then((img) => { if (img) rebakeCard(i); });
    });

    // subtle reference rail (left of cards) — a vertical yellow line
    const railGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(RIGHT_BIAS - CARD_W / 2 - 0.6, -1000, 0),
      new THREE.Vector3(RIGHT_BIAS - CARD_W / 2 - 0.6,  1000, 0),
    ]);
    const rail = new THREE.Line(railGeo, new THREE.LineBasicMaterial({
      color: 0xFAC703, transparent: true, opacity: 0.35,
    }));
    scene.add(rail);

    // small tick marks along the rail at each card's level
    const ticksPts = [];
    for (let i = 0; i < N; i++) {
      const y = (N - 1 - i) * SPACING;
      ticksPts.push(RIGHT_BIAS - CARD_W / 2 - 0.8, y, 0);
      ticksPts.push(RIGHT_BIAS - CARD_W / 2 - 0.4, y, 0);
    }
    const ticksGeo = new THREE.BufferGeometry();
    ticksGeo.setAttribute('position', new THREE.Float32BufferAttribute(ticksPts, 3));
    const ticks = new THREE.LineSegments(ticksGeo, new THREE.LineBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.4,
    }));
    stack.add(ticks);

    /* ---------- sizing ---------- */
    function resize() {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    /* ---------- progress ---------- */
    let progress = 0;
    function setProgress(t) {
      progress = Math.max(0, Math.min(1, t));
      // first card at y=0 when t=0; last card at y=0 when t=1
      const topY = (N - 1) * SPACING;
      stack.position.y = -topY * (1 - progress) * 0 - topY * progress * 0; // placeholder
      // Actually: we want card[i] to be at world y=0 when its turn comes up.
      // card[i] base local y = (N-1-i)*SPACING.
      // We want world y = base + stack.y = 0 → stack.y = -base = -(N-1-i)*SPACING
      // As progress goes 0→1, "active index" goes 0→N-1.
      // So stack.y = -(N-1-progress*(N-1))*SPACING = -(N-1)*(1-progress)*SPACING
      stack.position.y = -(N - 1) * (1 - progress) * SPACING * -1;
      // Wait, let me redo cleanly.
      // At t=0, card[0] should be at y=0. card[0] base = (N-1)*SPACING (highest).
      // stack.y at t=0 = -(N-1)*SPACING (pull stack down so card[0] sits at y=0).
      // At t=1, card[N-1] at y=0. card[N-1] base = 0. stack.y = 0.
      // So stack.y(t) = -(N-1)*SPACING*(1-t).
      stack.position.y = -(N - 1) * SPACING * (1 - progress);

      let activeIdx = 0, minDist = Infinity;
      cards.forEach((c, i) => {
        const wy = c.position.y + stack.position.y;
        const dist = Math.abs(wy);
        if (dist < minDist) { minDist = dist; activeIdx = i; }

        const shouldActive = dist < SPACING * 0.55;
        if (shouldActive !== c.userData.active) {
          c.userData.active = shouldActive;
          c.material.map = shouldActive ? c.userData.activeTex : c.userData.idleTex;
          c.material.needsUpdate = true;
        }
        // scale up active, scale down distant
        const target = shouldActive ? 1.18 : Math.max(0.78, 1 - dist * 0.05);
        c.scale.x += (target - c.scale.x) * 0.22;
        c.scale.y += (target - c.scale.y) * 0.22;
        // fade distant
        c.material.opacity = Math.max(0.12, 1 - dist * 0.14);
      });

      window.__filmsActiveIdx = activeIdx;
      window.dispatchEvent(new CustomEvent('films:activeChange', {
        detail: { activeIdx, film: films[activeIdx], total: N },
      }));
    }

    /* ---------- live edits from tweaks panel ---------- */
    // Re-bake every card — used when global style (image opacity, text color)
    // changes via the tweaks panel.
    function rebakeAll() {
      for (let i = 0; i < films.length; i++) rebakeCard(i);
    }
    window.addEventListener('films:styleChange', rebakeAll);

    // When a film's text fields change, re-bake just that card's textures
    // so the new copy shows next time the card crosses the focal band.
    window.addEventListener('film:update', (e) => {
      const { idx, partial } = e.detail || {};
      if (idx == null || !films[idx]) return;
      Object.assign(films[idx], partial);
      if (!cards[idx]) return;
      // If a new image src came in, load first then bake; otherwise bake now.
      if (partial && 'image' in partial && partial.image) {
        loadImage(partial.image).then(() => rebakeCard(idx));
      } else {
        rebakeCard(idx);
      }
      // re-emit so the DOM hero card and counter refresh if this is the active one
      if (idx === window.__filmsActiveIdx) {
        window.dispatchEvent(new CustomEvent('films:activeChange', {
          detail: { activeIdx: idx, film: films[idx], total: N, force: true },
        }));
      }
    });

    /* ---------- loop ---------- */
    let t0 = 0;
    function tick(t) {
      const dt = t - t0; t0 = t;
      // very subtle parallax — camera nudges with progress
      camera.position.x = -progress * 0.25;
      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    return { setProgress, resize, films };
  }

  window.FilmsScene = { init };
})();

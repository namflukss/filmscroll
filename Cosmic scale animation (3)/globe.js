/* ============================================================
   globe.js — Three.js WebGL globe with sprite festival markers
   Exposes window.FestivalGlobe with init(canvas, festivals) and
   setProgress(t [0..1]) for scroll-driven rotation + activations.
   ============================================================ */
(function () {
  const RADIUS = 1.6;

  function latLngToVec3(lat, lng, r = RADIUS) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
       r * Math.cos(phi),
       r * Math.sin(phi) * Math.sin(theta)
    );
  }

  /* ---------- sprite texture for festival pins ---------- */
  function makePinTexture(active = false) {
    const s = 128;
    const c = document.createElement('canvas');
    c.width = s; c.height = s;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, s, s);

    // outer halo
    const grad = ctx.createRadialGradient(s/2, s/2, 4, s/2, s/2, s/2);
    if (active) {
      // Brand orange — same as --laural-orange (#FF5200)
      grad.addColorStop(0,    'rgba(255,82,0,1)');
      grad.addColorStop(0.18, 'rgba(255,82,0,0.7)');
      grad.addColorStop(0.5,  'rgba(255,82,0,0.12)');
      grad.addColorStop(1,    'rgba(255,82,0,0)');
    } else {
      grad.addColorStop(0, 'rgba(255,255,255,0.9)');
      grad.addColorStop(0.3, 'rgba(255,255,255,0.05)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(s/2, s/2, s/2, 0, Math.PI*2); ctx.fill();

    // tiny plus crosshair for active
    if (active) {
      ctx.strokeStyle = '#FF5200'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s/2 - 14, s/2); ctx.lineTo(s/2 + 14, s/2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s/2, s/2 - 14); ctx.lineTo(s/2, s/2 + 14); ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---------- continents as dot field ---------- */
  // Stylized continent silhouettes — we encode rough lat/lng polygons and
  // sample them densely so the globe reads as Earth without bitmap textures.
  // (Approximate; this is editorial, not cartographic.)
  function buildDotField() {
    // grid-based fibonacci sphere, then mask by simple "is on land" test
    const pts = [];
    const N = 1800;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      // convert back to lat/lng
      const lat = Math.asin(y) * 180 / Math.PI;
      const lng = Math.atan2(z, x) * 180 / Math.PI;
      if (isLand(lat, lng)) {
        const v = latLngToVec3(lat, lng, RADIUS * 1.005);
        pts.push(v.x, v.y, v.z);
      }
    }
    return new Float32Array(pts);
  }

  // Rough land bounding boxes — good enough for editorial purposes.
  const LAND_BOXES = [
    // North America
    [15, 72, -168, -52],
    // Central America
    [7, 18, -106, -78],
    // South America
    [-56, 12, -82, -34],
    // Greenland
    [60, 84, -73, -12],
    // Europe + W. Russia
    [36, 71, -10, 60],
    // Africa
    [-35, 37, -18, 52],
    // Middle East
    [12, 42, 34, 60],
    // Russia / N. Asia
    [42, 78, 60, 180],
    // India + SE Asia
    [6, 32, 68, 100],
    // China + Korea + Japan
    [20, 53, 100, 146],
    // SE Asia islands (rough)
    [-11, 7, 95, 141],
    // Australia
    [-39, -11, 113, 154],
    // New Zealand
    [-47, -34, 166, 178],
    // Antarctica (partial ring)
    [-90, -66, -180, 180],
  ];

  function inBox(lat, lng, b) {
    return lat >= b[0] && lat <= b[1] && lng >= b[2] && lng <= b[3];
  }
  function isLand(lat, lng) {
    // exclude some seas inside Europe box
    if (lat > 28 && lat < 48 && lng > -6 && lng < 36) {
      // Mediterranean rough cut
      if (lat < 44 && lat > 30 && lng > -5 && lng < 36) {
        // keep North African coast (lat < 37)
        if (lat > 36 && lat < 44 && lng > -2 && lng < 30) return false;
      }
    }
    // exclude Black Sea
    if (lat > 41 && lat < 47 && lng > 28 && lng < 42) return false;
    // exclude Caspian
    if (lat > 36 && lat < 47 && lng > 47 && lng < 55) return false;
    // exclude central Pacific (gap inside SE Asia box)
    for (const b of LAND_BOXES) if (inBox(lat, lng, b)) return true;
    return false;
  }

  /* ---------- main ---------- */
  function init(canvas, festivals) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    const root = new THREE.Group();
    scene.add(root);

    // outer wireframe sphere (faint latitude/longitude lines)
    const wire = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS, 48, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.04 })
    );
    root.add(wire);

    // tweak: toggle wireframe visibility
    window.addEventListener('globe:setWireframe', (e) => {
      wire.visible = !!e.detail;
    });

    // solid sphere — slightly inset, near-black so dots silhouette
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 0.996, 64, 48),
      new THREE.MeshBasicMaterial({ color: 0x0a0a0a })
    );
    root.add(core);

    // continent dots
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.BufferAttribute(buildDotField(), 3));
    const dotMat = new THREE.PointsMaterial({
      color: 0xffffff, size: 0.018, transparent: true, opacity: 0.7, sizeAttenuation: true,
    });
    const dots = new THREE.Points(dotGeo, dotMat);
    root.add(dots);

    // equator ring (subtle)
    const ringGeo = new THREE.RingGeometry(RADIUS * 1.01, RADIUS * 1.012, 128);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    root.add(ring);

    // tilted axis pole indicator
    const poleMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 });
    const poleGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -RADIUS * 1.35, 0),
      new THREE.Vector3(0,  RADIUS * 1.35, 0),
    ]);
    root.add(new THREE.Line(poleGeo, poleMat));

    // festival sprite pins
    const idleTex = makePinTexture(false);
    const activeTex = makePinTexture(true);
    const pinGroup = new THREE.Group();
    root.add(pinGroup);

    const pins = festivals.map((f, i) => {
      const v = latLngToVec3(f.lat, f.lng, RADIUS * 1.018);
      const mat = new THREE.SpriteMaterial({ map: idleTex, transparent: true, opacity: 0.65, depthTest: true });
      const s = new THREE.Sprite(mat);
      s.position.copy(v);
      s.scale.set(0.13, 0.13, 1);
      s.userData = { idx: i, active: false, baseScale: 0.13 };
      pinGroup.add(s);
      return s;
    });

    // floating connection line group (drawn between recently-activated pins)
    const linkGroup = new THREE.Group();
    root.add(linkGroup);
    function rebuildLinks(activeIdxs) {
      while (linkGroup.children.length) linkGroup.remove(linkGroup.children[0]);
      const pts = activeIdxs.map(i => pins[i].position.clone().multiplyScalar(1.0));
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        // curved arc through midpoint pushed outward
        const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS * 1.35);
        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        const g = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));
        const m = new THREE.LineBasicMaterial({ color: 0xFF5200, transparent: true, opacity: 0.55 });
        linkGroup.add(new THREE.Line(g, m));
      }
    }

    // initial tilt
    root.rotation.x = 0.42;
    root.rotation.y = -1.2;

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

    /* ---------- progress / activation ---------- */
    let progress = 0;
    let autoSpin = 0; // adds to rotation continuously
    const startRotY = -1.2;
    const endRotY = startRotY + Math.PI * 2.4; // ~2.4 full rotations across the scene

    function setProgress(t) {
      progress = Math.max(0, Math.min(1, t));
      // rotation: lerp from start to end
      const targetY = startRotY + (endRotY - startRotY) * progress;
      // smooth (no abrupt jumps)
      root.rotation.y = targetY;
      // small wobble on X
      root.rotation.x = 0.42 + Math.sin(progress * Math.PI * 2) * 0.08;

      // activate pins sequentially
      const n = pins.length;
      const activeCount = Math.floor(progress * (n + 1));
      const activeIdxs = [];
      pins.forEach((p, i) => {
        const shouldActive = i < activeCount;
        if (shouldActive !== p.userData.active) {
          p.userData.active = shouldActive;
          p.material.map = shouldActive ? activeTex : idleTex;
          p.material.opacity = shouldActive ? 1.0 : 0.55;
          p.material.needsUpdate = true;
          // pop animation
          p.userData.popT = shouldActive ? 1.0 : 0;
        }
        if (shouldActive) activeIdxs.push(i);
      });
      rebuildLinks(activeIdxs);

      // dispatch event so DOM list can sync
      window.dispatchEvent(new CustomEvent('globe:activeChange', { detail: { activeCount, total: n } }));
    }

    /* ---------- render loop ---------- */
    function tick() {
      autoSpin += 0.0008;
      // micro idle motion layered onto scroll rotation
      pinGroup.children.forEach((p) => {
        if (p.userData.popT > 0) {
          p.userData.popT *= 0.9;
          const k = 1 + p.userData.popT * 1.4;
          p.scale.set(p.userData.baseScale * k, p.userData.baseScale * k, 1);
        }
      });
      // tiny equator ring rotation
      ring.rotation.z += 0.001;
      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    tick();

    /* ---------- live edits from tweaks panel ---------- */
    // Re-position a pin if lat/lng changed, and rebuild links so the arcs
    // stay anchored to the moved point.
    window.addEventListener('festival:update', (e) => {
      const { idx, partial } = e.detail || {};
      if (idx == null || !festivals[idx]) return;
      Object.assign(festivals[idx], partial);
      if (partial.lat != null || partial.lng != null) {
        const v = latLngToVec3(festivals[idx].lat, festivals[idx].lng, RADIUS * 1.018);
        pins[idx].position.copy(v);
        const activeIdxs = pins.filter(p => p.userData.active).map(p => p.userData.idx);
        rebuildLinks(activeIdxs);
      }
    });

    return { setProgress, resize, festivals };
  }

  window.FestivalGlobe = { init };
})();

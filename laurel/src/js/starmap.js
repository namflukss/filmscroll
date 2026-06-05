const FESTIVALS = [
  {
    name: 'Cannes',
    loc: 'France',
    major: true,
    nx: 0.50, ny: 0.22,
    fit: 'The summit of world auteur cinema, for ambitious features with pedigree.',
    premiere: 'World premiere, fiercely guarded — the first move or not at all.',
    worth: 'The most prestigious selection on earth; press, market and legend in one.',
  },
  {
    name: 'Sundance',
    loc: 'Park City, USA',
    major: true,
    nx: 0.15, ny: 0.35,
    fit: 'Bold, original American indie voices with a distinct POV.',
    premiere: 'World/US premiere for competition; plan it as a launch.',
    worth: 'Industry, press and acquisitions together — can define a film\'s whole trajectory.',
  },
  {
    name: 'Berlinale',
    loc: 'Germany',
    major: true,
    nx: 0.72, ny: 0.18,
    fit: 'Politically and socially engaged, international, daring.',
    premiere: 'World/international premiere for main sections.',
    worth: 'European prestige + the EFM market.',
  },
  {
    name: 'Venice',
    loc: 'Italy',
    major: true,
    nx: 0.35, ny: 0.15,
    fit: 'Glamorous awards-season launchpad for prestige features.',
    premiere: 'World premiere in competition.',
    worth: 'A direct on-ramp to the Oscar conversation.',
  },
  {
    name: 'TIFF',
    loc: 'Toronto',
    major: true,
    nx: 0.22, ny: 0.58,
    fit: 'Audience-driven, broad and buzzy; a North American springboard.',
    premiere: 'Flexible across many sections.',
    worth: 'Huge press, audience awards, acquisition momentum.',
  },
  {
    name: 'Locarno',
    loc: 'Switzerland',
    major: false,
    nx: 0.80, ny: 0.45,
    fit: 'Auteur-driven, formally adventurous, real risks.',
    premiere: 'World premiere in main competition.',
    worth: 'Critical prestige and arthouse credibility.',
  },
  {
    name: 'Clermont-Ferrand',
    loc: 'France (Shorts)',
    major: false,
    nx: 0.30, ny: 0.72,
    fit: 'The world\'s premier short film festival; craft and ambition.',
    premiere: 'Flexible for many sections.',
    worth: 'The largest short film market on earth.',
  },
  {
    name: 'SXSW',
    loc: 'Austin',
    major: false,
    nx: 0.60, ny: 0.65,
    fit: 'Genre, comedy, music, culturally current; energy over solemnity.',
    premiere: 'Premiere-conscious for headliners, else flexible.',
    worth: 'Audience buzz and word-of-mouth ignition.',
  },
  {
    name: 'Tribeca',
    loc: 'New York',
    major: false,
    nx: 0.45, ny: 0.50,
    fit: 'Story-forward features and docs with an urban, contemporary edge.',
    premiere: 'Varies by section.',
    worth: 'Press, audience, a New York launch.',
  },
  {
    name: 'Rotterdam',
    loc: 'Netherlands',
    major: false,
    nx: 0.85, ny: 0.70,
    fit: 'Experimental, emerging, boundary-pushing.',
    premiere: 'Premiere-conscious for Tiger competition.',
    worth: 'Where new auteurs are discovered first.',
  },
  {
    name: 'Palm Springs',
    loc: 'USA (Shorts)',
    major: false,
    nx: 0.16, ny: 0.80,
    fit: 'Wide-ranging shorts, welcoming to emerging filmmakers.',
    premiere: 'Generally flexible; a lower-risk anchor.',
    worth: 'Oscar-qualifying — puts a short on the awards path.',
  },
  {
    name: 'Annecy',
    loc: 'France (Animation)',
    major: false,
    nx: 0.68, ny: 0.82,
    fit: 'The world capital of animation.',
    premiere: 'Varies; premiere status helps.',
    worth: 'The essential market and stage for animated work.',
  },
];

export function initStarMap() {
  const canvas = document.getElementById('starmapCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  let W, H;
  let hoveredIdx = -1;
  let lockedIdx  = -1;
  let currentLens = 'fit';
  let bgStars = [];

  // Precompute 2 nearest neighbors for each festival
  function nearestNeighbors(i, n = 2) {
    return FESTIVALS
      .map((f, j) => {
        if (j === i) return { j, dist: Infinity };
        const dx = f.nx - FESTIVALS[i].nx;
        const dy = f.ny - FESTIVALS[i].ny;
        return { j, dist: Math.sqrt(dx * dx + dy * dy) };
      })
      .sort((a, b) => a.dist - b.dist)
      .slice(0, n)
      .map((x) => x.j);
  }
  const NEIGHBORS = FESTIVALS.map((_, i) => nearestNeighbors(i));

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    W = rect.width;
    H = canvas.offsetHeight || rect.height;
    canvas.width  = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
    ctx.scale(DPR, DPR);
    buildBgStars();
  }

  function buildBgStars() {
    const count = Math.floor((W * H) / 3200);
    bgStars = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.3 + Math.random() * 0.8,
      o: 0.05 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  function fxPos(f) {
    return { x: f.nx * W, y: f.ny * H };
  }

  function starRadius(f) {
    return f.major ? 5.5 : 3.8;
  }

  function drawFrame(t) {
    requestAnimationFrame(drawFrame);
    ctx.clearRect(0, 0, W, H);

    // Background stars
    bgStars.forEach((s) => {
      const twinkle = Math.sin(t * 0.001 + s.phase) * 0.06;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(239,231,214,${Math.max(0, s.o + twinkle)})`;
      ctx.fill();
    });

    const activeIdx = lockedIdx >= 0 ? lockedIdx : hoveredIdx;

    // Draw constellation lines to neighbors of active festival
    if (activeIdx >= 0) {
      const { x: ax, y: ay } = fxPos(FESTIVALS[activeIdx]);
      NEIGHBORS[activeIdx].forEach((ni) => {
        const { x: nx, y: ny } = fxPos(FESTIVALS[ni]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(nx, ny);
        ctx.strokeStyle = 'rgba(205,168,90,0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    // Draw festival stars
    FESTIVALS.forEach((f, i) => {
      const { x, y } = fxPos(f);
      const r = starRadius(f);
      const isActive = i === activeIdx;

      if (isActive) {
        // Glow halo
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
        glow.addColorStop(0, 'rgba(240,214,160,0.28)');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
      }

      // Star body
      ctx.beginPath();
      ctx.arc(x, y, isActive ? r * 1.5 : r, 0, Math.PI * 2);
      ctx.fillStyle = isActive
        ? '#f0d6a0'
        : f.major
          ? 'rgba(239,231,214,0.75)'
          : 'rgba(239,231,214,0.45)';
      ctx.fill();

      // Label for major or active
      if (f.major || isActive) {
        ctx.font = `${isActive ? 500 : 400} ${isActive ? 11 : 9.5}px "DM Mono", monospace`;
        ctx.fillStyle = isActive ? 'rgba(240,214,160,0.95)' : 'rgba(239,231,214,0.5)';
        ctx.fillText(f.name, x + r + 5, y + 4);
      }
    });
  }

  function updatePanel(idx) {
    const panel = document.getElementById('starmapPanel');
    if (!panel) return;
    if (idx < 0) {
      panel.innerHTML = '<p class="starmap__panel-hint">Hover a star to explore</p>';
      return;
    }
    const f = FESTIVALS[idx];
    panel.innerHTML = `
      <div class="starmap__panel-name">${f.name}</div>
      <div class="starmap__panel-loc">${f.loc}</div>
      <p class="starmap__panel-body">${f[currentLens]}</p>
    `;
  }

  function hitTest(mx, my) {
    let closest = -1, minDist = 22;
    FESTIVALS.forEach((f, i) => {
      const { x, y } = fxPos(f);
      const d = Math.sqrt((mx - x) ** 2 + (my - y) ** 2);
      const threshold = starRadius(f) * 2.5 + 8;
      if (d < threshold && d < minDist) { minDist = d; closest = i; }
    });
    return closest;
  }

  function getCanvasXY(e) {
    const rect = canvas.getBoundingClientRect();
    if (e.touches) {
      return { mx: e.touches[0].clientX - rect.left, my: e.touches[0].clientY - rect.top };
    }
    return { mx: e.clientX - rect.left, my: e.clientY - rect.top };
  }

  canvas.addEventListener('mousemove', (e) => {
    const { mx, my } = getCanvasXY(e);
    const hit = hitTest(mx, my);
    if (hit !== hoveredIdx) {
      hoveredIdx = hit;
      if (lockedIdx < 0) updatePanel(hoveredIdx);
      canvas.style.cursor = hit >= 0 ? 'pointer' : 'crosshair';
    }
  });

  canvas.addEventListener('mouseleave', () => {
    hoveredIdx = -1;
    if (lockedIdx < 0) updatePanel(-1);
    canvas.style.cursor = 'crosshair';
  });

  canvas.addEventListener('click', (e) => {
    const { mx, my } = getCanvasXY(e);
    const hit = hitTest(mx, my);
    lockedIdx = lockedIdx === hit ? -1 : hit;
    updatePanel(lockedIdx >= 0 ? lockedIdx : hoveredIdx);
  });

  if (isTouch) {
    canvas.addEventListener('touchstart', (e) => {
      const { mx, my } = getCanvasXY(e);
      const hit = hitTest(mx, my);
      lockedIdx = lockedIdx === hit ? -1 : hit;
      updatePanel(lockedIdx >= 0 ? lockedIdx : -1);
    }, { passive: true });
  }

  // Lens tabs
  document.querySelectorAll('.starmap__tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.starmap__tab').forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      currentLens = tab.dataset.lens;
      const idx = lockedIdx >= 0 ? lockedIdx : hoveredIdx;
      updatePanel(idx);
    });
  });

  // Init
  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(drawFrame);
}

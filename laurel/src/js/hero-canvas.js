const canvas = document.getElementById('heroCanvas');
const ctx = canvas.getContext('2d');

const DPR = Math.min(window.devicePixelRatio || 1, 2);
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let W, H;
let mouse = { x: 0.5, y: 0.5 };
let targetMouse = { x: 0.5, y: 0.5 };

// Star layers: [count, sizeRange, speedMult, opacityRange]
const LAYER_CFG = [
  [180, [0.4, 0.9],  0.008, [0.15, 0.45]],
  [90,  [0.8, 1.6],  0.018, [0.25, 0.65]],
  [40,  [1.2, 2.6],  0.032, [0.5,  0.9 ]],
];

let layers = [];

function mkStar(sMin, sMax, oMin, oMax) {
  return {
    x: Math.random(),
    y: Math.random(),
    size: sMin + Math.random() * (sMax - sMin),
    baseOpacity: oMin + Math.random() * (oMax - oMin),
    twinklePhase: Math.random() * Math.PI * 2,
    twinkleSpeed: 0.4 + Math.random() * 1.2,
  };
}

function buildLayers() {
  layers = LAYER_CFG.map(([count, [sMin, sMax], speed, [oMin, oMax]]) => ({
    stars: Array.from({ length: count }, () => mkStar(sMin, sMax, oMin, oMax)),
    speed,
  }));
}

// Shooting stars
const shooters = [];
function maybeShoot(t) {
  if (shooters.length < 2 && Math.random() < 0.003) {
    const angle = -Math.PI / 6 + (Math.random() - 0.5) * 0.4;
    shooters.push({
      x: Math.random() * 0.8 + 0.1,
      y: Math.random() * 0.4,
      vx: Math.cos(angle) * 0.007,
      vy: Math.sin(angle) * 0.007,
      len: 0.06 + Math.random() * 0.08,
      alpha: 0,
      fade: 'in',
      life: 0,
    });
  }
}

// Constellation definition (normalized 0-1 coords, positioned in upper center)
const CONST_PTS = [
  // left branch
  { x: 0.43, y: 0.55 }, // 0
  { x: 0.40, y: 0.44 }, // 1
  { x: 0.41, y: 0.35 }, // 2
  { x: 0.44, y: 0.27 }, // 3
  { x: 0.48, y: 0.21 }, // 4
  { x: 0.50, y: 0.18 }, // 5  top
  // right branch
  { x: 0.57, y: 0.55 }, // 6
  { x: 0.60, y: 0.44 }, // 7
  { x: 0.59, y: 0.35 }, // 8
  { x: 0.56, y: 0.27 }, // 9
  { x: 0.52, y: 0.21 }, // 10
  // 10 connects to 5 (shared apex)
];

// Ordered segments for draw-in (traces left branch up then right branch up)
const CONST_EDGES = [
  [0,1],[1,2],[2,3],[3,4],[4,5],
  [6,7],[7,8],[8,9],[9,10],[10,5],
];

let constellationProgress = 0; // 0 → 1
let constellationActive = false;
let constellationStart = null;
const CONST_DURATION = 2500; // ms

export function drawConstellation() {
  if (REDUCED) { constellationProgress = 1; constellationActive = true; return; }
  constellationActive = true;
  constellationStart = performance.now();
}

function resize() {
  W = canvas.parentElement.offsetWidth;
  H = canvas.parentElement.offsetHeight;
  canvas.width  = W * DPR;
  canvas.height = H * DPR;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  ctx.scale(DPR, DPR);
}

function drawNebula(t) {
  const drift = Math.sin(t * 0.00025) * 60;
  const drift2 = Math.cos(t * 0.0003) * 40;

  const g1 = ctx.createRadialGradient(
    W * 0.3 + drift, H * 0.25 + drift * 0.4, 0,
    W * 0.3 + drift, H * 0.25 + drift * 0.4, W * 0.45,
  );
  g1.addColorStop(0, 'rgba(205,168,90,0.045)');
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(
    W * 0.7 + drift2, H * 0.4 - drift2 * 0.3, 0,
    W * 0.7 + drift2, H * 0.4 - drift2 * 0.3, W * 0.35,
  );
  g2.addColorStop(0, 'rgba(148,160,219,0.035)');
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);
}

function drawStars(t) {
  layers.forEach(({ stars, speed }, li) => {
    const mx = REDUCED ? 0 : (mouse.x - 0.5) * speed * W;
    const my = REDUCED ? 0 : (mouse.y - 0.5) * speed * H;

    stars.forEach((s) => {
      const twinkle = Math.sin(t * 0.001 * s.twinkleSpeed + s.twinklePhase);
      const o = s.baseOpacity + twinkle * 0.12;
      const px = (s.x * W + mx + W) % W;
      const py = (s.y * H + my + H) % H;

      ctx.beginPath();
      ctx.arc(px, py, s.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(239,231,214,${Math.max(0, o)})`;
      ctx.fill();
    });
  });
}

function drawShooters(t) {
  for (let i = shooters.length - 1; i >= 0; i--) {
    const s = shooters[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life += 0.016;

    if (s.fade === 'in') {
      s.alpha = Math.min(1, s.life * 3);
      if (s.alpha >= 1) s.fade = 'out';
    } else {
      s.alpha = Math.max(0, 1 - (s.life - 0.33) * 2);
    }

    if (s.alpha <= 0 || s.x > 1.1 || s.y > 1.1) { shooters.splice(i, 1); continue; }

    const x1 = s.x * W;
    const y1 = s.y * H;
    const x0 = x1 - s.vx * s.len * W / s.vx;
    const y0 = y1 - s.vy * s.len * H / Math.abs(s.vy || 0.001);

    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, `rgba(240,214,160,0)`);
    grad.addColorStop(1, `rgba(240,214,160,${s.alpha * 0.9})`);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawConstellation2D(t) {
  if (!constellationActive) return;

  if (constellationStart && !REDUCED) {
    constellationProgress = Math.min(1, (t - constellationStart) / CONST_DURATION);
  }

  const totalEdges = CONST_EDGES.length;
  const drawn = constellationProgress * totalEdges;

  // Calculate segment lengths for proportional draw
  const segLengths = CONST_EDGES.map(([a, b]) => {
    const dx = (CONST_PTS[b].x - CONST_PTS[a].x) * W;
    const dy = (CONST_PTS[b].y - CONST_PTS[a].y) * H;
    return Math.sqrt(dx * dx + dy * dy);
  });
  const totalLen = segLengths.reduce((s, l) => s + l, 0);
  const targetLen = constellationProgress * totalLen;

  let cumLen = 0;
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';

  CONST_EDGES.forEach(([a, b], i) => {
    const segLen = segLengths[i];
    if (cumLen >= targetLen) return;

    const x0 = CONST_PTS[a].x * W;
    const y0 = CONST_PTS[a].y * H;
    const x1 = CONST_PTS[b].x * W;
    const y1 = CONST_PTS[b].y * H;

    const segProgress = Math.min(1, (targetLen - cumLen) / segLen);
    const ex = x0 + (x1 - x0) * segProgress;
    const ey = y0 + (y1 - y0) * segProgress;

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = `rgba(205,168,90,${0.35 + constellationProgress * 0.2})`;
    ctx.stroke();

    cumLen += segLen;
  });

  // Star points
  const starProgress = constellationProgress;
  CONST_PTS.forEach((pt, i) => {
    const delay = i / (CONST_PTS.length + 2);
    const alpha = Math.max(0, Math.min(1, (starProgress - delay) * 4));
    if (alpha <= 0) return;

    const px = pt.x * W;
    const py = pt.y * H;

    // Glow halo
    const halo = ctx.createRadialGradient(px, py, 0, px, py, 14);
    halo.addColorStop(0, `rgba(205,168,90,${0.3 * alpha})`);
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.fillRect(px - 14, py - 14, 28, 28);

    // Core
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(240,214,160,${alpha})`;
    ctx.fill();
  });
}

function render(t) {
  requestAnimationFrame(render);

  // Lerp mouse
  if (!REDUCED) {
    mouse.x += (targetMouse.x - mouse.x) * 0.05;
    mouse.y += (targetMouse.y - mouse.y) * 0.05;
  }

  ctx.clearRect(0, 0, W, H);

  if (!REDUCED) {
    drawNebula(t);
    maybeShoot(t);
  }
  drawStars(t);
  if (!REDUCED) drawShooters(t);
  drawConstellation2D(t);
}

export function initHeroCanvas() {
  resize();
  buildLayers();
  window.addEventListener('resize', () => { resize(); });

  if (!REDUCED) {
    window.addEventListener('mousemove', (e) => {
      targetMouse.x = e.clientX / window.innerWidth;
      targetMouse.y = e.clientY / window.innerHeight;
    });
  }

  requestAnimationFrame(render);

  if (REDUCED) {
    constellationProgress = 1;
    constellationActive = true;
  }
}

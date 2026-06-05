export function initCursor() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const dot = document.getElementById('cursorDot');
  const canvas = document.getElementById('cursorTrail');
  const ctx = canvas.getContext('2d');

  let mouseX = -200, mouseY = -200;
  let dotX = -200, dotY = -200;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // Particle pool
  const particles = [];
  const COLORS = ['rgba(205,168,90,', 'rgba(240,214,160,', 'rgba(148,160,219,'];

  function spawnParticle(x, y) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.3 + Math.random() * 0.8;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.4,
      size: 1 + Math.random() * 2,
      alpha: 0.6 + Math.random() * 0.4,
      decay: 0.015 + Math.random() * 0.02,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
  }

  let frameCount = 0;
  function tick() {
    requestAnimationFrame(tick);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Lerp dot position
    dotX += (mouseX - dotX) * 0.15;
    dotY += (mouseY - dotY) * 0.15;
    dot.style.transform = `translate(${dotX}px, ${dotY}px) translate(-50%, -50%)`;

    // Spawn sparks every 2 frames
    if (frameCount++ % 2 === 0 && mouseX > 0) {
      spawnParticle(mouseX, mouseY);
    }

    // Draw & age particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04; // gravity
      p.alpha -= p.decay;
      if (p.alpha <= 0) { particles.splice(i, 1); continue; }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
      ctx.fillStyle = p.color + p.alpha + ')';
      ctx.fill();
    }
  }
  tick();

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // Grow dot on interactive elements
  const interactiveSelector = 'a, button, [role="tab"], .starmap__canvas';
  function onEnter() { dot.classList.add('is-hovering'); }
  function onLeave() { dot.classList.remove('is-hovering'); }

  document.querySelectorAll(interactiveSelector).forEach((el) => {
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
  });

  document.addEventListener('mouseleave', () => {
    mouseX = -200; mouseY = -200;
  });
}

/* ============================================================
   cursor.js — Custom cursor follower.
   A small yellow ring that lags behind the OS pointer and snaps
   larger when hovering interactive elements. Disabled on touch
   devices and when the user has reduce-motion on.
   ============================================================ */
(function () {
  if (matchMedia('(pointer: coarse)').matches) return;

  const cursor = document.createElement('div');
  cursor.className = 'cursor-follower';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<i></i>';
  document.body.appendChild(cursor);

  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let cx = mx, cy = my;
  let visible = false;

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    if (!visible) {
      visible = true;
      cursor.classList.add('on');
      cx = mx; cy = my; // snap on first show
    }
  });
  window.addEventListener('mouseleave', () => {
    visible = false; cursor.classList.remove('on');
  });

  function tick() {
    const lag = document.body.classList.contains('reduce-motion') ? 1 : 0.22;
    cx += (mx - cx) * lag;
    cy += (my - cy) * lag;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Snap larger over interactive elements
  const attract = 'a, button, .topics-row, .row, .cat-row, .marker, [data-cursor-attract], .twk-chip, .twk-btn, .twk-toggle, input[type="text"], input[type="number"]';
  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest && e.target.closest(attract);
    if (t) cursor.classList.add('on-attract');
  });
  document.addEventListener('mouseout', (e) => {
    const t = e.target.closest && e.target.closest(attract);
    if (t) cursor.classList.remove('on-attract');
  });
})();

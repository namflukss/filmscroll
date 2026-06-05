export function initNav() {
  const nav = document.getElementById('nav');
  let ticking = false;

  function update() {
    nav.classList.toggle('is-scrolled', window.scrollY > 40);
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
}

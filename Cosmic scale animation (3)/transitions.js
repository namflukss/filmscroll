/* ============================================================
   transitions.js — Scene cut transitions.
   Flashes a thin yellow horizontal bar across the viewport when
   the page enters a new scene, mimicking a film leader cut.
   Respects reduce-motion and the body.cut-transitions toggle.
   ============================================================ */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;

  // Fullscreen overlay that hosts the wipe bar
  const overlay = document.createElement('div');
  overlay.className = 'scene-cut';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = '<i></i><b></b>';
  document.body.appendChild(overlay);

  const bar = overlay.querySelector('i');
  const flash = overlay.querySelector('b');

  function play() {
    if (document.body.classList.contains('reduce-motion')) return;
    if (!document.body.classList.contains('cut-transitions')) return;

    gsap.killTweensOf(bar);
    gsap.killTweensOf(flash);

    // Bar sweep: scale-in from left, scale-out to right
    gsap.set(bar, { scaleX: 0, transformOrigin: 'left center' });
    gsap.to(bar, {
      scaleX: 1, duration: 0.32, ease: 'expo.out',
      onComplete: () => {
        gsap.to(bar, {
          scaleX: 0, duration: 0.28, ease: 'expo.in',
          transformOrigin: 'right center',
        });
      },
    });

    // Soft white flash overlay
    gsap.fromTo(flash,
      { opacity: 0.18 },
      { opacity: 0, duration: 0.45, ease: 'expo.out' }
    );
  }

  const scenes = document.querySelectorAll('section[id^="scene-"]');
  scenes.forEach((scene, i) => {
    if (i === 0) return; // never flash the very first scene
    ScrollTrigger.create({
      trigger: scene,
      start: 'top 75%',
      onEnter: play,
      onEnterBack: play,
    });
  });
})();

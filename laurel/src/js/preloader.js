import { gsap } from 'gsap';

export function initPreloader(onComplete) {
  const el = document.getElementById('preloader');
  const fill = document.getElementById('preloaderFill');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.style.display = 'none';
    onComplete?.();
    return;
  }

  gsap.to(fill, {
    scaleX: 1,
    duration: 1.25,
    ease: 'power2.inOut',
    onComplete: () => {
      gsap.to(el, {
        yPercent: -100,
        duration: 0.75,
        ease: 'power3.inOut',
        onComplete: () => {
          el.style.display = 'none';
          onComplete?.();
        },
      });
    },
  });
}

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initReveals() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.set('[data-reveal]', { opacity: 0, y: 26 });

  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    onEnter: (els) => {
      gsap.to(els, {
        opacity: 1,
        y: 0,
        duration: 0.85,
        ease: 'cubic-bezier(.16,1,.3,1)',
        stagger: 0.1,
      });
    },
    once: true,
  });
}

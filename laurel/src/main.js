import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import './style/main.css';
import { initCursor } from './js/cursor.js';
import { initPreloader } from './js/preloader.js';
import { initHeroCanvas, drawConstellation } from './js/hero-canvas.js';
import { initNav } from './js/nav.js';
import { initReveals } from './js/reveals.js';
import { initHowItWorks } from './js/howitworks.js';
import { initStarMap } from './js/starmap.js';

gsap.registerPlugin(ScrollTrigger);

// Lenis smooth scroll
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => 1 - Math.pow(1 - t, 4),
  smoothWheel: true,
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

// Anchor scrolling via Lenis
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id === '#') return;
    const target = document.querySelector(id);
    if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -80 }); }
  });
});

// Init everything
initCursor();
initNav();
initHeroCanvas();
initStarMap();
initReveals();
initHowItWorks();

// Preloader kicks off last; its callback fires hero animations
initPreloader(() => {
  // Hero content reveal
  const tl = gsap.timeline();
  tl.to('.hero__line', {
    y: '0%',
    duration: 1.1,
    ease: 'cubic-bezier(.16,1,.3,1)',
    stagger: 0.12,
  })
  .to('.hero__eyebrow', { opacity: 1, duration: 0.7, ease: 'power2.out' }, '-=0.5')
  .to('.hero__subhead', { opacity: 1, duration: 0.7, ease: 'power2.out' }, '-=0.4')
  .to('.hero__ctas', { opacity: 1, duration: 0.6, ease: 'power2.out' }, '-=0.3')
  .to('.hero__scroll-cue', { opacity: 1, duration: 0.6, ease: 'power2.out' }, '-=0.2')
  .call(() => drawConstellation(), null, '+=0.15');
});

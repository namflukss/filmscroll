import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initHowItWorks() {
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 860px)').matches;

  const nodes = [0, 1, 2, 3].map((i) => document.getElementById(`node${i}`));
  const rings = [0, 1, 2, 3].map((i) => document.getElementById(`ring${i}`));
  const steps = document.querySelectorAll('.how__step');

  function activateNode(i) {
    if (!nodes[i]) return;
    nodes[i].classList.add('is-lit');
    if (rings[i]) rings[i].classList.add('is-lit');
    if (steps[i]) steps[i].classList.add('is-active');
  }

  // Always activate first node
  activateNode(0);

  if (REDUCED) {
    [1, 2, 3].forEach(activateNode);
    return;
  }

  if (isMobile) {
    // Simple vertical fill animation for mobile
    const vertFill = document.getElementById('howVertFill');
    if (vertFill) {
      ScrollTrigger.create({
        trigger: '#how',
        start: 'top 70%',
        end: 'bottom 40%',
        scrub: 1.5,
        onUpdate: (self) => {
          const p = self.progress;
          vertFill.style.height = (p * 100) + '%';
          if (p > 0.25) activateNode(1);
          if (p > 0.55) activateNode(2);
          if (p > 0.85) activateNode(3);
        },
      });
    }
    return;
  }

  // Desktop: animate SVG stroke-dashoffset
  const pathFill = document.getElementById('howPathFill');
  if (!pathFill) return;

  // getTotalLength returns units in SVG user space (viewBox coords)
  const pathLen = pathFill.getTotalLength();
  pathFill.style.strokeDasharray = pathLen;
  pathFill.style.strokeDashoffset = pathLen;

  const section = document.getElementById('how');

  // Node activation thresholds along scroll progress
  const thresholds = [0, 0.28, 0.58, 0.88];

  gsap.to(pathFill, {
    strokeDashoffset: 0,
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top 60%',
      end: 'bottom 55%',
      scrub: 1.2,
      onUpdate: (self) => {
        const p = self.progress;
        thresholds.forEach((t, i) => {
          if (p >= t) activateNode(i);
        });
      },
    },
  });
}

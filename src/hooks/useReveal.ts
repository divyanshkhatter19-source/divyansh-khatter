import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useEffect } from 'react';
import { curve, duration, reveal, stagger } from '../motion';

/** GSAP wants an SVG path or function for custom curves. This solves the bezier numerically. */
export const bezierEase = ([x1, y1, x2, y2]: readonly [number, number, number, number]) => {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0 || x >= 1) return x;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
};

/**
 * Entrances, played once each:
 * data-reveal="lines"  headings rise line by line from behind their own baseline
 * data-reveal="items"  children follow each other in
 * data-reveal="arch"   pictures open like a doorway
 */
export function useReveal() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const ease = bezierEase(curve.settle);

    const ctx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        const scrollTrigger = { trigger: el, start: reveal.start, once: true };
        switch (el.dataset.reveal) {
          case 'lines':
            SplitText.create(el, {
              type: 'lines',
              mask: 'lines',
              linesClass: 'line',
              // Lines stay readable to screen readers. GSAP's default puts aria-label on paragraphs, which is not allowed.
              aria: 'none',
              autoSplit: true,
              onSplit: (split) =>
                gsap.from(split.lines, {
                  yPercent: 125,
                  duration: duration.slow,
                  stagger: stagger.base,
                  ease,
                  scrollTrigger,
                }),
            });
            break;
          case 'arch':
            gsap.from(el, {
              clipPath: 'inset(100% 0% 0% 0% round 50% 50% 0 0)',
              duration: duration.slow,
              ease,
              scrollTrigger,
            });
            break;
          default:
            gsap.from(el.children, {
              y: reveal.distance,
              autoAlpha: 0,
              duration: duration.base,
              stagger: stagger.base,
              ease,
              scrollTrigger,
            });
        }
      });
    });
    return () => ctx.revert();
  }, []);
}

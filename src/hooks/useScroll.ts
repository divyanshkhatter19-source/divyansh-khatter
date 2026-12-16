import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect } from 'react';
import { journey, rooms } from '../state/journey';

let lenis: Lenis | null = null;

export const pauseScroll = () => lenis?.stop();
export const resumeScroll = () => lenis?.start();

export const scrollToRoom = (id: string) => {
  const target = document.getElementById(id);
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 2.2 });
  else target.scrollIntoView();
};

/** Smooth scroll, plus the link between scroll position and the journey through the palace. */
export function useScroll() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!calm) {
      lenis = new Lenis({ lerp: 0.11, anchors: { duration: 2.2 } });
      lenis.on('scroll', ScrollTrigger.update);
    }
    const raf = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const arrivals: number[] = rooms.map((_, i) => (i === 0 ? 1 : 0));
    const triggers = rooms.flatMap((id, i) => {
      const section = document.getElementById(id);
      if (!section) return [];
      const reading = ScrollTrigger.create({
        trigger: section,
        start: i === 0 ? 'top top' : 'top 35%',
        end: 'bottom 75%',
        onUpdate: (st) => (journey.within[i] = st.progress),
        onRefresh: (st) => (journey.within[i] = st.progress),
      });
      const flight = section.previousElementSibling;
      if (i === 0 || !flight) return [reading];

      const arrive = (st: ScrollTrigger) => {
        arrivals[i] = st.progress;
        journey.position = arrivals.reduce((sum, p) => sum + p, -1);
        document.documentElement.dataset.time = journey.position > rooms.length - 1.45 ? 'night' : 'day';
      };
      return [
        reading,
        ScrollTrigger.create({
          trigger: flight,
          start: 'top 75%',
          end: 'bottom 35%',
          onUpdate: arrive,
          onRefresh: arrive,
        }),
      ];
    });

    // Fonts, pictures and split headings all change the page height, which moves every trigger.
    let settle = 0;
    const measure = new ResizeObserver(() => {
      clearTimeout(settle);
      settle = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    measure.observe(document.body);

    return () => {
      measure.disconnect();
      clearTimeout(settle);
      triggers.forEach((t) => t.kill());
      gsap.ticker.remove(raf);
      lenis?.destroy();
      lenis = null;
    };
  }, []);
}

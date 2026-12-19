import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect } from 'react';
import { isPhone } from '../phone';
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

/** On a phone the object fills the screen down to here, and the words start below it. */
const OBJECT_SHARE = 0.5;
const SHOW_SECONDS = 0.9;
/** The scroll slows down at the end, so the action can start just before it stops. */
const ACT_AFTER_MS = 620;

let showing = false;
/** True while the page moves by itself to show an object. The header stays away, so it covers nothing. */
export const isShowing = () => showing;

/** On a phone the words slide over a room's object. This moves them off it first, then acts on it. */
export const showObject = (id: string, act: () => void) => {
  const words = document.querySelector(`#${id} .room__text`);
  const covered = words ? innerHeight * OBJECT_SHARE - words.getBoundingClientRect().top : 0;
  if (!isPhone() || covered <= 0) return act();
  showing = true;
  lenis?.scrollTo(scrollY - covered, { duration: SHOW_SECONDS });
  setTimeout(act, ACT_AFTER_MS);
  setTimeout(() => (showing = false), SHOW_SECONDS * 1000 + 150);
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

    // Android paints its browser bar in the theme colour. It follows the room, so the bar darkens with the night.
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const page = getComputedStyle(document.documentElement);
    const tints = rooms.map((id) => page.getPropertyValue(`--tint-${id}`).trim());
    let barRoom = 0;

    const arrivals: number[] = rooms.map((_, i) => (i === 0 ? 1 : 0));
    const triggers = rooms.flatMap((id, i) => {
      const section = document.getElementById(id);
      if (!section) return [];
      const reading = ScrollTrigger.create({
        trigger: section,
        start: i === 0 ? 'top top' : 'top 35%',
        // The words cover the object on a phone, so there the reading motion plays before they do.
        end: () => (i > 0 && isPhone() ? 'top -45%' : 'bottom 75%'),
        onUpdate: (st) => (journey.within[i] = st.progress),
        onRefresh: (st) => (journey.within[i] = st.progress),
      });
      const flight = section.previousElementSibling;
      if (i === 0 || !flight) return [reading];

      const arrive = (st: ScrollTrigger) => {
        arrivals[i] = st.progress;
        journey.position = arrivals.reduce((sum, p) => sum + p, -1);
        document.documentElement.dataset.time = journey.position > rooms.length - 1.45 ? 'night' : 'day';
        const room = Math.round(journey.position);
        const tint = tints[room];
        if (bar && tint && room !== barRoom) {
          barRoom = room;
          bar.content = tint;
        }
      };
      return [
        reading,
        ScrollTrigger.create({
          trigger: flight,
          // On a phone the flight waits until the words are off the object, so you see it crumble.
          start: () => (i > 1 && isPhone() ? 'top 20%' : 'top 75%'),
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

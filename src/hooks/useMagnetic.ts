import { useEffect, useRef } from 'react';
import { spring } from '../motion';

const PULL = 0.28;
const REST = 0.01;

/** Pulls an element toward the pointer on a spring, and lets it wobble back on leave. */
export function useMagnetic<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    const usable = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    if (!el || !usable.matches) return;

    const at = { x: 0, y: 0, vx: 0, vy: 0 };
    const goal = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const { k, c } = spring.magnet;
      at.vx += (k * (goal.x - at.x) - c * at.vx) * dt;
      at.vy += (k * (goal.y - at.y) - c * at.vy) * dt;
      at.x += at.vx * dt;
      at.y += at.vy * dt;
      el.style.translate = `${at.x.toFixed(2)}px ${at.y.toFixed(2)}px`;

      const resting =
        Math.abs(goal.x - at.x) + Math.abs(goal.y - at.y) < REST && Math.abs(at.vx) + Math.abs(at.vy) < REST;
      frame = resting ? 0 : requestAnimationFrame(tick);
    };

    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (e.clientX - (box.left - at.x + box.width / 2)) * PULL;
      goal.y = (e.clientY - (box.top - at.y + box.height / 2)) * PULL;
      wake();
    };
    const leave = () => {
      goal.x = 0;
      goal.y = 0;
      wake();
    };

    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);

  return ref;
}

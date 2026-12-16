import { useEffect, useRef, useState } from 'react';
import { spring } from '../motion';
import { pointerTarget, type CursorLabel } from '../state/stage';

const words: Record<Exclude<CursorLabel, null>, string> = { throw: 'Throw', holding: 'Let go' };

/** A small marigold sun that follows the pointer and names what it can do. Mouse only. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('');
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const usable = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    if (!usable.matches) return;
    setEnabled(true);

    const at = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0 };
    const goal = { x: at.x, y: at.y };
    let htmlLabel = '';
    let overLink = false;
    let frame = 0;
    let last = performance.now();

    const sync = () => {
      const scene = pointerTarget.get().label;
      setLabel(htmlLabel || (scene && !overLink ? words[scene] : ''));
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const { k, c } = spring.cursor;
      at.vx += (k * (goal.x - at.x) - c * at.vx) * dt;
      at.vy += (k * (goal.y - at.y) - c * at.vy) * dt;
      at.x += at.vx * dt;
      at.y += at.vy * dt;
      if (ref.current) ref.current.style.transform = `translate3d(${at.x}px,${at.y}px,0)`;
      frame = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      goal.x = e.clientX;
      goal.y = e.clientY;
      const el = e.target instanceof Element ? e.target : null;
      htmlLabel = el?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? '';
      overLink = Boolean(el?.closest('a, button'));
      if (ref.current) {
        // Buttons fill with the cursor's own colour from where it entered, so there it melts into them.
        ref.current.dataset.over = el?.closest('.btn') ? 'button' : overLink ? 'link' : '';
        ref.current.dataset.seen = 'true';
      }
      sync();
    };
    const leave = () => ref.current && (ref.current.dataset.seen = 'false');
    const press = (e: PointerEvent) => ref.current && (ref.current.dataset.down = String(e.type === 'pointerdown'));

    const unsubscribe = pointerTarget.subscribe(sync);
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', press);
    addEventListener('pointerup', press);
    document.documentElement.addEventListener('pointerleave', leave);
    frame = requestAnimationFrame(tick);
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', press);
      removeEventListener('pointerup', press);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  if (!enabled) return null;
  return (
    <div ref={ref} className="cursor" data-labelled={Boolean(label)} aria-hidden="true">
      <span className="cursor__disc">{label}</span>
    </div>
  );
}

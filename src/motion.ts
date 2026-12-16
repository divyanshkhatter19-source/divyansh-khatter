/**
 * The site's motion language. CSS, GSAP and the 3D scene all read from here,
 * so one change retunes everything.
 */

/** Seconds. */
export const duration = { press: 0.12, quick: 0.28, base: 0.6, slow: 1.1, scene: 1.6 } as const;

/** Cubic bezier control points, shared by CSS and GSAP. */
export const curve = {
  /** Things arriving: fast start, long settle. */
  settle: [0.16, 1, 0.3, 1],
  /** Things answering a hover or press. */
  respond: [0.3, 0.7, 0.2, 1],
  /** Whole scenes changing: slow start, slow end. */
  travel: [0.7, 0, 0.2, 1],
} as const;

/** Delay between siblings in a staggered entrance, in seconds. */
export const stagger = { base: 0.07 } as const;

/** Spring constants: k is stiffness, c is damping, both for a mass of 1. */
export const spring = {
  /** Returns a thrown object to its place. Underdamped, so it overshoots once or twice. */
  home: { k: 26, c: 3.4 },
  /** Keeps a held object under the pointer. */
  hold: { k: 190, c: 22 },
  /** Turns an object back to face the viewer once it has slowed down. */
  face: { k: 9, c: 2.6 },
  /** Hover tilt. */
  tilt: { k: 90, c: 13 },
  /** Magnetic buttons. */
  magnet: { k: 210, c: 17 },
  /** Custom cursor. */
  cursor: { k: 420, c: 36 },
  /** Book cover hinge. */
  hinge: { k: 34, c: 6.5 },
} as const;

/** Spin lost per second while an object coasts. Higher stops sooner. */
export const spinFriction = 0.85;

/** Limits that keep a wild flick on screen. Radians and scene units per second. */
export const spin = { max: 26, tap: 13, maxThrow: 34 } as const;

/** Exponential smoothing rates (per second) for the camera. */
export const follow = { camera: 5.5, pointer: 3.2 } as const;

export const reveal = { distance: 34, start: 'top 86%' } as const;

/** Frame-rate independent smoothing. */
export const damp = (from: number, to: number, rate: number, dt: number): number =>
  to + (from - to) * Math.exp(-rate * dt);

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => {
  const x = clamp(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

const bezier = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`;

export const motionCss = `:root{${[
  ...Object.entries(duration).map(([k, v]) => `--t-${k}:${v}s`),
  ...Object.entries(curve).map(([k, v]) => `--ease-${k}:${bezier(v)}`),
].join(';')}}`;

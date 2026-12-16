import { Color, Vector3 } from 'three';
import { clamp, lerp } from '../motion';
import { roomIndex } from '../state/journey';
import { at } from './at';

/** Light for one room. The scroll is a single day, from sunrise to night. */
interface Hour {
  top: string;
  horizon: string;
  sun: string;
  sunPower: number;
  /** Light from the sky, and light bounced off the floor. */
  sky: string;
  bounce: string;
  ambient: number;
  /** Where light comes from, in degrees. Azimuth 0 is straight ahead, positive is to the right. */
  azimuth: number;
  elevation: number;
  /**
   * Where the sun is drawn, as [azimuth, elevation]. It is not the light's direction:
   * a sun in frame would leave every wall facing the camera in shadow.
   */
  disc: [number, number];
}

const hours: Hour[] = [
  { top: '#f58fae', horizon: '#ffe0b8', sun: '#ffd9a0', sunPower: 2.5, sky: '#ffd5dc', bounce: '#f0a0b0', ambient: 2.0, azimuth: 112, elevation: 24, disc: [17, 15] },
  { top: '#f7a6b8', horizon: '#ffd9d3', sun: '#fff0d2', sunPower: 2.6, sky: '#ffe0e2', bounce: '#f0a5b2', ambient: 1.9, azimuth: 116, elevation: 38, disc: [10, 60] },
  { top: '#a9dcc0', horizon: '#eaf6dc', sun: '#fff8e0', sunPower: 2.7, sky: '#e6f6e4', bounce: '#a8d0a2', ambient: 1.9, azimuth: 108, elevation: 47, disc: [0, 70] },
  { top: '#7fcbdc', horizon: '#d8f1f0', sun: '#fffbea', sunPower: 2.7, sky: '#dff4f7', bounce: '#8fc9d2', ambient: 1.9, azimuth: 110, elevation: 50, disc: [0, 70] },
  { top: '#b7a9ea', horizon: '#eee8fb', sun: '#fffaf0', sunPower: 2.7, sky: '#ece6fb', bounce: '#b3a4de', ambient: 1.9, azimuth: 112, elevation: 47, disc: [-5, 66] },
  { top: '#ffc45c', horizon: '#fff0c4', sun: '#fff3cf', sunPower: 2.7, sky: '#fff0cc', bounce: '#f3bd62', ambient: 1.8, azimuth: 114, elevation: 42, disc: [-10, 60] },
  { top: '#ffb169', horizon: '#ffe6b8', sun: '#ffe9bd', sunPower: 2.7, sky: '#ffe6c0', bounce: '#f2ae66', ambient: 1.8, azimuth: 118, elevation: 34, disc: [-16, 40] },
  { top: '#ff9f68', horizon: '#ffdc9c', sun: '#ffd48a', sunPower: 3.0, sky: '#ffdcb6', bounce: '#f09a62', ambient: 1.7, azimuth: 112, elevation: 30, disc: [-27, 13] },
  { top: '#d97ba6', horizon: '#ffc3b0', sun: '#ffc08f', sunPower: 2.6, sky: '#ffd3dc', bounce: '#d98aa8', ambient: 1.9, azimuth: 118, elevation: 22, disc: [-20, 8] },
  { top: '#150625', horizon: '#54235f', sun: '#b9a6ff', sunPower: 0.9, sky: '#6a4a94', bounce: '#2a0f3a', ambient: 0.9, azimuth: 40, elevation: 34, disc: [21, 10] },
];

interface Parsed {
  top: Color;
  horizon: Color;
  sun: Color;
  sky: Color;
  bounce: Color;
}

/** Pulls a light toward white, so painted walls keep the colour they were given. */
const soften = (hex: string) => new Color(hex).lerp(new Color('#ffffff'), 0.4);

const parsed: Parsed[] = hours.map((h) => ({
  top: new Color(h.top),
  horizon: new Color(h.horizon),
  sun: new Color(h.sun),
  sky: soften(h.sky),
  bounce: soften(h.bounce),
}));

const DEG = Math.PI / 180;
const SUNDIAL_ROOM = roomIndex('hackathons');
/** Degrees the sun travels while the hackathon section scrolls past. */
const SUNDIAL_SWEEP = 96;

const aim = (azimuth: number, elevation: number, out: Vector3) =>
  out.set(
    Math.sin(azimuth * DEG) * Math.cos(elevation * DEG),
    Math.sin(elevation * DEG),
    -Math.cos(azimuth * DEG) * Math.cos(elevation * DEG),
  );

export const now = {
  top: new Color(),
  horizon: new Color(),
  sun: new Color(),
  sky: new Color(),
  bounce: new Color(),
  sunPower: 0,
  ambient: 0,
  direction: new Vector3(0, 1, 0),
  disc: new Vector3(0, 1, 0),
  night: 0,
};

/** Blends the light for a journey position. sundialRead is how far the hackathon section has scrolled. */
export function setDaylight(position: number, sundialRead: number) {
  const p = clamp(position, 0, hours.length - 1);
  const i = Math.min(Math.floor(p), hours.length - 2);
  const t = p - i;
  const a = at(hours, i);
  const b = at(hours, i + 1);
  const ca = at(parsed, i);
  const cb = at(parsed, i + 1);

  for (const key of ['top', 'horizon', 'sun', 'sky', 'bounce'] as const) now[key].lerpColors(ca[key], cb[key], t);
  now.sunPower = lerp(a.sunPower, b.sunPower, t);
  now.ambient = lerp(a.ambient, b.ambient, t);
  now.night = clamp(p - (hours.length - 2));

  const atSundial = 1 - clamp(Math.abs(p - SUNDIAL_ROOM) / 0.8);
  const sweep = (sundialRead - 0.5) * SUNDIAL_SWEEP * atSundial;
  aim(lerp(a.azimuth, b.azimuth, t) + sweep, lerp(a.elevation, b.elevation, t), now.direction);
  aim(lerp(a.disc[0], b.disc[0], t) - sweep * 0.2, lerp(a.disc[1], b.disc[1], t), now.disc);
}

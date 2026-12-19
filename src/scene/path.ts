import { CatmullRomCurve3, Vector3 } from 'three';
import { clamp, lerp, smooth } from '../motion';
import { isPhone } from '../phone';
import { rooms } from '../state/journey';
import { at } from './at';

/** Distance between gates. Project courts sit one behind the other along -Z. */
export const COURT = 28;
/** One court for each project, and one for the skills. The last also holds the Divora ring. */
export const COURTS = 5;
const LAST_COURT = -COURT * (COURTS - 1);
/** The gate that leads out of the courts. */
const WAY_OUT = -COURT * COURTS;

interface Stop {
  /** What the camera looks at, and where the room's object lives. */
  anchor: Vector3;
  camera: Vector3;
  /** Where the anchor lands on screen: -1 to 1, x right, y up. Landscape, then portrait. */
  frame: { wide: [number, number]; tall: [number, number]; phone?: [number, number] };
  /** Pulls the camera back on portrait screens so the object still fits. */
  tallZoom: number;
  /** Points the camera passes on the way here from the previous stop. */
  via?: { camera: Vector3; look: Vector3 }[];
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Through the middle of a gate, looking ahead. */
const through = (z: number): NonNullable<Stop['via']> => [
  { camera: v(0.2, 2.7, z + 5), look: v(0, 3, z - 12) },
  { camera: v(0, 2.6, z - 3), look: v(0.6, 2.7, z - 17) },
];

const court = (n: number): Stop => ({
  anchor: v(1.6, 2.35, -COURT * n - 16),
  camera: v(-0.4, 2.7, -COURT * n - 6.2),
  frame: { wide: [0.42, 0.02], tall: [0, 0.44] },
  tallZoom: 1.2,
  via: through(-COURT * n),
});

const SUNDIAL_Z = WAY_OUT - 26;
const LIBRARY_Z = SUNDIAL_Z - 40;

/** A painted gate for each court, the way out, then the library door. */
export const gateZ = [...Array.from({ length: COURTS }, (_, n) => -COURT * n), WAY_OUT, LIBRARY_Z];

export const places = { sundial: v(5, 0, SUNDIAL_Z), library: v(0, 0, LIBRARY_Z), terrace: v(0, 0, LIBRARY_Z - 34) };

/** One stop per room, in scroll order. */
export const stops: Stop[] = [
  {
    anchor: v(0, 4.2, 0),
    camera: v(-3.4, 2.1, 34),
    frame: { wide: [0.42, -0.3], tall: [0, 0.34] },
    tallZoom: 1.3,
  },
  ...Array.from({ length: COURTS }, (_, n) => court(n)),
  {
    anchor: v(0.5, 3.1, LAST_COURT - 22),
    camera: v(-2.6, 2.3, LAST_COURT - 12.4),
    frame: { wide: [0.42, 0.05], tall: [0, 0.4] },
    tallZoom: 1.15,
  },
  {
    anchor: v(5, 4.6, SUNDIAL_Z),
    camera: v(-6.5, 5.4, SUNDIAL_Z + 23),
    frame: { wide: [0.4, 0], tall: [0, 0.36] },
    tallZoom: 1.35,
    via: through(WAY_OUT),
  },
  {
    anchor: v(1.8, 2.3, LIBRARY_Z - 12),
    camera: v(-0.6, 2.75, LIBRARY_Z - 4.2),
    frame: { wide: [0.44, 0], tall: [0, 0.44] },
    tallZoom: 1.2,
    via: [{ camera: v(-6, 3.4, SUNDIAL_Z - 12), look: v(0, 3, LIBRARY_Z) }, ...through(LIBRARY_Z)],
  },
  {
    anchor: v(0, 8.5, LIBRARY_Z - 80),
    camera: v(0, 4.6, LIBRARY_Z - 31),
    // On a phone the rooftops sit high, so they stay in view above the words.
    frame: { wide: [0.1, -0.1], tall: [0, 0.1], phone: [0, 0.56] },
    tallZoom: 1,
    via: [{ camera: v(0, 2.8, LIBRARY_Z - 20), look: v(0, 3.4, LIBRARY_Z - 40) }],
  },
];

if (stops.length !== rooms.length) throw new Error('Every room needs a camera stop');

const cameraPoints: Vector3[] = [];
const lookPoints: Vector3[] = [];
/** Index on the curve where each stop sits. */
const stopAt: number[] = [];

for (const stop of stops) {
  for (const p of stop.via ?? []) {
    cameraPoints.push(p.camera);
    lookPoints.push(p.look);
  }
  stopAt.push(cameraPoints.length);
  cameraPoints.push(stop.camera);
  lookPoints.push(stop.anchor);
}

const cameraCurve = new CatmullRomCurve3(cameraPoints, false, 'centripetal');
const lookCurve = new CatmullRomCurve3(lookPoints, false, 'centripetal');

export interface Pose {
  camera: Vector3;
  look: Vector3;
  frame: [number, number];
  zoom: number;
}

const tallFrame = ({ frame }: Stop) => (isPhone() && frame.phone) || frame.tall;

/** On a wide layout the words keep the left column, so on a tall screen the object only moves further right. */
const BESIDE_TALL = 0.5;
/** A phone held sideways shows the object in a short strip above the words, so the camera stands back. */
const SIDEWAYS_ZOOM = 1.3;

/** The intro and the terrace have no panel of words, so they follow the screen's shape. */
export const isOpen = (index: number) => index === 0 || index === stops.length - 1;

/**
 * Where a stop's object sits on screen. A room with a panel follows the layout instead of the screen's
 * shape: its object sits beside the words on a wide layout and above them on a phone, either way up.
 */
function placeAt(stop: Stop, index: number, portrait: number, axis: 0 | 1): number {
  if (isOpen(index)) return lerp(stop.frame.wide[axis], tallFrame(stop)[axis], portrait);
  if (isPhone()) return tallFrame(stop)[axis];
  return axis === 0 ? lerp(stop.frame.wide[0], BESIDE_TALL, portrait) : stop.frame.wide[1];
}

/** How far back the camera stands, so the object still fits its share of the screen. */
function zoomAt(stop: Stop, index: number, portrait: number): number {
  if (!isOpen(index) && isPhone()) return lerp(SIDEWAYS_ZOOM, stop.tallZoom, portrait);
  return lerp(1, stop.tallZoom, portrait);
}

/** Camera pose for a journey position. Whole numbers are rooms, fractions are flights. */
export function poseAt(position: number, portrait: number, out: Pose): Pose {
  const p = clamp(position, 0, stops.length - 1);
  const i = Math.min(Math.floor(p), stops.length - 2);
  const from = at(stops, i);
  const to = at(stops, i + 1);
  const raw = p - i;
  // Half linear, half eased: the flight follows the finger but still lands softly.
  const t = lerp(raw, smooth(raw), 0.6);
  const u = lerp(at(stopAt, i), at(stopAt, i + 1), t) / (cameraPoints.length - 1);

  cameraCurve.getPoint(u, out.camera);
  lookCurve.getPoint(u, out.look);

  // Objects sit beside the text while you read, and gates are centred while you fly.
  const centred = Math.sin(Math.PI * raw) ** 2;
  for (const axis of [0, 1] as const)
    out.frame[axis] = lerp(placeAt(from, i, portrait, axis), placeAt(to, i + 1, portrait, axis), t) * (1 - centred);
  out.zoom = lerp(1, lerp(zoomAt(from, i, portrait), zoomAt(to, i + 1, portrait), t), 1 - centred);
  return out;
}

import { type BufferGeometry, CylinderGeometry, Shape, ExtrudeGeometry, Vector2 } from 'three';
import { seeded } from '../random';
import { COURT } from '../path';
import { archBand, archedWall, battlement, dome, Mason } from './build';
import { at } from '../at';

export interface GatePaint {
  wall: string;
  /** From the inside of the arch outward. */
  bands: [string, string, string, string];
}

/** The first gate and the palace front, after Jaipur's blue pottery. */
const pottery: GatePaint = { wall: '#7dabec', bands: ['#fffaf0', '#3d70d8', '#d3eef5', '#3fb4c4'] };
/** The pink city waits behind the blue gate. */
const pinkCity: GatePaint = { wall: '#f2a0b2', bands: ['#fff4ee', '#c92f66', '#ffd9de', '#e4577f'] };

export const gates: GatePaint[] = [
  pottery,
  { wall: '#9fd0a0', bands: ['#fff8ea', '#1f7a55', '#d8efd0', '#4fa873'] },
  { wall: '#86cad8', bands: ['#fff8ee', '#0b5a78', '#cdeef0', '#1f8fae'] },
  { wall: '#b9a8e4', bands: ['#fffaf0', '#57409c', '#e6defb', '#8068c4'] },
  { wall: '#fdc463', bands: ['#fff6e2', '#d9561e', '#ffe6a8', '#f08c22'] },
  { wall: '#ffb273', bands: ['#fff2e0', '#b93a4e', '#ffd9b0', '#e06a4a'] },
  { wall: '#e79ab4', bands: ['#fff4ee', '#8d2f63', '#ffd9de', '#c9527f'] },
];

/** A court wears the colour of its gate, except the first. */
export const courtPaint = (i: number) => (i === 0 ? pinkCity : at(gates, i));

export const GATE = { width: 5.6, height: 7 };
const HALF_WIDTH = 10;
const WALL_HEIGHT = 9.5;

function addGate(m: Mason, z: number, paint: GatePaint) {
  const [a, b, c, d] = paint.bands;
  m.add(
    archedWall(HALF_WIDTH * 2 + 4, 11.5, 0.9, [
      { x: 0, width: GATE.width + 0.1, height: GATE.height },
      { x: -7, y: 1.1, width: 2.2, height: 4 },
      { x: 7, y: 1.1, width: 2.2, height: 4 },
      ...[-7.6, -5.1, 5.1, 7.6].map((x) => ({ x, y: 6.8, width: 1.3, height: 2.3 })),
    ]),
    paint.wall,
    0,
    0,
    z,
  );
  // Bands step forward as they go out, like the painted gates of the City Palace.
  m.add(archBand(GATE.width, GATE.height, 0.3, 1.15), a, 0, 0, z);
  m.add(archBand(GATE.width + 0.6, GATE.height + 0.34, 0.42, 1.35), b, 0, 0, z);
  m.add(archBand(GATE.width + 1.44, GATE.height + 0.82, 0.2, 1.6), c, 0, 0, z);
  m.add(archBand(GATE.width + 1.84, GATE.height + 1.05, 0.46, 1.8), d, 0, 0, z);
  for (const x of [-7, 7]) m.add(archBand(2.2, 4, 0.22, 1.2), b, x, 1.1, z);
  for (const x of [-7.6, -5.1, 5.1, 7.6]) m.add(archBand(1.3, 2.3, 0.14, 1.15), c, x, 6.8, z);
  m.box(HALF_WIDTH * 2 + 4, 0.28, 1.5, c, 0, 9.55, z);
  m.box(HALF_WIDTH * 2 + 4, 0.16, 1.8, b, 0, 9.83, z);
  for (let x = -11; x <= 11; x += 1) m.add(battlement(0.82, 0.5), d, x, 11.4, z);
}

/** Stands under a room's object. */
function addPlinth(m: Mason, { bands: [top, body, foot] }: GatePaint, x: number, z: number) {
  m.add(new CylinderGeometry(1.55, 1.75, 0.3, 10), foot, x, 0.15, z);
  m.add(new CylinderGeometry(1.2, 1.35, 0.42, 10), body, x, 0.5, z);
  m.add(new CylinderGeometry(1.36, 1.28, 0.14, 10), top, x, 0.78, z);
}

export function buildGate(paint: GatePaint): BufferGeometry {
  const m = new Mason();
  addGate(m, 0, paint);
  return m.build();
}

/** A project court behind a gate: two arcades that let the sun in, and a plinth for the object. */
export function buildCourt(paint: GatePaint, length = COURT): BufferGeometry {
  const m = new Mason();

  const bays = Math.floor((length - 2) / 4.2);
  const openings = Array.from({ length: bays }, (_, i) => ({
    x: (i - (bays - 1) / 2) * 4.2,
    width: 2.9,
    height: 5.4,
  }));
  const middle = -length / 2;
  const [, b, c, d] = paint.bands;

  for (const side of [-1, 1]) {
    const x = side * HALF_WIDTH;
    m.add(archedWall(length, WALL_HEIGHT, 0.7, openings), paint.wall, x, 0, middle, Math.PI / 2);
    for (const o of openings) {
      m.add(archBand(2.9, 5.4, 0.22, 0.95), c, x, 0, middle + o.x, Math.PI / 2);
      m.add(archBand(3.34, 5.65, 0.1, 1.1), b, x, 0, middle + o.x, Math.PI / 2);
    }
    m.box(1.1, 0.22, length, c, x, 7.3, middle);
    m.box(1.3, 0.12, length, b, x, 7.52, middle);
    for (let z = -length / 2 + 0.6; z < length / 2; z += 1.05)
      m.add(battlement(0.8, 0.5), d, x, WALL_HEIGHT - 0.05, middle + z, Math.PI / 2);
  }

  addPlinth(m, paint, 1.6, -16);
  return m.build();
}

const FRONT = { trim: '#fff6ea', dome: '#ffc23d' };

/** The palace front: tiers of small domed bay windows, after the Hawa Mahal. */
export function buildFacade(): { walls: BufferGeometry; bays: { x: number; y: number; z: number; scale: number }[] } {
  const m = new Mason();
  const wall = '#84b0ee';
  const { trim } = FRONT;
  const bays: { x: number; y: number; z: number; scale: number }[] = [];

  const tiers = [
    { half: 23, from: 0, to: 11.2 },
    { half: 16.5, from: 11.2, to: 14.6 },
    { half: 10.5, from: 14.6, to: 17.8 },
    { half: 5.2, from: 17.8, to: 20.6 },
  ];
  tiers.forEach((t, i) => {
    const depth = 2.4 - i * 0.4;
    if (i === 0) {
      for (const side of [-1, 1])
        m.box(t.half - 11.8, t.to, depth, wall, side * (11.8 + (t.half - 11.8) / 2), 0, -1.4);
    } else {
      m.box(t.half * 2, t.to - t.from, depth, wall, 0, t.from, -1.4);
    }
    const ledgeHalf = t.half + 0.25;
    m.box(ledgeHalf * 2, 0.22, depth + 0.7, trim, 0, t.to - 0.1, -1.4);
    for (let x = -t.half + 0.6; x <= t.half - 0.5; x += 1.15)
      if (Math.abs(x) > (tiers[i + 1]?.half ?? 0)) m.add(battlement(0.7, 0.4), trim, x, t.to + 0.1, -0.9);
  });

  for (const y of [1.2, 4.6, 8]) for (let x = 13.4; x < 22.6; x += 2.3) for (const s of [-1, 1]) bays.push({ x: s * x, y, z: 0.1, scale: 1 });
  for (let x = 0; x < 15.6; x += 2.2) for (const s of x === 0 ? [1] : [-1, 1]) bays.push({ x: s * x, y: 11.9, z: -0.2, scale: 0.94 });
  for (let x = 0; x < 9.8; x += 2) for (const s of x === 0 ? [1] : [-1, 1]) bays.push({ x: s * x, y: 15.2, z: -0.45, scale: 0.84 });
  for (let x = 0; x < 4.6; x += 1.9) for (const s of x === 0 ? [1] : [-1, 1]) bays.push({ x: s * x, y: 18.2, z: -0.65, scale: 0.76 });

  for (const side of [-1, 1]) {
    m.add(new CylinderGeometry(2.3, 2.5, 14.4, 8), wall, side * 24.4, 7.2, -1);
    m.add(new CylinderGeometry(2.7, 2.7, 0.4, 8), trim, side * 24.4, 14.4, -1);
    m.add(dome(2.2), FRONT.dome, side * 24.4, 14.6, -1);
  }
  for (const x of [-4, 0, 4]) m.add(dome(x === 0 ? 1.5 : 0.9), FRONT.dome, x, 20.6, -1.4);
  return { walls: m.build(), bays };
}

/** One bay window, instanced across the facade. */
export function buildBay(): BufferGeometry {
  const m = new Mason();
  m.box(1.5, 2, 0.7, '#a5c7f4', 0, 0, 0.1);
  m.box(1.72, 0.16, 1, FRONT.trim, 0, -0.12, 0.15);
  m.box(1.72, 0.14, 1, FRONT.trim, 0, 1.98, 0.15);
  m.add(archBand(0.72, 1.42, 0.12, 0.2), '#fff4ee', 0, 0.28, 0.42);
  m.box(0.62, 1.2, 0.05, '#3563c4', 0, 0.3, 0.46);
  m.add(dome(0.56), FRONT.dome, 0, 2.1, 0.12);
  return m.build();
}

/** The sundial, after the Samrat Yantra at Jantar Mantar: a stair that points at the pole star, and two curved scales. */
export function buildSundial(): BufferGeometry {
  const m = new Mason();
  const stone = '#f7c08a';
  const marble = '#fff6e6';
  const length = 17;
  const height = 9.4;

  for (const side of [-1, 1]) {
    const flank = new Shape([new Vector2(-length / 2, 0), new Vector2(length / 2, 0), new Vector2(length / 2, height)]);
    m.add(new ExtrudeGeometry(flank, { depth: 0.34, bevelEnabled: false }), stone, 0, 0, side * 0.82 - 0.17);
    const edge = new Shape([
      new Vector2(-length / 2 - 0.2, 0),
      new Vector2(-length / 2 + 0.35, 0),
      new Vector2(length / 2, height - 0.05),
      new Vector2(length / 2, height + 0.28),
    ]);
    m.add(new ExtrudeGeometry(edge, { depth: 0.5, bevelEnabled: false }), marble, 0, 0, side * 0.82 - 0.25);
  }
  const steps = 30;
  for (let i = 0; i < steps; i++) {
    const x = -length / 2 + ((i + 0.5) / steps) * length;
    const y = ((i + 0.4) / steps) * height * 0.95;
    m.box(length / steps, 0.3, 1.4, marble, x, Math.max(y - 0.3, 0), 0);
  }
  m.box(2.6, height + 0.2, 2.6, stone, length / 2 + 1.1, 0, 0);
  for (const dx of [-0.95, 0.95])
    for (const dz of [-0.95, 0.95]) m.box(0.28, 1.7, 0.28, marble, length / 2 + 1.1 + dx, height + 0.2, dz);
  m.box(2.7, 0.22, 2.7, marble, length / 2 + 1.1, height + 1.9, 0);
  m.add(dome(1.15), '#e06a4a', length / 2 + 1.1, height + 2.1, 0);

  // The curved scales on both sides of the stair, with a mark for every quarter hour.
  const radius = 4.8;
  for (const side of [-1, 1]) {
    const scale = new Shape();
    scale.absarc(0, 0, radius, -Math.PI / 2, 0, false);
    scale.absarc(0, 0, radius + 0.5, 0, -Math.PI / 2, true);
    const arc = new ExtrudeGeometry(scale, { depth: 3, bevelEnabled: false, curveSegments: 28 });
    arc.rotateY(side === 1 ? -Math.PI / 2 : Math.PI / 2);
    m.add(arc, marble, side === 1 ? 2.2 : -0.8, radius + 0.1, side * 1.1);
    for (let i = 0; i <= 24; i++) {
      const a = -Math.PI / 2 + (i / 24) * (Math.PI / 2);
      const long = i % 4 === 0;
      m.box(
        long ? 1.7 : 0.8,
        0.09,
        0.09,
        '#b93a4e',
        0.7 + (long ? 0.6 : 1.05),
        radius + 0.1 + Math.sin(a) * (radius - 0.04),
        side * (1.1 + Math.cos(a) * (radius - 0.04)),
      );
    }
    for (const x of [-0.6, 2]) m.box(0.5, radius + 0.1, 0.5, stone, x, 0, side * (1.1 + radius + 0.5));
    m.box(3.6, 0.3, 0.9, stone, 0.7, radius, side * (1.1 + radius + 0.35));
  }
  return m.build();
}

/** Low wall with a view, for the open courts. */
export function buildParapet(length: number, color: string, trim: string): BufferGeometry {
  const m = new Mason();
  const count = Math.floor(length / 1.5);
  const openings = Array.from({ length: count }, (_, i) => ({
    x: (i - (count - 1) / 2) * 1.5,
    y: 0.2,
    width: 0.85,
    height: 1.2,
  }));
  m.add(archedWall(length, 1.7, 0.35, openings), color, 0, 0, 0);
  m.box(length, 0.16, 0.6, trim, 0, 1.68, 0);
  return m.build();
}

const END_SHELVES = [0.72, 2.02, 3.32];

/** The reading room: deep shelves in arched niches, a ledge for the stack, and an open arch ahead. */
export function buildLibrary(length: number): BufferGeometry {
  const m = new Mason();
  const wall = '#e79ab4';
  const trim = '#fff0ea';

  for (const side of [-1, 1]) {
    const x = side * 7;
    const niches = [-5.4, 0, 5.4].map((z) => ({ x: z, y: 0.6, width: 4.2, height: 6.2 }));
    m.add(archedWall(length, 9.5, 0.5, niches), wall, x, 0, -length / 2, Math.PI / 2);
    m.box(0.2, 9.5, length, '#b35a82', x + side * 1.5, 0, -length / 2);
    for (const n of niches) {
      m.add(archBand(4.2, 6.2, 0.22, 0.8), trim, x, 0.6, -length / 2 + n.x, Math.PI / 2);
      for (const y of [0.6, 2, 3.4, 4.8]) m.box(1.5, 0.12, 4.4, '#c9738f', x + side * 0.75, y, -length / 2 + n.x);
    }
    m.box(1, 0.24, length, trim, x, 7.6, -length / 2);
  }
  addPlinth(m, at(gates, gates.length - 1), 1.8, -12);

  // The far wall frames the evening sky, with a shelf on each side of the way out.
  m.add(
    archedWall(14, 9.5, 0.6, [
      { x: 0, width: GATE.width, height: GATE.height },
      { x: -5, y: 0.6, width: 2.6, height: 5.4 },
      { x: 5, y: 0.6, width: 2.6, height: 5.4 },
    ]),
    wall,
    0,
    0,
    -length,
  );
  m.add(archBand(GATE.width, GATE.height, 0.3, 0.9), trim, 0, 0, -length);
  m.add(archBand(GATE.width + 0.6, GATE.height + 0.34, 0.4, 1.05), '#c9527f', 0, 0, -length);
  for (const x of [-5, 5]) {
    m.add(archBand(2.6, 5.4, 0.2, 0.85), trim, x, 0.6, -length);
    m.box(2.9, 6.4, 0.2, '#b35a82', x, 0.4, -length - 0.9);
    for (const y of END_SHELVES) m.box(2.7, 0.12, 1, '#c9738f', x, y - 0.12, -length - 0.35);
  }
  m.box(14, 0.24, 1, trim, 0, 7.9, -length);
  return m.build();
}

export interface Spine {
  /** Books on the far wall face the visitor, the others face the aisle. */
  facing: 'aisle' | 'visitor';
  x: number;
  y: number;
  z: number;
  height: number;
  thickness: number;
  color: string;
}

const spineColors = ['#8d2f63', '#0b5a78', '#f08c22', '#fff0e0', '#1f7a55', '#57305f', '#c92f66', '#ffc23d'];

/** Books on the library shelves. Their spines stay blank: only one title is confirmed. */
export function shelveBooks(length: number): Spine[] {
  const random = seeded(31);
  const spines: Spine[] = [];
  for (const side of [-1, 1])
    for (const niche of [-5.4, 0, 5.4])
      for (const y of [0.72, 2.12, 3.52]) {
        let z = -1.85;
        while (z < 1.75) {
          const thickness = 0.1 + random() * 0.16;
          if (random() > 0.1)
            spines.push({
              facing: 'aisle',
              x: side * 7.55,
              y,
              z: -length / 2 + niche + z,
              height: 0.75 + random() * 0.4,
              thickness,
              color: at(spineColors, Math.floor(random() * spineColors.length)),
            });
          z += thickness + 0.02;
        }
      }
  for (const shelf of [-5, 5])
    for (const y of END_SHELVES) {
      let x = -1.2;
      while (x < 1.1) {
        const thickness = 0.1 + random() * 0.16;
        if (random() > 0.12)
          spines.push({
            facing: 'visitor',
            x: shelf + x,
            y,
            z: -length - 0.3,
            height: 0.7 + random() * 0.38,
            thickness,
            color: at(spineColors, Math.floor(random() * spineColors.length)),
          });
        x += thickness + 0.02;
      }
    }
  return spines;
}

/** Rooftops behind the night terrace. Each has a few lit windows. */
export function buildCity(): { walls: BufferGeometry; windows: { x: number; y: number; z: number }[] } {
  const random = seeded(7);
  const m = new Mason();
  const windows: { x: number; y: number; z: number }[] = [];
  for (let row = 0; row < 4; row++) {
    const z = -12 - row * 9;
    for (let x = -44; x < 44; ) {
      const w = 3 + random() * 5;
      const h = 2 + random() * 3.5 + row * 1.5;
      m.box(w, h, 4, row % 2 ? '#6d3a78' : '#5a2c68', x + w / 2, -4, z);
      if (random() > 0.72) m.add(dome(0.6 + random() * 0.7), '#7d4587', x + w / 2, h - 4, z);
      for (let wy = -2.6; wy < h - 4.8; wy += 1.15)
        for (let wx = x + 0.7; wx < x + w - 0.5; wx += 1.05)
          if (random() > 0.5) windows.push({ x: wx, y: wy, z: z + 2.03 });
      x += w + random() * 1.2;
    }
  }
  return { walls: m.build(), windows };
}

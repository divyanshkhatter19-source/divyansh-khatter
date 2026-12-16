import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from '../random';
import { at } from '../at';

/** Flat colour for a whole part, stored per vertex so parts can share one material. */
export function tint(geometry: BufferGeometry, color: string): BufferGeometry {
  const c = new Color(color);
  const count = geometry.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

export function merge(parts: BufferGeometry[]): BufferGeometry {
  const flat = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    g.deleteAttribute('uv');
    return g;
  });
  const merged = mergeGeometries(flat);
  flat.forEach((g) => g.dispose());
  return merged;
}

/** Cheap layered sine noise. Smooth, repeatable and good enough for dough. */
const wobble = (x: number, y: number, z: number) =>
  Math.sin(x * 2.1 + y * 1.3) * 0.5 +
  Math.sin(z * 2.7 - x * 1.1 + 1.7) * 0.35 +
  Math.sin(x * 5.3 + z * 4.1 + 0.6) * 0.18 +
  Math.sin(x * 11.7 - z * 9.1 + y * 7) * 0.07;

/** Bake Hugs. A chunky cookie with chocolate and a drizzle, standing on its edge toward the viewer. */
export function buildCookie(): BufferGeometry {
  const random = seeded(12);
  const dough = mergeVertices(new SphereGeometry(1, 72, 44).deleteAttribute('uv').deleteAttribute('normal'));
  const pos = dough.getAttribute('position');
  const p = new Vector3();
  const light = new Color('#e9b877');
  const dark = new Color('#b9773a');
  const shade = new Color();
  const colors = new Float32Array(pos.count * 3);

  const surface = (dir: Vector3) => {
    const edge = Math.hypot(dir.x, dir.z);
    const r = 1.22 * (1 + wobble(dir.x * 1.6, 0, dir.z * 1.6) * 0.055);
    const bumps = wobble(dir.x * 3.4, dir.y, dir.z * 3.4) * 0.045;
    return new Vector3(
      dir.x * r,
      Math.sign(dir.y) * Math.abs(dir.y) ** 0.62 * 0.36 * (1 + bumps * 2) + bumps * (1 - edge * 0.5),
      dir.z * r,
    );
  };

  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const baked = Math.hypot(p.x, p.z) ** 4 * 0.75 + Math.max(0, wobble(p.x * 5, 1, p.z * 5)) * 0.35;
    shade.lerpColors(light, dark, Math.min(1, baked)).toArray(colors, i * 3);
    const s = surface(p);
    pos.setXYZ(i, s.x, s.y, s.z);
  }
  dough.setAttribute('color', new BufferAttribute(colors, 3));
  dough.computeVertexNormals();

  const parts: BufferGeometry[] = [dough];
  const onTop = (x: number, z: number) => surface(new Vector3(x, Math.sqrt(Math.max(0, 1 - x * x - z * z)), z));

  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + random() * 0.5;
    const r = 0.18 + 0.6 * Math.sqrt((i + 0.5) / 11);
    const at = onTop(Math.cos(a) * r, Math.sin(a) * r);
    const size = 0.16 + random() * 0.12;
    const chunk = new BoxGeometry(size * 1.5, size, size * 1.25);
    chunk.rotateX(random() * 0.7 - 0.35).rotateZ(random() * 0.7 - 0.35).rotateY(random() * 3);
    parts.push(tint(chunk.translate(at.x, at.y + size * 0.2, at.z), random() > 0.35 ? '#4a2418' : '#613222'));
  }
  for (let line = -2; line <= 2; line++) {
    const points = Array.from({ length: 12 }, (_, i) => {
      const x = -0.86 + (i / 11) * 1.72;
      const z = line * 0.32 + Math.sin(i * 0.9 + line) * 0.07;
      if (x * x + z * z > 0.82) return null;
      const at = onTop(x, z);
      return at.setY(at.y + 0.02);
    }).filter((q) => q !== null);
    if (points.length > 2) parts.push(tint(new TubeGeometry(new CatmullRomCurve3(points), 40, 0.036, 6), '#3a1a12'));
  }
  return merge(parts).rotateX(Math.PI / 2 - 0.2);
}

type Atom = readonly [element: 'C' | 'H' | 'N' | 'O', x: number, y: number, z: number];

/** Caffeine, C8H10N4O2. Coordinates in angstroms. */
export const caffeine: readonly Atom[] = [
  ['H', -3.3804, -1.1272, 0.5733],
  ['N', 0.9668, -1.0737, -0.8198],
  ['C', 0.0567, 0.8527, 0.3923],
  ['N', -1.3752, -1.0212, -0.0571],
  ['C', -1.2615, 0.2591, 0.5234],
  ['C', -0.3068, -1.6836, -0.7169],
  ['C', 1.1394, 0.1874, -0.2701],
  ['N', 0.5603, 2.0839, 0.8252],
  ['O', -0.4927, -2.8181, -1.2095],
  ['C', -2.6328, -1.7304, -0.0061],
  ['O', -2.2301, 0.7989, 1.09],
  ['H', 2.5497, 2.9735, 0.623],
  ['C', 2.0527, -1.7361, -1.4931],
  ['H', -2.4808, -2.727, 0.4883],
  ['H', -3.0089, -1.9025, -1.0498],
  ['H', 2.9176, -1.8482, -0.7858],
  ['H', 2.3788, -1.1212, -2.3744],
  ['H', 1.719, -2.749, -1.8439],
  ['C', -0.1518, 3.097, 1.5348],
  ['C', 1.8934, 2.1181, 0.4193],
  ['N', 2.2861, 0.9968, -0.244],
  ['H', -0.1687, 4.0437, 0.9301],
  ['H', 0.3535, 3.2979, 2.5178],
  ['H', -1.2074, 2.7538, 1.7203],
];

const elements = {
  C: { color: '#2d3b63', radius: 0.46, bond: 0.77 },
  H: { color: '#fff6ee', radius: 0.3, bond: 0.37 },
  N: { color: '#1e7fe0', radius: 0.45, bond: 0.72 },
  O: { color: '#ee4a5c', radius: 0.44, bond: 0.69 },
} as const;

export const caffeineBonds: [number, number][] = caffeine.flatMap((a, i) =>
  caffeine.slice(i + 1).flatMap((b, k): [number, number][] => {
    const distance = Math.hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3]);
    return distance < (elements[a[0]].bond + elements[b[0]].bond) * 1.2 ? [[i, i + 1 + k]] : [];
  }),
);

/** AmBEr. Ball and stick, with each half bond in the colour of its atom. */
export function buildMolecule(): BufferGeometry {
  const scale = 0.4;
  const up = new Vector3(0, 1, 0);
  const turn = new Quaternion();
  const centers = caffeine.map((a) => new Vector3(a[1], a[2], a[3]).multiplyScalar(scale));
  const center = centers.reduce((sum, v) => sum.add(v), new Vector3()).divideScalar(centers.length);
  centers.forEach((v) => v.sub(center));

  const parts = caffeine.map((a, i) => {
    const e = elements[a[0]];
    const v = at(centers, i);
    return tint(new IcosahedronGeometry(e.radius * scale * 1.12, 4).translate(v.x, v.y, v.z), e.color);
  });
  for (const [i, j] of caffeineBonds) {
    const a = at(centers, i);
    const b = at(centers, j);
    const half = a.distanceTo(b) / 2;
    const direction = new Vector3().subVectors(b, a).normalize();
    turn.setFromUnitVectors(up, direction);
    for (const [from, sign, element] of [
      [a, 1, at(caffeine, i)[0]],
      [b, -1, at(caffeine, j)[0]],
    ] as const) {
      const mid = from.clone().addScaledVector(direction, (sign * half) / 2);
      const stick = new CylinderGeometry(0.05, 0.05, half, 12, 1, true).applyQuaternion(turn);
      parts.push(tint(stick.translate(mid.x, mid.y, mid.z), elements[element].color));
    }
  }
  return merge(parts);
}

const roundedStroke = (points: [number, number][], width: number): Shape => {
  // Offsets a polyline to both sides, with a mitred elbow.
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  points.forEach(([x, y], i) => {
    const prev = points[i - 1] ?? [x, y];
    const next = points[i + 1] ?? [x, y];
    const a = Math.atan2(y - prev[1], x - prev[0]);
    const b = Math.atan2(next[1] - y, next[0] - x);
    const first = i === 0 ? b : a;
    const second = i === points.length - 1 ? a : b;
    const mid = (first + second) / 2;
    const reach = width / 2 / Math.cos((second - first) / 2);
    left.push([x - Math.sin(mid) * reach, y + Math.cos(mid) * reach]);
    right.push([x + Math.sin(mid) * reach, y - Math.cos(mid) * reach]);
  });
  const shape = new Shape();
  [...left, ...right.reverse()].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
};

/** Skills. The closing tag every web page is made of. */
export function buildBrackets(): BufferGeometry {
  const bevel = { depth: 0.34, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 4 };
  const solid = (points: [number, number][], color: string) =>
    tint(new ExtrudeGeometry(roundedStroke(points, 0.3), bevel).translate(0, 0, -0.17), color);
  return merge([
    solid([[-0.82, 0.78], [-1.5, 0], [-0.82, -0.78]], '#b93a4e'),
    solid([[0.3, 1.02], [-0.3, -1.02]], '#2b0b33'),
    solid([[0.82, 0.78], [1.5, 0], [0.82, -0.78]], '#b93a4e'),
  ]);
}

export const LEDGER = { width: 2.9, height: 2.18, depth: 0.16 };

/** CreatorOps. The screen itself is a texture. These are the slab and the bars that float off it. */
export function buildLedger(): BufferGeometry {
  const { width, height, depth } = LEDGER;
  const bar = (w: number, h: number, x: number, y: number, z: number, color: string) =>
    tint(new BoxGeometry(w, h, 0.1).translate(x, y, z), color);
  return merge([
    tint(new BoxGeometry(width + 0.14, height + 0.14, depth), '#123f34'),
    // Commission and payout, to the 20 / 80 split shown on the CreatorOps sign-in page.
    bar(0.48, 0.15, -1.06, -1.3, 0.3, '#f0a63a'),
    bar(1.92, 0.15, 0.16, -1.3, 0.3, '#1f7a55'),
    bar(0.2, 0.34, 1.62, -0.55, 0.22, '#8ccb8a'),
    bar(0.2, 0.62, 1.62, 0.02, 0.22, '#4fa873'),
    bar(0.2, 0.95, 1.62, 0.9, 0.22, '#1f7a55'),
  ]);
}

/** Commit Criminals. A numbered evidence marker, with the cards that back it up or contradict it tied on by thread. */
export function buildMarker(): BufferGeometry {
  const width = 1.3;
  const height = 1.5;
  const lean = 0.26;
  const foot = -height / 2;
  const ink = '#1f2a30';

  /** Puts a part on the front or back face of the folded marker. */
  const onFace = (g: BufferGeometry, side: 1 | -1) =>
    g.rotateX(-side * lean).translate(0, 0, side * (height / 2) * Math.sin(lean));
  const one = roundedStroke([[-0.22, 0.24], [0.04, 0.42], [0.04, -0.42]], 0.17);
  const parts = [
    tint(onFace(new BoxGeometry(width, height, 0.07), 1), '#ffc81f'),
    tint(onFace(new BoxGeometry(width, height, 0.07), -1), '#d99a12'),
    tint(onFace(new ExtrudeGeometry(one, { depth: 0.05, bevelEnabled: false }).translate(0, 0, 0.03), 1), ink),
    tint(new TorusGeometry(1.06, 0.055, 8, 60).rotateX(Math.PI / 2).translate(0, foot, 0), '#1f8a5b'),
  ];

  const cards = [
    { x: -1.24, y: -0.05, z: -0.75, turn: 0.35, roll: 0.12, against: false },
    { x: 1.24, y: 0.05, z: -0.8, turn: -0.35, roll: -0.1, against: false },
    { x: -1.3, y: -0.42, z: 0.8, turn: 0.3, roll: -0.08, against: false },
    { x: 1.34, y: -0.42, z: 0.75, turn: -0.3, roll: 0.1, against: true },
  ];
  for (const c of cards) {
    const place = (g: BufferGeometry) => g.rotateX(-0.5).rotateY(c.turn).rotateZ(c.roll).translate(c.x, c.y, c.z);
    const bar = (w: number, h: number, x: number, y: number, color: string) =>
      parts.push(tint(place(new BoxGeometry(w, h, 0.05).translate(x, y, 0.012)), color));
    parts.push(tint(place(new BoxGeometry(0.86, 0.6, 0.045)), c.against ? '#ffd3cb' : '#fffdf8'));
    bar(0.86, 0.12, 0, 0.24, c.against ? '#cf3a2c' : '#8fa1a8');
    bar(0.6, 0.05, -0.06, 0.06, c.against ? '#cf3a2c' : '#b9c5c9');
    bar(0.44, 0.05, -0.14, -0.08, c.against ? '#cf3a2c' : '#b9c5c9');

    const from = new Vector3(Math.sign(c.x) * width * 0.4, height * 0.36, 0);
    const to = new Vector3(c.x, c.y + 0.26, c.z - 0.06);
    const middle = from.clone().lerp(to, 0.5).add(new Vector3(0, 0.26, 0));
    const thread = new CatmullRomCurve3([from, middle, to]);
    parts.push(tint(new TubeGeometry(thread, 24, 0.022, 6), c.against ? '#cf3a2c' : ink));
  }
  // Tipped toward the visitor, the way you look down at a table.
  return merge(parts).rotateX(0.42);
}

export const BOOK = { width: 1.5, height: 2.1, thickness: 0.3 };

interface StackedBook {
  width: number;
  depth: number;
  thickness: number;
  color: string;
  turn: number;
}

const stack: StackedBook[] = [
  { width: 2.2, depth: 1.55, thickness: 0.34, color: '#0b5a78', turn: 0.1 },
  { width: 2.05, depth: 1.45, thickness: 0.26, color: '#f08c22', turn: -0.14 },
  { width: 2.12, depth: 1.5, thickness: 0.4, color: '#1f7a55', turn: 0.06 },
];

export const STACK_TOP = stack.reduce((sum, b) => sum + b.thickness, 0);

/** The pile under the favourite. Blank covers, because only one title is confirmed. */
export function buildStack(): BufferGeometry {
  let y = 0;
  const parts = stack.flatMap((b) => {
    const board = 0.035;
    const pages = new BoxGeometry(b.width - 0.1, b.thickness - board * 2, b.depth - 0.08).translate(0.02, 0, 0);
    const pieces = [
      tint(new BoxGeometry(b.width, board, b.depth).translate(0, b.thickness / 2 - board / 2, 0), b.color),
      tint(new BoxGeometry(b.width, board, b.depth).translate(0, -b.thickness / 2 + board / 2, 0), b.color),
      tint(new BoxGeometry(b.width, b.thickness, board).translate(0, 0, b.depth / 2 - board / 2), b.color),
      tint(pages, '#fff0dc'),
    ];
    const at = y + b.thickness / 2;
    y += b.thickness;
    return pieces.map((g) => g.rotateY(b.turn).translate(0, at, 0));
  });
  return merge(parts);
}

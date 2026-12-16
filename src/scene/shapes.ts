import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  FloatType,
  type Mesh,
  NearestFilter,
  RGBAFormat,
  ShapeUtils,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { rooms } from '../state/journey';
import type { Kit } from './kit';
import { tint } from './objects/geometry';
import { pause } from './pause';
import nameOutline from './nameOutline.json';
import { seeded } from './random';
import { at as pick } from './at';

const COLUMNS = 256;
const POINTS_PER_TASK = 3000;
/** Line height of the hero name, in em. Keep in step with .hero__name in rooms.css. */
export const NAME_LINE = 0.86;
/** Distance from the top of a line to its baseline, in em. */
export const NAME_BASELINE = (NAME_LINE - nameOutline.ascent - nameOutline.descent) / 2 + nameOutline.ascent;

export interface ShapeAtlas {
  texture: DataTexture;
  columns: number;
  rows: number;
  count: number;
}

/** The hero letters as flat triangles, in em, with the first baseline at y = 0. */
function nameGeometry(): BufferGeometry {
  const positions: number[] = [];
  nameOutline.words.forEach((word, line) => {
    const contours = word.contours.map((flat) => {
      const points: Vector2[] = [];
      for (let i = 0; i < flat.length; i += 2) points.push(new Vector2(flat[i], flat[i + 1]));
      return points;
    });
    const outers = contours.filter((c) => ShapeUtils.isClockWise(c));
    const holes = contours.filter((c) => !ShapeUtils.isClockWise(c));
    for (const outer of outers) {
      const box = outer.reduce((b, p) => [Math.min(b[0], p.x), Math.max(b[1], p.x)] as [number, number], [Infinity, -Infinity] as [number, number]);
      const inside = holes.filter((h) => h.every((p) => p.x > box[0] && p.x < box[1]));
      const all = [outer, ...inside].flat();
      for (const face of ShapeUtils.triangulateShape(outer, inside))
        for (const i of face) {
          const p = pick(all, i);
          positions.push(p.x, p.y - line * NAME_LINE, 0);
        }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.computeVertexNormals();
  return tint(g, '#2b0b33');
}

/** @types/three is missing this method. */
type SeedableSampler = MeshSurfaceSampler & { setRandomGenerator(random: () => number): MeshSurfaceSampler };

type Fill = (i: number, random: () => number, at: Vector3, color: Color) => void;

function fromSurface(geometry: BufferGeometry, random: () => number): Fill {
  // The sampler only reads mesh.geometry, so a full Mesh is not needed.
  const sampler = new MeshSurfaceSampler({ geometry } as Mesh) as SeedableSampler;
  sampler.setRandomGenerator(random).build();
  const n = new Vector3();
  return (_, __, at, color) => void sampler.sample(at, n, color);
}

const haldi = new Color('#ffb21a');
const deep = new Color('#c9422f');
const chalk = new Color('#fff4ee');

/** Divora. Its own site opens on a ring of light, so the pigment draws one. */
const ring = (random: () => number): Fill => {
  const surface = fromSurface(tint(new TorusGeometry(1.75, 0.2, 12, 90), '#ffb21a'), random);
  return (i, r, at, color) => {
    surface(i, r, at, color);
    color.lerpColors(deep, haldi, r());
  };
};

/** Hackathons. A half circle of hour marks behind the sundial. */
const dial: Fill = (i, random, at, color) => {
  const HOURS = 12;
  const onArc = i % 5 < 2;
  if (onArc) {
    const a = random() * Math.PI;
    const r = 8.6 + (random() - 0.5) * 0.12;
    at.set(Math.cos(a) * r, Math.sin(a) * r, (random() - 0.5) * 0.12);
  } else {
    const hour = Math.floor(random() * (HOURS + 1));
    const a = (hour / HOURS) * Math.PI;
    const long = hour % 3 === 0;
    const r = 8.9 + random() * (long ? 1.6 : 0.8);
    const w = (random() - 0.5) * (long ? 0.26 : 0.15);
    at.set(Math.cos(a) * r - Math.sin(a) * w, Math.sin(a) * r + Math.cos(a) * w, (random() - 0.5) * 0.15);
  }
  color.lerpColors(deep, haldi, random() * 0.5);
};

/** Contact. The pigment ends the day as stars. */
const stars: Fill = (_, random, at, color) => {
  const azimuth = (random() - 0.5) * Math.PI * 1.15;
  const elevation = 0.03 + random() ** 1.5 * 1.1;
  const r = 70 + random() * 25;
  at.set(Math.sin(azimuth) * Math.cos(elevation) * r, Math.sin(elevation) * r, -Math.cos(azimuth) * Math.cos(elevation) * r);
  color.lerpColors(chalk, haldi, random() ** 3);
};

/**
 * Samples every shape once and packs the points into a single float texture.
 * Points are in random order, so a phone can draw the first part of each block and still
 * get the whole shape. Work is split across tasks to keep the page responsive.
 */
export async function buildAtlas(kit: Kit, count: number, onProgress: (done: number) => void): Promise<ShapeAtlas> {
  const rows = Math.ceil(count / COLUMNS);
  const data = new Float32Array(COLUMNS * rows * rooms.length * 4);
  const random = seeded(2026);

  const makers: (() => Fill)[] = [
    () => fromSurface(nameGeometry(), random),
    () => fromSurface(kit.cookie, random),
    () => fromSurface(kit.ledger, random),
    () => fromSurface(kit.molecule, random),
    () => fromSurface(kit.marker, random),
    () => fromSurface(kit.brackets, random),
    () => ring(random),
    () => dial,
    () => fromSurface(kit.stack, random),
    () => stars,
  ];

  const at = new Vector3();
  const color = new Color();
  for (const [s, make] of makers.entries()) {
    const fill = make();
    const start = s * rows * COLUMNS * 4;
    for (let i = 0; i < count; i++) {
      color.copy(chalk);
      fill(i, random, at, color);
      const o = start + i * 4;
      data[o] = at.x;
      data[o + 1] = at.y;
      data[o + 2] = at.z;
      data[o + 3] = color.getHex();
      if (i % POINTS_PER_TASK === POINTS_PER_TASK - 1) await pause();
    }
    onProgress((s + 1) / makers.length);
    await pause();
  }

  const texture = new DataTexture(data, COLUMNS, rows * rooms.length, RGBAFormat, FloatType);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return { texture, columns: COLUMNS, rows, count };
}

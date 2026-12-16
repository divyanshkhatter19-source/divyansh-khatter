import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { at } from '../at';

/**
 * Outline of a cusped arch, the scalloped opening seen all over Jaipur.
 * It starts bottom left and ends bottom right. The base sits at y = 0.
 */
export function archOutline(width: number, height: number, lobes = 7, bulge = 0.2): Vector2[] {
  const half = width / 2;
  const springLine = height - half * 1.25;
  const rise = height - springLine;

  // A pointed envelope, split into equal steps.
  const envelope: Vector2[] = [];
  for (let i = 0; i <= lobes; i++) {
    const t = i / lobes;
    const side = t < 0.5 ? -1 : 1;
    const k = t < 0.5 ? t * 2 : (1 - t) * 2;
    const a = (k * Math.PI) / 2;
    envelope.push(new Vector2(side * half * Math.cos(a) ** 0.82, springLine + rise * Math.sin(a) ** 0.95));
  }

  const points: Vector2[] = [new Vector2(-half, 0)];
  for (let i = 0; i < lobes; i++) {
    const a = at(envelope, i);
    const b = at(envelope, i + 1);
    const out = new Vector2(a.y - b.y, b.x - a.x).multiplyScalar(bulge);
    const control = new Vector2().addVectors(a, b).multiplyScalar(0.5).add(out.multiplyScalar(2));
    for (let s = i === 0 ? 0 : 1; s <= 6; s++) {
      const t = s / 6;
      points.push(
        new Vector2(
          (1 - t) ** 2 * a.x + 2 * t * (1 - t) * control.x + t * t * b.x,
          (1 - t) ** 2 * a.y + 2 * t * (1 - t) * control.y + t * t * b.y,
        ),
      );
    }
  }
  points.push(new Vector2(half, 0));
  return points;
}

/** Collects coloured parts and merges them into one geometry, so a whole court is one draw call. */
export class Mason {
  private readonly parts: BufferGeometry[] = [];
  private readonly at = new Matrix4();
  private readonly paint = new Color();

  add(geometry: BufferGeometry, color: string, x = 0, y = 0, z = 0, turnY = 0): this {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    this.at.makeRotationY(turnY).setPosition(x, y, z);
    part.applyMatrix4(this.at);
    this.paint.set(color);
    const count = part.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) this.paint.toArray(colors, i * 3);
    part.setAttribute('color', new BufferAttribute(colors, 3));
    part.deleteAttribute('uv');
    this.parts.push(part);
    return this;
  }

  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, turnY = 0): this {
    return this.add(new BoxGeometry(w, h, d), color, x, y + h / 2, z, turnY);
  }

  build(): BufferGeometry {
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    return merged;
  }
}

const extrude = (shape: Shape, depth: number) =>
  new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -depth / 2);

/** Finished carvings by size. Every court repeats the same arches, so each one is cut only once. */
const carved = new Map<string, BufferGeometry>();
const carve = (key: string, make: () => BufferGeometry): BufferGeometry => {
  const original = carved.get(key) ?? make();
  carved.set(key, original);
  return original.clone();
};

interface Opening {
  x: number;
  y?: number;
  width: number;
  height: number;
}

/** A flat wall with cusped openings cut through it. */
export function archedWall(length: number, height: number, depth: number, openings: Opening[]): BufferGeometry {
  return carve(`wall ${length} ${height} ${depth} ${JSON.stringify(openings)}`, () =>
    cutWall(length, height, depth, openings),
  );
}

function cutWall(length: number, height: number, depth: number, openings: Opening[]): BufferGeometry {
  const wall = new Shape();
  wall.moveTo(-length / 2, 0);
  wall.lineTo(length / 2, 0);
  wall.lineTo(length / 2, height);
  wall.lineTo(-length / 2, height);
  wall.closePath();
  for (const o of openings) {
    // Earcut needs holes strictly inside the wall, so doorways start a hair above the floor.
    const base = Math.max(o.y ?? 0, 0.01);
    wall.holes.push(new Path(archOutline(o.width, o.height).map((p) => new Vector2(p.x + o.x, p.y + base))));
  }
  return extrude(wall, depth);
}

/** One painted band around a doorway. Nested bands make the gates. */
export function archBand(width: number, height: number, band: number, depth: number): BufferGeometry {
  return carve(`band ${width} ${height} ${band} ${depth}`, () => {
    const outer = new Shape(archOutline(width + band * 2, height + band * 1.15));
    outer.holes.push(new Path(archOutline(width, height).map((p) => new Vector2(p.x, Math.max(p.y, 0.01)))));
    return extrude(outer, depth);
  });
}

/** Pointed battlement along the top of a wall. */
export function battlement(size: number, depth: number): BufferGeometry {
  return carve(`battlement ${size} ${depth}`, () => {
    const s = new Shape();
    const h = size / 2;
    s.moveTo(-h * 0.8, 0);
    s.lineTo(h * 0.8, 0);
    s.quadraticCurveTo(h * 1.15, size * 0.62, 0, size * 1.25);
    s.quadraticCurveTo(-h * 1.15, size * 0.62, -h * 0.8, 0);
    return extrude(s, depth);
  });
}

/** Small ribbed dome with a spike, for towers and bay windows. */
export function dome(radius: number): BufferGeometry {
  const cap = new SphereGeometry(radius, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1);
  const spike = new CylinderGeometry(0.015 * radius, 0.09 * radius, radius * 0.7, 6).translate(0, radius * 1.45, 0);
  const merged = mergeGeometries([cap.toNonIndexed(), spike.toNonIndexed()]);
  cap.dispose();
  spike.dispose();
  return merged;
}

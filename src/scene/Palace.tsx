import { useFrame } from '@react-three/fiber';
import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  type Group,
  type InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import { Curtain } from './Curtain';
import { roomIndex } from '../state/journey';
import { now } from './daylight';
import { COURTS, gateZ, places } from './path';
import type { Kit } from './kit';
import { gates } from './palace/courts';
import { shown } from './Rig';
import { at } from './at';

/** Rooms after the project courts. */
const DIVORA = roomIndex('divora');
const SUNDIAL = roomIndex('hackathons');
const LIBRARY = roomIndex('about');
const TERRACE = roomIndex('contact');

/** Turns the foot of the stair toward the visitor, so both curved scales show like wings. */
const SUNDIAL_TURN = 0.8;
const stone = new MeshLambertMaterial({ vertexColors: true });

/** Draws its children only between two journey positions. Rooms out of sight cost nothing. */
function Between({ from, to, children }: { from: number; to: number; children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.visible = shown.position >= from && shown.position <= to;
  }, -8);
  return <group ref={group}>{children}</group>;
}

const Stone = ({ geometry, ...at }: { geometry: BufferGeometry; position?: [number, number, number]; rotation?: [number, number, number] }) => (
  <mesh geometry={geometry} material={stone} castShadow receiveShadow {...at} />
);

interface Placed {
  matrix: Matrix4;
  color?: string;
}

function Instances({ geometry, material, items, shadows = true }: { geometry: BufferGeometry; material: MeshLambertMaterial; items: Placed[]; shadows?: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const c = new Color();
    items.forEach((item, i) => {
      mesh.setMatrixAt(i, item.matrix);
      if (item.color) mesh.setColorAt(i, c.set(item.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow={shadows} receiveShadow={shadows} />;
}

/** Inlaid floor tile, drawn once on a small canvas. */
function floorTile(): CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, size, size);
    c.fillStyle = '#e9dfe4';
    c.beginPath();
    c.moveTo(size / 2, 0);
    c.lineTo(size, size / 2);
    c.lineTo(size / 2, size);
    c.lineTo(0, size / 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.ellipse(size / 2 + Math.cos(a) * 26, size / 2 + Math.sin(a) * 26, 20, 8, a, 0, Math.PI * 2);
      c.closePath();
    }
    c.fill();
    c.strokeStyle = '#d9c9d1';
    c.lineWidth = 3;
    c.strokeRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function Floor() {
  const depth = 60 - (places.terrace.z - 6);
  const material = useMemo(() => {
    const map = floorTile();
    map.repeat.set(160 / 2.4, depth / 2.4);
    return new MeshLambertMaterial({ map });
  }, [depth]);
  const geometry = useMemo(() => new PlaneGeometry(160, depth).rotateX(-Math.PI / 2), [depth]);
  useFrame(() => {
    material.color.copy(now.bounce).lerp(now.horizon, 0.45);
  });
  return <mesh geometry={geometry} material={material} position={[0, 0, 60 - depth / 2]} receiveShadow />;
}

function Facade({ kit }: { kit: Kit }) {
  const items = useMemo(
    () =>
      kit.facade.bays.map((b) => ({
        matrix: new Matrix4().makeScale(b.scale, b.scale, b.scale).setPosition(b.x, b.y, b.z),
      })),
    [kit],
  );
  return (
    <>
      <Stone geometry={kit.facade.walls} />
      <Instances geometry={kit.bay} material={stone} items={items} />
    </>
  );
}

function Library({ kit }: { kit: Kit }) {
  const { spines, box, material } = useMemo(
    () => ({
      box: new BoxGeometry(1, 1, 1),
      material: new MeshLambertMaterial(),
      spines: kit.spines.map((s) => ({
        matrix: (s.facing === 'aisle'
          ? new Matrix4().makeScale(0.9, s.height, s.thickness)
          : new Matrix4().makeScale(s.thickness, s.height, 0.7)
        ).setPosition(s.x, s.y + s.height / 2, s.z),
        color: s.color,
      })),
    }),
    [kit],
  );
  return (
    <group position={places.library.toArray()}>
      <Stone geometry={kit.library} />
      <Instances geometry={box} material={material} items={spines} />
    </group>
  );
}

function Terrace({ kit }: { kit: Kit }) {
  const { lit, box, glow } = useMemo(
    () => ({
      box: new BoxGeometry(0.42, 0.62, 0.04),
      glow: new MeshLambertMaterial({ color: '#000000', emissive: '#ffb84d', emissiveIntensity: 1.5, fog: false }),
      lit: kit.city.windows.map((w) => ({ matrix: new Matrix4().setPosition(w.x, w.y, w.z) })),
    }),
    [kit],
  );
  return (
    <group position={places.terrace.toArray()}>
      <Stone geometry={kit.rail} position={[0, 0, -5.6]} />
      <group position={[0, 0, -6]}>
        <Stone geometry={kit.city.walls} />
        <Instances geometry={box} material={glow} items={lit} shadows={false} />
      </group>
    </group>
  );
}

/** Every court, in the order the camera meets them. */
export function Palace({ kit }: { kit: Kit }) {
  return (
    <>
      <Floor />
      <Between from={0} to={0.75}>
        <Facade kit={kit} />
      </Between>
      {gates.map((paint, i) => {
        // Each court has a gate. The Divora ring shares the last court, so the two gates after it are one room further on.
        const room = i < COURTS ? i + 1 : i + 2;
        return (
          <Between key={paint.wall} from={i === COURTS ? SUNDIAL - 2.96 : room - 2.4} to={room - 0.02}>
            <group position={[0, 0, at(gateZ, i)]}>
              <Stone geometry={at(kit.gates, i)} />
            </group>
            <Curtain z={at(gateZ, i)} room={room} paint={paint} />
          </Between>
        );
      })}
      {kit.courts.map((geometry, i) => (
        <Between key={i} from={i + 0.04} to={i === COURTS - 1 ? DIVORA + 0.7 : i + 1.7}>
          <group position={[0, 0, at(gateZ, i)]}>
            <Stone geometry={geometry} />
          </group>
        </Between>
      ))}
      <Between from={SUNDIAL - 0.96} to={SUNDIAL + 0.9}>
        <group position={places.sundial.toArray()} rotation={[0, SUNDIAL_TURN, 0]} scale={0.82}>
          <Stone geometry={kit.sundial} />
        </group>
        {[-1, 1].map((side) => (
          <Stone
            key={side}
            geometry={kit.parapet}
            position={[side * 24, 0, places.sundial.z]}
            rotation={[0, Math.PI / 2, 0]}
          />
        ))}
      </Between>
      <Between from={LIBRARY - 0.96} to={TERRACE}>
        <Library kit={kit} />
      </Between>
      <Between from={TERRACE - 0.98} to={TERRACE}>
        <Terrace kit={kit} />
      </Between>
    </>
  );
}

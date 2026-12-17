import { useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  CanvasTexture,
  type Group,
  MeshBasicMaterial,
  PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { about, type RoomId } from '../content';
import { scrollToRoom } from '../hooks/useScroll';
import { clamp, lerp, spring } from '../motion';
import { isPhone } from '../phone';
import { journey, roomIndex } from '../state/journey';
import { throwable } from '../state/stage';
import type { Kit } from './kit';
import { ledgerScreen } from './ledgerScreen';
import { type DissolveMaterial, dissolvable } from './objects/dissolve';
import { BOOK, LEDGER, STACK_TOP } from './objects/geometry';
import { places, stops } from './path';
import { collide, type ThrowableBody } from './physics';
import { objectMatrix, solidity } from './registry';
import { aimCamera, portraitness, shown } from './Rig';
import { Throwable } from './Throwable';
import { at } from './at';

/** How much of an object is solid at this scroll position. Whole while its room is on screen. */
const wholeness = (room: number) => {
  const away = Math.abs(shown.position - room);
  return 1 - clamp((away - 0.02) / 0.14);
};

/** Draws one page of the book. */
function drawPage(draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 840;
  const c = canvas.getContext('2d');
  if (c) draw(c, canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Cover for the favourite. My own drawing: one sun for every grid square. */
const drawCover = () =>
  drawPage((c, w, h) => {
    c.fillStyle = '#b92d5d';
    c.fillRect(0, 0, w, h);
    const step = 60;
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 10; x++) {
        const t = (x + y) / 17;
        c.fillStyle = t > 0.66 ? '#ffc23d' : t > 0.33 ? '#ff9d4d' : '#f6b4c0';
        c.beginPath();
        c.arc(x * step + 30, y * step + 34, 10 + t * 16, 0, Math.PI * 2);
        c.fill();
      }
    c.fillStyle = '#fff4ee';
    c.font = '800 74px "Anek Latin", sans-serif';
    ['A Thousand', 'Splendid', 'Suns'].forEach((line, i) => c.fillText(line, 36, 640 + i * 66));
    c.font = '600 32px "Anek Latin", sans-serif';
    c.fillText(about.book.author, 350, 816);
  });

/** What you find when the cover opens. */
const drawTitlePage = () =>
  drawPage((c, w, h) => {
    c.fillStyle = '#fff4e4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffc23d';
    c.beginPath();
    c.arc(w / 2, 220, 74, 0, Math.PI * 2);
    c.fill();
    c.textAlign = 'center';
    c.fillStyle = '#2b0b33';
    c.font = '800 70px "Anek Latin", sans-serif';
    ['A Thousand', 'Splendid', 'Suns'].forEach((line, i) => c.fillText(line, w / 2, 410 + i * 66));
    c.font = '500 36px "Anek Latin", sans-serif';
    c.fillText(about.book.author, w / 2, 608);
    c.font = '700 34px "Anek Latin", sans-serif';
    c.fillStyle = '#b92d5d';
    c.fillText('My favourite novel.', w / 2, 750);
  });

const isAt = (room: number) => () => Math.abs(shown.position - room) < 0.16;

interface RoomObjectProps {
  room: RoomId;
  home: Vector3;
  radius: number;
  scale: number;
  idleTurn?: number;
  bob?: number;
  materials: DissolveMaterial[];
  onTap?: () => void;
  onThrown?: () => void;
  children: ReactNode;
}

/** The large object in a room. It forms out of pigment on arrival and crumbles back on departure. */
function RoomObject({ room, materials, children, ...body }: RoomObjectProps) {
  const index = roomIndex(room);
  const group = useRef<Group>(null);
  const active = useMemo(() => isAt(index), [index]);

  useFrame(() => {
    const solid = wholeness(index);
    solidity[index] = solid;
    materials.forEach((m) => (m.userData.solid.value = solid));
    if (group.current) {
      group.current.visible = solid > 0.01;
      group.current.traverse((o) => (o.castShadow = solid > 0.55));
    }
  });

  return (
    <Throwable id={room} shape={index} active={active} {...body}>
      <group ref={group}>{children}</group>
    </Throwable>
  );
}

const ABOUT = roomIndex('about');
/** On a phone the words cover the book from here on. */
const COVERED = 0.95;

function Book({ kit, home }: { kit: Kit; home: Vector3 }) {
  const cloth = useMemo(() => dissolvable({ vertexColors: true, roughness: 0.75 }), []);
  const cover = useMemo(() => dissolvable({ map: drawCover(), roughness: 0.6 }), []);
  const board = useMemo(() => dissolvable({ color: '#b92d5d', roughness: 0.7 }), []);
  const paper = useMemo(() => dissolvable({ color: '#fff0dc', roughness: 0.95 }), []);
  const titlePage = useMemo(() => dissolvable({ map: drawTitlePage(), roughness: 0.95 }), []);
  const hinge = useRef<Group>(null);
  const lid = useRef({ angle: 0, speed: 0, open: false });
  const toggle = useCallback(() => void (lid.current.open = !lid.current.open), []);
  // The button says "Open the book". On a phone it is out of sight when pressed, so it always opens it.
  const openOrToggle = useCallback(() => void (lid.current.open = isPhone() || !lid.current.open), []);

  useFrame((_, dt) => {
    const l = lid.current;
    const covered = isPhone() && (journey.within[ABOUT] ?? 0) > COVERED;
    if (covered || !isAt(ABOUT)()) l.open = false;
    const { k, c } = spring.hinge;
    const step = Math.min(dt, 1 / 30);
    l.speed += (k * ((l.open ? 2.3 : 0) - l.angle) - c * l.speed) * step;
    l.angle = Math.max(0, l.angle + l.speed * step);
    if (hinge.current) hinge.current.rotation.y = -l.angle;
  });

  const { width: w, height: h, thickness: t } = BOOK;
  return (
    <RoomObject room="about" home={home} radius={1.15} scale={0.82} materials={[cloth, cover, board, paper, titlePage]} onTap={toggle} onThrown={openOrToggle}>
      <group position={[0, -STACK_TOP * 0.62, 0]}>
        <mesh geometry={kit.stack} material={cloth} receiveShadow />
        {/* The favourite leans back on the pile, facing the reader. */}
        <group position={[0.05, STACK_TOP + h * 0.47, 0.1]} rotation={[-0.2, -0.12, 0.04]}>
          <mesh material={paper} receiveShadow>
            <boxGeometry args={[w - 0.08, h - 0.08, t - 0.08]} />
          </mesh>
          <mesh material={titlePage} position={[0, 0, t / 2 - 0.036]} receiveShadow>
            <planeGeometry args={[w - 0.08, h - 0.08]} />
          </mesh>
          <mesh material={board} position={[0, 0, -t / 2 + 0.02]}>
            <boxGeometry args={[w, h, 0.04]} />
          </mesh>
          <mesh material={board} position={[-w / 2, 0, 0]}>
            <boxGeometry args={[0.04, h, t]} />
          </mesh>
          <group ref={hinge} position={[-w / 2, 0, t / 2 - 0.02]}>
            <mesh material={board} position={[w / 2, 0, 0]}>
              <boxGeometry args={[w, h, 0.035]} />
            </mesh>
            <mesh material={cover} position={[w / 2, 0, 0.0195]}>
              <planeGeometry args={[w, h]} />
            </mesh>
          </group>
        </group>
      </group>
    </RoomObject>
  );
}

const tiltedRest = { ledger: 0.96 };

/** Where the small hero objects float: screen x, screen y, distance in front of the palace. Wide, then tall. */
const heroSlots: { room: RoomId; wide: [number, number, number]; tall: [number, number, number]; scale: number; radius: number }[] = [
  { room: 'bake-hugs', wide: [0.2, 0.48, 14.5], tall: [-0.56, 0.64, 18.5], scale: 1, radius: 1.3 },
  { room: 'amber', wide: [0.77, 0.48, 16], tall: [0.6, 0.64, 18.5], scale: 0.95, radius: 1.35 },
  { room: 'commit-criminals', wide: [0.5, 0.55, 14.5], tall: [0.02, 0.68, 19], scale: 0.64, radius: 1.5 },
  { room: 'creatorops', wide: [0.6, 0, 13.5], tall: [0.14, 0.37, 19], scale: 0.82, radius: 1.4 },
  { room: 'about', wide: [0.74, -0.5, 14], tall: [0.72, 0.28, 20], scale: 0.78, radius: 1.15 },
  { room: 'skills', wide: [0.3, -0.56, 15], tall: [-0.62, 0.3, 20], scale: 0.72, radius: 1.1 },
];

const TALL_LOWEST = 0.28;
const TALL_HIGHEST = 0.66;

/** On a phone the objects share the space above the name, and that space depends on the screen's height. */
function fitAboveName(y: number, depth: number, height: number): { y: number; depth: number } {
  const name = document.querySelector('[data-pigment]');
  if (!name) return { y, depth };
  const nameTop = 1 - (2 * (name.getBoundingClientRect().top + scrollY)) / height;
  const lowest = clamp(nameTop + 0.2, TALL_LOWEST, TALL_HIGHEST - 0.12);
  const space = (TALL_HIGHEST - lowest) / (TALL_HIGHEST - TALL_LOWEST);
  return {
    y: lerp(lowest, TALL_HIGHEST, (y - TALL_LOWEST) / (TALL_HIGHEST - TALL_LOWEST)),
    // Less space means standing further back, which makes everything smaller.
    depth: depth * lerp(1.7, 1, space),
  };
}

const atIntro = () => shown.position < 0.12;
/** A phone's screen is too narrow for the camera to pass beside these, so there they crumble first. */
const crowdWhole = () => (isPhone() ? 1 - clamp((shown.position - 0.05) / 0.1) : 1);

function HeroCrowd({ kit, matte, glossy }: { kit: Kit; matte: DissolveMaterial; glossy: DissolveMaterial }) {
  const { size } = useThree();
  const bodies = useRef<ThrowableBody[]>([]);
  const group = useRef<Group>(null);
  const screen = useRef<MeshBasicMaterial>(null);

  const homes = useMemo(() => {
    const camera = new PerspectiveCamera(38, 1, 0.1, 300);
    aimCamera(camera, 0, size.width, size.height);
    const tall = portraitness(size.width, size.height) > 0.5;
    return heroSlots.map((slot) => {
      const [x, slotY, slotDepth] = tall ? slot.tall : slot.wide;
      const { y, depth } = tall ? fitAboveName(slotY, slotDepth, size.height) : { y: slotY, depth: slotDepth };
      const ray = new Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
      return ray.multiplyScalar(depth).add(camera.position);
    });
  }, [size.width, size.height]);

  useFrame((_, dt) => {
    const whole = crowdWhole();
    const visible = shown.position < 0.5 && whole > 0.01;
    if (group.current) group.current.visible = visible;
    if (!visible) return;
    matte.userData.solid.value = whole;
    glossy.userData.solid.value = whole;
    if (screen.current) {
      screen.current.transparent = whole < 1;
      screen.current.opacity = clamp((whole - 0.5) / 0.5);
    }
    const all = bodies.current;
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) collide(at(all, i), at(all, j));
    // Nothing should roll under the floor, however hard it was thrown.
    all.forEach((b) => {
      const floor = b.radius * 0.8;
      if (b.position.y < floor) {
        b.position.y = floor;
        b.velocity.y = Math.abs(b.velocity.y) * 0.6;
        b.spin.x += b.velocity.z * dt;
      }
    });
  });

  const shape: Partial<Record<RoomId, ReactNode>> = {
    'bake-hugs': <mesh geometry={kit.cookie} material={matte} castShadow />,
    amber: <mesh geometry={kit.molecule} material={glossy} castShadow />,
    'commit-criminals': <mesh geometry={kit.marker} material={matte} castShadow />,
    creatorops: (
      <>
        <mesh geometry={kit.ledger} material={matte} castShadow />
        <mesh position={[0, 0, LEDGER.depth / 2 + 0.01]}>
          <planeGeometry args={[LEDGER.width, LEDGER.height]} />
          <meshBasicMaterial ref={screen} map={ledgerScreen()} toneMapped={false} />
        </mesh>
      </>
    ),
    about: (
      <group position={[0, -0.5, 0]} rotation={[0.35, 0.5, 0]}>
        <mesh geometry={kit.stack} material={matte} castShadow />
      </group>
    ),
    skills: <mesh geometry={kit.brackets} material={matte} castShadow />,
  };

  return (
    <group ref={group}>
      {heroSlots.map((slot, i) => (
        <Throwable
          key={slot.room}
          id="intro"
          radius={slot.radius * slot.scale}
          scale={slot.scale}
          home={at(homes, i)}
          bob={0.13}
          idleTurn={slot.room === 'amber' ? 0.35 : 0}
          active={atIntro}
          onTap={() => setTimeout(() => scrollToRoom(slot.room), 420)}
          bodyRef={(b) => (bodies.current[i] = b)}
        >
          {shape[slot.room]}
        </Throwable>
      ))}
    </group>
  );
}

interface RoomObjectsProps {
  kit: Kit;
  onOpenProject: (id: string) => void;
}

export function RoomObjects({ kit, onOpenProject }: RoomObjectsProps) {
  const materials = useMemo(() => {
    const make = (roughness: number) => dissolvable({ vertexColors: true, roughness });
    return {
      heroMatte: make(0.7),
      heroGlossy: make(0.18),
      cookie: make(0.72),
      ledger: make(0.45),
      molecule: make(0.16),
      marker: make(0.55),
      brackets: make(0.32),
    };
  }, []);
  const screenMaterial = useMemo(
    () => new MeshBasicMaterial({ map: ledgerScreen(), toneMapped: false, transparent: true }),
    [],
  );

  // Rooms with pigment shapes but no solid object still need a place for the pigment to land.
  useEffect(() => {
    const ringAt = at(stops, roomIndex('divora')).anchor;
    at(objectMatrix, roomIndex('divora')).makeRotationY(-0.35).setPosition(ringAt);
    const dial = places.sundial;
    at(objectMatrix, roomIndex('hackathons')).makeRotationY(-0.46).setPosition(dial.x + 2.6, 0.6, dial.z - 5);
    at(objectMatrix, roomIndex('contact')).setPosition(places.terrace.x, 0, places.terrace.z);
  }, []);

  useFrame(() => {
    const solid = at(solidity, roomIndex('creatorops'));
    screenMaterial.opacity = clamp((solid - 0.6) / 0.4);
  });

  const open = (id: string) => () => setTimeout(() => onOpenProject(id), 520);
  const anchor = (id: RoomId) => at(stops, roomIndex(id)).anchor;

  return (
    <>
      <HeroCrowd kit={kit} matte={materials.heroMatte} glossy={materials.heroGlossy} />

      <RoomObject room="bake-hugs" home={anchor('bake-hugs')} radius={1.3} scale={1.05} bob={0.07} materials={[materials.cookie]} onTap={open('bake-hugs')}>
        <mesh geometry={kit.cookie} material={materials.cookie} receiveShadow />
      </RoomObject>

      <RoomObject room="creatorops" home={anchor('creatorops')} radius={1.6} scale={tiltedRest.ledger} bob={0.07} materials={[materials.ledger]} onTap={open('creatorops')}>
        <mesh geometry={kit.ledger} material={materials.ledger} receiveShadow />
        <mesh material={screenMaterial} position={[0, 0, LEDGER.depth / 2 + 0.01]}>
          <planeGeometry args={[LEDGER.width, LEDGER.height]} />
        </mesh>
      </RoomObject>

      <RoomObject room="amber" home={anchor('amber')} radius={1.5} scale={1.08} idleTurn={0.4} bob={0.07} materials={[materials.molecule]} onTap={open('amber')}>
        <mesh geometry={kit.molecule} material={materials.molecule} receiveShadow />
      </RoomObject>

      <RoomObject room="commit-criminals" home={anchor('commit-criminals')} radius={1.6} scale={0.92} bob={0.07} materials={[materials.marker]} onTap={open('commit-criminals')}>
        <mesh geometry={kit.marker} material={materials.marker} receiveShadow />
      </RoomObject>

      <RoomObject room="skills" home={anchor('skills')} radius={1.6} scale={1} bob={0.07} materials={[materials.brackets]} onTap={() => throwable.throw('skills', 0.8)}>
        <mesh geometry={kit.brackets} material={materials.brackets} receiveShadow />
      </RoomObject>

      <Book kit={kit} home={anchor('about')} />
    </>
  );
}

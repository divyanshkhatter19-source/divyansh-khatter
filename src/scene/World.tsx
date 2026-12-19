import './quiet';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import { renderStats, stage } from '../state/stage';
import { Haze } from './Haze';
import { buildKit, type Kit } from './kit';
import { ledgerPainted } from './ledgerScreen';
import { Palace } from './Palace';
import { pause } from './pause';
import { Pigment } from './Pigment';
import { pickQuality, type Quality } from './quality';
import { Reflections } from './Reflections';
import { restartWorld } from './restart';
import { Rig } from './Rig';
import { RoomObjects } from './RoomObjects';
import { buildAtlas, type ShapeAtlas } from './shapes';
import { Sky } from './Sky';

const FRAMES_BEFORE_REVEAL = 4;
const SLOW_FPS = 42;
const SAMPLE_SECONDS = 1.5;
const DPR_STEP = 0.8;
const MIN_DPR = 0.75;

const showPictures = () => stage.set({ mode: 'still' });

/** Measures real frame rate, feeds the build info panel, and lowers resolution when a device struggles. */
function Governor({ quality, particles }: { quality: Quality; particles: number }) {
  const { gl, setDpr } = useThree();
  const tally = useRef({ frames: 0, time: 0, drawn: 0 });

  useFrame((_, dt) => {
    const t = tally.current;
    t.drawn++;
    if (t.drawn === FRAMES_BEFORE_REVEAL) stage.set({ mode: 'live', progress: 1 });
    // A long gap means the tab was hidden, not that the device is slow.
    if (dt > 0.4) return;
    t.frames++;
    t.time += dt;
    if (t.time < SAMPLE_SECONDS) return;

    const fps = t.frames / t.time;
    t.frames = 0;
    t.time = 0;
    const dpr = gl.getPixelRatio();
    Object.assign(renderStats, {
      fps,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      particles,
      dpr,
      tier: quality.tier,
    });
    if (fps < SLOW_FPS && dpr > MIN_DPR) setDpr(Math.max(MIN_DPR, dpr * DPR_STEP));
  });
  return null;
}

/**
 * Mounts the scene one part per task, compiles every shader in the background, and only then
 * starts drawing. The first frame does not freeze the page.
 */
function Assembly({ parts, onReady }: { parts: ReactNode[]; onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  const [mounted, setMounted] = useState(1);

  useEffect(() => {
    let cancelled = false;
    const next = async () => {
      await pause();
      if (cancelled) return;
      if (mounted < parts.length) {
        setMounted(mounted + 1);
        return;
      }
      await gl.compileAsync(scene, camera);
      if (!cancelled) onReady();
    };
    next().catch(showPictures);
    return () => {
      cancelled = true;
    };
  }, [mounted, parts.length, gl, scene, camera, onReady]);

  return parts.slice(0, mounted);
}

interface Props {
  onOpenProject: (id: string) => void;
}

export default function World({ onOpenProject }: Props) {
  const quality = useMemo(pickQuality, []);
  const [built, setBuilt] = useState<{ kit: Kit; atlas: ShapeAtlas } | null>(null);
  const [ready, setReady] = useState(false);
  const start = useCallback(() => setReady(true), []);

  useEffect(() => {
    let cancelled = false;
    const build = async () => {
      // The screenshot downloads while the palace is built.
      const screen = ledgerPainted();
      const kit = await buildKit((done) => stage.set({ progress: 0.15 + done * 0.35 }));
      const atlas = await buildAtlas(kit, quality.particles, (done) => stage.set({ progress: 0.5 + done * 0.4 }));
      await screen;
      if (cancelled) atlas.texture.dispose();
      else setBuilt({ kit, atlas });
    };
    build().catch(showPictures);
    return () => {
      cancelled = true;
    };
  }, [quality]);

  if (!built) return null;
  const { kit, atlas } = built;
  const parts = [
    <Rig key="rig" />,
    <Sky key="sky" quality={quality} />,
    <Palace key="palace" kit={kit} />,
    <Reflections key="reflections" />,
    <RoomObjects key="objects" kit={kit} onOpenProject={onOpenProject} />,
    <Pigment key="pigment" atlas={atlas} />,
    <Haze key="haze" />,
    <Governor key="governor" quality={quality} particles={atlas.count} />,
  ];

  return (
    <aside className="world" aria-label="3D scene">
      <div
        className="world__view"
        role="img"
        aria-label="A palace in Jaipur that you fly through as you scroll. Each project has an object you can throw."
      >
        <Canvas
          frameloop={ready ? 'always' : 'never'}
          shadows={{ type: PCFShadowMap }}
          dpr={[1, quality.maxDpr]}
          camera={{ fov: 38, near: 0.3, far: 260 }}
          gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            // React Three Fiber also drops the context itself after unmounting. That one is not a fault.
            canvas.addEventListener('webglcontextlost', () => canvas.isConnected && restartWorld(), { once: true });
          }}
        >
          <Assembly parts={parts} onReady={start} />
        </Canvas>
      </div>
    </aside>
  );
}

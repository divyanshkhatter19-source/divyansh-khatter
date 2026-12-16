import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, DoubleSide, type Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import curtainFragment from '../shaders/curtain.frag.glsl?raw';
import curtainVertex from '../shaders/curtain.vert.glsl?raw';
import { clamp } from '../motion';
import { GATE, type GatePaint } from './palace/courts';
import { shown } from './Rig';

const raw = (hex: string) => new Color(hex).convertLinearToSRGB();

/** Cloth across a gate. It hides the next court until the visitor is on the way, then dissolves. */
export function Curtain({ z, room, paint }: { z: number; room: number; paint: GatePaint }) {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(() => new PlaneGeometry(GATE.width, GATE.height, 40, 24).translate(0, GATE.height / 2, 0), []);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpen: { value: 0 },
      uColors: { value: [raw(paint.bands[1]), raw(paint.bands[3]), raw(paint.bands[0])] },
    }),
    [paint],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: curtainVertex,
        fragmentShader: curtainFragment,
        side: DoubleSide,
        toneMapped: false,
        uniforms,
      }),
    [uniforms],
  );

  useFrame((_, dt) => {
    const flight = shown.position - (room - 1);
    const open = clamp((flight - 0.04) / 0.34);
    uniforms.uOpen.value = open;
    uniforms.uTime.value += dt;
    if (mesh.current) mesh.current.visible = flight > -1.1 && open < 1;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} position={[0, 0, z]} />;
}

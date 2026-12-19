import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  BackSide,
  Color,
  type DirectionalLight,
  Fog,
  type HemisphereLight,
  type Mesh,
  type PerspectiveCamera,
  ShaderMaterial,
  Vector3,
} from 'three';
import skyFragment from '../shaders/sky.frag.glsl?raw';
import skyVertex from '../shaders/sky.vert.glsl?raw';
import { lerp } from '../motion';
import { journey, roomIndex } from '../state/journey';
import { now, setDaylight } from './daylight';
import { placeMoon } from './moon';
import type { Quality } from './quality';
import { shown } from './Rig';

const SHADOW_REACH = 17;
const ahead = new Vector3();
const SUNDIAL = roomIndex('hackathons');

/** Sky, sun, fog and shadows. One sun lights every room, and scrolling moves it across the day. */
export function Sky({ quality }: { quality: Quality }) {
  const dome = useRef<Mesh>(null);
  const sun = useRef<DirectionalLight>(null);
  const ambient = useRef<HemisphereLight>(null);
  const { camera, size } = useThree();

  const uniforms = useMemo(
    () => ({
      uTop: { value: new Color() },
      uHorizon: { value: new Color() },
      uSunColor: { value: new Color() },
      uSunDirection: { value: now.disc },
      uNight: { value: 0 },
    }),
    [],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        uniforms,
      }),
    [uniforms],
  );
  const fog = useMemo(() => new Fog('#ffffff', 26, 96), []);

  useFrame(() => {
    setDaylight(shown.position, journey.within[SUNDIAL] ?? 0.5);
    placeMoon(camera as PerspectiveCamera, size.width, size.height);
    // The shader writes straight to the screen, so colours go in as sRGB.
    uniforms.uTop.value.copy(now.top).convertLinearToSRGB();
    uniforms.uHorizon.value.copy(now.horizon).convertLinearToSRGB();
    uniforms.uSunColor.value.copy(now.sun).convertLinearToSRGB();
    uniforms.uNight.value = now.night;
    dome.current?.position.copy(camera.position);

    fog.color.copy(now.horizon);
    fog.near = lerp(26, 34, now.night);
    fog.far = lerp(96, 150, now.night);

    if (ambient.current) {
      ambient.current.color.copy(now.sky);
      ambient.current.groundColor.copy(now.bounce);
      ambient.current.intensity = now.ambient;
    }
    if (sun.current) {
      camera.getWorldDirection(ahead);
      ahead.y = 0;
      ahead.normalize().multiplyScalar(SHADOW_REACH * 0.72).add(camera.position);
      ahead.y = 2;
      sun.current.target.position.copy(ahead);
      sun.current.target.updateMatrixWorld();
      sun.current.position.copy(ahead).addScaledVector(now.direction, 42);
      sun.current.color.copy(now.sun);
      sun.current.intensity = now.sunPower;
    }
  }, -9);

  return (
    <>
      <primitive object={fog} attach="fog" />
      <mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[180, 32, 20]} />
      </mesh>
      <hemisphereLight ref={ambient} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[quality.shadowMap, quality.shadowMap]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.05}
        shadow-radius={3}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-SHADOW_REACH, SHADOW_REACH, SHADOW_REACH, -SHADOW_REACH, 2, 90]}
        />
      </directionalLight>
    </>
  );
}

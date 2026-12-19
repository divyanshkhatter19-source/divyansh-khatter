import { useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import { Color, PlaneGeometry, ShaderMaterial } from 'three';
import hazeFragment from '../shaders/haze.frag.glsl?raw';
import hazeVertex from '../shaders/haze.vert.glsl?raw';
import { clamp, lerp } from '../motion';
import { isPhone } from '../phone';
import { now } from './daylight';
import { isOpen } from './path';
import { portraitness, shown } from './Rig';

const HEADER_PX = 130;
/** Where the text column ends, in pixels. Mirrors --gutter and --measure in tokens.css. */
const columnEdge = (width: number) => clamp(width * 0.05, 20, 96) + Math.min(560, width * 0.46);
const white = new Color('#ffffff');

export function Haze() {
  const { size } = useThree();
  const geometry = useMemo(() => new PlaneGeometry(2, 2), []);
  const uniforms = useMemo(
    () => ({
      uColor: { value: new Color() },
      uStrength: { value: 0 },
      uPortrait: { value: 0 },
      uHeader: { value: 0.1 },
      uColumn: { value: 0.45 },
    }),
    [],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: hazeVertex,
        fragmentShader: hazeFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms,
      }),
    [uniforms],
  );

  useFrame(() => {
    const away = Math.abs(shown.position - Math.round(shown.position));
    const portrait = portraitness(size.width, size.height);
    // Clear air while flying, haze while there are words to read.
    uniforms.uStrength.value = (1 - clamp((away - 0.1) / 0.25)) * lerp(0.88, 0.87, now.night);
    // A phone brings its words up from below in a panel, even held sideways; its intro and terrace follow the
    // screen's shape. A wide layout keeps its words in the left column, except the intro on a tall screen, where
    // the name sits below the objects.
    const room = Math.round(shown.position);
    uniforms.uPortrait.value = isPhone() ? (isOpen(room) ? portrait : 1) : room === 0 ? portrait : 0;
    uniforms.uColumn.value = columnEdge(size.width) / size.width;
    // The phone header has its own backing, so at night the haze clears for the moon.
    uniforms.uHeader.value = (HEADER_PX / size.height) * (isPhone() ? Math.max(0.01, 1 - now.night) : 1);
    uniforms.uColor.value.copy(now.horizon).lerp(white, 0.25 * (1 - now.night)).convertLinearToSRGB();
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={100} />;
}

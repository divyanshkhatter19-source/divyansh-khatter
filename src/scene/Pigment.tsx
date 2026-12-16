import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Color, GLSL3, Matrix4, type PerspectiveCamera, RawShaderMaterial, Sphere, Vector2, Vector3, Vector4 } from 'three';
import pigmentFragment from '../shaders/pigment.frag.glsl?raw';
import pigmentVertex from '../shaders/pigment.vert.glsl?raw';
import { clamp, damp } from '../motion';
import { rooms } from '../state/journey';
import { now } from './daylight';
import { seeded } from './random';
import { objectMatrix, pointer, solidity } from './registry';
import { shown } from './Rig';
import { NAME_BASELINE, type ShapeAtlas } from './shapes';
import { at } from './at';

/** How far in front of the camera the name's pigment floats. */
const NAME_DEPTH = 9;
/** Share of grains left floating around a finished object. Same value as DUST in the shader. */
const DUST_LEFT = 0.004;
/** Grain diameter in scene units. The name is close to the camera, so its grains are finer. */
const GRAIN = 0.046;
const NAME_GRAIN = 0.02;
/** The HTML name fades over this much of the first flight, as the pigment takes its place. */
const NAME_FADE = 0.14;

const local = new Matrix4();

/** Lays the name's points exactly over the HTML letters, wherever they are on screen. */
function placeName(out: Matrix4, camera: PerspectiveCamera, word: HTMLElement) {
  const box = word.getBoundingClientRect();
  const em = parseFloat(getComputedStyle(word).fontSize);
  const p = camera.projectionMatrix.elements;
  const x = (box.left / innerWidth) * 2 - 1;
  const y = 1 - ((box.top + em * NAME_BASELINE) / innerHeight) * 2;
  const unitsPerPixel = (2 * NAME_DEPTH) / (p[5] * innerHeight);
  local
    .makeScale(em * unitsPerPixel, em * unitsPerPixel, 1)
    .setPosition(((x + p[8]) * NAME_DEPTH) / p[0], ((y + p[9]) * NAME_DEPTH) / p[5], -NAME_DEPTH);
  out.multiplyMatrices(camera.matrixWorld, local);
}

/**
 * One field of pigment grains, drawn in a single call. Its shape is a pure function of scroll,
 * so it runs backwards as well as forwards and needs no simulation step.
 */
export function Pigment({ atlas }: { atlas: ShapeAtlas }) {
  const { camera, size, gl } = useThree();

  const geometry = useMemo(() => {
    const random = seeded(9);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from({ length: atlas.count }, random), 1));
    // Positions live in the texture, so three.js cannot measure this one itself.
    g.boundingSphere = new Sphere(new Vector3(), Infinity);
    return g;
  }, [atlas]);

  const uniforms = useMemo(
    () => ({
      uShapes: { value: atlas.texture },
      uColumns: { value: atlas.columns },
      uRows: { value: atlas.rows },
      uFrom: { value: 0 },
      uTo: { value: 1 },
      uFromMatrix: { value: new Matrix4() },
      uToMatrix: { value: new Matrix4() },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uPointSize: { value: new Vector2(1, 1) },
      uMinSize: { value: 1 },
      uRest: { value: new Vector2(1, 1) },
      uTrail: { value: new Vector4() },
      uStir: { value: 0 },
      uAspect: { value: 1 },
      uFogRange: { value: new Vector2(60, 220) },
      uFog: { value: new Color() },
    }),
    [atlas],
  );
  const material = useMemo(
    () =>
      new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: pigmentVertex,
        fragmentShader: pigmentFragment,
        uniforms,
      }),
    [uniforms],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const word = useMemo(() => document.querySelector<HTMLElement>('[data-pigment]'), []);
  const heading = useMemo(() => word?.closest<HTMLElement>('h1') ?? null, [word]);

  useFrame((_, dt) => {
    const p = clamp(shown.position, 0, rooms.length - 1);
    const from = Math.min(Math.floor(p), rooms.length - 2);
    const progress = p - from;
    const to = from + 1;

    if (from === 0 && word) placeName(at(objectMatrix, 0), camera as PerspectiveCamera, word);
    if (heading) heading.style.opacity = String(1 - clamp(p / NAME_FADE));

    uniforms.uFrom.value = from;
    uniforms.uTo.value = to;
    uniforms.uFromMatrix.value.copy(at(objectMatrix, from));
    uniforms.uToMatrix.value.copy(at(objectMatrix, to));
    uniforms.uProgress.value = progress;
    uniforms.uTime.value += dt;

    // The name at rest is real HTML text, so its pigment hides until the page moves.
    const rest = (room: number) => (room === 0 ? 0 : at(solidity, room) > 0.5 ? DUST_LEFT : 1);
    uniforms.uRest.value.set(
      progress < 0.06 ? rest(from) : 1,
      progress > 0.94 ? rest(to) : 1,
    );

    const dpr = gl.getPixelRatio();
    // Fewer grains means bigger grains, so a phone still fills each shape.
    const pixels = (Math.sqrt(46000 / atlas.count) * size.height * dpr * camera.projectionMatrix.elements[5]) / 2;
    uniforms.uPointSize.value.set((from === 0 ? NAME_GRAIN : GRAIN) * pixels, GRAIN * pixels);
    uniforms.uMinSize.value = 1.1 * dpr;
    uniforms.uAspect.value = size.width / size.height;

    const trail = uniforms.uTrail.value;
    trail.x = damp(trail.x, pointer.x, 18, dt);
    trail.y = damp(trail.y, pointer.y, 18, dt);
    trail.z = damp(trail.z, pointer.x, 5, dt);
    trail.w = damp(trail.w, pointer.y, 5, dt);
    uniforms.uStir.value = pointer.speed;
    uniforms.uFog.value.copy(now.horizon).convertLinearToSRGB();
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

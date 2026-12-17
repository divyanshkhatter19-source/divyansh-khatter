import { useFrame, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { type PerspectiveCamera, Vector3 } from 'three';
import { clamp, damp, follow, lerp } from '../motion';
import { journey } from '../state/journey';
import { type Pose, poseAt } from './path';
import { pointer } from './registry';

const pose: Pose = { camera: new Vector3(), look: new Vector3(), frame: [0, 0], zoom: 1 };
const right = new Vector3();

/** 0 on a wide screen, 1 on a phone held upright. */
export const portraitness = (width: number, height: number) => clamp((1.2 - width / height) / 0.5);

/** Places the camera for a journey position. The hero also uses it to find where things sit on screen. */
export function aimCamera(camera: PerspectiveCamera, position: number, width: number, height: number, drift = 0, lift = 0) {
  const portrait = portraitness(width, height);
  poseAt(position, portrait, pose);
  camera.fov = lerp(38, 50, portrait);
  camera.aspect = width / height;
  camera.position.copy(pose.look).lerp(pose.camera, pose.zoom);
  right.subVectors(pose.look, pose.camera).cross(camera.up).normalize();
  camera.position.addScaledVector(right, drift);
  camera.position.y += lift;
  camera.lookAt(pose.look);
  // Slides the finished picture, so the object sits beside the text without turning the camera.
  camera.setViewOffset(width, height, (-pose.frame[0] * width) / 2, (pose.frame[1] * height) / 2, width, height);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

/** The scroll position the scene is showing. It trails the real one slightly, which smooths wheel steps. */
export const shown = { position: 0 };

const sway = { x: 0, y: 0 };

export function Rig() {
  const { camera, size } = useThree();

  useEffect(() => {
    shown.position = journey.position;
    let last = { x: 0, y: 0 };
    const follows = (at: { x: number; y: number }) => {
      pointer.speed = Math.min(1.6, pointer.speed + Math.hypot(at.x - last.x, at.y - last.y) * 2.4);
      last = at;
      Object.assign(pointer, at);
    };
    const move = (e: PointerEvent) =>
      follows({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 });
    // A finger that scrolls sends no pointer events, but the pigment should still part around it.
    const touch = (e: TouchEvent) => {
      const finger = e.touches[0];
      if (!finger) return;
      const at = { x: (finger.clientX / innerWidth) * 2 - 1, y: 1 - (finger.clientY / innerHeight) * 2 };
      // A new touch starts where the finger lands. It did not travel there.
      if (e.type === 'touchstart') last = at;
      follows(at);
    };
    addEventListener('pointermove', move, { passive: true });
    addEventListener('touchstart', touch, { passive: true });
    addEventListener('touchmove', touch, { passive: true });
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('touchstart', touch);
      removeEventListener('touchmove', touch);
    };
  }, []);

  // Runs first, so everything else in the frame sees the new camera.
  useFrame((_, dt) => {
    shown.position = damp(shown.position, journey.position, follow.camera, dt);
    pointer.speed = damp(pointer.speed, 0, 2.2, dt);
    sway.x = damp(sway.x, pointer.x, follow.pointer, dt);
    sway.y = damp(sway.y, pointer.y, follow.pointer, dt);

    const room = Math.round(shown.position);
    const settled = 1 - Math.min(1, Math.abs(shown.position - room) * 3);
    const reading = ((journey.within[room] ?? 0) - 0.5) * settled;
    aimCamera(
      camera as PerspectiveCamera,
      shown.position,
      size.width,
      size.height,
      sway.x * 0.45 + reading * 2.4,
      sway.y * 0.2,
    );
  }, -10);

  return null;
}

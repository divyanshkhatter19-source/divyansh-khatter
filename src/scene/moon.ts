import { type PerspectiveCamera, Vector3 } from 'three';
import { clamp, smooth } from '../motion';
import { isPhone } from '../phone';
import { now } from './daylight';

/** Angle from the moon's centre to its edge. Mirrors the night disc in sky.frag.glsl. */
const RADIUS = Math.acos(0.9978);
/** Where it hangs: share of the width from the left, and of the height above it. */
const ACROSS = 0.77;
const SKY_ABOVE = 0.05;
/** How far it may dip beside the heading, as a share of the heading's height. */
const DIP = 0.4;

const target = new Vector3();

/**
 * On a phone the moon's real direction is off the right edge. This hangs it in the open sky above
 * the last words. If a short screen brings the words that high, they push it up instead of covering it.
 */
export function placeMoon(camera: PerspectiveCamera, height: number) {
  if (!now.night || !isPhone()) return;
  const heading = document.getElementById('contact-heading');
  if (!heading) return;
  const radius = (Math.tan(RADIUS) / Math.tan((camera.fov * Math.PI) / 360)) * (height / 2);
  const words = heading.getBoundingClientRect();
  const y = Math.min(height * SKY_ABOVE + radius, words.top + words.height * DIP - radius);
  target.set(ACROSS * 2 - 1, 1 - (y / height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
  now.disc.lerp(target, smooth(clamp(now.night))).normalize();
}

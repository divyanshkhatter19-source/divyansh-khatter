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
/** On a wide layout, the gap kept between the moon and the right edge, as a share of the width. */
const EDGE = 0.05;

const target = new Vector3();

/**
 * On a phone the moon's real direction is off the right edge. This hangs it in the open sky above
 * the last words. If a short screen brings the words that high, they push it up instead of covering it.
 * A wide layout keeps the real direction, unless a narrow or upright screen would cut the moon off.
 */
export function placeMoon(camera: PerspectiveCamera, width: number, height: number) {
  if (!now.night) return;
  const radius = (Math.tan(RADIUS) / Math.tan((camera.fov * Math.PI) / 360)) * (height / 2);
  let x: number;
  let y: number;
  if (isPhone()) {
    const heading = document.getElementById('contact-heading');
    if (!heading) return;
    const words = heading.getBoundingClientRect();
    x = ACROSS * width;
    y = Math.min(height * SKY_ABOVE + radius, words.top + words.height * DIP - radius);
  } else {
    target.copy(now.disc).add(camera.position).project(camera);
    x = ((target.x + 1) / 2) * width;
    y = ((1 - target.y) / 2) * height;
    const furthest = width * (1 - EDGE) - radius;
    if (x <= furthest) return;
    x = furthest;
  }
  target.set((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
  now.disc.lerp(target, smooth(clamp(now.night))).normalize();
}

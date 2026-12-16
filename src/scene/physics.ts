import { Quaternion, Vector3 } from 'three';
import { clamp, spin, spinFriction, spring } from '../motion';

const STEP = 1 / 120;
const MAX_STEPS = 8;

const axis = new Vector3();
const delta = new Quaternion();
const error = new Quaternion();

/** Turns a quaternion by an angular velocity (radians per second) over dt. */
function integrate(q: Quaternion, w: Vector3, dt: number) {
  const speed = w.length();
  if (speed < 1e-5) return;
  delta.setFromAxisAngle(axis.copy(w).divideScalar(speed), speed * dt);
  q.premultiply(delta).normalize();
}

/**
 * One object you can pick up. Position is a damped spring around its home.
 * Rotation is free spin with friction, then a soft torsion spring that turns
 * the object back to face you once it has slowed down.
 */
export class ThrowableBody {
  readonly position = new Vector3();
  readonly velocity = new Vector3();
  readonly rotation = new Quaternion();
  readonly spin = new Vector3();
  readonly home = new Vector3();
  readonly rest = new Quaternion();
  /** Constant turn of the resting pose, in radians per second around Y. */
  idleTurn = 0;
  held = false;
  private readonly grip = new Vector3();
  private leftover = 0;

  constructor(readonly radius: number) {}

  reset(home: Vector3) {
    this.home.copy(home);
    this.position.copy(home);
    this.velocity.set(0, 0, 0);
  }

  grab(at: Vector3) {
    this.held = true;
    this.grip.copy(at);
  }

  moveGrip(to: Vector3) {
    this.grip.copy(to);
  }

  release() {
    this.held = false;
    this.velocity.clampLength(0, spin.maxThrow);
  }

  /** A push from outside: a tap, a button, or the console. */
  kick(push: Vector3, twist: Vector3) {
    this.velocity.add(push);
    this.spin.add(twist).clampLength(0, spin.max);
  }

  step(dt: number) {
    this.leftover = Math.min(this.leftover + dt, STEP * MAX_STEPS);
    while (this.leftover >= STEP) {
      this.leftover -= STEP;
      this.substep();
    }
  }

  private substep() {
    const { k, c } = this.held ? spring.hold : spring.home;
    const goal = this.held ? this.grip : this.home;

    this.velocity.x += (k * (goal.x - this.position.x) - c * this.velocity.x) * STEP;
    this.velocity.y += (k * (goal.y - this.position.y) - c * this.velocity.y) * STEP;
    this.velocity.z += (k * (goal.z - this.position.z) - c * this.velocity.z) * STEP;
    this.position.addScaledVector(this.velocity, STEP);

    if (this.idleTurn) {
      delta.setFromAxisAngle(axis.set(0, 1, 0), this.idleTurn * STEP);
      this.rest.premultiply(delta);
    }

    if (this.held) {
      // Dragging rolls the object, as if the pointer were a hand on its surface.
      const roll = 1.4 / this.radius;
      this.spin.x += (-this.velocity.y * roll - this.spin.x) * 14 * STEP;
      this.spin.y += (this.velocity.x * roll - this.spin.y) * 14 * STEP;
      this.spin.z *= 1 - 6 * STEP;
    } else {
      this.spin.multiplyScalar(Math.exp(-spinFriction * STEP));
      this.turnHome();
    }
    integrate(this.rotation, this.spin, STEP);
  }

  private turnHome() {
    error.copy(this.rotation).invert().premultiply(this.rest);
    if (error.w < 0) error.set(-error.x, -error.y, -error.z, -error.w);
    const angle = 2 * Math.acos(clamp(error.w, -1, 1));
    // A fast spin ignores the pull, so it coasts for several turns before it settles.
    const grip = 1 - clamp((this.spin.length() - 1.2) / 4);
    if (grip <= 0) return;
    if (angle > 1e-4) {
      axis.set(error.x, error.y, error.z).normalize();
      this.spin.addScaledVector(axis, spring.face.k * angle * grip * STEP);
    }
    this.spin.multiplyScalar(1 - spring.face.c * grip * STEP);
  }
}

const between = new Vector3();

/** Equal-mass bounce between two objects, treated as spheres. */
export function collide(a: ThrowableBody, b: ThrowableBody) {
  between.subVectors(b.position, a.position);
  const distance = between.length();
  const overlap = a.radius + b.radius - distance;
  if (overlap <= 0 || distance === 0) return;
  between.divideScalar(distance);

  const shareA = a.held ? 0 : b.held ? 1 : 0.5;
  a.position.addScaledVector(between, -overlap * shareA);
  b.position.addScaledVector(between, overlap * (1 - shareA));

  const closing = a.velocity.dot(between) - b.velocity.dot(between);
  if (closing <= 0) return;
  const impulse = closing * 0.9;
  if (!a.held) a.velocity.addScaledVector(between, -impulse);
  if (!b.held) b.velocity.addScaledVector(between, impulse);
  // Glancing hits hand over some spin.
  a.spin.z += impulse * 0.25;
  b.spin.z -= impulse * 0.25;
}

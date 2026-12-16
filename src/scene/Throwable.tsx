import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { type Group, Plane, Quaternion, Vector2, Vector3 } from 'three';
import { clamp, spin, spring } from '../motion';
import { pointerTarget, throwable } from '../state/stage';
import { ThrowableBody } from './physics';
import { objectMatrix, pointer } from './registry';
import { at } from './at';

const TAP_DISTANCE_PX = 7;
const TAP_TIME_MS = 320;
const MAX_TILT = 0.42;

interface Props {
  /** HTML buttons with the same id can throw this object. */
  id: string;
  radius: number;
  home: Vector3;
  scale?: number;
  idleTurn?: number;
  /** Small vertical float, in scene units. */
  bob?: number;
  /** Index of the particle shape that should follow this object. */
  shape?: number;
  active: () => boolean;
  onTap?: () => void;
  onThrown?: () => void;
  /** Called with the body once, so a parent can run collisions between several. */
  bodyRef?: (body: ThrowableBody) => void;
  children: ReactNode;
}

const plane = new Plane();
const normal = new Vector3();
const hit = new Vector3();
const center = new Vector3();
const push = new Vector3();
const twist = new Vector3();
const tilt = new Quaternion();
const tiltX = new Quaternion();
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);

/** True while any object is in the hand, so passing over another one does not change the cursor. */
const somethingHeld = () => pointerTarget.get().label === 'holding';

export function Throwable(props: Props) {
  const { id, radius, home, scale = 1, idleTurn = 0, bob = 0, shape, active, onTap, onThrown, bodyRef, children } = props;
  const group = useRef<Group>(null);
  const camera = useThree((s) => s.camera);
  const body = useMemo(() => new ThrowableBody(radius), [radius]);
  const press = useRef({ x: 0, y: 0, time: 0, offset: new Vector3() });
  const lean = useRef({ at: new Vector2(), speed: new Vector2(), hovered: false });
  const phase = useMemo(() => home.x * 1.7 + home.y, [home]);

  useEffect(() => {
    body.reset(home);
    body.idleTurn = idleTurn;
    bodyRef?.(body);
  }, [body, home, idleTurn, bodyRef]);

  useEffect(
    () =>
      throwable.register(id, (power) => {
        if (!active()) return;
        const side = Math.random() > 0.5 ? 1 : -1;
        push.set(side * 7, 9, 2).multiplyScalar(power);
        twist.set(-4, side * spin.tap, side * 3).multiplyScalar(power);
        body.kick(push, twist);
        onThrown?.();
      }),
    [id, body, active, onThrown],
  );

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    body.step(dt);

    // Lean toward the pointer while hovered.
    const l = lean.current;
    center.copy(body.position).project(camera);
    const wantX = l.hovered && !body.held ? clamp((center.y - pointer.y) * 1.6, -MAX_TILT, MAX_TILT) : 0;
    const wantY = l.hovered && !body.held ? clamp((pointer.x - center.x) * 1.6, -MAX_TILT, MAX_TILT) : 0;
    const step = Math.min(dt, 1 / 30);
    l.speed.x += (spring.tilt.k * (wantX - l.at.x) - spring.tilt.c * l.speed.x) * step;
    l.speed.y += (spring.tilt.k * (wantY - l.at.y) - spring.tilt.c * l.speed.y) * step;
    l.at.addScaledVector(l.speed, step);

    tilt.setFromAxisAngle(Y, l.at.y).multiply(tiltX.setFromAxisAngle(X, l.at.x));
    g.quaternion.copy(tilt).multiply(body.rotation);
    g.position.copy(body.position);
    if (bob) g.position.y += Math.sin(performance.now() * 0.0012 + phase) * bob;
    g.scale.setScalar(scale * (body.held ? 1.04 : 1));
    if (shape !== undefined) {
      g.updateMatrixWorld();
      at(objectMatrix, shape).copy(g.matrixWorld);
    }
  });

  /** Where the pointer's ray meets the plane through the object's home that faces the camera. */
  const onPlane = (e: ThreeEvent<PointerEvent>) => {
    camera.getWorldDirection(normal);
    plane.setFromNormalAndCoplanarPoint(normal, home);
    return e.ray.intersectPlane(plane, hit) ?? hit.copy(body.position);
  };

  const down = (e: ThreeEvent<PointerEvent>) => {
    if (!active()) return;
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    Object.assign(press.current, { x: e.clientX, y: e.clientY, time: performance.now() });
    // Keep the spot that was grabbed under the pointer, instead of snapping the centre to it.
    press.current.offset.subVectors(body.position, onPlane(e));
    body.grab(body.position);
    pointerTarget.set({ label: 'holding' });
  };
  const move = (e: ThreeEvent<PointerEvent>) => {
    if (!body.held) return;
    e.stopPropagation();
    body.moveGrip(onPlane(e).add(press.current.offset));
  };
  const letGo = (e: ThreeEvent<PointerEvent>) => {
    if (!body.held) return;
    body.release();
    pointerTarget.set({ label: lean.current.hovered ? 'throw' : null });
    const moved = Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y);
    if (e.type !== 'pointerup' || moved > TAP_DISTANCE_PX || performance.now() - press.current.time > TAP_TIME_MS) return;
    body.kick(push.set(0, 2.4, 0), twist.set(-1.5, pointer.x >= center.x ? spin.tap : -spin.tap, 0));
    onTap?.();
  };

  return (
    <group ref={group}>
      {/* A generous invisible target. Small shapes are hard to hit with a thumb. */}
      <mesh
        visible={false}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onLostPointerCapture={letGo}
        onPointerOver={(e) => {
          if (!active() || e.pointerType === 'touch') return;
          e.stopPropagation();
          lean.current.hovered = true;
          if (!somethingHeld()) pointerTarget.set({ label: 'throw' });
        }}
        onPointerOut={() => {
          lean.current.hovered = false;
          if (!somethingHeld()) pointerTarget.set({ label: null });
        }}
      >
        <sphereGeometry args={[(radius * 1.1) / scale, 10, 8]} />
      </mesh>
      {children}
    </group>
  );
}

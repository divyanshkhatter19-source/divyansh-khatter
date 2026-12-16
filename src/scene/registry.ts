import { Matrix4 } from 'three';
import { rooms } from '../state/journey';

/** Live transform of each room's object. The pigment flies to wherever the object really is. */
export const objectMatrix = rooms.map(() => new Matrix4());

/** How whole each room's solid object is, 0 to 1. Rooms without a solid object stay at 0. */
export const solidity = rooms.map(() => 0);

/** Pointer in normalised device coordinates, updated from the window so HTML on top does not block it. */
export const pointer = { x: 0, y: 0, speed: 0 };

import type { RoomId } from '../content';

/** Order of rooms along the path. A room's index is also its particle shape and camera stop. */
export const rooms: readonly RoomId[] = [
  'intro',
  'bake-hugs',
  'creatorops',
  'amber',
  'commit-criminals',
  'skills',
  'divora',
  'hackathons',
  'about',
  'contact',
];

export const roomIndex = (id: RoomId): number => rooms.indexOf(id);

/**
 * Scroll state read by the render loop every frame. It is a plain object, not React
 * state, because nothing should re-render while the visitor scrolls.
 */
export const journey = {
  /** 0 at the intro, 1 when the first gate is reached, and so on. Fractions are flights between rooms. */
  position: 0,
  /** How far each room has been read, 0 to 1. */
  within: rooms.map(() => 0),
};

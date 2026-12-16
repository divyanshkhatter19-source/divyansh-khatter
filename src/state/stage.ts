import { useSyncExternalStore } from 'react';

/** still: no WebGL, or the visitor asked for less motion. loading: 3D on its way. live: first frame drawn. */
export type StageMode = 'loading' | 'live' | 'still';

type Listener = () => void;

function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => state,
    set(patch: Partial<T>) {
      state = { ...state, ...patch };
      listeners.forEach((l) => l());
    },
    subscribe(l: Listener) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

/** restarts counts how often the 3D had to be built again after the browser dropped it. */
export const stage = createStore<{ mode: StageMode; progress: number; restarts: number }>({
  mode: 'loading',
  progress: 0,
  restarts: 0,
});

export const useStage = () => useSyncExternalStore(stage.subscribe, stage.get, stage.get);

/** What the pointer is over in the 3D scene. The HTML cursor reads it. */
export type CursorLabel = 'throw' | 'holding' | null;
export const pointerTarget = createStore<{ label: CursorLabel }>({ label: null });

/** HTML buttons use this to push 3D objects, so the keyboard can throw them too. */
type ThrowHandler = (power: number) => void;
const throwHandlers = new Map<string, Set<ThrowHandler>>();

export const throwable = {
  register(id: string, handler: ThrowHandler) {
    const set = throwHandlers.get(id) ?? new Set();
    set.add(handler);
    throwHandlers.set(id, set);
    return () => void set.delete(handler);
  },
  throw(id: string, power = 1) {
    throwHandlers.get(id)?.forEach((h) => h(power));
  },
  throwAll(power = 1) {
    throwHandlers.forEach((set) => set.forEach((h) => h(power)));
  },
};

/** Live renderer numbers for the build info panel. Written by the scene, read on a timer. */
export const renderStats = { fps: 0, drawCalls: 0, triangles: 0, particles: 0, dpr: 0, tier: '' };

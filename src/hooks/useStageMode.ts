import { useEffect, useState } from 'react';
import { stage, type StageMode, useStage } from '../state/stage';

/**
 * True when the browser can draw the palace at a usable speed. Software renderers
 * technically support WebGL, but a few frames per second is worse than a picture.
 */
function canRender3D(): boolean {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const usable = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 0;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return usable;
}

/** Pictures take less room than flights, so a switch would move the page. Keep the reader's place. */
function applyMode(mode: StageMode) {
  const root = document.documentElement;
  if (root.dataset.stage === mode) return;
  const room = scrollY > 0 && [...document.querySelectorAll('.room')].find((r) => r.getBoundingClientRect().bottom > innerHeight / 2);
  const before = room ? room.getBoundingClientRect().top : 0;
  root.dataset.stage = mode;
  if (room) scrollBy({ top: room.getBoundingClientRect().top - before, behavior: 'instant' });
}

/** Decides between the 3D world and the still pictures, then waits for the page to settle before loading 3D. */
export function useStageMode(): boolean {
  const [ready, setReady] = useState(false);
  const { mode } = useStage();

  useEffect(() => {
    applyMode(mode);
  }, [mode]);

  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    if (calm.matches || !canRender3D()) {
      stage.set({ mode: 'still' });
      return;
    }
    const start = () => setReady(true);
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    const begin = () => idle(start, { timeout: 1200 });
    if (document.readyState === 'complete') begin();
    else addEventListener('load', begin, { once: true });

    const onChange = () => {
      if (calm.matches) stage.set({ mode: 'still' });
    };
    calm.addEventListener('change', onChange);
    return () => {
      removeEventListener('load', begin);
      calm.removeEventListener('change', onChange);
    };
  }, []);

  return ready && mode !== 'still';
}

import { stage } from '../state/stage';

const MAX_RESTARTS = 2;

/**
 * Phones often drop a page's 3D context while its tab is in the background. Wait until the
 * visitor is back, then build the scene again. If it keeps happening, stay with the pictures.
 */
export function restartWorld() {
  const { mode, restarts } = stage.get();
  if (mode === 'still') return;
  if (restarts >= MAX_RESTARTS) {
    stage.set({ mode: 'still' });
    return;
  }
  stage.set({ mode: 'loading', progress: 0 });
  const whenVisible = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', whenVisible);
    stage.set({ restarts: restarts + 1 });
  };
  document.addEventListener('visibilitychange', whenVisible);
  whenVisible();
}

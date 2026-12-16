import { useStage } from '../state/stage';

/**
 * The loader. A sun climbs behind the hero text as the 3D scene loads, and it ends
 * where the scene's own sun sits, so the wait is already the first shot.
 */
export function Sunrise() {
  const { mode, progress } = useStage();
  if (mode === 'still') return null;
  return (
    <div className="sunrise" data-done={mode === 'live'} aria-hidden="true">
      <div className="sunrise__sun" style={{ '--rise': progress } as React.CSSProperties} />
    </div>
  );
}

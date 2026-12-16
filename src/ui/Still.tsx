import type { RoomId } from '../content';
import { useStage } from '../state/stage';

/** Picture of a room, used when the 3D scene is unavailable or the visitor prefers less motion. */
export function Still({ room, alt }: { room: RoomId; alt: string }) {
  const { mode } = useStage();
  if (mode !== 'still') return null;
  return (
    <div className="still">
      <img src={`/stills/${room}.webp`} alt={alt} width={960} height={1200} loading="lazy" decoding="async" />
    </div>
  );
}

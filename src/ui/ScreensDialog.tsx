import { useEffect, useRef } from 'react';
import type { Project } from '../content';
import { pauseScroll, resumeScroll } from '../hooks/useScroll';
import { Button } from './Button';

interface Props {
  project: Project | null;
  onClose: () => void;
}

export function ScreensDialog({ project, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !project) return;
    dialog.showModal();
    pauseScroll();
    return () => {
      dialog.close();
      resumeScroll();
    };
  }, [project]);

  return (
    <dialog
      ref={ref}
      className="screens-dialog"
      aria-label={project ? `${project.name} screens` : undefined}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-lenis-prevent
    >
      {project && (
        <div className="screens-dialog__body">
          <div className="screens-dialog__bar">
            <h2>{project.name}</h2>
            <Button variant="solid" href={project.liveUrl}>
              Open the live site
            </Button>
            <Button variant="line" onClick={onClose}>
              Close
            </Button>
          </div>
          <div className="screens-dialog__row" tabIndex={0} role="group" aria-label="Screens, scroll sideways">
            {project.screens.map((s) => (
              <img
                key={s.src}
                className={`screens-dialog__img screens-dialog__img--${s.kind}`}
                src={s.src}
                alt={s.alt}
                width={s.width}
                height={s.height}
              />
            ))}
          </div>
          {project.screensNote && <p>{project.screensNote}</p>}
        </div>
      )}
    </dialog>
  );
}

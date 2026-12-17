import type { Project } from '../content';
import { showObject } from '../hooks/useScroll';
import { throwable } from '../state/stage';
import { Button } from '../ui/Button';
import { Still } from '../ui/Still';

interface Props {
  project: Project;
  onShowScreens: (project: Project) => void;
}

export function CaseStudy({ project, onShowScreens }: Props) {
  const headingId = `${project.id}-name`;
  return (
    <article id={project.id} className={`room room--${project.id}`} aria-labelledby={headingId}>
      <div className="room__text">
        <h3 id={headingId} className="room__title" data-reveal="lines">
          {project.name}
        </h3>
        <p className="room__lede" data-reveal="lines">
          {project.kind}
        </p>

        <div className="actions" data-reveal="items">
          <Button href={project.liveUrl}>Visit {project.name}</Button>
          <Button variant="line" onClick={() => showObject(project.id, () => throwable.throw(project.id))} data-needs-stage>
            Throw the {project.object.label}
          </Button>
        </div>
        {project.liveNote && <p className="room__note">{project.liveNote}</p>}

        <div className="facts" data-reveal="items">
          <section>
            <h4>The problem</h4>
            <p>{project.problem}</p>
          </section>
          <section>
            <h4>{project.byTeam ? 'What we built' : 'What I built'}</h4>
            <ul>
              {project.built.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </section>
          <section>
            <h4>My role</h4>
            <p>{project.role}</p>
          </section>
          <section>
            <h4>Stack</h4>
            <p>{project.stack.join(', ')}</p>
          </section>
        </div>

        <button
          type="button"
          className="screens"
          data-cursor="View"
          onClick={() => onShowScreens(project)}
          aria-label={`View ${project.name} screens larger`}
        >
          {project.screens.map((s) => (
            <span key={s.src} className={`screens__frame screens__frame--${s.kind}`} data-reveal="arch">
              <img src={s.src} alt={s.alt} width={s.width} height={s.height} loading="lazy" decoding="async" />
            </span>
          ))}
        </button>
        {project.screensNote && <p className="room__note">{project.screensNote}</p>}
      </div>
      <p className="sr-only">3D object beside this project: {project.object.description}</p>
      <Still room={project.id} alt={project.object.description} />
    </article>
  );
}

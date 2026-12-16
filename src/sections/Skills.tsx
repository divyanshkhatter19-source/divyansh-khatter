import { skills } from '../content';
import { Still } from '../ui/Still';

export function Skills() {
  return (
    <section id="skills" className="room room--skills" aria-labelledby="skills-heading">
      <div className="room__text">
        <h2 id="skills-heading" className="room__title" data-reveal="lines">
          What I work with
        </h2>
        <h3 className="skills__group">{skills.strongest.name}</h3>
        <ul className="skills skills--strongest" data-reveal="items">
          {skills.strongest.skills.map((s) => (
            <li key={s.name}>
              <span className="skills__name">{s.name}</span>
              <span className="skills__proof">{s.proof}</span>
            </li>
          ))}
        </ul>
        <h3 className="skills__group">{skills.also.name}</h3>
        <ul className="skills skills--also" data-reveal="items">
          {skills.also.skills.map((s) => (
            <li key={s.name}>
              <span className="skills__name">{s.name}</span>
            </li>
          ))}
        </ul>
        <p className="room__note">{skills.note}</p>
      </div>
      <Still room="skills" alt="A large code bracket standing in a marigold courtyard" />
    </section>
  );
}

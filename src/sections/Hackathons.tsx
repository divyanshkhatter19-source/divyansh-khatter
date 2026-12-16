import { hackathons } from '../content';
import { Still } from '../ui/Still';

export function Hackathons() {
  return (
    <section id="hackathons" className="room room--hackathons" aria-labelledby="hackathons-heading">
      <div className="room__text">
        <h2 id="hackathons-heading" className="room__title" data-reveal="lines">
          {hackathons.heading}
        </h2>
        <p className="room__lede" data-reveal="lines">
          {hackathons.body}
        </p>
        <ol className="events" data-reveal="items">
          {hackathons.entries.map((e) => (
            <li key={e.name} className="events__item">
              <time dateTime={e.date}>{e.dateLabel}</time>
              <h3>{e.name}</h3>
              <p>{e.detail}</p>
            </li>
          ))}
          <li className="events__item events__item--more">{hackathons.more}</li>
        </ol>
      </div>
      <Still room="hackathons" alt="A giant stone sundial in late sunlight, its shadow across the hour scale" />
    </section>
  );
}

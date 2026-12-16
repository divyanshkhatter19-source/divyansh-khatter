import { hackathons, type HackathonEntry } from '../content';
import { Button } from '../ui/Button';
import { ScreenLink } from '../ui/ScreenLink';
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
          {hackathons.entries.map((e: HackathonEntry) => (
            <li key={e.name} className="events__item">
              <time dateTime={e.date}>{e.dateLabel}</time>
              <h3>{e.name}</h3>
              <p>{e.detail}</p>
              {e.built && (
                <div className="events__built">
                  <p>{e.built.text}</p>
                  <ScreenLink href={e.built.url} screen={e.built.screen} />
                  <div className="actions">
                    <Button href={e.built.url}>Visit {e.built.name}</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
          <li className="events__item events__item--more">{hackathons.more}</li>
        </ol>
      </div>
      <Still room="hackathons" alt="A giant stone sundial in late sunlight, its shadow across the hour scale" />
    </section>
  );
}

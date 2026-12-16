import { divora } from '../content';
import { Button } from '../ui/Button';
import { Still } from '../ui/Still';

export function Divora() {
  return (
    <section id="divora" className="room room--divora" aria-labelledby="divora-heading">
      <div className="room__text">
        <h2 id="divora-heading" className="room__title" data-reveal="lines">
          {divora.heading}
        </h2>
        <p className="room__lede" data-reveal="lines">
          {divora.body}
        </p>
        <div className="actions" data-reveal="items">
          <Button href={divora.url}>Visit Divora</Button>
        </div>
      </div>
      <Still room="divora" alt="A ring of orange and gold grains floating in front of a painted gate" />
    </section>
  );
}

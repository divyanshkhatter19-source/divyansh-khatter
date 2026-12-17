import { about } from '../content';
import { showObject } from '../hooks/useScroll';
import { isPhone } from '../phone';
import { throwable } from '../state/stage';
import { Button } from '../ui/Button';
import { Still } from '../ui/Still';

/** A gentler throw on a phone keeps the book inside the narrow screen as it opens. */
const openBook = () => showObject('about', () => throwable.throw('about', isPhone() ? 0.45 : 1));

export function About() {
  const { book, library, photo } = about;
  return (
    <section id="about" className="room room--about" aria-labelledby="about-heading">
      <div className="room__text">
        <h2 id="about-heading" className="room__title" data-reveal="lines">
          {about.heading}
        </h2>
        <div className="about">
          <div className="portrait" data-reveal="arch">
            <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" decoding="async" />
          </div>
          <div className="about__words" data-reveal="items">
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p>
              {book.line} <span data-needs-stage>{book.invite} </span>It’s <cite>{book.title}</cite> by {book.author}.
            </p>
          </div>
        </div>
        <div className="actions" data-reveal="items" data-needs-stage>
          <Button variant="line" onClick={openBook}>
            Open the book
          </Button>
        </div>
        <section className="library" aria-labelledby="library-heading">
          <h3 id="library-heading" className="library__title" data-reveal="lines">
            {library.heading}
          </h3>
          <p className="library__body" data-reveal="lines">
            {library.body}
          </p>
          <a
            className="screens library__screen"
            href={library.url}
            target="_blank"
            rel="noopener"
            data-cursor="Visit"
          >
            <span className="screens__frame" data-reveal="arch">
              <img
                src={library.screen.src}
                alt={library.screen.alt}
                width={library.screen.width}
                height={library.screen.height}
                loading="lazy"
                decoding="async"
              />
            </span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <div className="actions" data-reveal="items">
            <Button href={library.url}>Visit my library</Button>
          </div>
        </section>
      </div>
      <Still room="about" alt={`A stack of novels on a ledge, with ${book.title} on top`} />
    </section>
  );
}

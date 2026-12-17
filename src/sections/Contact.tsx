import { useEffect, useState } from 'react';
import { colophon, contact, person } from '../content';
import { Button } from '../ui/Button';
import { Still } from '../ui/Still';

const COPIED_FOR_MS = 2400;

export function Contact({ onToggleBuildInfo }: { onToggleBuildInfo: () => void }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(id);
  }, [copied]);

  // Some in-app browsers block the clipboard. Opening the mail app is the next best thing.
  const copyEmail = () =>
    navigator.clipboard.writeText(person.email).then(
      () => setCopied(true),
      () => location.assign(`mailto:${person.email}`),
    );

  return (
    <section id="contact" className="room room--contact" aria-labelledby="contact-heading">
      <div className="room__text">
        <h2 id="contact-heading" className="room__title" data-reveal="lines">
          {contact.heading}
        </h2>
        <p className="room__lede" data-reveal="lines">
          {contact.body}
        </p>
        <p className="contact__lines">
          <a href={`mailto:${person.email}`}>{person.email}</a>
          <a href={person.phone.url}>{person.phone.label}</a>
        </p>
        <div className="actions" data-reveal="items">
          <div className="actions__pair">
            <Button href={`mailto:${person.email}`}>Email me</Button>
            <Button variant="line" onClick={copyEmail}>
              <span aria-live="polite">{copied ? 'Email copied' : 'Copy email'}</span>
            </Button>
          </div>
          <div className="actions__pair">
            <Button variant="line" href={person.github}>
              GitHub
            </Button>
            <Button variant="line" href={person.linkedin}>
              LinkedIn
            </Button>
          </div>
        </div>
      </div>
      <Still room="contact" alt="A moon over rooftops with lit windows at night" />
      <footer className="footer">
        <p>{colophon}</p>
        <p className="footer__links">
          <button type="button" onClick={onToggleBuildInfo}>
            Build info<span className="footer__key"> (press B)</span>
          </button>
          <a href="#intro">Back to sunrise</a>
        </p>
      </footer>
    </section>
  );
}

import { person } from '../content';
import { Button } from '../ui/Button';
import { Still } from '../ui/Still';

export function Hero() {
  return (
    <section id="intro" className="room room--intro" aria-labelledby="name">
      <div className="hero">
        <h1 id="name" className="hero__name">
          {/* The scene measures these spans to lay its pigment over the letters. */}
          <span data-pigment>{person.firstName}</span> <span data-pigment>{person.lastName}</span>
        </h1>
        <p className="hero__pitch">{person.pitch}</p>
        <p className="hero__intro">
          {person.intro} <span data-needs-stage>{person.hint}</span>
        </p>
        <div className="actions">
          <Button href="#bake-hugs">See projects</Button>
          <Button variant="line" href={person.github}>
            GitHub
          </Button>
          <Button variant="line" href={person.linkedin}>
            LinkedIn
          </Button>
          <Button variant="line" href="#contact">
            Contact
          </Button>
          {person.resumeUrl && (
            <Button variant="line" href={person.resumeUrl}>
              Resume
            </Button>
          )}
        </div>
      </div>
      <Still room="intro" alt="A pink palace facade at sunrise with six floating objects in front of it" />
    </section>
  );
}

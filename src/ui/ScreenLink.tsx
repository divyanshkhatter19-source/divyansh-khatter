import type { Picture } from '../content';

/** A picture of a live site that opens the site itself. */
export function ScreenLink({ href, screen }: { href: string; screen: Picture }) {
  return (
    <a className="screens" href={href} target="_blank" rel="noopener" data-cursor="Visit">
      <span className="screens__frame" data-reveal="arch">
        <img src={screen.src} alt={screen.alt} width={screen.width} height={screen.height} loading="lazy" decoding="async" />
      </span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

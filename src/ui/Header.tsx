import { type RefObject, useEffect, useRef } from 'react';
import { nav, person } from '../content';
import { isShowing } from '../hooks/useScroll';

const MENU_ID = 'site-menu';

/** Steps out of the way while the page moves down, and comes back on the way up. */
function useHideOnScroll(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      if (ref.current) ref.current.dataset.afloat = String(scrollY > innerHeight * 0.4);
      const moved = scrollY - last;
      if (Math.abs(moved) < 6) return;
      if (ref.current) ref.current.dataset.hidden = String(isShowing() || (moved > 0 && scrollY > innerHeight * 0.2));
      last = scrollY;
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, [ref]);
}

export function Header() {
  const ref = useRef<HTMLElement>(null);
  useHideOnScroll(ref);
  const links = nav.map((item) => (
    <li key={item.target}>
      <a href={`#${item.target}`}>{item.label}</a>
    </li>
  ));

  return (
    <header ref={ref} className="header">
      <a className="header__name" href="#intro">
        {person.firstName} {person.lastName}
      </a>
      <nav className="header__nav" aria-label="Main">
        <ul>{links}</ul>
      </nav>
      <button className="header__menu" type="button" popoverTarget={MENU_ID}>
        Menu
      </button>
      <nav
        id={MENU_ID}
        className="menu"
        popover="auto"
        aria-label="Menu"
        onClick={(e) => {
          if (e.target instanceof HTMLAnchorElement) e.currentTarget.hidePopover();
        }}
      >
        <button className="menu__close" type="button" popoverTarget={MENU_ID} popoverTargetAction="hide">
          Close
        </button>
        <ul>{links}</ul>
      </nav>
    </header>
  );
}

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, PointerEvent, ReactNode } from 'react';
import { useMagnetic } from '../hooks/useMagnetic';

type Variant = 'solid' | 'line' | 'text';

interface Shared {
  variant?: Variant;
  children: ReactNode;
}

type ButtonProps = Shared &
  (
    | ({ href: string } & AnchorHTMLAttributes<HTMLAnchorElement>)
    | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
  );

/** Starts the colour fill at the exact point where the pointer crossed the edge. */
const markEntry = (e: PointerEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - box.top}px`);
};

export function Button({ variant = 'solid', children, ...rest }: ButtonProps) {
  const ref = useMagnetic<HTMLElement>();
  const className = `btn btn--${variant}`;
  const face = <span className="btn__face">{children}</span>;

  if (rest.href !== undefined) {
    const external = /^https?:/.test(rest.href);
    return (
      <a
        {...rest}
        ref={ref as React.RefObject<HTMLAnchorElement | null>}
        className={className}
        onPointerEnter={markEntry}
        onPointerLeave={markEntry}
        {...(external && { target: '_blank', rel: 'noopener' })}
      >
        {face}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    );
  }
  return (
    <button
      type="button"
      {...rest}
      ref={ref as React.RefObject<HTMLButtonElement | null>}
      className={className}
      onPointerEnter={markEntry}
      onPointerLeave={markEntry}
    >
      {face}
    </button>
  );
}

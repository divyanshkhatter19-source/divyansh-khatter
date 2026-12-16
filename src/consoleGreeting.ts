import { throwable } from './state/stage';

declare global {
  interface Window {
    holi?: () => string;
  }
}

/** For anyone who opens the console. Try holi(). */
export function greetDevelopers() {
  window.holi = () => {
    throwable.throwAll(1.6);
    return 'Everything is in the air.';
  };
  console.log(
    '%c Divyansh Khatter %c\nThe palace is generated in code. No model files.\nPress B for live numbers, or run holi() to throw everything at once.',
    'background:#2b0b33;color:#ffc23d;font:800 20px system-ui;padding:6px 10px;border-radius:6px',
    'font:14px system-ui;line-height:1.6',
  );
}

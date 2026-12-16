import { renderToString } from 'react-dom/server';
import { App } from './App';
import { person, site } from './content';

export const render = () => renderToString(<App />);
export { person, site };

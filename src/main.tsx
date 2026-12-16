import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { greetDevelopers } from './consoleGreeting';
import './styles/index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');

// Production HTML is pre-rendered. The dev server sends an empty root.
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);

greetDevelopers();

import { createRoot } from 'react-dom/client';
import { App } from './App';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Missing #root element in index.html');
}

// No StrictMode, matching the web conference demo: view bindings rely on
// cleanups running synchronously before the next mount's effects (RK-B18).
createRoot(container).render(<App />);

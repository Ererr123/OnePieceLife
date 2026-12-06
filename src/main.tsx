import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/pirata-one';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/900.css';
import './index.css';
import { App } from './ui/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

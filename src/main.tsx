import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './theme/global.css';
import './theme/shell.css';
import './theme/certificaat.css';
// De huisstijl 2026 komt als laatste: een laag bovenop de rest.
import './theme/vv-2026.css';
import { laadLokaalKopfont } from './theme/huisstijlLokaal';

laadLokaalKopfont();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

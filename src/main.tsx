import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-jp/400.css';
import '@fontsource/noto-sans-jp/700.css';
import '@fontsource/noto-sans-jp/900.css';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/700.css';
import './styles.css';
import { App } from './App';
import { CALIBRATION } from './game/calibration';
import { SELECTION } from './game/config';

// 開発用：?lucky を付けると全選抜が通りやすくなる（本番ビルドでは無効）
if (import.meta.env.DEV && new URLSearchParams(location.search).has('lucky')) {
  for (const k of ['g1', 'g2', 'g3', 'g4'] as const) {
    CALIBRATION[k].bias += 12;
    SELECTION[k].maxP = 1;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    try {
      const key = 'crystal_breaker_preload_reload';
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, '1');
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });
}

function renderBootFallback(container: HTMLElement | null, message: string) {
  if (!container) return;
  container.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.style.cssText =
    'min-height:100dvh;width:100%;display:flex;align-items:center;justify-content:center;padding:16px;background:#020617;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box;';
  const card = document.createElement('div');
  card.style.cssText =
    'max-width:420px;width:100%;border-radius:18px;border:2px solid #2b4570;background:linear-gradient(180deg,#131e3a 0%,#080f21 100%);padding:24px;text-align:center;';
  const title = document.createElement('h1');
  title.textContent = 'Crystal Breaker Recovery';
  title.style.cssText = 'margin:0 0 8px;font-size:20px;font-weight:800;color:#ffffff;';
  const desc = document.createElement('p');
  desc.textContent = message || 'Unable to initialize the cavern renderer.';
  desc.style.cssText = 'margin:0 0 18px;font-size:13px;line-height:1.5;color:#cbd5e1;';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Reload Game';
  btn.style.cssText =
    'min-height:44px;width:100%;border-radius:12px;border:2px solid #020617;background:#0284c7;color:#ffffff;font-size:14px;font-weight:800;cursor:pointer;';
  btn.onclick = () => window.location.reload();
  card.append(title, desc, btn);
  wrap.appendChild(card);
  container.appendChild(wrap);
}

const rootEl = document.getElementById('root');

if (rootEl) {
  try {
    createRoot(rootEl).render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );
  } catch (err) {
    console.error('Crystal Breaker mount error:', err);
    renderBootFallback(
      rootEl,
      err instanceof Error ? err.message : 'Unexpected startup error.'
    );
  }
}

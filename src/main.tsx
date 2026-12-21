import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary, FirebaseProvider } from './contexts/FirebaseContext.tsx';
import './index.css';

// Tier 1 Google Maps Platform Demo Key Quota Defense
// Registered before React renders so auth/tile quota failures are always captured.
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const message = args.map((item) => String(item)).join(' ');
  if (
    message.includes('OverQuotaMapError') ||
    message.includes('QuotaExceededError')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <FirebaseProvider>
      <App />
    </FirebaseProvider>
  </AppErrorBoundary>
);

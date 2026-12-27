import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppProvider } from './lib/store';
import { PrayerProvider } from './lib/prayer-store';
import './styles.css';
import './sandy.css';
import './enhancement.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider><PrayerProvider><App /></PrayerProvider></AppProvider>
  </React.StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href).catch(() => {}));
}

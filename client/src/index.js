import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

/** Let the splash play its intro, then shrink it away once the app has drawn. */
const SPLASH_MIN_MS = 2600;
const splash = document.getElementById('splash');
if (splash) {
  const wait = Math.max(0, SPLASH_MIN_MS - performance.now());
  setTimeout(() => {
    splash.classList.add('splash-hide');
    // Matches the 1s shrink and fade in public/index.html, with a little to spare
    setTimeout(() => splash.remove(), 1200);
  }, wait);
}

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

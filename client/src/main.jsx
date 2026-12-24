import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource-variable/anek-telugu/wght.css';
import '@fontsource/space-mono/latin-700.css';
import './styles/index.css';
import { Providers } from './app/Providers.jsx';
import { startPreloading } from './app/preload.js';
import { routes } from './app/routes.jsx';
import { savedLanguage, setLanguage } from './i18n/t.js';
import { startTheme } from './lib/theme.js';

startTheme();
startPreloading(routes);
const router = createBrowserRouter(routes);

const start = () =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    </StrictMode>,
  );

// The saved language's words come first, so that nobody sees the page in English for a moment.
const language = savedLanguage();
if (language === 'en') start();
else
  setLanguage(language)
    .catch(() => {})
    .finally(start);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource/space-mono/latin-700.css';
import './styles/index.css';
import { Providers } from './app/Providers.jsx';
import { startPreloading } from './app/preload.js';
import { routes } from './app/routes.jsx';

startPreloading(routes);
const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);

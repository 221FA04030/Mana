# Mana Tenali

The hyperlocal platform for Tenali, Andhra Pradesh: community, buy and sell, rentals, food, stays, events,
services, businesses and offers.

## Run it

Needs Node 22.12 or newer.

```
npm install
npm run dev:sample   # the site with marked sample data, no server or database: http://localhost:5180
npm run dev          # the site and the API (http://localhost:4100)
```

`GET /api/v1/home` is not built yet, so with `npm run dev` Home shows its "didn't load" message.
Sample data lives in `client/dev/`, is served only by the dev server, and never reaches a build.

## Check it

```
npm run lint
npm test
npm run build
npm run test:browser   # needs Chrome; set CHROME_PATH if it is not in the default Windows location
```

## Layout

- `client/`: React, Vite and Tailwind. `src/features/<module>` holds each module; `src/components` is shared.
  Design tokens are in `src/styles/index.css`, taken from the reference in `Docs/`.
- `server/`: Express API. `src/modules/<module>` holds each module. Settings: `server/.env.example`.
- `e2e/`: browser checks.
- `Docs/`: design references.

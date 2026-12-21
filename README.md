# Mana Tenali

The hyperlocal platform for Tenali, Andhra Pradesh: community, buy and sell, rentals, food, stays, events,
services, businesses and offers.

## Run it

Needs Node 22.12 or newer.

```
npm install
npm run dev:sample   # everything, on a throwaway local database with marked sample data
```

Then open http://localhost:5180. Accounts you create there disappear when you stop it. The first run downloads
a MongoDB binary.

To use a real database, copy `server/.env.example` to `server/.env`, fill in `MONGODB_URI`, and run
`npm run dev`. Google sign-in and photo uploads switch on when their settings are filled in.

New businesses, events and promotions wait for an admin's approval. To make an existing account an admin on a real database, run
`npm run make-admin -w server -- someone@example.com`. The sample site has one ready: `admin@sample.invalid`,
password `sample-admin`; approvals and reports are linked from its Profile page. It also has an ordinary account with
listings, saved items and notifications: `user@sample.invalid`, password `sample-user`.

Sample data lives in `server/dev/`. Only `dev:sample` and the tests load it, never `npm start`.

## Check it

```
npm run lint
npm test
npm run build
npm run test:browser   # needs Chrome; set CHROME_PATH if it is not in the default Windows location
npm run test:site      # the built site as production serves it; run the build first
```

## Layout

- `client/`: React, Vite and Tailwind. `src/features/<module>` holds each module; `src/components` is shared.
  Design tokens are in `src/styles/index.css`, taken from the reference in `Docs/`.
- `server/`: Express API. `src/modules/<module>` holds each module. Settings: `server/.env.example`.
- `e2e/`: browser checks.
- `Docs/`: design references.

To put it online, see `DEPLOY.md`.

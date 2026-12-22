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

New businesses, events and promotions wait for approval in the admin dashboard at `/admin`. The sample site has a Super
Admin (`super@sample.invalid`, password `sample-super`) and a restricted Admin (`admin@sample.invalid`, password
`sample-admin`). It also has an ordinary account with
listings, saved items and notifications: `user@sample.invalid`, password `sample-user`.

Sample data lives in `server/dev/`. Only `dev:sample` and the tests load it, never `npm start`.

### Administrators

Nobody becomes an administrator by signing up. On a real database, create the first Super Admin from the server:

1. Sign up on the site as usual, with a strong password of your own.
2. With that database in `server/.env`, run `npm run make-super-admin -w server -- someone@example.com`.
3. Sign in again (the command signs the account out everywhere) and open `/admin`.

After that, give roles in the dashboard: Users, open the person, Change role. Roles & Permissions has the built-in
roles and makes new ones. Nobody can give more than they may do themselves, change their own role, or remove the last
Super Admin. `npm run make-admin` still gives the restricted Admin role. Accounts that were `admin` before the dashboard
have that role now.

Permissions are listed in `server/src/modules/access/permissions.js` and checked by the API on every request; the pages only hide what would
be refused. Active users, sign-ins, searches and views are counted from the day this version first runs, for 400
days, without the words people searched for.

### Demo database

For the whole site with a made-up town in it, set `MONGODB_URI` and `DEMO_PASSWORD` in `server/.env`, then:

```
npm run manatenali  # fills the demo database, starts the API and the website, and opens the browser
```

It uses the separate database "mana_demo" on the cluster in `MONGODB_URI`, and the next free ports if 4100 or 5180
are taken. `NO_OPEN=1` leaves the browser alone. Its parts also run alone:

```
npm run seed:demo   # only fill or refresh the demo database
npm run dev:demo    # only run the site on it (stop `npm run dev` first: same ports)
npm run clear:demo  # remove the demo records; accounts people made themselves stay
```

Demo records are written already approved, so everything shows at once; a few wait in the admin's review queue on
purpose. Approval works as usual for anything added on the site. The site has no news section, so demo news appears
as community posts labelled DEMO CONTENT.

Demo accounts are `admin@sample.invalid`, `owner@sample.invalid` and `user@sample.invalid`, all with
`DEMO_PASSWORD`. Seeding again refreshes the dates and restores the demo records; it deletes nothing and leaves
everyone else's records alone. It never opens the database that `MONGODB_URI` names. With Cloudinary set, it also
copies the demo photos there. Their sources are in `server/dev/demo/photoSources.js`; all are free to use without credit.

## Check it

```
npm run lint
npm test
npm run build
npm run test:browser   # needs Chrome; set CHROME_PATH if it is not in the default Windows location
npm run test:design    # every page at several widths; add `-- site` or `-- admin` for one half
npm run test:admin     # roles, direct addresses and the main admin tasks, in a real browser
npm run test:site      # the built site as production serves it; run the build first
```

## Layout

- `client/`: React, Vite and Tailwind. `src/features/<module>` holds each module; `src/components` is shared.
  Design tokens are in `src/styles/index.css`, taken from the reference in `Docs/`.
- `server/`: Express API. `src/modules/<module>` holds each module. Settings: `server/.env.example`.
- `e2e/`: browser checks.
- `Docs/`: design references.

To put it online, see `DEPLOY.md`.

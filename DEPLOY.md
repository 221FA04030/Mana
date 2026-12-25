# Putting Mana Tenali online

One Docker image runs everything: the API, which also serves the website. Any host that runs a Dockerfile works.
It must be one address: sign-in cookies and the security rules rely on it.

## Or: website on Vercel, API on Render

The browser still sees one address: Vercel serves the website and passes `/api/*`, `/robots.txt` and
`/sitemap.xml` on to Render (`client/vercel.json`), so sign-in cookies stay on the Vercel address.

1. **Render:** New > Blueprint, pick this repository. `render.yaml` creates the `mana-api` service and asks for
   the secrets. Set `APP_ORIGIN` to the Vercel address (https, no trailing slash). `SERVE_CLIENT=false` and
   `TRUST_PROXY=2` (Vercel, then Render's edge; the host's private addresses are not counted) are set by the Blueprint.
2. **Atlas:** free Render services have no fixed outgoing address, so the network access list must allow them.
3. **Vercel:** put the Render address into the three rewrites in `client/vercel.json` (a test fails until you
   do), then import the repository with Root Directory `client`. Vercel needs no environment variables.
4. Google sign-in, if used: add the Vercel address under "Authorised JavaScript origins".

**Staying awake.** A free Render service sleeps after 15 minutes without a visit, and the next visitor waits while it
starts. The server prevents that by visiting its own public address every 10 minutes (`server/src/keepAwake.js`). It
then uses up to 744 of the 750 free hours a workspace gets each month, so keep it the only free web service there: when
the hours run out, Render stops all of them until the next month. `KEEP_AWAKE=false` switches this off. A paid plan
never sleeps.

`client/vercel.json` sends the same security headers as the server; a test keeps the two in step.

## What you need

1. **A host** that builds the `Dockerfile` and gives you an https address.
2. **MongoDB Atlas**: a cluster, a database user with read and write access to one database, and the host's
   outgoing addresses in the network access list.
3. **Cloudinary**, for photos: cloud name, API key and API secret. Without it, photo uploads are switched off.
4. **Google sign-in**, optional: an OAuth client ID of type "Web application", with the site's address under
   "Authorised JavaScript origins". Without it, the Google button is not shown.
5. **Firebase**, optional, for push notifications: in the Firebase console create a project and add a Web app. Copy its
   config, create a key pair under Project settings, Cloud Messaging, Web Push certificates, and generate a private key
   under Service accounts. Without it, notifications only show inside the app.

## Settings

Set these in the host's dashboard, never in a file that is committed.

| Name                                                                   | Value                                                                                                                                                                          |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `APP_ORIGIN`                                                           | The site's address, for example `https://example.com`. Must be https, without a path.                                                                                          |
| `MONGODB_URI`                                                          | The Atlas connection string, including a database name.                                                                                                                        |
| `TRUST_PROXY`                                                          | How many proxies the host puts in front, usually `1`. Too low and all visitors share one limit; too high and limits can be dodged.                                             |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | All three or none.                                                                                                                                                             |
| `GOOGLE_CLIENT_ID`                                                     | Optional.                                                                                                                                                                      |
| `FIREBASE_SERVICE_ACCOUNT`                                             | The private key file's JSON, on one line or in base64. A secret: only ever here. Or instead `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` from it. |
| `FIREBASE_WEB_CONFIG`                                                  | The web app's config as JSON (`apiKey`, `projectId`, `messagingSenderId`, `appId`), or that in base64.                                                                         |
| `FIREBASE_VAPID_KEY`                                                   | The public key of the Web Push certificate. It and the web config go together. The Android app needs neither, only the service account.                                        |

Most hosts set `PORT` themselves. The image sets `NODE_ENV=production`. A wrong setting stops the start with a message that
names it.

Health check address: `/api/v1/health`. It answers 200 only while the database is connected.

Run **one instance**. Rate limits are counted in memory, so a second instance would count separately. Live
notifications also reach only the people connected to the instance that sends them.

## After the first start

1. Sign up on the site, then make that account an admin:
   `npm run make-admin -w server -- you@example.com`, with `MONGODB_URI` pointing at the real database.
2. Optional: add the site to Google Search Console. Everything is for signed-in members, so search engines
   and link previews only ever see the sign-in page, and `/sitemap.xml` lists just the front page.
3. Turn on backups in Atlas.

## Before inviting people

- Signing in is required for every page. Password reset emails need `BREVO_API_KEY` and `MAIL_FROM` (a sender verified
  in Brevo): set both or neither, as the server does not start with only one. Without them someone who forgets their
  password cannot get back in. Email addresses are not verified.
- Try one photo upload and one Google sign-in on the real site. Automated checks cannot cover those.

## Try the image on your computer

```
docker build -t mana-tenali .
docker run --rm -p 4100:4100 --env-file server/.env -e NODE_ENV=production -e APP_ORIGIN=https://localhost mana-tenali
```

This serves the pages, but signing in needs https, so use `npm run dev` for that.

import { fileURLToPath } from 'node:url';
import { createPrivateKey } from 'node:crypto';
import { z } from 'zod';

const BUILT_CLIENT = fileURLToPath(new URL('../../../client/dist', import.meta.url));

/** An empty line in .env ("GOOGLE_CLIENT_ID=") means "not set". */
const optional = z.preprocess((value) => (value === '' ? undefined : value), z.string().optional());

/** A JSON object in one setting, as it is or in base64, which some hosts' dashboards keep better. */
const jsonObject = (message) =>
  optional.transform((value, ctx) => {
    if (!value) return undefined;
    try {
      const text = value.trimStart().startsWith('{') ? value : Buffer.from(value, 'base64').toString('utf8');
      return z.record(z.string(), z.unknown()).parse(JSON.parse(text));
    } catch {
      ctx.addIssue({ code: 'custom', message });
      return z.NEVER;
    }
  });

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4100),
    APP_ORIGIN: z.url().default('http://localhost:5180'),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    /** "false" when another host (Vercel) serves the website and this server is only the API. */
    SERVE_CLIENT: z.enum(['true', 'false']).default('true'),
    /** Render sets the first itself. "false" lets a free service sleep when nobody visits. */
    RENDER_EXTERNAL_URL: z.preprocess((value) => (value === '' ? undefined : value), z.url().optional()),
    KEEP_AWAKE: z.enum(['true', 'false']).default('true'),
    GOOGLE_CLIENT_ID: optional,
    CLOUDINARY_CLOUD_NAME: optional,
    CLOUDINARY_API_KEY: optional,
    CLOUDINARY_API_SECRET: optional,
    BREVO_API_KEY: optional,
    MAIL_FROM: z.preprocess((value) => (value === '' ? undefined : value), z.email().optional()),
    /** Shown to everyone on the privacy and account deletion pages. */
    SUPPORT_EMAIL: z.preprocess((value) => (value === '' ? undefined : value), z.email().optional()),
    /** Push notifications. The first is a secret; the other two are what browsers are given. */
    /** The secret may also come as the three values in it that matter, as many guides show it. */
    FIREBASE_PROJECT_ID: optional,
    FIREBASE_CLIENT_EMAIL: optional,
    FIREBASE_PRIVATE_KEY: optional,
    FIREBASE_SERVICE_ACCOUNT: jsonObject('must be the service account JSON, or that in base64'),
    FIREBASE_WEB_CONFIG: jsonObject('must be the web app config as JSON, or that in base64'),
    FIREBASE_VAPID_KEY: optional,
  })
  .superRefine((env, ctx) => {
    const cloudinary = [env.CLOUDINARY_CLOUD_NAME, env.CLOUDINARY_API_KEY, env.CLOUDINARY_API_SECRET];
    if (cloudinary.some(Boolean) && !cloudinary.every(Boolean)) {
      ctx.addIssue({ code: 'custom', path: ['CLOUDINARY_*'], message: 'set all three values or none' });
    }
    if (Boolean(env.BREVO_API_KEY) !== Boolean(env.MAIL_FROM)) {
      ctx.addIssue({ code: 'custom', path: ['BREVO_API_KEY, MAIL_FROM'], message: 'set both or neither' });
    }
    // The service account is enough for the Android app; browsers need the other two as well.
    const parts = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'];
    const missing = parts.filter((name) => !env[name]);
    if (!env.FIREBASE_SERVICE_ACCOUNT && missing.length && missing.length < parts.length) {
      missing.forEach((name) => ctx.addIssue({ code: 'custom', path: [name], message: 'is missing' }));
    }
    const account = serviceAccount(env);
    if (account && !isPrivateKey(account.private_key)) {
      const name = env.FIREBASE_SERVICE_ACCOUNT ? 'FIREBASE_SERVICE_ACCOUNT' : 'FIREBASE_PRIVATE_KEY';
      const message = 'has no readable private key: copy private_key whole, from BEGIN to END';
      ctx.addIssue({ code: 'custom', path: [name], message });
    }
    const forBrowsers = [env.FIREBASE_WEB_CONFIG, env.FIREBASE_VAPID_KEY];
    if (forBrowsers.some(Boolean) && !(account && forBrowsers.every(Boolean))) {
      const message = 'the web config and the VAPID key need each other and the service account';
      ctx.addIssue({ code: 'custom', path: ['FIREBASE_*'], message });
    }
    // This one goes to every browser: only the names Firebase's web config has, so no secret can slip in.
    if (env.FIREBASE_WEB_CONFIG && !webConfig(env.FIREBASE_WEB_CONFIG)) {
      const message = 'needs apiKey, projectId, messagingSenderId and appId';
      ctx.addIssue({ code: 'custom', path: ['FIREBASE_WEB_CONFIG'], message });
    }
    if (env.NODE_ENV === 'production' && !env.APP_ORIGIN.startsWith('https://')) {
      ctx.addIssue({ code: 'custom', path: ['APP_ORIGIN'], message: 'must be https in production' });
    }
  });

/** Dashboards keep a key's line breaks as \\n, and people copy the quotes around it as well. */
const asPem = (key) =>
  String(key ?? '')
    .trim()
    .replace(/^"|",?$/g, '')
    .replaceAll('\\n', '\n');

/** The Firebase service account, in one value or in three; undefined when it is not set. */
function serviceAccount(env) {
  const whole = env.FIREBASE_SERVICE_ACCOUNT;
  if (whole) return { ...whole, private_key: asPem(whole.private_key) };
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = env;
  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) return undefined;
  return {
    project_id: FIREBASE_PROJECT_ID,
    client_email: FIREBASE_CLIENT_EMAIL,
    private_key: asPem(FIREBASE_PRIVATE_KEY),
  };
}

function isPrivateKey(pem) {
  try {
    return Boolean(createPrivateKey(pem));
  } catch {
    return false;
  }
}

/** Only what a browser needs, and null when some of it is missing. */
function webConfig({ apiKey, projectId, messagingSenderId, appId }) {
  const known = { apiKey, projectId, messagingSenderId, appId };
  return Object.values(known).every((value) => typeof value === 'string' && value) ? known : null;
}

/** Reads and checks the environment once, at start-up, so a bad setting fails immediately. */
export function loadEnv(source = process.env) {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment: ${problems}`);
  }
  const env = result.data;
  const account = serviceAccount(env);
  return {
    isProduction: env.NODE_ENV === 'production',
    port: env.PORT,
    /** In production this server also serves the built client, unless another host does; in development Vite does. */
    siteDir: env.NODE_ENV === 'production' && env.SERVE_CLIENT === 'true' ? BUILT_CLIENT : undefined,
    appOrigin: new URL(env.APP_ORIGIN).origin,
    mongoUri: env.MONGODB_URI,
    trustProxy: env.TRUST_PROXY,
    keepAwakeUrl: env.KEEP_AWAKE === 'true' ? env.RENDER_EXTERNAL_URL : undefined,
    googleClientId: env.GOOGLE_CLIENT_ID,
    cloudinary: env.CLOUDINARY_CLOUD_NAME && {
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      apiSecret: env.CLOUDINARY_API_SECRET,
    },
    mail: env.BREVO_API_KEY && { apiKey: env.BREVO_API_KEY, from: env.MAIL_FROM },
    supportEmail: env.SUPPORT_EMAIL,
    firebase: account && {
      serviceAccount: account,
      web: env.FIREBASE_WEB_CONFIG && webConfig(env.FIREBASE_WEB_CONFIG),
      vapidKey: env.FIREBASE_VAPID_KEY,
    },
  };
}

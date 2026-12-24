import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const BUILT_CLIENT = fileURLToPath(new URL('../../../client/dist', import.meta.url));

/** An empty line in .env ("GOOGLE_CLIENT_ID=") means "not set". */
const optional = z.preprocess((value) => (value === '' ? undefined : value), z.string().optional());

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
  })
  .superRefine((env, ctx) => {
    const cloudinary = [env.CLOUDINARY_CLOUD_NAME, env.CLOUDINARY_API_KEY, env.CLOUDINARY_API_SECRET];
    if (cloudinary.some(Boolean) && !cloudinary.every(Boolean)) {
      ctx.addIssue({ code: 'custom', path: ['CLOUDINARY_*'], message: 'set all three values or none' });
    }
    if (Boolean(env.BREVO_API_KEY) !== Boolean(env.MAIL_FROM)) {
      ctx.addIssue({ code: 'custom', path: ['BREVO_API_KEY, MAIL_FROM'], message: 'set both or neither' });
    }
    if (env.NODE_ENV === 'production' && !env.APP_ORIGIN.startsWith('https://')) {
      ctx.addIssue({ code: 'custom', path: ['APP_ORIGIN'], message: 'must be https in production' });
    }
  });

/** Reads and checks the environment once, at start-up, so a bad setting fails immediately. */
export function loadEnv(source = process.env) {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment: ${problems}`);
  }
  const env = result.data;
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
  };
}

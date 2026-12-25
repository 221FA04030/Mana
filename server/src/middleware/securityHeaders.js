import helmet from 'helmet';

const GOOGLE = 'https://accounts.google.com/gsi/';

/** Where the Firebase library asks for, and keeps, a browser's address for push messages. */
const PUSH = ['https://fcmregistrations.googleapis.com', 'https://firebaseinstallations.googleapis.com'];

/** Only what the site really uses: its own files, Cloudinary photos and uploads, Google sign-in and push messages. */
export const securityHeaders = ({ isProduction }) =>
  helmet({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'", `${GOOGLE}client`],
        styleSrc: ["'self'", "'unsafe-inline'", `${GOOGLE}style`],
        fontSrc: ["'self'", 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
        connectSrc: ["'self'", 'https://api.cloudinary.com', GOOGLE, ...PUSH],
        frameSrc: [GOOGLE],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },
    // Google's sign-in window reports back to the page that opened it, and checks which site that is.
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });

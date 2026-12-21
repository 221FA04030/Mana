import helmet from 'helmet';

const GOOGLE = 'https://accounts.google.com/gsi/';

/** Only what the site really uses: its own files, Cloudinary photos and uploads, and Google sign-in. */
export const securityHeaders = ({ isProduction }) =>
  helmet({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'", `${GOOGLE}client`],
        styleSrc: ["'self'", "'unsafe-inline'", `${GOOGLE}style`],
        fontSrc: ["'self'", 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
        connectSrc: ["'self'", 'https://api.cloudinary.com', GOOGLE],
        frameSrc: [GOOGLE],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },
    // Google's sign-in window reports back to the page that opened it, and checks which site that is.
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });

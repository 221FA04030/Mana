import { OAuth2Client } from 'google-auth-library';
import { AppError } from '../../utils/AppError.js';

/** Returns a function that turns Google's signed token into a trusted identity, or undefined when not set up. */
export function createGoogleVerifier(clientId) {
  if (!clientId) return undefined;
  const client = new OAuth2Client(clientId);
  return async (credential) => {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId }).catch(() => null);
    const claims = ticket?.getPayload();
    if (!claims?.email || !claims.email_verified)
      throw AppError.signedOut('Google sign-in did not work. Please try again.');
    return { googleId: claims.sub, email: claims.email, name: claims.name };
  };
}

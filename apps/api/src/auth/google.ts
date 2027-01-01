import { OAuth2Client } from 'google-auth-library';
import { config } from '../config.js';

/** Who Google says someone is. */
export interface GoogleProfile {
  /** Google's id for the account: it stays the same if the email changes. */
  googleId: string;
  email: string;
  name: string;
}

/** Whether Google sign-in is set up in apps/api/.env. */
export const googleConfigured = () =>
  Boolean(config.google.clientId && config.google.clientSecret);

/**
 * Who a code from Google's sign-in popup belongs to, or null if Google
 * doesn't vouch for it. The code is swapped for an ID token with the client
 * secret, which only this server knows, and the token's signature and
 * audience are checked, so a code from another app doesn't work here.
 */
export async function profileFromCode(
  code: string,
): Promise<GoogleProfile | null> {
  const { clientId, clientSecret } = config.google;
  // 'postmessage' is the redirect URI Google uses for codes from a popup.
  const client = new OAuth2Client({
    clientId,
    clientSecret,
    redirectUri: 'postmessage',
  });
  try {
    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) return null;
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    // Only an address Google has verified may sign in to an account.
    if (!payload?.email || !payload.email_verified) return null;
    return {
      googleId: payload.sub,
      email: payload.email.toLowerCase(),
      name: payload.name ?? payload.email,
    };
  } catch (error) {
    // An expired, used or made-up code: Google refuses it.
    console.warn('Google sign-in refused:', (error as Error).message);
    return null;
  }
}

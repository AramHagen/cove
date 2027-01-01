import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../config.js';
import { googleConfigured, profileFromCode } from './google.js';

const google = vi.hoisted(() => ({
  options: undefined as unknown,
  getToken: vi.fn(),
  verifyIdToken: vi.fn(),
}));

vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    constructor(options: unknown) {
      google.options = options;
    }
    getToken = google.getToken;
    verifyIdToken = google.verifyIdToken;
  },
}));

const ticket = (payload: object | undefined) => ({
  getPayload: () => payload,
});

describe('Google sign-in', () => {
  const saved = { ...config.google };
  beforeEach(() => {
    config.google.clientId = 'client-id';
    config.google.clientSecret = 'client-secret';
    google.getToken.mockResolvedValue({ tokens: { id_token: 'id-token' } });
  });
  afterEach(() => {
    Object.assign(config.google, saved);
    vi.restoreAllMocks();
  });

  it('is set up once both the client id and secret are', () => {
    expect(googleConfigured()).toBe(true);
    config.google.clientSecret = '';
    expect(googleConfigured()).toBe(false);
  });

  it('swaps the code for a verified profile', async () => {
    google.verifyIdToken.mockResolvedValue(
      ticket({
        sub: 'google-sam',
        email: 'Sam@Example.com',
        email_verified: true,
        name: 'Sam Rivera',
      }),
    );

    expect(await profileFromCode('a-code')).toEqual({
      googleId: 'google-sam',
      email: 'sam@example.com',
      name: 'Sam Rivera',
    });
    expect(google.options).toEqual({
      clientId: 'client-id',
      clientSecret: 'client-secret',
      redirectUri: 'postmessage',
    });
    expect(google.getToken).toHaveBeenCalledWith('a-code');
    expect(google.verifyIdToken).toHaveBeenCalledWith({
      idToken: 'id-token',
      audience: 'client-id',
    });
  });

  it('names someone by their email when Google has no name', async () => {
    google.verifyIdToken.mockResolvedValue(
      ticket({ sub: 'g', email: 'sam@example.com', email_verified: true }),
    );

    expect((await profileFromCode('a-code'))?.name).toBe('sam@example.com');
  });

  it.each([
    ['an unverified email', { sub: 'g', email: 'a@b.co' }],
    ['no email', { sub: 'g', email_verified: true }],
    ['no payload', undefined],
  ])('refuses %s', async (_case, payload) => {
    google.verifyIdToken.mockResolvedValue(ticket(payload));

    expect(await profileFromCode('a-code')).toBeNull();
  });

  it('refuses when Google gives no ID token', async () => {
    google.getToken.mockResolvedValue({ tokens: {} });

    expect(await profileFromCode('a-code')).toBeNull();
  });

  it('refuses a code Google rejects', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    google.getToken.mockRejectedValue(new Error('invalid_grant'));

    expect(await profileFromCode('a-code')).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      'Google sign-in refused:',
      'invalid_grant',
    );
  });
});

import { DEMO_ACCOUNT } from '@cove/seed-data';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../app.js';
import { type GoogleProfile, profileFromCode } from '../auth/google.js';
import { UserModel } from '../models/user.js';

// Google itself is stood in for: these tests are about what the API does
// with the profile Google vouches for.
vi.mock('../auth/google.js', () => ({
  googleConfigured: () => true,
  profileFromCode: vi.fn(),
}));

const googleSays = (profile: GoogleProfile | null) =>
  vi.mocked(profileFromCode).mockResolvedValue(profile);

const signInWithGoogle = (
  client: ReturnType<typeof request.agent>,
  body: object = { code: 'a-code' },
) =>
  client
    .post('/api/auth/google')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send(body);

const sam: GoogleProfile = {
  googleId: 'google-sam',
  email: 'sam@example.com',
  name: 'Sam Rivera',
};

describe('signing in with Google', () => {
  let client: ReturnType<typeof request.agent>;
  beforeEach(() => {
    client = request.agent(app);
    vi.mocked(profileFromCode).mockReset();
  });

  it('creates an account the first time, and signs in to it after', async () => {
    googleSays(sam);

    const first = await signInWithGoogle(client);
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ name: 'Sam Rivera', email: sam.email });
    expect(profileFromCode).toHaveBeenCalledWith('a-code');
    expect((await client.get('/api/auth/session')).body).toEqual(first.body);

    const again = await signInWithGoogle(request.agent(app));
    expect(again.body.id).toBe(first.body.id);
    expect(await UserModel.countDocuments({ email: sam.email })).toBe(1);
  });

  it('links to the account that already has the email', async () => {
    googleSays({ ...sam, email: DEMO_ACCOUNT.email, name: 'Someone' });

    const response = await signInWithGoogle(client);

    expect(response.body).toMatchObject({
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
    });
    const demo = await UserModel.findOne({ email: DEMO_ACCOUNT.email }).lean();
    expect(demo?.googleId).toBe(sam.googleId);
    // Its password still works too.
    await request(app)
      .post('/api/auth/sign-in')
      .send({ email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password })
      .expect(200);
  });

  it('keeps a Google-only account from signing in with a password', async () => {
    googleSays(sam);
    await signInWithGoogle(client).expect(200);

    const response = await request(app)
      .post('/api/auth/sign-in')
      .send({ email: sam.email, password: 'anything-at-all' });

    expect(response.status).toBe(401);
  });

  it('refuses a code Google doesn’t vouch for', async () => {
    googleSays(null);

    const response = await signInWithGoogle(client);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Google couldn’t confirm who you are. Please try again.',
    });
    expect((await client.get('/api/auth/session')).status).toBe(401);
  });

  it.each([
    ['no code', {}],
    ['an empty code', { code: '' }],
    ['a code that isn’t text', { code: 42 }],
    ['a huge code', { code: 'x'.repeat(2049) }],
  ])('refuses %s', async (_case, body) => {
    const response = await signInWithGoogle(client, body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'A Google sign-in code is required',
    });
    expect(profileFromCode).not.toHaveBeenCalled();
  });

  it('refuses a request without the header Google’s popup flow uses', async () => {
    const response = await client
      .post('/api/auth/google')
      .send({ code: 'a-code' });

    expect(response.status).toBe(400);
    expect(profileFromCode).not.toHaveBeenCalled();
  });
});

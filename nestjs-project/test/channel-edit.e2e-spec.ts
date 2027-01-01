import request from 'supertest';
import { bearer, createE2eContext, type E2eContext } from './support/e2e-app';

describe('channel-edit', () => {
  let context: E2eContext;

  beforeAll(async () => {
    context = await createE2eContext();
  });

  afterAll(async () => {
    await context.close();
  });

  beforeEach(async () => {
    await context.reset();
  });

  const server = () => context.app.getHttpServer();
  const patch = (token: string, body: object) =>
    request(server())
      .patch('/channels/me')
      .set('Authorization', bearer(token))
      .send(body);

  it('reads-and-updates-channel', async () => {
    const { token } = await context.createUser('owner@example.com');

    const current = await request(server())
      .get('/channels/me')
      .set('Authorization', bearer(token))
      .expect(200);
    expect(current.body).toEqual({
      name: 'owner',
      nickname: 'owner',
      description: null,
    });

    const changes = {
      name: 'Meu canal',
      nickname: 'meu_canal',
      description: 'sobre',
    };
    const updated = await patch(token, changes).expect(200);
    expect(updated.body).toEqual(changes);
  });

  it('refuses-taken-nickname', async () => {
    await context.createUser('taken@example.com');
    const { token } = await context.createUser('owner@example.com');

    const response = await patch(token, { nickname: 'taken' }).expect(409);

    expect(response.body).toMatchObject({ error: 'NICKNAME_ALREADY_EXISTS' });
  });

  it('rejects-invalid-nickname', async () => {
    const { token } = await context.createUser('owner@example.com');

    for (const nickname of ['Ana', 'a b', 'me']) {
      const response = await patch(token, { nickname }).expect(400);
      expect(response.body).toMatchObject({ error: 'VALIDATION_ERROR' });
    }
  });

  it('reserves-me-on-registration', async () => {
    const { channel } = await context.createUser('me@example.com');

    expect(channel.nickname).not.toBe('me');
  });
});

import request from 'supertest';
import { CATEGORY_NAMES } from '../src/test/seed-categories';
import { createE2eContext, type E2eContext } from './support/e2e-app';

describe('categories', () => {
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

  it('lists-categories-without-token', async () => {
    const server = context.app.getHttpServer();

    const response = await request(server).get('/categories').expect(200);
    const categories = response.body as { id: string; name: string }[];
    expect(categories.map((category) => category.name)).toEqual(CATEGORY_NAMES);
    expect(Object.keys(categories[0])).toEqual(['id', 'name']);

    for (let call = 0; call < 11; call++) {
      await request(server).get('/categories').expect(200);
    }
  });
});

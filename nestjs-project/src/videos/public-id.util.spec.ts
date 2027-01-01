import {
  generatePublicId,
  insertWithPublicId,
  PUBLIC_ID_LENGTH,
} from './public-id.util';

describe('generatePublicId', () => {
  it('should return 11 URL-safe characters', () => {
    for (let i = 0; i < 100; i++) {
      expect(generatePublicId()).toMatch(/^[A-Za-z0-9_-]{11}$/);
    }
    expect(PUBLIC_ID_LENGTH).toBe(11);
  });

  it('should not repeat ids', () => {
    const ids = new Set(Array.from({ length: 1000 }, generatePublicId));
    expect(ids.size).toBe(1000);
  });
});

describe('insertWithPublicId', () => {
  it('should try another id after a collision', async () => {
    const insert = jest
      .fn<Promise<string | null>, [string]>()
      .mockResolvedValueOnce(null)
      .mockImplementation((id) => Promise.resolve(id));

    const result = await insertWithPublicId(insert);

    expect(insert).toHaveBeenCalledTimes(2);
    expect(result).toBe(insert.mock.calls[1][0]);
  });

  it('should give up after repeated collisions', async () => {
    const insert = jest.fn().mockResolvedValue(null);

    await expect(insertWithPublicId(insert)).rejects.toThrow(
      'Could not generate a unique public id',
    );
    expect(insert).toHaveBeenCalledTimes(5);
  });
});

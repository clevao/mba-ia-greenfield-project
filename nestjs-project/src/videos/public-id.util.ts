import { randomBytes } from 'crypto';

export const PUBLIC_ID_LENGTH = 11;
const MAX_ATTEMPTS = 5;

export function generatePublicId(): string {
  return randomBytes(9).toString('base64url').slice(0, PUBLIC_ID_LENGTH);
}

/**
 * Runs `insert` with fresh ids until one is free. `insert` must return `null`
 * on collision instead of throwing, so that the transaction stays usable.
 */
export async function insertWithPublicId<T>(
  insert: (publicId: string) => Promise<T | null>,
): Promise<T> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const inserted = await insert(generatePublicId());
    if (inserted !== null) return inserted;
  }
  throw new Error('Could not generate a unique public id');
}

import type { DataSource } from 'typeorm';

export const CATEGORY_NAMES = [
  'Música',
  'Jogos',
  'Educação',
  'Entretenimento',
  'Esportes',
  'Notícias',
  'Tecnologia',
  'Outros',
];

/**
 * Integration suites rebuild the schema with `synchronize`, which drops the
 * rows inserted by the migration; tests that need them put them back.
 */
export async function seedCategories(dataSource: DataSource): Promise<void> {
  for (const [index, name] of CATEGORY_NAMES.entries()) {
    await dataSource.query(
      `INSERT INTO "categories" ("name", "position") VALUES ($1, $2)
       ON CONFLICT ("name") DO NOTHING`,
      [name, index + 1],
    );
  }
}

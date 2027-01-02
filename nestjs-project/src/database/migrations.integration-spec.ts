import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Channel } from '../channels/entities/channel.entity';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { VerificationToken } from '../auth/entities/verification-token.entity';
import { CreateUsersAndChannels1775687773260 } from './migrations/1775687773260-CreateUsersAndChannels';
import { CreateAuthTokens1777579850478 } from './migrations/1777579850478-CreateAuthTokens';
import { CreateVideos1798816310266 } from './migrations/1798816310266-CreateVideos';
import { CreateCategoriesAndPublication1798841049835 } from './migrations/1798841049835-CreateCategoriesAndPublication';
import { AddViewCount1798899925051 } from './migrations/1798899925051-AddViewCount';
import { Category } from '../categories/entities/category.entity';
import { CATEGORY_NAMES } from '../test/seed-categories';
import { Video } from '../videos/entities/video.entity';
import { createTestDataSource } from '../test/create-test-data-source';

const MANAGED_TABLES = [
  'users',
  'channels',
  'refresh_tokens',
  'verification_tokens',
  'videos',
  'categories',
];

describe('Database migrations (integration)', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = createTestDataSource(
      [User, Channel, RefreshToken, VerificationToken, Video, Category],
      {
        synchronize: false,
        migrations: [
          CreateUsersAndChannels1775687773260,
          CreateAuthTokens1777579850478,
          CreateVideos1798816310266,
          CreateCategoriesAndPublication1798841049835,
          AddViewCount1798899925051,
        ],
      },
    );

    await dataSource.initialize();

    // One at a time: parallel CASCADE drops deadlock on the foreign keys.
    for (const table of [...MANAGED_TABLES, 'migrations']) {
      await dataSource.query(`DROP TABLE IF EXISTS "${table}" CASCADE`);
    }
    // Dropping tables keeps enum types, which would make the migration fail.
    await dataSource.query(
      `DROP TYPE IF EXISTS "public"."verification_tokens_type_enum"`,
    );
    await dataSource.query(`DROP TYPE IF EXISTS "public"."videos_status_enum"`);
    await dataSource.query(
      `DROP TYPE IF EXISTS "public"."videos_visibility_enum"`,
    );
  });

  afterAll(async () => {
    // The revert tests leave tables missing.
    // Re-apply so the shared DB is fully migrated when subsequent suites run.
    await dataSource.runMigrations();
    await dataSource.destroy();
  });

  it('should apply all migrations and create all the tables', async () => {
    const ranMigrations = await dataSource.runMigrations();

    expect(ranMigrations).toHaveLength(5);

    const result = await dataSource.query<{ table_name: string }[]>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = ANY($1::text[])
       ORDER BY table_name`,
      [MANAGED_TABLES],
    );
    const tableNames = result.map((r) => r.table_name);
    expect(tableNames).toEqual([
      'categories',
      'channels',
      'refresh_tokens',
      'users',
      'verification_tokens',
      'videos',
    ]);
  });

  it('should insert the eight categories in display order', async () => {
    const rows = await dataSource.query<{ name: string }[]>(
      'SELECT name FROM categories ORDER BY position',
    );

    expect(rows.map((row) => row.name)).toEqual(CATEGORY_NAMES);
  });

  it('should keep an existing video public, unpublished and without views', async () => {
    await dataSource.undoLastMigration();
    await dataSource.undoLastMigration();
    const [user] = await dataSource.query<{ id: string }[]>(
      `INSERT INTO users (email, password) VALUES ('old@example.com', 'x') RETURNING id`,
    );
    const [channel] = await dataSource.query<{ id: string }[]>(
      `INSERT INTO channels (name, nickname, user_id) VALUES ('old', 'old', $1) RETURNING id`,
      [user.id],
    );
    await dataSource.query(
      `INSERT INTO videos (public_id, channel_id, title, original_filename, content_type, size_bytes, original_key)
       VALUES ('oldvideo001', $1, 't', 't.mp4', 'video/mp4', 1, 'k')`,
      [channel.id],
    );

    await dataSource.runMigrations();

    const [video] = await dataSource.query<
      { visibility: string; published_at: Date | null; view_count: number }[]
    >('SELECT visibility, published_at, view_count FROM videos');
    expect(video).toEqual({
      visibility: 'public',
      published_at: null,
      view_count: 0,
    });
    await dataSource.query('DELETE FROM videos');
    await dataSource.query('DELETE FROM channels');
    await dataSource.query('DELETE FROM users');
  });

  it('should revert the view count migration', async () => {
    await dataSource.undoLastMigration();

    const result = await dataSource.query<{ column_name: string }[]>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'videos' AND column_name = 'view_count'`,
    );
    expect(result).toHaveLength(0);
  });

  it('should then revert the publication migration', async () => {
    await dataSource.undoLastMigration();

    const result = await dataSource.query<{ name: string }[]>(
      `SELECT table_name AS name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = 'categories'
       UNION ALL
       SELECT column_name FROM information_schema.columns
       WHERE table_name = 'videos' AND column_name IN ('published_at', 'visibility')`,
    );
    expect(result).toHaveLength(0);
  });

  it('should then revert the videos migration', async () => {
    await dataSource.undoLastMigration();

    const result = await dataSource.query<{ table_name: string }[]>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = 'videos'`,
    );
    expect(result).toHaveLength(0);
  });

  it('should then revert the token tables migration', async () => {
    await dataSource.undoLastMigration();

    const result = await dataSource.query<{ table_name: string }[]>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = ANY($1::text[])`,
      [['refresh_tokens', 'verification_tokens']],
    );
    expect(result).toHaveLength(0);
  });
});

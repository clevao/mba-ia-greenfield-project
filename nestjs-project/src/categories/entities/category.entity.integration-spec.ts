import { DataSource, Repository } from 'typeorm';
import { RefreshToken } from '../../auth/entities/refresh-token.entity';
import { VerificationToken } from '../../auth/entities/verification-token.entity';
import { Channel } from '../../channels/entities/channel.entity';
import {
  cleanAllTables,
  createTestDataSource,
} from '../../test/create-test-data-source';
import { CATEGORY_NAMES, seedCategories } from '../../test/seed-categories';
import { User } from '../../users/entities/user.entity';
import { Video } from '../../videos/entities/video.entity';
import { Category } from './category.entity';

describe('Category entity (integration)', () => {
  let dataSource: DataSource;
  let categories: Repository<Category>;

  beforeAll(async () => {
    dataSource = createTestDataSource([
      User,
      Channel,
      RefreshToken,
      VerificationToken,
      Video,
      Category,
    ]);
    await dataSource.initialize();
    categories = dataSource.getRepository(Category);
    await cleanAllTables(dataSource);
    await dataSource.query('DELETE FROM categories');
    await seedCategories(dataSource);
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  it('should keep the eight categories in display order', async () => {
    const found = await categories.find({ order: { position: 'ASC' } });

    expect(found.map((category) => category.name)).toEqual(CATEGORY_NAMES);
  });

  it('should reject two categories with the same name', async () => {
    await expect(
      categories.insert({ name: 'Jogos', position: 9 }),
    ).rejects.toThrow(/unique/i);
  });
});

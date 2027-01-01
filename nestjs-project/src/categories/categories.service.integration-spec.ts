import { DataSource } from 'typeorm';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { VerificationToken } from '../auth/entities/verification-token.entity';
import { Channel } from '../channels/entities/channel.entity';
import {
  cleanAllTables,
  createTestDataSource,
} from '../test/create-test-data-source';
import { CATEGORY_NAMES, seedCategories } from '../test/seed-categories';
import { User } from '../users/entities/user.entity';
import { Video } from '../videos/entities/video.entity';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';

describe('CategoriesService (integration)', () => {
  let dataSource: DataSource;
  let service: CategoriesService;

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
    service = new CategoriesService(dataSource.getRepository(Category));
    await cleanAllTables(dataSource);
    await dataSource.query('DELETE FROM categories');
    await seedCategories(dataSource);
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  it('should list id and name ordered by position', async () => {
    const result = await service.list();

    expect(result.map((category) => category.name)).toEqual(CATEGORY_NAMES);
    expect(Object.keys(result[0])).toEqual(['id', 'name']);
  });
});

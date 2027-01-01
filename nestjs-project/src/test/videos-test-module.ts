import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { VerificationToken } from '../auth/entities/verification-token.entity';
import { Category } from '../categories/entities/category.entity';
import { Channel } from '../channels/entities/channel.entity';
import storageConfig from '../config/storage.config';
import { User } from '../users/entities/user.entity';
import { Video } from '../videos/entities/video.entity';
import { VideosModule } from '../videos/videos.module';
import { createTestDataSource } from './create-test-data-source';

/** `VideosModule` wired to the real database, storage and queue. */
export async function createVideosTestModule(): Promise<TestingModule> {
  const module = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true, load: [storageConfig] }),
      BullModule.forRoot({
        connection: { host: 'redis', port: 6379 },
        prefix: process.env.QUEUE_PREFIX,
      }),
      TypeOrmModule.forRoot(
        createTestDataSource([
          User,
          Channel,
          RefreshToken,
          VerificationToken,
          Video,
          Category,
        ]).options,
      ),
      VideosModule,
    ],
  }).compile();
  return module.init();
}

export async function createOwner(dataSource: DataSource, name: string) {
  const user = await dataSource
    .getRepository(User)
    .save({ email: `${name}@example.com`, password: 'hashed' });
  const channel = await dataSource
    .getRepository(Channel)
    .save({ name, nickname: name, user_id: user.id });
  return { userId: user.id, channelId: channel.id };
}

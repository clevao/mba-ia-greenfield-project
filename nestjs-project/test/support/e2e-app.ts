import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { Channel } from '../../src/channels/entities/channel.entity';
import { DomainExceptionFilter } from '../../src/common/filters/domain-exception.filter';
import { ValidationExceptionFilter } from '../../src/common/filters/validation-exception.filter';
import { MailService } from '../../src/mail/mail.service';
import { StorageService } from '../../src/storage/storage.service';
import { cleanAllTables } from '../../src/test/create-test-data-source';
import { seedCategories } from '../../src/test/seed-categories';
import { User } from '../../src/users/entities/user.entity';

export interface E2eContext {
  app: INestApplication<App>;
  dataSource: DataSource;
  storage: StorageService;
  /** Wipes the data and the rate limit counters; call it in `beforeEach`. */
  reset: () => Promise<void>;
  close: () => Promise<void>;
  /** Registers, confirms and logs in, returning the token and the channel. */
  createUser: (email: string) => Promise<{ token: string; channel: Channel }>;
}

export const bearer = (token: string) => `Bearer ${token}`;

/** The application with the same global pipes and filters as `main.ts`. */
export async function createE2eContext(): Promise<E2eContext> {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app: INestApplication<App> = moduleFixture.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(
    new DomainExceptionFilter(),
    new ValidationExceptionFilter(),
  );
  await app.init();

  const dataSource = moduleFixture.get(DataSource);
  const throttlerStorage =
    moduleFixture.get<ThrottlerStorageService>(ThrottlerStorage);
  await seedCategories(dataSource);

  return {
    app,
    dataSource,
    storage: moduleFixture.get(StorageService, { strict: false }),
    reset: async () => {
      await cleanAllTables(dataSource);
      throttlerStorage.storage.clear();
    },
    close: async () => {
      await cleanAllTables(dataSource);
      await app.close();
    },
    createUser: async (email) => {
      const mailService = app.get(MailService, { strict: false });
      let confirmation = '';
      jest
        .spyOn(mailService, 'sendConfirmationEmail')
        .mockImplementationOnce((_email: string, _name: string, t: string) => {
          confirmation = t;
          return Promise.resolve();
        });
      const server = app.getHttpServer();
      const credentials = { email, password: 'password123' };
      await request(server).post('/auth/register').send(credentials);
      await request(server)
        .get('/auth/confirm-email')
        .query({ token: confirmation });
      const response = await request(server)
        .post('/auth/login')
        .send(credentials);
      const user = await dataSource
        .getRepository(User)
        .findOneByOrFail({ email });
      const channel = await dataSource
        .getRepository(Channel)
        .findOneByOrFail({ user_id: user.id });
      return {
        token: (response.body as { access_token: string }).access_token,
        channel,
      };
    },
  };
}

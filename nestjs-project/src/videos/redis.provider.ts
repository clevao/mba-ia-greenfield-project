import type { Provider } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Redis } from 'ioredis';
import queueConfig from '../config/queue.config';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

/** Same server as the queue; whoever injects it closes it on shutdown. */
export const redisProvider: Provider = {
  provide: REDIS_CLIENT,
  inject: [queueConfig.KEY],
  useFactory: ({ host, port }: ConfigType<typeof queueConfig>) =>
    new Redis({ host, port }),
};

import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  // Lets the running job finish before the container stops.
  app.enableShutdownHooks();
}
void bootstrap();

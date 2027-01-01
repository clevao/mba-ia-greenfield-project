import { Module } from '@nestjs/common';
import { CoreModule } from './core.module';
import { VideoProcessingModule } from './videos/processing/video-processing.module';

@Module({
  imports: [CoreModule, VideoProcessingModule],
})
export class WorkerModule {}

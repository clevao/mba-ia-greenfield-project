import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { CoreModule } from './core.module';
import { VideosModule } from './videos/videos.module';

@Module({
  imports: [CoreModule, AuthModule, VideosModule, CategoriesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

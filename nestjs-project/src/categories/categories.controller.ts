import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator';
import { CategoriesService } from './categories.service';
import { CategoryResponseDto } from './dto/category-response.dto';

@SkipThrottle()
@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List the video categories in display order' })
  @ApiResponse({
    status: 200,
    description: 'Categories',
    type: [CategoryResponseDto],
  })
  list(): Promise<CategoryResponseDto[]> {
    return this.categoriesService.list();
  }
}

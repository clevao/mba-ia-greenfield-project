import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CategoryResponseDto } from './dto/category-response.dto';
import { Category } from './entities/category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  exists(id: string): Promise<boolean> {
    return this.categories.existsBy({ id });
  }

  async list(): Promise<CategoryResponseDto[]> {
    const categories = await this.categories.find({
      order: { position: 'ASC' },
    });
    return categories.map(({ id, name }) => ({ id, name }));
  }
}

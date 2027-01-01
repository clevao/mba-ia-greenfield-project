import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Video } from '../../videos/entities/video.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  name: string;

  /** Display order. */
  @Column({ type: 'smallint' })
  position: number;

  @CreateDateColumn()
  created_at: Date;

  @OneToMany(() => Video, (video) => video.category)
  videos: Video[];
}

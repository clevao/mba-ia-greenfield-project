import {
  IsEnum,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { VideoVisibility } from '../entities/video.entity';

const isSent = (_: object, value: unknown) => value !== undefined;
const isSentAndNotNull = (_: object, value: unknown) =>
  value !== undefined && value !== null;

export class UpdateVideoDto {
  @ValidateIf(isSent)
  @IsString()
  @Matches(/\S/, { message: 'title must not be empty' })
  @MaxLength(255)
  title?: string;

  @ValidateIf(isSentAndNotNull)
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @ValidateIf(isSentAndNotNull)
  @IsUUID()
  category_id?: string | null;

  @ValidateIf(isSent)
  @IsEnum(VideoVisibility)
  visibility?: VideoVisibility;
}

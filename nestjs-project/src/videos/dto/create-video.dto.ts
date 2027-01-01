import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

// Format and maximum size are checked by the service: they have their own
// error codes (415 and 413) instead of a validation error.
export class CreateVideoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  filename: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  content_type: string;

  @IsInt()
  @Min(1)
  size_bytes: number;
}

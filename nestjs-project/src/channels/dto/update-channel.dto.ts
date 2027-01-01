import {
  IsString,
  Matches,
  MaxLength,
  NotEquals,
  ValidateIf,
} from 'class-validator';
import { NICKNAME_PATTERN, RESERVED_NICKNAME } from '../channels.constants';

const isSent = (_: object, value: unknown) => value !== undefined;
const isSentAndNotNull = (_: object, value: unknown) =>
  value !== undefined && value !== null;

export class UpdateChannelDto {
  @ValidateIf(isSent)
  @IsString()
  @Matches(/\S/, { message: 'name must not be empty' })
  @MaxLength(50)
  name?: string;

  @ValidateIf(isSent)
  @IsString()
  @Matches(NICKNAME_PATTERN)
  @NotEquals(RESERVED_NICKNAME)
  nickname?: string;

  @ValidateIf(isSentAndNotNull)
  @IsString()
  @MaxLength(1000)
  description?: string | null;
}

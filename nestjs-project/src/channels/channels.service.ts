import { Injectable } from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';
import {
  ChannelNotFoundException,
  NicknameAlreadyExistsException,
} from '../common/exceptions/domain.exception';
import { RESERVED_NICKNAME } from './channels.constants';
import { ChannelResponseDto } from './dto/channel-response.dto';
import { UpdateChannelDto } from './dto/update-channel.dto';
import { appendRandomSuffix, sanitizeNickname } from './nickname.util';
import { Channel } from './entities/channel.entity';

const PG_UNIQUE_VIOLATION = '23505';
const NICKNAME_COLUMN = 'nickname';
const MAX_RETRIES = 5;

function isPgUniqueViolationOnColumn(err: unknown, column: string): boolean {
  if (!(err instanceof QueryFailedError)) return false;
  const e = err as QueryFailedError & { code?: string; detail?: unknown };
  return (
    e.code === PG_UNIQUE_VIOLATION &&
    typeof e.detail === 'string' &&
    e.detail.includes(column)
  );
}

@Injectable()
export class ChannelsService {
  constructor(private readonly dataSource: DataSource) {}

  findByUserId(userId: string): Promise<Channel | null> {
    return this.dataSource
      .getRepository(Channel)
      .findOneBy({ user_id: userId });
  }

  async getOwn(userId: string): Promise<ChannelResponseDto> {
    return toResponse(await this.findOwned(userId));
  }

  async getByNickname(nickname: string): Promise<Channel> {
    const channel = await this.dataSource
      .getRepository(Channel)
      .findOneBy({ nickname });
    if (!channel) throw new ChannelNotFoundException();
    return channel;
  }

  async getPublic(nickname: string): Promise<ChannelResponseDto> {
    return toResponse(await this.getByNickname(nickname));
  }

  async update(
    userId: string,
    dto: UpdateChannelDto,
  ): Promise<ChannelResponseDto> {
    const channel = await this.findOwned(userId);
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(changes).length === 0) return toResponse(channel);

    try {
      await this.dataSource.getRepository(Channel).update(channel.id, changes);
    } catch (error) {
      if (isPgUniqueViolationOnColumn(error, NICKNAME_COLUMN)) {
        throw new NicknameAlreadyExistsException();
      }
      throw error;
    }
    return toResponse({ ...channel, ...changes });
  }

  private async findOwned(userId: string): Promise<Channel> {
    const channel = await this.findByUserId(userId);
    if (!channel) throw new ChannelNotFoundException();
    return channel;
  }

  async createChannel(userId: string, email: string): Promise<Channel> {
    const baseNickname = sanitizeNickname(email.split('@')[0]);

    return this.dataSource.transaction(async (manager) => {
      let nickname = baseNickname;

      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        const taken =
          nickname === RESERVED_NICKNAME ||
          (await manager.findOne(Channel, { where: { nickname } }));
        if (taken) {
          nickname = appendRandomSuffix(baseNickname);
          continue;
        }

        try {
          return await manager.save(
            manager.create(Channel, {
              name: baseNickname,
              nickname,
              user_id: userId,
            }),
          );
        } catch (err) {
          if (isPgUniqueViolationOnColumn(err, NICKNAME_COLUMN)) {
            // Concurrent insert between pre-check and save — retry with new suffix
            nickname = appendRandomSuffix(baseNickname);
          } else {
            throw err;
          }
        }
      }

      throw new Error(
        'Nickname conflict could not be resolved after max retries',
      );
    });
  }
}

function toResponse({
  name,
  nickname,
  description,
}: Channel): ChannelResponseDto {
  return { name, nickname, description };
}

import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { JwtPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { errorResponse } from '../common/openapi/error-response.decorator';
import { ChannelVideosService } from './channel-videos.service';
import { ChannelVideoPageDto } from './dto/channel-video-response.dto';
import { PublicVideoPageDto } from './dto/public-video-response.dto';

@SkipThrottle()
@ApiTags('channels')
@Controller('channels')
export class ChannelVideosController {
  constructor(private readonly channelVideosService: ChannelVideosService) {}

  @Get('me/videos')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'List the videos of my channel',
    description: 'Includes drafts and failed videos, newest first.',
  })
  @ApiResponse({ status: 200, description: 'Page', type: ChannelVideoPageDto })
  @errorResponse(400, 'Validation failed')
  @errorResponse(401, 'Missing or invalid token')
  listOwn(
    @CurrentUser() user: JwtPayload,
    @Query() query: PaginationQueryDto,
  ): Promise<ChannelVideoPageDto> {
    return this.channelVideosService.listOwn(user.sub, query);
  }

  @Public()
  @Get(':nickname/videos')
  @ApiOperation({
    summary: 'List the public videos of a channel',
    description: 'Published, public and ready, latest publication first.',
  })
  @ApiResponse({ status: 200, description: 'Page', type: PublicVideoPageDto })
  @errorResponse(400, 'Validation failed')
  @errorResponse(404, 'Channel not found')
  listPublic(
    @Param('nickname') nickname: string,
    @Query() query: PaginationQueryDto,
  ): Promise<PublicVideoPageDto> {
    return this.channelVideosService.listPublic(nickname, query);
  }
}

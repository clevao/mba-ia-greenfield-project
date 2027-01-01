import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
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
import { errorResponse } from '../common/openapi/error-response.decorator';
import { ChannelsService } from './channels.service';
import { ChannelResponseDto } from './dto/channel-response.dto';
import { UpdateChannelDto } from './dto/update-channel.dto';

@SkipThrottle()
@ApiTags('channels')
@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get my channel' })
  @ApiResponse({
    status: 200,
    description: 'Channel',
    type: ChannelResponseDto,
  })
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Channel not found')
  getOwn(@CurrentUser() user: JwtPayload): Promise<ChannelResponseDto> {
    return this.channelsService.getOwn(user.sub);
  }

  @Patch('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Edit my channel',
    description: 'Only the sent fields change.',
  })
  @ApiResponse({
    status: 200,
    description: 'Channel',
    type: ChannelResponseDto,
  })
  @errorResponse(400, 'Validation failed')
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Channel not found')
  @errorResponse(409, 'Nickname already in use')
  update(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateChannelDto,
  ): Promise<ChannelResponseDto> {
    return this.channelsService.update(user.sub, dto);
  }

  // Declared after the `me` routes, which would otherwise match it.
  @Public()
  @Get(':nickname')
  @ApiOperation({ summary: 'Get the public page of a channel' })
  @ApiResponse({
    status: 200,
    description: 'Channel',
    type: ChannelResponseDto,
  })
  @errorResponse(404, 'Channel not found')
  getPublic(@Param('nickname') nickname: string): Promise<ChannelResponseDto> {
    return this.channelsService.getPublic(nickname);
  }
}

import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator';
import { errorResponse } from '../common/openapi/error-response.decorator';
import { VideoUrlResponseDto } from './dto/video-response.dto';
import { SuggestedVideoListDto, WatchVideoDto } from './dto/watch-response.dto';
import { ViewCountService } from './view-count.service';
import { VIEWER_ID_HEADER, ViewerId } from './viewer-id.decorator';
import { WatchService } from './watch.service';

// Calls arrive through the Next.js server: every visitor shares its address.
@SkipThrottle()
@Public()
@ApiTags('watch')
@Controller('watch')
export class WatchController {
  constructor(
    private readonly watchService: WatchService,
    private readonly viewCountService: ViewCountService,
  ) {}

  @Get(':publicId')
  @ApiOperation({
    summary: 'Get a published video to watch',
    description:
      'Public or unlisted. The storage serves Range requests on playback_url. Does not count a view.',
  })
  @ApiResponse({ status: 200, description: 'Video', type: WatchVideoDto })
  @errorResponse(404, 'Video not found or not published')
  getVideo(@Param('publicId') publicId: string): Promise<WatchVideoDto> {
    return this.watchService.getVideo(publicId);
  }

  @Get(':publicId/download')
  @ApiOperation({ summary: 'Get a temporary URL to download the original' })
  @ApiResponse({
    status: 200,
    description: 'Download URL',
    type: VideoUrlResponseDto,
  })
  @errorResponse(404, 'Video not found or not published')
  download(@Param('publicId') publicId: string): Promise<VideoUrlResponseDto> {
    return this.watchService.getDownloadUrl(publicId);
  }

  @Post(':publicId/views')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Count a view',
    description:
      'Called when the playback starts. Repeats of the same viewer within 1 hour are ignored.',
  })
  @ApiHeader({
    name: VIEWER_ID_HEADER,
    required: true,
    description: '1 to 64 letters, digits or hyphens',
  })
  @ApiResponse({ status: 204, description: 'Counted or ignored' })
  @errorResponse(400, 'Missing or invalid viewer identifier')
  @errorResponse(404, 'Video not found or not published')
  addView(
    @Param('publicId') publicId: string,
    @ViewerId() viewerId: string,
  ): Promise<void> {
    return this.viewCountService.register(publicId, viewerId);
  }

  @Get(':publicId/suggestions')
  @ApiOperation({
    summary: 'List videos of the same category',
    description: 'Up to 12 public videos, newest first, without this one.',
  })
  @ApiResponse({
    status: 200,
    description: 'Suggestions',
    type: SuggestedVideoListDto,
  })
  @errorResponse(404, 'Video not found or not published')
  suggestions(
    @Param('publicId') publicId: string,
  ): Promise<SuggestedVideoListDto> {
    return this.watchService.getSuggestions(publicId);
  }
}

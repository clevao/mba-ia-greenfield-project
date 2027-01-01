import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { JwtPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApiErrorEnvelope } from '../common/openapi/api-error-envelope.dto';
import { CompleteUploadDto } from './dto/complete-upload.dto';
import { CreateVideoDto } from './dto/create-video.dto';
import { PartUrlsDto } from './dto/part-urls.dto';
import {
  CompleteUploadResponseDto,
  CreateVideoResponseDto,
  PartUrlsResponseDto,
  StoredPartsResponseDto,
} from './dto/upload-response.dto';
import {
  VideoResponseDto,
  VideoUrlResponseDto,
} from './dto/video-response.dto';
import { VideoDeliveryService } from './video-delivery.service';
import { VideoUploadService } from './video-upload.service';

const errorResponse = (status: number, description: string) =>
  ApiResponse({
    status,
    description,
    schema: { $ref: getSchemaPath(ApiErrorEnvelope) },
  });

// The global limit (10 requests per minute) would break multipart uploads.
@SkipThrottle()
@ApiTags('videos')
@ApiBearerAuth('access-token')
@Controller('videos')
export class VideosController {
  constructor(
    private readonly uploadService: VideoUploadService,
    private readonly deliveryService: VideoDeliveryService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Start a video upload',
    description:
      'Creates a draft video and returns presigned URLs to send the file in parts.',
  })
  @ApiResponse({
    status: 201,
    description: 'Draft created',
    type: CreateVideoResponseDto,
  })
  @errorResponse(400, 'Validation failed')
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(413, 'File larger than 10 GiB')
  @errorResponse(415, 'Unsupported video format')
  create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateVideoDto,
  ): Promise<CreateVideoResponseDto> {
    return this.uploadService.create(user.sub, dto);
  }

  @Get(':publicId/upload/parts')
  @ApiOperation({ summary: 'List the parts already stored' })
  @ApiResponse({
    status: 200,
    description: 'Stored parts',
    type: StoredPartsResponseDto,
  })
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Video not found')
  @errorResponse(409, 'No upload in progress')
  listParts(
    @CurrentUser() user: JwtPayload,
    @Param('publicId') publicId: string,
  ): Promise<StoredPartsResponseDto> {
    return this.uploadService.listParts(user.sub, publicId);
  }

  @Post(':publicId/upload/part-urls')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renew the presigned URLs of some parts' })
  @ApiResponse({
    status: 200,
    description: 'New URLs',
    type: PartUrlsResponseDto,
  })
  @errorResponse(400, 'Validation failed')
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Video not found')
  @errorResponse(409, 'No upload in progress')
  createPartUrls(
    @CurrentUser() user: JwtPayload,
    @Param('publicId') publicId: string,
    @Body() dto: PartUrlsDto,
  ): Promise<PartUrlsResponseDto> {
    return this.uploadService.createPartUrls(
      user.sub,
      publicId,
      dto.part_numbers,
    );
  }

  @Post(':publicId/upload/complete')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Finish the upload and queue the processing' })
  @ApiResponse({
    status: 202,
    description: 'Processing queued',
    type: CompleteUploadResponseDto,
  })
  @errorResponse(400, 'Validation failed')
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Video not found')
  @errorResponse(409, 'No upload in progress, or parts do not match')
  complete(
    @CurrentUser() user: JwtPayload,
    @Param('publicId') publicId: string,
    @Body() dto: CompleteUploadDto,
  ): Promise<CompleteUploadResponseDto> {
    return this.uploadService.complete(user.sub, publicId, dto);
  }

  @Delete(':publicId/upload')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Abort the upload and remove the draft' })
  @ApiResponse({ status: 204, description: 'Upload aborted' })
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Video not found')
  @errorResponse(409, 'No upload in progress')
  abort(
    @CurrentUser() user: JwtPayload,
    @Param('publicId') publicId: string,
  ): Promise<void> {
    return this.uploadService.abort(user.sub, publicId);
  }

  @Get(':publicId')
  @ApiOperation({ summary: 'Get the status and metadata of a video' })
  @ApiResponse({ status: 200, description: 'Video', type: VideoResponseDto })
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Video not found')
  getVideo(
    @CurrentUser() user: JwtPayload,
    @Param('publicId') publicId: string,
  ): Promise<VideoResponseDto> {
    return this.deliveryService.getVideo(user.sub, publicId);
  }

  @Get(':publicId/stream')
  @ApiOperation({
    summary: 'Get a temporary URL to play the video',
    description: 'The storage serves Range requests on this URL.',
  })
  @ApiResponse({
    status: 200,
    description: 'Playback URL',
    type: VideoUrlResponseDto,
  })
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Video not found')
  @errorResponse(409, 'Video is not ready')
  stream(
    @CurrentUser() user: JwtPayload,
    @Param('publicId') publicId: string,
  ): Promise<VideoUrlResponseDto> {
    return this.deliveryService.getStreamUrl(user.sub, publicId);
  }

  @Get(':publicId/download')
  @ApiOperation({ summary: 'Get a temporary URL to download the original' })
  @ApiResponse({
    status: 200,
    description: 'Download URL',
    type: VideoUrlResponseDto,
  })
  @errorResponse(401, 'Missing or invalid token')
  @errorResponse(404, 'Video not found')
  @errorResponse(409, 'Video is not ready')
  download(
    @CurrentUser() user: JwtPayload,
    @Param('publicId') publicId: string,
  ): Promise<VideoUrlResponseDto> {
    return this.deliveryService.getDownloadUrl(user.sub, publicId);
  }
}

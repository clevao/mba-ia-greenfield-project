import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
  PipeTransform,
} from '@nestjs/common';
import type { Request } from 'express';

export const VIEWER_ID_HEADER = 'X-Viewer-Id';

const VIEWER_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

class ParseViewerIdPipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    if (typeof value !== 'string' || !VIEWER_ID_PATTERN.test(value)) {
      throw new BadRequestException(
        `${VIEWER_ID_HEADER} must have 1 to 64 letters, digits or hyphens`,
      );
    }
    return value;
  }
}

const ViewerIdHeader = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Request>().headers[
      VIEWER_ID_HEADER.toLowerCase()
    ],
);

/** The visitor identifier sent by the client, already validated. */
export const ViewerId = () => ViewerIdHeader(new ParseViewerIdPipe());

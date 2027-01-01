import { ApiResponse, getSchemaPath } from '@nestjs/swagger';
import { ApiErrorEnvelope } from './api-error-envelope.dto';

/** Documents an error status with the shared error envelope. */
export const errorResponse = (status: number, description: string) =>
  ApiResponse({
    status,
    description,
    schema: { $ref: getSchemaPath(ApiErrorEnvelope) },
  });

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ThumbnailTooLargeException } from '../common/exceptions/domain.exception';
import { DomainExceptionFilter } from '../common/filters/domain-exception.filter';

/** Multer's size limit is reported with the error format of the project. */
@Catch(PayloadTooLargeException)
export class ThumbnailTooLargeFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost): void {
    new DomainExceptionFilter().catch(new ThumbnailTooLargeException(), host);
  }
}

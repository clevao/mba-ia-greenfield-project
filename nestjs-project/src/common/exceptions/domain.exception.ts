export abstract class DomainException extends Error {
  constructor(
    public readonly errorCode: string,
    public readonly httpStatus: number,
    message: string,
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class EmailAlreadyExistsException extends DomainException {
  constructor() {
    super('EMAIL_ALREADY_EXISTS', 409, 'Email is already registered');
  }
}

export class InvalidCredentialsException extends DomainException {
  constructor() {
    super('INVALID_CREDENTIALS', 401, 'Invalid email or password');
  }
}

export class EmailNotConfirmedException extends DomainException {
  constructor() {
    super('EMAIL_NOT_CONFIRMED', 403, 'Email address has not been confirmed');
  }
}

export class InvalidTokenException extends DomainException {
  constructor() {
    super('INVALID_TOKEN', 401, 'Token is invalid');
  }
}

export class TokenExpiredException extends DomainException {
  constructor() {
    super('TOKEN_EXPIRED', 401, 'Token has expired');
  }
}

export class TokenReuseDetectedException extends DomainException {
  constructor() {
    super(
      'TOKEN_REUSE_DETECTED',
      401,
      'Token reuse detected — all sessions revoked',
    );
  }
}

export class VideoNotFoundException extends DomainException {
  constructor() {
    super('VIDEO_NOT_FOUND', 404, 'Video not found');
  }
}

export class UnsupportedVideoFormatException extends DomainException {
  constructor() {
    super(
      'UNSUPPORTED_VIDEO_FORMAT',
      415,
      'Only MP4, MOV, MKV and WebM videos are accepted',
    );
  }
}

export class VideoTooLargeException extends DomainException {
  constructor() {
    super('VIDEO_TOO_LARGE', 413, 'Video is larger than 10 GiB');
  }
}

export class VideoNotReadyException extends DomainException {
  constructor() {
    super('VIDEO_NOT_READY', 409, 'Video is not ready yet');
  }
}

export class InvalidUploadStateException extends DomainException {
  constructor() {
    super('INVALID_UPLOAD_STATE', 409, 'Video has no upload in progress');
  }
}

export class UploadIncompleteException extends DomainException {
  constructor() {
    super('UPLOAD_INCOMPLETE', 409, 'Uploaded parts do not match the file');
  }
}

export class InvalidPartNumberException extends DomainException {
  constructor() {
    super('VALIDATION_ERROR', 400, 'Part number is out of range');
  }
}

export class CategoryNotFoundException extends DomainException {
  constructor() {
    super('CATEGORY_NOT_FOUND', 400, 'Category does not exist');
  }
}

export class VideoNotPublishableException extends DomainException {
  constructor() {
    super(
      'VIDEO_NOT_PUBLISHABLE',
      409,
      'A published video needs finished processing, a title and a category',
    );
  }
}

export class ThumbnailTooLargeException extends DomainException {
  constructor() {
    super('THUMBNAIL_TOO_LARGE', 413, 'Thumbnail is larger than 2 MB');
  }
}

export class ChannelNotFoundException extends DomainException {
  constructor() {
    super('CHANNEL_NOT_FOUND', 404, 'Channel not found');
  }
}

export class NicknameAlreadyExistsException extends DomainException {
  constructor() {
    super('NICKNAME_ALREADY_EXISTS', 409, 'Nickname is already in use');
  }
}

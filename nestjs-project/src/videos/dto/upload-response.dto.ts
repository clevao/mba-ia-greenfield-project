export class PartUrlDto {
  part_number: number;
  url: string;
}

export class StoredPartDto {
  part_number: number;
  etag: string;
  size_bytes: number;
}

export class CreateVideoResponseDto {
  public_id: string;
  status: string;
  part_size: number;
  part_count: number;
  parts: PartUrlDto[];
  expires_at: string;
}

export class StoredPartsResponseDto {
  parts: StoredPartDto[];
}

export class PartUrlsResponseDto {
  parts: PartUrlDto[];
  expires_at: string;
}

export class CompleteUploadResponseDto {
  public_id: string;
  status: string;
}

---
libs:
  "@nestjs/platform-express":
    version: "^11.0.1"
    context7_id: "/nestjs/docs.nestjs.com"
    fetched_at: "2027-01-01T18:41:24-03:00"
sources_mtime:
  docs/decisions/technical-decisions-phase-04-video-channel-management.md: "2027-01-01T18:41:23-03:00"
---

### @nestjs/platform-express

Used for the custom thumbnail upload (TD-03). Installed: 11.1.16, with multer 2.1.1.

- `@UseInterceptors(FileInterceptor('file'))` from `@nestjs/platform-express`, and `@UploadedFile()` from `@nestjs/common`.
- Validate with `new ParseFilePipe({ validators: [new MaxFileSizeValidator({ maxSize }), new FileTypeValidator({ fileType })] })`.
- `MaxFileSizeValidator` takes bytes. `FileTypeValidator` accepts a string or regular expression and, by default, reads the type from the file's magic number.
- Multer only handles `multipart/form-data`.
- `@types/multer` is not installed; the `Express.Multer.File` type needs it as a dev dependency.

Source: https://github.com/nestjs/docs.nestjs.com/blob/master/content/http/file-upload.md

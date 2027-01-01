import { VideoFileIcon } from "@/components/icons/video-file-icon"
import { Progress } from "@/components/ui/progress"

type UploadInfoRowProps = {
  fileName: string
  /** 0–100 */
  percent: number
  progressText: string
  statusLabel: string
}

function UploadInfoRow({
  fileName,
  percent,
  progressText,
  statusLabel,
}: UploadInfoRowProps) {
  return (
    <div
      data-slot="upload-info-row"
      className="flex flex-col gap-2 border-b border-border pb-4"
    >
      <div className="flex items-center gap-2">
        <VideoFileIcon className="size-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body-md">{fileName}</p>
          <p className="text-caption text-muted-foreground">{progressText}</p>
        </div>
        <p aria-live="polite" className="text-caption text-link">
          {statusLabel}
        </p>
      </div>
      <Progress value={percent} aria-label={`Upload of ${fileName}`} />
    </div>
  )
}

export { UploadInfoRow }

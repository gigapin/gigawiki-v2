import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'

import { IMAGE_TYPES, useUploadImage, type LibraryImage } from '@/api/images'
import { apiErrorMessage } from '@/lib/api-error'

function errorText(error: unknown) {
  return error instanceof Error && !('isAxiosError' in error)
    ? error.message
    : apiErrorMessage(error)
}

export function ImageUploader({
  multiple = true,
  onUploaded,
}: {
  multiple?: boolean
  onUploaded?: (image: LibraryImage) => void
}) {
  const upload = useUploadImage('INLINE')
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [errors, setErrors] = useState<string[]>([])

  async function uploadAll(files: File[]) {
    if (progress || !files.length) return
    const queue = multiple ? files : files.slice(0, 1)
    setErrors([])
    setProgress({ done: 0, total: queue.length })
    const failed: string[] = []
    // Sequential uploads keep the per-user rate limit and server memory predictable.
    for (const [index, file] of queue.entries()) {
      try {
        // Await outside the optional call: `onUploaded?.(...)` skips evaluating its argument.
        const image = await upload.mutateAsync(file)
        onUploaded?.(image)
      } catch (error) {
        failed.push(`${file.name}: ${errorText(error)}`)
      }
      setProgress({ done: index + 1, total: queue.length })
    }
    setErrors(failed)
    setProgress(null)
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={Boolean(progress)}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void uploadAll(Array.from(event.dataTransfer.files))
        }}
        className={`flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-sm text-muted-foreground transition-colors hover:bg-muted/50 disabled:cursor-wait ${dragging ? 'border-primary bg-muted/50' : ''}`}
      >
        <Upload className="size-6" aria-hidden="true" />
        {progress ? (
          <span role="status">
            Uploading {Math.min(progress.done + 1, progress.total)} of {progress.total}…
          </span>
        ) : (
          <span>
            Drop {multiple ? 'images' : 'an image'} here or <u>browse</u> · JPEG, PNG, WebP, GIF up
            to 10 MB
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        multiple={multiple}
        accept={IMAGE_TYPES.join(',')}
        aria-label="Choose images to upload"
        className="sr-only"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ''
          void uploadAll(files)
        }}
      />
      {errors.map((error) => (
        <p key={error} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ))}
    </div>
  )
}

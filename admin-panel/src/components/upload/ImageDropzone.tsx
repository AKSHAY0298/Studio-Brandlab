import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Image } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ImageDropzoneProps {
  onFile: (file: File) => void
  onClear?: () => void
  progress?: { image: number; thumbnail: number }
  uploading?: boolean
  error?: string | null
  existingUrl?: string
  label?: string
}

export function ImageDropzone({
  onFile,
  onClear,
  progress,
  uploading,
  error,
  existingUrl,
  label = 'Drag & drop or click to upload',
}: ImageDropzoneProps) {
  const [preview, setPreview] = useState<string | null>(null)

  const onDrop = useCallback(
    (accepted: File[]) => {
      const file = accepted[0]
      if (!file) return
      const url = URL.createObjectURL(file)
      setPreview(url)
      onFile(file)
    },
    [onFile],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/jpeg': [], 'image/png': [] },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
  })

  const clear = () => {
    if (preview) URL.revokeObjectURL(preview)
    setPreview(null)
    onClear?.()
  }

  const displayUrl = preview ?? existingUrl

  return (
    <div className="space-y-2">
      <div
        {...getRootProps()}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-colors cursor-pointer min-h-[180px]',
          isDragActive
            ? 'border-primary bg-primary/10'
            : 'border-surfaceDark2 bg-surfaceDark2/30 hover:border-primary/50 hover:bg-surfaceDark2/50',
          error && 'border-danger',
        )}
      >
        <input {...getInputProps()} />

        {displayUrl ? (
          <div className="relative w-full h-48 rounded-xl overflow-hidden">
            <img src={displayUrl} alt="preview" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
              <p className="text-white text-sm font-medium">Click to replace</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <div className="h-12 w-12 rounded-2xl bg-surfaceDark2 flex items-center justify-center">
              {isDragActive ? (
                <Image className="h-6 w-6 text-primary" />
              ) : (
                <Upload className="h-6 w-6 text-textSecondary" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-textPrimary">{label}</p>
              <p className="text-xs text-textSecondary mt-1">JPEG or PNG, max 10 MB</p>
            </div>
          </div>
        )}
      </div>

      {error && <p className="text-xs text-danger">{error}</p>}

      {displayUrl && !uploading && (
        <Button type="button" variant="ghost" size="sm" onClick={clear} className="text-danger">
          <X className="h-3 w-3 mr-1" /> Remove image
        </Button>
      )}

      {uploading && progress && (
        <div className="space-y-2 rounded-xl bg-surfaceDark2 p-3">
          <div className="flex items-center justify-between text-xs text-textSecondary">
            <span>Original</span>
            <span>{progress.image}%</span>
          </div>
          <Progress value={progress.image} />
          <div className="flex items-center justify-between text-xs text-textSecondary mt-1">
            <span>Thumbnail</span>
            <span>{progress.thumbnail}%</span>
          </div>
          <Progress value={progress.thumbnail} />
        </div>
      )}
    </div>
  )
}

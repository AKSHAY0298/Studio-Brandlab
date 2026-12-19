import { useState, useCallback } from 'react'
import { toast } from 'sonner'
import { generateThumbnail } from '@/utils/image'

export interface UploadResult {
  imageUrl: string
  thumbnailUrl: string
}

export interface UploadProgress {
  image: number
  thumbnail: number
}

// Prompt images go to ImgBB (free, no Firebase Storage billing needed) to get a public URL.
// Requires VITE_IMGBB_KEY in admin-panel/.env.local — get one free at https://api.imgbb.com/
const IMGBB_KEY = import.meta.env.VITE_IMGBB_KEY as string | undefined

function fileToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string).split(',')[1])
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(blob)
  })
}

async function uploadToImgbb(blob: Blob, onProgress: (pct: number) => void): Promise<string> {
  const base64 = await fileToBase64(blob)
  const form = new FormData()
  form.append('image', base64)

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.imgbb.com/1/upload?key=${IMGBB_KEY}`)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const json = JSON.parse(xhr.responseText) as { data: { url: string } }
          onProgress(100)
          resolve(json.data.url)
        } catch {
          reject(new Error('ImgBB returned an unexpected response'))
        }
      } else {
        reject(new Error(`ImgBB upload failed (${xhr.status})`))
      }
    }
    xhr.onerror = () => reject(new Error('ImgBB upload failed: network error'))
    xhr.send(form)
  })
}

export function useImageUpload() {
  const [progress, setProgress] = useState<UploadProgress>({ image: 0, thumbnail: 0 })
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = useCallback(async (file: File): Promise<UploadResult> => {
    if (!IMGBB_KEY) {
      const msg = 'VITE_IMGBB_KEY is not set in admin-panel/.env.local (get a free key at api.imgbb.com).'
      setError(msg)
      toast.error(msg)
      throw new Error(msg)
    }

    setUploading(true)
    setError(null)
    setProgress({ image: 0, thumbnail: 0 })

    try {
      const thumbBlob = await generateThumbnail(file)

      const [imageUrl, thumbnailUrl] = await Promise.all([
        uploadToImgbb(file, (pct) => setProgress((p) => ({ ...p, image: pct }))),
        uploadToImgbb(thumbBlob, (pct) => setProgress((p) => ({ ...p, thumbnail: pct }))),
      ])

      setUploading(false)
      return { imageUrl, thumbnailUrl }
    } catch (err) {
      const msg = (err as Error).message
      setError(msg)
      setUploading(false)
      toast.error(`Upload failed: ${msg}`)
      throw new Error(msg)
    }
  }, [])

  const reset = useCallback(() => {
    setProgress({ image: 0, thumbnail: 0 })
    setUploading(false)
    setError(null)
  }, [])

  return { upload, progress, uploading, error, reset }
}

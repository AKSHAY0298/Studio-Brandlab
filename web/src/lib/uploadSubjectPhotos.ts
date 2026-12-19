import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { storage, auth } from './firebase'

export async function uploadSubjectPhotos(
  files: File[],
  onProgress?: (completed: number, total: number) => void,
): Promise<string[]> {
  // Dev mock: upload to ImgBB (free, no Firebase needed) to get a public URL for KIE.
  // Requires VITE_IMGBB_KEY in web/.env.local — get one free at https://api.imgbb.com/
  if (import.meta.env.VITE_MOCK_UPLOAD === 'true') {
    const imgbbKey = import.meta.env.VITE_IMGBB_KEY as string | undefined
    if (!imgbbKey) throw new Error('Set VITE_IMGBB_KEY in web/.env.local (get a free key at api.imgbb.com).')
    const urls: string[] = []
    for (let i = 0; i < files.length; i++) {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve((reader.result as string).split(',')[1])
        reader.onerror = reject
        reader.readAsDataURL(files[i])
      })
      const form = new FormData()
      form.append('image', base64)
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${imgbbKey}`, {
        method: 'POST',
        body: form,
      })
      if (!res.ok) throw new Error(`ImgBB upload failed: ${res.status}`)
      const json = await res.json() as { data: { url: string } }
      urls.push(json.data.url)
      onProgress?.(i + 1, files.length)
    }
    return urls
  }

  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('You must be signed in to upload photos.')

  const sessionId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  const urls: string[] = []

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const ext = file.type === 'image/png' ? 'png' : 'jpg'
    const storageRef = ref(storage, `subjects/${uid}/${sessionId}/${i}.${ext}`)
    await uploadBytes(storageRef, file)
    const url = await getDownloadURL(storageRef)
    urls.push(url)
    onProgress?.(i + 1, files.length)
  }

  return urls
}

import { httpsCallable } from 'firebase/functions'
import { functions } from './firebase'

export interface GenerateHeadshotInput {
  modelId: string
  imageUrls: string[]
  promptText?: string
  aspectRatio?: string
  quality?: string
  outputFormat?: 'jpg' | 'png'
  // Required only in dev-direct mode (ignored by Cloud Function)
  createTaskUrl?: string
  pollUrl?: string
  modelKey?: string
  imageInputField?: string
}

export interface GenerateHeadshotOutput {
  imageUrls: string[]
  taskId: string
}

// ── direct mode (dev only — VITE_KIE_API_KEY in .env.local) ─────────────────

const DEV_KEY = import.meta.env.VITE_KIE_API_KEY as string | undefined

function kieUrl(url: string): string {
  // Rewrite https://api.kie.ai/... → /kie-proxy/... so the Vite proxy handles CORS.
  return url.replace(/^https?:\/\/api\.kie\.ai/, '/kie-proxy')
}

function extractImageUrls(resultJson: unknown): string[] {
  let parsed: Record<string, unknown> = {}
  if (typeof resultJson === 'string' && resultJson.length > 0) {
    try { parsed = JSON.parse(resultJson) } catch { return [] }
  } else if (resultJson && typeof resultJson === 'object') {
    parsed = resultJson as Record<string, unknown>
  }
  const ru = parsed['resultUrls']
  if (Array.isArray(ru)) return ru.filter((u): u is string => typeof u === 'string')
  for (const k of ['imageUrl', 'result_url', 'output_url', 'url']) {
    const v = parsed[k]
    if (typeof v === 'string' && v.length > 0) return [v]
  }
  return []
}

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

async function generateDirect(input: GenerateHeadshotInput): Promise<GenerateHeadshotOutput> {
  const { createTaskUrl, pollUrl, modelKey, imageUrls, promptText, aspectRatio, quality, outputFormat, imageInputField } = input
  if (!createTaskUrl || !pollUrl || !modelKey) {
    throw new Error('createTaskUrl, pollUrl and modelKey are required in dev mode.')
  }
  if (!DEV_KEY) throw new Error('VITE_KIE_API_KEY is not set in web/.env.local.')
  if (!promptText) throw new Error('A prompt is required. Select a template before generating.')

  const apiInput: Record<string, unknown> = {}
  apiInput['prompt'] = promptText
  if (imageUrls.length > 0) {
    if (imageInputField) {
      // Always send as array — named array fields (image_input, reference_image_urls etc.) expect arrays
      apiInput[imageInputField] = imageUrls
    } else {
      // Send all common field names as fallback
      apiInput['input_urls'] = imageUrls
      apiInput['image_url'] = imageUrls[0]
      apiInput['reference_image_urls'] = imageUrls
    }
  }
  if (aspectRatio) apiInput['aspect_ratio'] = aspectRatio
  if (quality) { apiInput['quality'] = quality; apiInput['resolution'] = quality }
  if (outputFormat) apiInput['output_format'] = outputFormat

  // Create task
  const createRes = await fetch(kieUrl(createTaskUrl), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${DEV_KEY}` },
    body: JSON.stringify({ model: modelKey, input: apiInput }),
  })
  if (!createRes.ok) {
    const body = await createRes.text().catch(() => '')
    throw new Error(`Create task failed (${createRes.status}). ${body}`.trim())
  }
  const createJson = await createRes.json() as Record<string, unknown>
  const taskId = (createJson['data'] as Record<string, unknown>)?.['taskId']
  if (!taskId) throw new Error(String(createJson['msg'] ?? 'No taskId returned from KIE API.'))

  // Poll every 3 s for up to 4 min
  for (let i = 0; i < 80; i++) {
    await sleep(3000)
    const pollRes = await fetch(
      `${kieUrl(pollUrl)}?taskId=${encodeURIComponent(String(taskId))}`,
      { headers: { Authorization: `Bearer ${DEV_KEY}` } },
    )
    if (!pollRes.ok) continue
    const pollJson = await pollRes.json() as Record<string, unknown>
    const data = (pollJson['data'] ?? {}) as Record<string, unknown>
    if (data['state'] === 'success') {
      const urls = extractImageUrls(data['resultJson'])
      if (!urls.length) throw new Error('Generation succeeded but no image URLs were returned.')
      return { imageUrls: urls, taskId: String(taskId) }
    }
    if (data['state'] === 'fail') throw new Error(String(data['failMsg'] ?? 'Generation failed.'))
  }
  throw new Error('Timed out waiting for image generation.')
}

// ── Cloud Function mode (production) ─────────────────────────────────────────

const _fn = httpsCallable<GenerateHeadshotInput, GenerateHeadshotOutput>(
  functions,
  'generateHeadshot',
)

// ── public API ────────────────────────────────────────────────────────────────

export async function generateHeadshot(
  input: GenerateHeadshotInput,
): Promise<GenerateHeadshotOutput> {
  // If dev key present → call KIE directly via Vite proxy (no Firebase Functions needed).
  if (DEV_KEY) return generateDirect(input)
  // Otherwise → Cloud Function (production path).
  const result = await _fn(input)
  return result.data
}

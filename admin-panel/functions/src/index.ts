import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { defineSecret } from 'firebase-functions/params'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

initializeApp()
const db = getFirestore()

const TEXT_MODEL_API_KEY = defineSecret('TEXT_MODEL_API_KEY')
const KIE_API_KEY = defineSecret('KIE_API_KEY')

type ChatRole = 'user' | 'assistant'
interface ChatMsg {
  role: ChatRole
  content: string
}

interface GenerateHeadshotInput {
  modelId: string
  imageUrls: string[]
  promptText?: string
  aspectRatio?: string
  quality?: string
  outputFormat?: 'jpg' | 'png'
}

interface GenerateHeadshotOutput {
  imageUrls: string[]
  taskId: string
}

const CHAT_POLL_INTERVAL_MS = 1500
const CHAT_POLL_MAX = 40
const IMG_POLL_INTERVAL_MS = 3000
const IMG_POLL_MAX = 80 // 4 min max

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Extract plain-text reply from a kie.ai resultJson value (text models).
function extractText(resultJson: unknown): string | null {
  let parsed: Record<string, unknown> = {}
  if (typeof resultJson === 'string' && resultJson.length > 0) {
    try {
      parsed = JSON.parse(resultJson)
    } catch {
      return resultJson
    }
  } else if (resultJson && typeof resultJson === 'object') {
    parsed = resultJson as Record<string, unknown>
  }

  const ro = parsed['resultObject']
  if (typeof ro === 'string' && ro.length > 0) return ro
  if (ro && typeof ro === 'object') {
    const obj = ro as Record<string, unknown>
    const text = obj['text'] ?? obj['content'] ?? obj['output'] ?? obj['message']
    if (typeof text === 'string' && text.length > 0) return text
    return JSON.stringify(ro)
  }
  if (Array.isArray(parsed['resultUrls']) && parsed['resultUrls'].length > 0) {
    return (parsed['resultUrls'] as unknown[]).join('\n')
  }
  return null
}

// Extract image URLs from a kie.ai resultJson value (image/video models).
function extractImageUrls(resultJson: unknown): string[] {
  let parsed: Record<string, unknown> = {}
  if (typeof resultJson === 'string' && resultJson.length > 0) {
    try {
      parsed = JSON.parse(resultJson)
    } catch {
      return []
    }
  } else if (resultJson && typeof resultJson === 'object') {
    parsed = resultJson as Record<string, unknown>
  }

  const ru = parsed['resultUrls']
  if (Array.isArray(ru) && ru.length > 0) {
    return ru.filter((u): u is string => typeof u === 'string')
  }
  // fallback single-URL fields
  for (const key of ['imageUrl', 'result_url', 'output_url', 'url']) {
    const v = parsed[key]
    if (typeof v === 'string' && v.length > 0) return [v]
  }
  return []
}

// ── Text / chat ───────────────────────────────────────────────────────────────

export const chatCompletion = onCall(
  { secrets: [TEXT_MODEL_API_KEY] },
  async (request): Promise<{ reply: string }> => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'You must be signed in to chat.')
    }

    const { modelId, messages } = (request.data ?? {}) as {
      modelId?: string
      messages?: ChatMsg[]
    }
    if (!modelId) throw new HttpsError('invalid-argument', 'modelId is required.')
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new HttpsError('invalid-argument', 'messages must be a non-empty array.')
    }

    const snap = await db.collection('api_models').doc(modelId).get()
    if (!snap.exists) throw new HttpsError('not-found', 'Model not found.')
    const model = snap.data() as Record<string, unknown>
    if (model['modelType'] !== 't2t') {
      throw new HttpsError('failed-precondition', 'Selected model is not a text model.')
    }
    if (model['isActive'] !== true) {
      throw new HttpsError('failed-precondition', 'Selected model is inactive.')
    }

    const apiKey = TEXT_MODEL_API_KEY.value()
    if (!apiKey) throw new HttpsError('failed-precondition', 'Text model API key not configured.')

    const createTaskUrl = model['createTaskUrl'] as string
    const pollUrl = model['pollUrl'] as string
    const modelKey = model['modelKey'] as string

    const prompt = messages.map((m) => `${m.role}: ${m.content}`).join('\n')

    const createRes = await fetch(createTaskUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: modelKey, input: { prompt } }),
    })
    if (!createRes.ok) {
      throw new HttpsError('internal', `Create-task call failed (HTTP ${createRes.status}).`)
    }
    const createJson = (await createRes.json()) as Record<string, unknown>
    const taskId = (createJson['data'] as Record<string, unknown>)?.['taskId']
    if (!taskId) {
      const msg = createJson['msg'] ?? 'No taskId returned from create-task call.'
      throw new HttpsError('internal', String(msg))
    }

    for (let attempt = 0; attempt < CHAT_POLL_MAX; attempt++) {
      await sleep(CHAT_POLL_INTERVAL_MS)
      const pollRes = await fetch(`${pollUrl}?taskId=${encodeURIComponent(String(taskId))}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      })
      if (!pollRes.ok) continue
      const pollJson = (await pollRes.json()) as Record<string, unknown>
      const data = (pollJson['data'] ?? {}) as Record<string, unknown>
      const state = data['state']

      if (state === 'success') {
        const reply = extractText(data['resultJson'])
        if (!reply) throw new HttpsError('internal', 'Task completed but no text result was found.')
        return { reply }
      }
      if (state === 'fail') {
        throw new HttpsError('internal', String(data['failMsg'] ?? 'Text generation failed.'))
      }
    }

    throw new HttpsError('deadline-exceeded', 'Timed out waiting for the model response.')
  },
)

// ── Image / headshot generation ───────────────────────────────────────────────

export const generateHeadshot = onCall(
  { secrets: [KIE_API_KEY], timeoutSeconds: 300 },
  async (request): Promise<GenerateHeadshotOutput> => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in to generate headshots.')
    }
    const uid = request.auth.uid

    const {
      modelId,
      imageUrls,
      promptText,
      aspectRatio,
      quality,
      outputFormat,
    } = (request.data ?? {}) as GenerateHeadshotInput

    if (!modelId) throw new HttpsError('invalid-argument', 'modelId is required.')
    if (!Array.isArray(imageUrls)) throw new HttpsError('invalid-argument', 'imageUrls must be an array.')

    const snap = await db.collection('api_models').doc(modelId).get()
    if (!snap.exists) throw new HttpsError('not-found', 'Model not found.')
    const model = snap.data() as Record<string, unknown>
    if (model['isActive'] !== true) throw new HttpsError('failed-precondition', 'Model is inactive.')

    // Determine credit cost from model config
    const creditsByQuality = model['creditsByQuality'] as Record<string, number> | undefined
    const creditsNum = model['creditsNum'] as number | undefined
    const qualityCost = quality ? creditsByQuality?.[quality] : undefined
    const creditCost: number = qualityCost ?? creditsNum ?? 0

    // Check user has enough credits before hitting the external API
    const userRef = db.collection('users').doc(uid)
    if (creditCost > 0) {
      const userSnap = await userRef.get()
      if (!userSnap.exists) throw new HttpsError('not-found', 'User account not found.')
      const currentCredits = (userSnap.data() as Record<string, unknown>)['credits'] as number ?? 0
      if (currentCredits < creditCost) {
        throw new HttpsError('resource-exhausted', `Insufficient credits. Need ${creditCost}, have ${currentCredits}.`)
      }
    }

    const apiKey = KIE_API_KEY.value()
    if (!apiKey) {
      throw new HttpsError(
        'failed-precondition',
        'KIE API key not set. Run: firebase functions:secrets:set KIE_API_KEY',
      )
    }

    const createTaskUrl = model['createTaskUrl'] as string
    const pollUrl = model['pollUrl'] as string
    const modelKey = model['modelKey'] as string

    // Build input — send both field-name variants so the model's expected param is covered.
    const input: Record<string, unknown> = {}
    if (promptText) input['prompt'] = promptText
    if (imageUrls.length === 1) {
      input['image_url'] = imageUrls[0]
      input['reference_image_urls'] = imageUrls
    } else if (imageUrls.length > 1) {
      input['reference_image_urls'] = imageUrls
      input['image_url'] = imageUrls[0]
    }
    if (aspectRatio) input['aspect_ratio'] = aspectRatio
    if (quality) {
      // Different models use "quality" or "resolution" — send both.
      input['quality'] = quality
      input['resolution'] = quality
    }
    if (outputFormat) input['output_format'] = outputFormat

    const createRes = await fetch(createTaskUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: modelKey, input }),
    })
    if (!createRes.ok) {
      const body = await createRes.text().catch(() => '')
      throw new HttpsError('internal', `Create task failed (HTTP ${createRes.status}). ${body}`.trim())
    }

    const createJson = (await createRes.json()) as Record<string, unknown>
    const taskId = (createJson['data'] as Record<string, unknown>)?.['taskId']
    if (!taskId) {
      const msg = createJson['msg'] ?? 'No taskId returned.'
      throw new HttpsError('internal', String(msg))
    }

    // Poll until success or failure.
    for (let attempt = 0; attempt < IMG_POLL_MAX; attempt++) {
      await sleep(IMG_POLL_INTERVAL_MS)

      const pollRes = await fetch(`${pollUrl}?taskId=${encodeURIComponent(String(taskId))}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      })
      if (!pollRes.ok) continue

      const pollJson = (await pollRes.json()) as Record<string, unknown>
      const data = (pollJson['data'] ?? {}) as Record<string, unknown>
      const state = data['state']

      if (state === 'success') {
        const urls = extractImageUrls(data['resultJson'])
        if (urls.length === 0) {
          throw new HttpsError('internal', 'Generation succeeded but no image URLs were returned.')
        }

        // Atomically deduct credits (if any), record the spend transaction, and
        // save the generation record the admin panel + user history read from.
        const genRef = userRef.collection('generations').doc()
        await db.runTransaction(async (txn) => {
          if (creditCost > 0) {
            const userSnap = await txn.get(userRef)
            const credits = (userSnap.data() as Record<string, unknown>)['credits'] as number ?? 0
            if (credits < creditCost) {
              throw new HttpsError('resource-exhausted', `Insufficient credits. Need ${creditCost}, have ${credits}.`)
            }
            txn.update(userRef, {
              credits: FieldValue.increment(-creditCost),
              totalCreditsSpent: FieldValue.increment(creditCost),
              totalGenerations: FieldValue.increment(1),
              updatedAt: FieldValue.serverTimestamp(),
            })
            const txnRef = userRef.collection('transactions').doc()
            txn.set(txnRef, {
              type: 'spend',
              credits: creditCost,
              modelUsed: modelId,
              note: 'Headshot generation',
              timestamp: FieldValue.serverTimestamp(),
            })
          } else {
            txn.update(userRef, {
              totalGenerations: FieldValue.increment(1),
              updatedAt: FieldValue.serverTimestamp(),
            })
          }

          txn.set(genRef, {
            userId: uid,
            prompt: promptText ?? '',
            imageUrl: urls[0],
            thumbnailUrl: urls[0],
            model: modelId,
            aspectRatio: aspectRatio ?? '',
            ...(quality ? { quality } : {}),
            ...(imageUrls.length > 0 ? { referenceImageUrl: imageUrls[0] } : {}),
            isFavorite: false,
            createdAt: FieldValue.serverTimestamp(),
          })
        })

        return { imageUrls: urls, taskId: String(taskId) }
      }
      if (state === 'fail') {
        throw new HttpsError('internal', String(data['failMsg'] ?? 'Image generation failed.'))
      }
      // 'waiting' — keep polling.
    }

    throw new HttpsError(
      'deadline-exceeded',
      'Timed out waiting for image generation. The task may still complete on the server.',
    )
  },
)

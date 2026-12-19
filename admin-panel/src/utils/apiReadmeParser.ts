import type { ApiModelConfigData, ModelType } from '@/types/apiModelConfig'

export type ParsedApiReadme = Partial<Omit<ApiModelConfigData, 'updatedAt'>>

export interface ParseResult {
  parsed: ParsedApiReadme
  fieldsFound: (keyof ParsedApiReadme)[]
}

interface ParamInfo {
  type?: string
  default?: string
  options: string[]
  rawOptionLines: string[]
}

const BADGE_BY_TYPE: Record<ModelType, string> = {
  t2i: 'Text to Image',
  i2i: 'Image to Image',
  i2v: 'Image to Video',
  t2t: 'Text to Text',
}

// Canonical display labels for quality/resolution values.
// Keys are lower-cased raw API values.
const QUALITY_LABEL_MAP: Record<string, string> = {
  low: 'Low',
  standard: 'Standard',
  medium: 'Medium',
  high: 'High',
  max: 'Max',
  ultra: 'Ultra',
  hd: 'HD',
  fhd: 'Full HD',
  '720p': '720p',
  '1080p': '1080p',
  '2k': '2K (2048px)',
  '4k': '4K (4096px)',
  '1k': '1K (1024px)',
  '8k': '8K (8192px)',
}

/** Normalize a raw quality/resolution API value to a human-readable label. */
export function normalizeQualityLabel(value: string): string {
  return QUALITY_LABEL_MAP[value.toLowerCase()] ?? value
}

function stripQuotes(s: string): string {
  return s.replace(/^["']|["']$/g, '')
}

/**
 * Parse a structured API README (kie.ai-style markdown) into a partial
 * ApiModelConfigData. Returns only the fields that could be inferred — leaves
 * human-only fields (groupName, colorHex, apiKeyEnvVar, eta, order, isActive)
 * for the operator to fill.
 */
export function parseApiReadme(md: string): ParseResult {
  const result: ParsedApiReadme = {}

  // 1. Title: first H1, strip trailing "API Documentation"
  const titleMatch = md.match(/^#\s+(.+?)\s*$/m)
  if (titleMatch) {
    const raw = titleMatch[1].trim()
    result.displayName = raw.replace(/\s+API\s+Documentation\s*$/i, '').trim() || raw
  }

  // 2. Subtitle: first blockquote line that's not empty
  const subtitleMatch = md.match(/^>\s+(.+)$/m)
  if (subtitleMatch) {
    result.subtitle = subtitleMatch[1].trim()
  }

  // 3. URLs — strip HTTP verb prefix
  const postUrlMatch = md.match(/`\s*POST\s+(https?:\/\/[^`\s]+)\s*`/i)
  if (postUrlMatch) result.createTaskUrl = postUrlMatch[1]

  const getUrlMatch = md.match(/`\s*GET\s+(https?:\/\/[^`\s]+)\s*`/i)
  if (getUrlMatch) result.pollUrl = getUrlMatch[1]

  // 4. Model key: "model": "..." in JSON, or **Format** table
  const modelKeyJson = md.match(/"model"\s*:\s*"([^"]+)"/)
  if (modelKeyJson) {
    result.modelKey = modelKeyJson[1]
  } else {
    const formatTable = md.match(/\*\*Format\*\*\s*\|\s*`([^`]+)`/)
    if (formatTable) result.modelKey = formatTable[1]
  }

  // 5. Parse #### param sections
  const paramRegex = /^####\s+([\w_]+)\s*$([\s\S]*?)(?=^####\s+|^##\s+|^---\s*$)/gm
  const params: Record<string, ParamInfo> = {}
  let m: RegExpExecArray | null
  while ((m = paramRegex.exec(md)) !== null) {
    const name = m[1].toLowerCase()
    const body = m[2]

    const typeMatch = body.match(/\*\*Type\*\*:\s*`([^`]+)`/)
    const defaultMatch = body.match(/\*\*Default Value\*\*:\s*`(.+?)`/)

    const inOptionsBlock = /\*\*Options\*\*:\s*\n([\s\S]*?)(?=\n\s*-\s*\*\*|\n\n|\Z)/m.exec(body)
    let options: string[] = []
    let rawOptionLines: string[] = []
    if (inOptionsBlock) {
      const block = inOptionsBlock[1]
      rawOptionLines = block.split('\n').filter((l) => l.trim().startsWith('-'))
      const optMatches = [...block.matchAll(/^\s*-\s+`([^`]+)`/gm)]
      options = optMatches.map((o) => o[1]).filter((v) => v !== 'true' && v !== 'false')
    }

    params[name] = {
      type: typeMatch?.[1],
      default: defaultMatch?.[1],
      options,
      rawOptionLines,
    }
  }

  // 6. Aspect ratios — try "aspect_ratio" or "aspect_ratios" (plural)
  const arParam = params['aspect_ratio'] ?? params['aspect_ratios']
  if (arParam?.options.length) {
    result.aspectRatios = arParam.options
  } else {
    // Fallback: find ratio patterns like `1:1`, `16:9` anywhere in the doc
    const ratioMatches = [...md.matchAll(/`(\d+:\d+)`/g)]
    const ratios = [...new Set(ratioMatches.map((r) => r[1]))]
    if (ratios.length > 0) result.aspectRatios = ratios
  }

  // 7. Quality (try "quality", "resolution", "output_quality")
  const qualityParam =
    params['quality'] ?? params['resolution'] ?? params['output_quality']
  if (qualityParam && qualityParam.options.length > 0) {
    result.hasQuality = true
    result.qualityOptions = qualityParam.options
    if (qualityParam.default) {
      result.defaultQuality = stripQuotes(qualityParam.default)
    }

    // Extract per-quality credit costs from option descriptions
    // e.g. "- `high`: High quality (12 credits)"  or  "- `high`: High - 12 cr"
    const creditsByQuality: Record<string, number> = {}
    for (const line of qualityParam.rawOptionLines) {
      const optMatch = line.match(/`([^`]+)`/)
      if (!optMatch) continue
      const optValue = optMatch[1]
      const creditMatch = line.match(/(\d+)\s*cr(?:edits?)?/i)
      if (creditMatch) creditsByQuality[optValue] = parseInt(creditMatch[1], 10)
    }
    if (Object.keys(creditsByQuality).length > 0) {
      result.creditsByQuality = creditsByQuality
    }
  } else {
    result.hasQuality = false
    result.qualityOptions = []
  }

  // 8. NSFW checker
  if (params['nsfw_checker']) {
    result.hasNsfwChecker = true
    result.nsfwCheckerDefault = params['nsfw_checker'].default === 'true'
  } else {
    result.hasNsfwChecker = false
    result.nsfwCheckerDefault = false
  }

  // 9. Credits — try several patterns in order of specificity
  const creditPatterns: RegExp[] = [
    /"credits"\s*:\s*(\d+)/,                                     // "credits": 6
    /credits?\s+per\s+(?:generation|image|call)\s*:\s*(\d+)/i,   // Credits per generation: 6
    /(\d+)\s*credits?\s+per\s+(?:generation|image|call)/i,       // 6 credits per generation
    /costs?\s+(\d+)\s*cr(?:edits?)?/i,                           // costs 6 credits
    /credits?\s*:\s*(\d+)/i,                                     // Credits: 6
    /(\d+)\s*cr(?:edits?)\b/i,                                   // 6 cr / 6 credits (last resort)
  ]
  for (const pattern of creditPatterns) {
    const cMatch = md.match(pattern)
    if (cMatch) {
      const n = parseInt(cMatch[1], 10)
      result.creditsNum = n
      result.credits = `${n} cr`
      break
    }
  }

  // 10. Model type inference
  const hasImageInput = !!(
    params['reference_image_urls'] ||
    params['image_url'] ||
    params['input_image'] ||
    params['image']
  )
  const hasVideoSignal = !!(
    params['duration'] ||
    params['generate_audio'] ||
    params['reference_video_urls'] ||
    params['video_url']
  )

  let modelType: ModelType
  if (hasVideoSignal) {
    modelType = 'i2v'
  } else if (hasImageInput) {
    modelType = 'i2i'
  } else {
    modelType = 't2i'
  }
  result.modelType = modelType
  result.requiresImage = hasImageInput
  result.badge = BADGE_BY_TYPE[modelType]

  const fieldsFound = (Object.keys(result) as (keyof ParsedApiReadme)[]).filter(
    (k) => result[k] !== undefined && result[k] !== '',
  )

  return { parsed: result, fieldsFound }
}

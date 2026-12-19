export type StudioDomain = 'headshot' | 'ad' | 'ugc' | 'chat'

export const STUDIO_DOMAINS: { value: StudioDomain; label: string; emoji: string }[] = [
  { value: 'headshot', label: 'Headshots', emoji: '🖼️' },
  { value: 'ad', label: 'Ad Creatives', emoji: '📣' },
  { value: 'ugc', label: 'UGC', emoji: '🎬' },
  { value: 'chat', label: 'Chat', emoji: '💬' },
]

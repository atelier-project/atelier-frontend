import { apiBase } from './api-base'
import { readArtworkImage, isStoredArtworkImage } from './artwork-images'
import type { ArtworkType } from '@/types/artwork'

export type AiDraft = { title: string; description: string }
type ArtworkDetails = { dimensions?: string; condition?: string; delivery?: string }

async function resizePhoto(source: string, file: File | undefined, signal: AbortSignal): Promise<Blob> {
  let original: Blob | undefined = file
  if (!original && isStoredArtworkImage(source)) original = await readArtworkImage(source)
  else if (!original) {
    const response = await fetch(source, { signal })
    if (!response.ok) throw new Error('사진을 불러오지 못했어요.')
    original = await response.blob()
  }
  if (!original) throw new Error('사진을 불러오지 못했어요.')
  const bitmap = await createImageBitmap(original)
  try {
    const scale = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('사진을 준비하지 못했어요.')
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('사진을 준비하지 못했어요.')), 'image/jpeg', .82)
    })
  } finally {
    bitmap.close()
  }
}

export async function suggestDraft(kind: ArtworkType, source: string, file: File | undefined, signal: AbortSignal,
  details: ArtworkDetails = {}): Promise<AiDraft> {
  const body = new FormData()
  body.set('kind', kind)
  for (const [field, value] of Object.entries(details)) {
    if (value?.trim()) body.set(field, value.trim())
  }
  body.set('image', await resizePhoto(source, file, signal), 'draft.jpg')
  const response = await fetch(apiBase + '/posts/ai-draft', { method: 'POST', credentials: 'include', body, signal })
  if (response.status === 401) throw new Error('로그인한 뒤 AI 초안을 만들 수 있어요.')
  if (response.status === 503) throw new Error('AI 초안 기능이 아직 설정되지 않았어요.')
  if (response.status === 429) throw new Error('잠시 후 다시 시도해 주세요.')
  if (!response.ok) throw new Error('AI 초안을 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
  return response.json()
}

import { apiBase } from './api'

export type NoticeSummary = { id: string | number; title: string; createdAt: string; views: number; authorName?: string; pinOrder?: number | null }
type NoticeLink = Pick<NoticeSummary, 'id' | 'title'>
export type Notice = NoticeSummary & {
  content: string
  images?: { url: string; alt?: string }[]
  files?: { id: string | number; name: string }[]
  previous?: NoticeLink | null
  next?: NoticeLink | null
}
export type NoticePage = { content: NoticeSummary[]; totalPages: number; totalElements?: number }
export type Faq = { id: string | number; title: string; content: string }

export const noticePageSize = 10

export class SupportNotFound extends Error {}

async function readJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(apiBase + path, { signal, credentials: 'include', headers: { Accept: 'application/json' } })
  if (response.status === 404) throw new SupportNotFound()
  if (!response.ok) throw new Error(`Support API returned ${response.status}`)
  return response.json() as Promise<T>
}

function noticePath(id: NoticeSummary['id']) {
  return '/notices/' + encodeURIComponent(id)
}

export async function listNotices(query: string, signal: AbortSignal): Promise<NoticePage> {
  return readJson(`/notices?${query}`, signal)
}

export async function readNotice(id: string, signal: AbortSignal): Promise<Notice> {
  return readJson(noticePath(decodeURIComponent(id)), signal)
}

export async function listFaqs(_: undefined, signal: AbortSignal): Promise<Faq[]> {
  return readJson('/faqs', signal)
}

export function noticeFileUrl(id: NoticeSummary['id'], fileId: string | number) {
  return `${apiBase ?? ''}${noticePath(id)}/files/${encodeURIComponent(fileId)}`
}

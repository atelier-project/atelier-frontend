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

const apiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')
export const noticePageSize = 10

const sampleNotices: Notice[] = [
  { id: 2, title: '12월 온라인 전시가 열렸습니다', content: '이달의 전시에서 월간 미술대회 선정작과 토요일의 작업실 공동 전시를 관람할 수 있습니다.', createdAt: '2026-12-03', views: 0, authorName: 'Atelier', pinOrder: 1 },
  { id: 1, title: '12월 미술대회 참여 안내', content: '홈의 월간 미술대회에서 대회 안내 및 참여를 선택한 뒤 커뮤니티에 등록한 작품으로 참여할 수 있습니다.', createdAt: '2026-12-01', views: 0, authorName: 'Atelier' },
]
const sampleFaqs: Faq[] = [
  { id: 1, title: '어떻게 작품을 올리나요?', content: '로그인한 뒤 작품 등록에서 제목과 작품 사진을 추가하세요. 작품 이야기는 선택 사항입니다.' },
  { id: 2, title: '작업실 채팅은 어디에 있나요?', content: '작업실에 가입한 뒤 해당 작업실의 채팅 탭에서 메시지를 보낼 수 있습니다.' },
  { id: 3, title: '구매 요청과 입찰은 어디에서 보나요?', content: '마이페이지의 거래 내역에서 확인할 수 있습니다.' },
]

export class SupportNotFound extends Error {}

async function readJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(apiBase + path, { signal, headers: { Accept: 'application/json' } })
  if (response.status === 404) throw new SupportNotFound()
  if (!response.ok) throw new Error(`Support API returned ${response.status}`)
  return response.json() as Promise<T>
}

function noticePath(id: NoticeSummary['id']) {
  return '/notices/' + encodeURIComponent(id)
}

export async function listNotices(query: string, signal: AbortSignal): Promise<NoticePage> {
  if (apiBase) return readJson(`/notices?${query}`, signal)
  const params = new URLSearchParams(query)
  const page = Number(params.get('page'))
  const keyword = (params.get('keyword') ?? '').normalize().toLowerCase()
  const startDate = params.get('startDate')
  const endDate = params.get('endDate')
  const notices = sampleNotices.filter((notice) => {
    const date = notice.createdAt.slice(0, 10)
    return notice.title.normalize().toLowerCase().includes(keyword)
      && (!startDate || startDate <= date) && (!endDate || date <= endDate)
  })
  return {
    content: notices.slice(page * noticePageSize, (page + 1) * noticePageSize),
    totalPages: Math.ceil(notices.length / noticePageSize),
    totalElements: notices.length,
  }
}

export async function readNotice(id: string, signal: AbortSignal): Promise<Notice> {
  if (apiBase) return readJson(noticePath(decodeURIComponent(id)), signal)
  const index = sampleNotices.findIndex((notice) => String(notice.id) === id)
  if (index === -1) throw new SupportNotFound()
  return { ...sampleNotices[index], previous: sampleNotices[index + 1], next: sampleNotices[index - 1] }
}

export async function listFaqs(_: undefined, signal: AbortSignal): Promise<Faq[]> {
  if (apiBase) return readJson('/faqs', signal)
  return sampleFaqs
}

export function noticeFileUrl(id: NoticeSummary['id'], fileId: string | number) {
  return `${apiBase ?? ''}${noticePath(id)}/files/${encodeURIComponent(fileId)}`
}

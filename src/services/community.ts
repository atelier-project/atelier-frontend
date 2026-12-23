import type { Artwork, Member } from '@/types/artwork'
import type { MockChange, MockState, StudioInfo } from '@/types/mock-state'
import { initialWorks, prompts, exhibitions } from './catalog'
import { apiBase } from './api-base'

type Author = Pick<Member, 'id' | 'name' | 'avatarUrl'>
type Post = Artwork & { author: Author; liked: boolean; comments: number }
type Reply = { id: string; authorId: string; author: Author; text: string; likes: number; liked: boolean }
type Page = { content: Post[]; hasNext: boolean }
const samples = new Set(initialWorks.filter(work => work.type === 'community').map(work => work.id))

export async function communityRequest<T>(path: string, method = 'GET', body?: object, signal?: AbortSignal): Promise<T> {
  const form = body instanceof FormData
  const res = await fetch(apiBase + path, {
    method, credentials: 'include', signal,
    headers: body && !form ? { 'Content-Type': 'application/json' } : undefined,
    body: form ? body : body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(String(res.status))
  return res.status === 204 ? undefined as T : res.json()
}

function mergeMembers(state: MockState, authors: Author[]) {
  const members = new Map<string, Member>()
  for (const author of authors) members.set(author.id, { bio: '', ...members.get(author.id), ...author })
  for (const member of state.members) if (!members.has(member.id)) members.set(member.id, member)
  return [...members.values()]
}

function asWork(post: Post, user: string | null): Artwork {
  // Existing cards add the current viewer's like separately.
  return { ...post, remote: true, likes: post.likes - Number(Boolean(user && post.liked)) }
}

export async function loadCommunity(signal: AbortSignal): Promise<MockChange> {
  const posts: Post[] = []
  for (let page = 0; ; page++) {
    const result = await communityRequest<Page>('/posts?format=screen&size=100&page=' + page, 'GET', undefined, signal)
    posts.push(...result.content)
    if (!result.hasNext) break
  }
  return state => {
    const likes = { ...state.likes }
    for (const post of posts) likes[post.id] = state.userId && post.liked ? [state.userId] : []
    const local = state.works.filter(work => !work.remote && !samples.has(work.id))
    return { ...state, likes, works: [...posts.map(p => asWork(p, state.userId)), ...local],
      members: mergeMembers(state, posts.map(p => p.author)) }
  }
}

// The comments endpoint returns fixed pages of 20.
export const COMMENT_BATCH_SIZE = 20

function fetchReplies(id: string, page: number, signal?: AbortSignal) {
  return communityRequest<Reply[]>('/posts/' + id + '/comments?format=screen&page=' + page, 'GET', undefined, signal)
}

export async function loadMoreReplies(id: string, page: number, signal: AbortSignal) {
  const batch = await fetchReplies(id, page, signal)
  const change: MockChange = state => {
    const existing = state.comments[id] ?? []
    const ids = new Set(existing.map(c => c.id))
    return {
      ...state, members: mergeMembers(state, batch.map(c => c.author)),
      comments: { ...state.comments, [id]: [...existing, ...batch.filter(c => !ids.has(c.id))] },
    }
  }
  return { change, last: batch.length < COMMENT_BATCH_SIZE }
}

export async function loadDetail(id: string, signal?: AbortSignal, limit = COMMENT_BATCH_SIZE): Promise<MockChange> {
  const post = await communityRequest<Post>('/posts/' + id + '?format=screen', 'GET', undefined, signal)
  const replies: Reply[] = []
  for (let page = 0; replies.length < Math.min(post.comments, limit); page++) {
    const batch = await fetchReplies(id, page, signal)
    replies.push(...batch)
    if (batch.length < COMMENT_BATCH_SIZE) break
  }
  return state => ({
    ...state, members: mergeMembers(state, [post.author, ...replies.map(c => c.author)]),
    works: state.works.some(w => w.id === id)
      ? state.works.map(w => w.id === id ? asWork(post, state.userId) : w)
      : [asWork(post, state.userId), ...state.works],
    likes: { ...state.likes, [id]: state.userId && post.liked ? [state.userId] : [] },
    comments: { ...state.comments, [id]: replies },
  })
}

export async function savePost(work: Artwork | undefined, title: string, description: string,
  photos: { id: string; file?: File }[]) {
  const imageIds: number[] = []
  for (const photo of photos) {
    if (photo.file) {
      const data = new FormData()
      data.append('file', photo.file)
      imageIds.push((await communityRequest<{ id: number }>('/posts/images', 'POST', data)).id)
    } else imageIds.push(Number(work?.imageIds?.[Number(photo.id)]))
  }
  const result = await communityRequest<{ id: number }>(work ? '/posts/' + work.id : '/posts',
    work ? 'PUT' : 'POST', { title, description, imageIds })
  return String(result.id)
}

export async function loadGalleries(signal: AbortSignal): Promise<MockChange> {
  type StudioRow = Omit<StudioInfo, 'works' | 'detailImage'> & {
    detailImage?: string | null
    joined: boolean
  }
  const galleries: Record<string, string[]> = {}
  const submissions: MockState['submissions'] = {}
  const rooms = await communityRequest<StudioRow[]>('/studios', 'GET', undefined, signal)
  const sections = [
    ...rooms.map(({ id }) => ({ id, path: '/studios/' + encodeURIComponent(id) + '/works' })),
    ...exhibitions.map(({ id }) => ({ id, path: '/exhibitions/' + id + '/works' })),
    ...prompts.map(({ id }) => ({ id, path: '/contests/' + id + '/entries' })),
  ]
  await Promise.all(sections.map(async ({ id, path }) => {
    const works = await communityRequest<Post[]>(path + '?size=100', 'GET', undefined, signal)
    if (path.startsWith('/contests/')) {
      submissions[id] = works.map(work => ({ workId: work.id, authorId: work.authorId }))
    } else galleries[id] = works.map(work => work.id)
  }))
  const coverUrl = (path: string) => path.startsWith('/studio-covers/') ? apiBase + path : path
  return state => ({
    ...state, galleries, submissions: { ...state.submissions, ...submissions },
    studios: rooms.map(({ id, name, region, description, image, detailImage, meeting, members }) => ({
      id, name, region, description, meeting, members,
      image: coverUrl(image),
      detailImage: detailImage ? coverUrl(detailImage) : undefined,
      works: galleries[id] ?? [],
    })),
    studioCounts: Object.fromEntries(rooms.map(room => [room.id, room.members - Number(room.joined)])),
    joined: Object.fromEntries(rooms.map(room => [room.id, room.joined && state.userId ? [state.userId] : []])),
  })
}

export function galleryCover(state: MockState, id: string, fallback: string) {
  const first = state.galleries?.[id]?.[0]
  return state.works.find(work => work.id === first)?.images[0] ?? fallback
}

type MarketEntry = {
  post: Post
  listing: { kind: 'sale' | 'auction'; price: number; endsAt: string | null; buyNow: number | null; amount: number | null; done: boolean; dimensions?: string; itemCondition?: string; delivery?: string; place?: string }
}

export async function loadMarket(signal: AbortSignal): Promise<MockChange> {
  const entries: MarketEntry[] = []
  for (let page = 0; ; page++) {
    const batch = await communityRequest<MarketEntry[]>('/market/listings?page=' + page, 'GET', undefined, signal)
    entries.push(...batch)
    if (batch.length < 100) break
  }
  return state => {
    const listings = entries.map(({ post, listing }): Artwork => {
      const id = 'market-' + post.id
      return {
        ...post, id, marketSeed: true, type: listing.kind,
        startingPrice: listing.kind === 'auction' ? listing.price : undefined,
        price: listing.amount ?? listing.price,
        dimensions: listing.dimensions, condition: listing.itemCondition, delivery: listing.delivery, location: listing.place,
        reserved: listing.kind === 'sale' && !!listing.amount && !listing.done,
        sold: listing.done,
        closed: listing.done || (!!listing.buyNow && listing.amount === listing.buyNow),
        endsAt: listing.endsAt ? listing.endsAt + '+09:00' : undefined,
        buyNow: listing.buyNow ?? undefined,
      }
    })
    return {
      ...state,
      works: [...state.works.filter(work => !work.marketSeed), ...listings],
      members: mergeMembers(state, entries.map(({ post }) => post.author)),
    }
  }
}

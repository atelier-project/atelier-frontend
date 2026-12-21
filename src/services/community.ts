import { useEffect, useState } from 'react'
import type { Artwork, Member } from '@/types/artwork'
import type { Entry, MockState } from '@/types/mock-state'
import { api, ApiError } from './api'

export type Post = Artwork & { author: Member }
export type PostPage = { content: Post[]; totalElements: number; hasNext: boolean }
type Studio = NonNullable<MockState['studios']>[number] & { joined: boolean }
type Message = Entry & { name: string }
type Comment = Entry & { author: Member }
type Remote = Omit<Partial<MockState>, 'works'> & { works: Post[] }

export function mergePosts(state: MockState, posts: Post[], authors: Member[] = []): MockState {
  const members = new Map(state.members.map(m => [m.id, m]))
  const likes = { ...state.likes }
  for (const author of authors) members.set(author.id, author)
  const works = posts.map(post => {
    members.set(post.authorId, post.author)
    const mine = post.liked && state.userId ? [state.userId] : []
    likes[post.id] = mine
    // Existing cards add the current user's reaction to their base count.
    return { ...post, likes: post.likes - mine.length }
  })
  return { ...state, members: [...members.values()], works, likes }
}

async function loadPage(page: string, id: string, user: string | null, signal: AbortSignal): Promise<Remote> {
  const get = <T>(path: string) => api<T>(path, 'GET', undefined, signal)
  async function all<T>(path: string, size = 100) {
    const rows: T[] = []
    for (let index = 0; ; index++) {
      const data = await get<T[]>(path + (path.includes('?') ? '&' : '?') + 'page=' + index + '&size=' + size)
      rows.push(...data)
      if (data.length < size) return rows
    }
  }
  const remote: Remote = { works: [], members: [], messages: {}, joined: {}, submissions: {} }
  const authors: Member[] = []
  const posts = new Map<string, Post>()
  const add = (items: Post[]) => { for (const post of items) posts.set(post.id, post) }
  const key = encodeURIComponent(id)
  const home = !page
  if (home || page === 'studio' || page === 'studios' || (page === 'works' && id === 'community')) {
    const studios = await get<Studio[]>('/studios')
    remote.studios = studios.map(s => ({ ...s, works: [] }))
    remote.joined = Object.fromEntries(studios.map(s => [s.id, s.joined && user ? [user] : []]))
  }
  if (home || page === 'profile' || page === 'me' || (page === 'works' && !id)) {
    for (let index = 0; ; index++) {
      const result = await get<PostPage>('/home/feed?size=100&page=' + index)
      add(result.content)
      if (!result.hasNext) break
    }
  }
  if (home) {
    const [featured, highlights] = await Promise.all([
      get<MockState['artists']>('/home/artists'), get<Post[]>('/home/highlights'),
    ])
    remote.artists = featured
    remote.highlights = highlights
  }
  if (home || page === 'prompt' || page === 'prompts') {
    const contest = page === 'prompt' ? id : 'contest'
    const base = '/contests/' + encodeURIComponent(contest)
    const prompts = await get<NonNullable<MockState['prompts']>>('/contests')
    remote.prompts = prompts
    if (prompts.some(p => p.id === contest)) {
      const entries = home ? await get<Post[]>(base + '/entries?size=4') : await all<Post>(base + '/entries')
      remote.submissions = { [contest]: entries.map(w => ({ workId: w.id, authorId: w.authorId })) }
      if (!home) {
        add(entries)
        if (user) add(await all<Post>(base + '/candidates'))
      }
    }
  }
  if ((page === 'artwork' || page === 'compose') && /^-?\d+$/.test(id)) {
    const post = await get<Post>('/posts/' + key + '?format=screen')
    add([post])
    if (page === 'artwork') {
      const comments = await all<Comment>('/posts/' + key + '/comments?format=screen', 20)
      remote.comments = { [id]: comments }
      authors.push(...comments.map(c => c.author))
    }
  }
  if (page === 'studio') {
    const studio = remote.studios?.find(s => s.id === id)
    if (!studio) throw new ApiError(404)
    const works = await all<Post>('/studios/' + key + '/works')
    add(works)
    studio.works = works.map(w => w.id)
    if (remote.joined?.[id]?.length) {
      const messages = await get<Message[]>('/studios/' + key + '/messages')
      remote.messages = { [id]: messages }
      authors.push(...messages.map(m => ({ id: m.authorId, name: m.name, bio: '' })))
    }
  }
  if (page === 'exhibition') {
    const base = '/exhibitions/' + key
    const item = await get<NonNullable<MockState['exhibitions']>[number]>(base)
    const works = await all<Post>(base + '/works')
    add(works)
    remote.exhibitions = [{ ...item, works: works.map(w => w.id) }]
  }
  remote.works = [...posts.values()]
  remote.members = authors
  return remote
}

export function useCommunity(local: MockState, page = '', id: string, checking: boolean) {
  const user = local.userId
  const key = JSON.stringify([page, id, page === 'login' ? null : user])
  const [result, setResult] = useState<{ key: string; data?: Remote; error?: string }>()
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const reload = () => setRevision(v => v + 1)
    window.addEventListener('atelier-refresh', reload)
    return () => window.removeEventListener('atelier-refresh', reload)
  }, [])
  useEffect(() => {
    if (checking) return
    const controller = new AbortController()
    loadPage(page, id, user, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ key, data })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ key, error: error.message })
    })
    return () => controller.abort()
  }, [checking, page, id, user, key, revision])
  const current = result?.key === key ? result : undefined
  const data = current?.data
  const state = mergePosts({ ...local, ...data, members: local.members, likes: local.likes,
    comments: { ...local.comments, ...data?.comments } },
    data?.works ?? [], data?.members)
  // state.works.push(...local.works.filter(w => w.type !== 'community'))
  return { state, loading: !current, error: current?.error, revision }
}

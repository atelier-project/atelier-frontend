import type { Artwork, Member } from './artwork'

export interface Entry {
  likes?: number
  liked?: boolean
  id: string
  authorId: string
  text: string
}

export interface MockState {
  studios?: typeof import('@/services/catalog').studios
  prompts?: typeof import('@/services/catalog').prompts
  exhibitions?: typeof import('@/services/catalog').exhibitions
  highlights?: Artwork[]
  artists?: { id: string; name: string; workCount: number; previewWorks: { id: string; title: string; image: string }[] }[]
  authVersion: number
  works: Artwork[]
  members: Member[]
  userId: string | null
  likes: Record<string, string[]>
  comments: Record<string, Entry[]>
  messages: Record<string, Entry[]>
  joined: Record<string, string[]>
  submissions: Record<string, { authorId: string; workId: string }[]>
  transactions: { id: string; authorId: string; workId: string; price: number; type: '구매 요청' | '입찰'; date: string }[]
  journal: Record<string, Entry[]>
  postViews?: { day: string; keys: string[] }
}

export type MockChange = (state: MockState) => MockState

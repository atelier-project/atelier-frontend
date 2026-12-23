import type { Artwork, Member } from './artwork'

interface Entry {
  id: string
  authorId: string
  text: string
  likes?: number
  liked?: boolean
  likedBy?: string[]
}

export interface ProfileDetails {
  headline: string
  about: string
  medium: string
  region: string
  sns: string
}

export interface StudioInfo {
  id: string
  name: string
  region: string
  description: string
  image: string
  detailImage?: string
  meeting: string
  members: number
  works: string[]
}

export interface MockState {
  profiles?: Record<string, ProfileDetails>
  studios?: StudioInfo[]
  studioCounts?: Record<string, number>
  galleries?: Record<string, string[]>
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

export type ArtworkType = 'community' | 'sale' | 'auction'

export interface Artwork {
  id: string
  authorId: string
  remote?: boolean
  genre?: string
  imageIds?: string[]
  comments?: number
  title: string
  description: string
  images: string[]
  type: ArtworkType
  likes: number
  views: number
  price: number
  endsAt?: string
  createdAt?: string
  updatedAt?: string
}

export interface Member {
  id: string
  name: string
  email?: string
  avatarUrl?: string
  bio: string
}

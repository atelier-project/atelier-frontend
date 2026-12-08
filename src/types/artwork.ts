export type ArtworkType = 'community' | 'sale' | 'auction'

export interface Artwork {
  id: string
  authorId: string
  title: string
  description: string
  images: string[]
  type: ArtworkType
  likes: number
  views: number
  price: number
  endsAt?: string
}

export interface Member {
  id: string
  name: string
  email?: string
  bio: string
}

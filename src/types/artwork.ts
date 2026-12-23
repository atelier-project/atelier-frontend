export type ArtworkType = 'community' | 'sale' | 'auction'

export interface Artwork {
  id: string
  authorId: string
  remote?: boolean
  reserved?: boolean
  sold?: boolean
  marketSeed?: boolean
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
  startingPrice?: number
  buyNow?: number
  closed?: boolean
  condition?: string
  delivery?: string
  location?: string
  dimensions?: string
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

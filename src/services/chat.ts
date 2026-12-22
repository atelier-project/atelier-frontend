import { authHref } from '@/utils/auth-navigation'

export const canChat = (id: string) => /^-?\d+$/.test(id) && id !== '-11006'

export function startChat(peer: string, postId?: string) {
  const event = new CustomEvent('atelier-chat', { detail: { peer, postId }, cancelable: true })
  if (window.dispatchEvent(event)) location.hash = authHref('login')
}

export function showInquiries(postId: string) {
  window.dispatchEvent(new CustomEvent('atelier-inquiries', { detail: postId }))
}

export type Room = {
  id: number
  peer: string
  name: string
  avatar?: string
  postId?: string
  title?: string
  kind: 'direct' | 'sale' | 'auction'
  preview?: string
  sentAt?: string
  unread: number
  peerRead: number
  selected: boolean
}
export type Message = { id: number; sender: string; body: string; sentAt: string }

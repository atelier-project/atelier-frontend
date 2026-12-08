import { useMasonryItem } from '@/hooks/useMasonryItem'
import type { ReactNode } from 'react'

export function FeedMasonry({ children, busy = false, className = '' }: { children: ReactNode; busy?: boolean; className?: string }) {
  return (
    <div className={`feed-grid ${className}`} data-masonry={typeof ResizeObserver !== 'undefined' || undefined} aria-busy={busy}>
      {children}
    </div>
  )
}

export function FeedMasonryItem({ children }: { children: ReactNode }) {
  const { item, content } = useMasonryItem()
  return <div ref={item}><div className="feed-grid-item" ref={content}>{children}</div></div>
}

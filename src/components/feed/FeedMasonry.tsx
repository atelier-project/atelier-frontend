import { component, view } from '@/vue/render'
import { useMasonryItem } from '@/hooks/useMasonryItem'
import type { VNodeChild } from 'vue'

export const FeedMasonry = component(function FeedMasonry({ children, busy = false, className = '' }: { children: VNodeChild; busy?: boolean; className?: string }) {
  return (
    <div className={`feed-grid ${className}`} data-masonry={typeof ResizeObserver !== 'undefined' || undefined} aria-busy={busy}>
      {children}
    </div>
  )
})

export const FeedMasonryItem = component(function FeedMasonryItem({ children }: { children: VNodeChild }) {
  const { item, content } = useMasonryItem()
  return <div ref={item}><div className="feed-grid-item" ref={content}>{children}</div></div>
})

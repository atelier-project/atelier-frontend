import { component, view } from '@/vue/render'
import { Skeleton } from '@/components/ui/skeleton'

export const FeedPostSkeleton = component(function FeedPostSkeleton({ ratio = 4 / 3 }: { ratio?: number }) {
  return (
    <div className="feed-post" data-has-cover={ratio > 0} aria-hidden="true">
      {ratio > 0 && <Skeleton className="feed-cover" ratio={ratio} />}
      <div className="feed-post-info">
        <Skeleton className="skeleton-title" />
        <div className="feed-post-header"><Skeleton className="skeleton-label" /><Skeleton className="skeleton-label" /></div>
        <Skeleton className="skeleton-line" />
        <div className="feed-post-footer"><Skeleton className="skeleton-label" /></div>
      </div>
    </div>
  )
})

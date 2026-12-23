import { component, view } from '@/vue/render'
import { FeedMasonry, FeedMasonryItem } from '@/components/feed/FeedMasonry'
import { FeedPostSkeleton } from '@/components/feed/FeedPostSkeleton'
import { Skeleton } from '@/components/ui/skeleton'

export const ScreenSkeleton = component(function ScreenSkeleton({ page }: { page?: string }) {
  const collection = page === 'works' || page === 'exhibition'
  const form = page === 'login' || page === 'signup' || page === 'compose'

  if (!page) {
    return (
      <main id="main" className="atelier-home" aria-busy="true" aria-label="홈을 불러오는 중">
        <div className="artistic-hero"><Skeleton className="skeleton-hero" /></div>
        <div className="wrap skeleton-section">
          <div className="feature-tiles">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="skeleton-shortcut" />)}</div>
          <Skeleton className="skeleton-title" />
          <div className="contest-strip">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="contest-preview-image" />)}</div>
        </div>
        <section className="wrap featured-artists">
          <Skeleton className="skeleton-title" />
          <div className="artist-strip">{Array.from({ length: 4 }, (_, index) => <div key={index} className="skeleton-stack"><Skeleton className="skeleton-tile" /><Skeleton className="skeleton-label" /></div>)}</div>
        </section>
        <FeedMasonry className="wrap" busy>
          {Array.from({ length: 4 }, (_, index) => <FeedMasonryItem key={index}><FeedPostSkeleton /></FeedMasonryItem>)}
        </FeedMasonry>
      </main>
    )
  }

  return (
    <main id="main" className={'wrap section skeleton-screen' + (form ? ' skeleton-form' : '')} aria-busy="true" aria-label="화면을 불러오는 중">
      <Skeleton className="skeleton-title" />
      <Skeleton className="skeleton-line" />
      {collection && <div className="art-grid">
        {Array.from({ length: 4 }, (_, index) => <div className="skeleton-stack" key={index}>
          <Skeleton className="skeleton-tile" /><Skeleton className="skeleton-label" />
        </div>)}
      </div>}
      {page === 'artwork' && <div className="work-detail-grid">
        <Skeleton className="skeleton-artwork" />
        <div className="skeleton-stack"><Skeleton className="skeleton-title" /><Skeleton className="skeleton-line" /><Skeleton className="skeleton-label" /></div>
      </div>}
      {!collection && page !== 'artwork' && <div className="skeleton-stack">
        {!form && <Skeleton className="skeleton-banner" />}
        {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className={form ? 'skeleton-field' : 'skeleton-line'} />)}
      </div>}
    </main>
  )
})

import { FeedMasonry, FeedMasonryItem } from '@/components/FeedMasonry'

function Block({ className = '', ratio }: { className?: string; ratio?: number }) {
  return <span className={'skeleton-block ' + className} style={ratio ? { aspectRatio: ratio } : undefined} aria-hidden="true" />
}

export function FeedPostSkeleton({ ratio = 4 / 3 }: { ratio?: number }) {
  return (
    <div className="feed-post" data-has-cover={ratio > 0} aria-hidden="true">
      {ratio > 0 && <Block className="feed-cover" ratio={ratio} />}
      <div className="feed-post-info">
        <Block className="skeleton-title" />
        <div className="feed-post-header"><Block className="skeleton-label" /><Block className="skeleton-label" /></div>
        <Block className="skeleton-line" />
        <div className="feed-post-footer"><Block className="skeleton-label" /></div>
      </div>
    </div>
  )
}

export function ScreenSkeleton({ page }: { page?: string }) {
  const collection = page === 'works' || page === 'exhibition'
  const form = page === 'login' || page === 'signup' || page === 'compose'

  if (!page) {
    return (
      <main id="main" className="atelier-home" aria-busy="true" aria-label="홈을 불러오는 중">
        <div className="artistic-hero"><Block className="skeleton-hero" /></div>
        <div className="wrap skeleton-section">
          <div className="feature-tiles">{Array.from({ length: 4 }, (_, index) => <Block key={index} className="skeleton-shortcut" />)}</div>
          <Block className="skeleton-title" />
          <div className="contest-strip">{Array.from({ length: 4 }, (_, index) => <Block key={index} className="contest-preview-image" />)}</div>
        </div>
        <section className="wrap featured-artists">
          <Block className="skeleton-title" />
          <div className="artist-strip">{Array.from({ length: 4 }, (_, index) => <div key={index} className="skeleton-stack"><Block className="skeleton-tile" /><Block className="skeleton-label" /></div>)}</div>
        </section>
        <FeedMasonry className="wrap" busy>
          {Array.from({ length: 4 }, (_, index) => <FeedMasonryItem key={index}><FeedPostSkeleton /></FeedMasonryItem>)}
        </FeedMasonry>
      </main>
    )
  }

  return (
    <main id="main" className={'wrap section skeleton-screen' + (form ? ' skeleton-form' : '')} aria-busy="true" aria-label="화면을 불러오는 중">
      <Block className="skeleton-title" />
      <Block className="skeleton-line" />
      {collection && <div className="art-grid">
        {Array.from({ length: 4 }, (_, index) => <div className="skeleton-stack" key={index}>
          <Block className="skeleton-tile" /><Block className="skeleton-label" />
        </div>)}
      </div>}
      {page === 'artwork' && <div className="work-detail-grid">
        <Block className="skeleton-artwork" />
        <div className="skeleton-stack"><Block className="skeleton-title" /><Block className="skeleton-line" /><Block className="skeleton-label" /></div>
      </div>}
      {!collection && page !== 'artwork' && <div className="skeleton-stack">
        {!form && <Block className="skeleton-banner" />}
        {Array.from({ length: 3 }, (_, index) => <Block key={index} className={form ? 'skeleton-field' : 'skeleton-line'} />)}
      </div>}
    </main>
  )
}

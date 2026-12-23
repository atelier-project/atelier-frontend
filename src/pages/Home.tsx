import { component, view, Fragment, useCallback, useEffect, useRef, useState } from '@/vue/render'
import { Button } from "@/components/ui/button"
import { Award, ChevronRight, MapPin, MessageCircle, MessagesSquare, Paintbrush, Users } from '@lucide/vue'
import { PaintHeart } from '@/components/artwork/PaintHeart'

import { art, artworkPhotoRatio, backgrounds, categories, studios } from '@/services/catalog'
import { won } from '@/utils/format'
import { ContestEntries } from '@/components/contest/ContestEntries'
import { FeedMasonry, FeedMasonryItem } from '@/components/feed/FeedMasonry'
import { LoadingImage } from '@/components/shared/LoadingImage'
import { RankedExhibition } from '@/components/exhibition/RankedExhibition'
import { FeedPostSkeleton } from '@/components/feed/FeedPostSkeleton'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

const ArtisticBackground = component(function ArtisticBackground() {
  const [slide, setSlide] = useState({ current: 0, previous: -1 })
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (!motion.matches && !document.hidden) {
        setSlide(({ current }) => ({ current: (current + 1) % backgrounds.length, previous: current }))
      }
    }, 8000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <section className="artistic-hero" aria-label="Artistic Background">
      {backgrounds.map(([name], index) => (
        <div key={name} className="artistic-hero-image" data-slide={index === slide.current ? 'current' : index === slide.previous ? 'previous' : undefined}>
          <LoadingImage src={art(name)} alt="" fetchpriority={index === 0 ? 'high' : 'low'} />
        </div>
      ))}
      <div className="wrap">
        <div className="artistic-hero-content">
          <h1>예술이 머무는<br />우리의 공간.</h1>
          <p>작품을 나누고, 함께 그리며, 새로운 시선을 만나는 곳.</p>
          <div className="actions">
            <Button paintKey="home-community" asChild size="lg"><a href="#/works/community">커뮤니티 둘러보기 <span aria-hidden="true">↗</span></a></Button>
            <Button paintKey="home-exhibitions" asChild size="lg" variant="outline"><a href="#exhibitions">우수작 보기 <span aria-hidden="true">→</span></a></Button>
          </div>
        </div>
      </div>
    </section>
  )
})

const feedFilters = ['all', 'community', 'sale'] as const
type FeedFilter = (typeof feedFilters)[number]
const feedPageSize = 4

const homeSections = {
  community: { title: '커뮤니티', Icon: MessagesSquare },
  studios: { title: '작업실', Icon: Users },
  contest: { title: '월간 미술대회', Icon: Paintbrush },
  excellent: { title: '이달의 우수작', Icon: Award },
} as const

type HomeSection = keyof typeof homeSections

const StudioHighlights = component(function StudioHighlights({ state }: { state: MockState }) {
  return (
    <>
      <p className="studio-intro">함께 그림을 그리고 서로의 작업을 나누는 모임이에요.</p>
      <div className="studio-strip">
        {(state.studios ?? studios).map((studio) => (
          <a key={studio.id} className="studio-preview" href={'#/studio/' + studio.id}>
            <div className="studio-preview-image"><LoadingImage src={studio.image} alt="" loading="lazy" /></div>
            <div className="studio-preview-copy">
              <span><MapPin size={13} aria-hidden="true" /> {studio.region} · 멤버 {(state.studioCounts?.[studio.id] ?? studio.members) + (state.joined[studio.id]?.length ?? 0)}명</span>
              <h3>{studio.name}</h3>
              <p><span>{studio.description}</span></p>
            </div>
          </a>
        ))}
      </div>
    </>
  )
})

const HomeHighlights = component(function HomeHighlights({ state, section }: { state: MockState; section: HomeSection }) {
  if (section === 'community') return null
  const isExcellent = section === 'excellent'
  const allHref = section === 'studios' ? '#/studios' : '#/prompt/contest'

  return (
    <section id={isExcellent ? 'exhibitions' : 'home-highlights'} className={isExcellent ? 'home-exhibition' : 'home-highlights'} aria-labelledby="home-highlights-title">
      <div className="home-section-heading">
        <h2 id="home-highlights-title">{isExcellent ? homeSections.excellent.title : section === 'contest' ? '월간 미술대회 참가작' : '작업실'}</h2>
        {!isExcellent && <a className="home-section-link" href={allHref}>
          {section === 'contest' ? '대회 안내 및 참여' : '전체 보기'} <ChevronRight size={16} aria-hidden="true" />
        </a>}
      </div>
      {section === 'contest' && <ContestEntries state={state} limit={4} />}
      {section === 'studios' && <StudioHighlights state={state} />}
      {isExcellent && <RankedExhibition state={state} />}
    </section>
  )
})

const FeaturedArtists = component(function FeaturedArtists({ state }: { state: MockState }) {
  const artists = state.members.flatMap((member) => {
    const works = state.works.filter((work) => work.authorId === member.id && work.images.length > 0)
    return works.length ? [{ member, previewWorks: works.slice(0, 3), workCount: works.length }] : []
  }).slice(0, 5)

  if (!artists.length) return null

  return (
    <section className="wrap featured-artists" aria-labelledby="featured-artists-title">
      <div className="home-section-heading">
        <h2 id="featured-artists-title">주목할 아티스트</h2>
      </div>
      <div className="artist-strip">
        {artists.map(({ member, previewWorks, workCount }) => (
          <a key={member.id} className="artist-preview" href={'#/profile/' + member.id}>
            <div className="artist-collage" data-count={previewWorks.length}>
              {previewWorks.map((work) => <LoadingImage key={work.id} src={work.images[0]} alt="" loading="lazy" />)}
            </div>
            <div className="artist-preview-info">
              <span className="artist-avatar" aria-hidden="true">{member.avatarUrl ? <img src={member.avatarUrl} alt="" className="size-full rounded-full object-cover" /> : member.name.slice(0, 1)}</span>
              <div>
                <h3>{member.name}</h3>
                <span>등록 작품 {workCount}점</span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
})

const FeedPost = component(function FeedPost({ work, state, onLike }: { work: Artwork; state: MockState; onLike: () => void }) {
  const href = '#/artwork/' + work.id
  const author = state.members.find((member) => member.id === work.authorId)
  const likes = state.likes[work.id] ?? []
  const liked = state.userId !== null && likes.includes(state.userId)
  const comments = work.comments ?? state.comments[work.id]?.length ?? 0
  const cover = work.images[0]
  const remaining = work.images.length - 1

  return (
    <article className="feed-post" data-has-cover={Boolean(cover)}>
      {cover && (
        <a href={href} className="feed-cover" aria-label={work.title + ' 사진 ' + work.images.length + '장 보기'}>
          <LoadingImage src={cover} alt="" loading="lazy" style={{ aspectRatio: `auto ${artworkPhotoRatio(cover)}` }} />
          {remaining > 0 && <span className="feed-photo-count" aria-hidden="true">+{remaining}</span>}
        </a>
      )}
      <div className="feed-post-info">
        <h3><a href={href}>{work.title}</a></h3>
        <div className="feed-post-header">
          {author && <a className="feed-author" href={'#/profile/' + author.id}>{author.name}</a>}
          <span className="feed-badge" data-type={work.type}>{categories[work.type]}</span>
        </div>
        {work.description && <p className="feed-post-description">{work.description}</p>}
        <div className="feed-post-footer">
          <div className="feed-reactions">
            <button type="button" aria-label={work.title + ' 좋아요 ' + (work.likes + likes.length)} aria-pressed={liked} onClick={onLike}>
              <PaintHeart liked={liked} /> {work.likes + likes.length}
            </button>
            <a href={href} aria-label={'댓글 ' + comments + '개, 게시물 보기'}>
              <MessageCircle size={16} aria-hidden="true" /> {comments}
            </a>
          </div>
          {work.type !== 'community' && <strong>{work.type === 'auction' ? '현재 입찰가 ' : ''}{won(work.price)}</strong>}
        </div>
      </div>
    </article>
  )
})

const HomeFeed = component(function HomeFeed({ state, initialFilter, toggleLike }: {
  state: MockState
  initialFilter: FeedFilter
  toggleLike: (work: Artwork) => void
}) {
  const [filter, setFilter] = useState(initialFilter)
  const [limit, setLimit] = useState(feedPageSize)
  const [loading, setLoading] = useState(false)
  const more = useRef<HTMLDivElement>(null)
  const pending = useRef<number | undefined>(undefined)
  const posts = state.works.filter((work) => filter === 'all' || work.type === filter)
  const hasMore = posts.length > limit

  const loadMore = useCallback(() => {
    if (pending.current !== undefined) return
    setLoading(true)
    // Give the local mock request a loading state without delaying the first page.
    pending.current = window.setTimeout(() => {
      pending.current = undefined
      setLimit((current) => current + feedPageSize)
      setLoading(false)
    }, 550)
  }, [])

  useEffect(() => () => window.clearTimeout(pending.current), [])

  useEffect(() => {
    const target = more.current
    if (!target || !hasMore || loading || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      loadMore()
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [filter, hasMore, loading, loadMore])

  return (
    <section id="feed" className="home-feed" aria-labelledby="feed-title">
      <div className="wrap">
        <div className="home-section-heading">
          <h2 id="feed-title">작품 피드</h2>
          {state.userId && <a href="#/compose" className="text-link">작품 등록 <span aria-hidden="true">＋</span></a>}
        </div>
        <div className="feed-filters" role="group" aria-label="피드 게시물 유형">
          {feedFilters.map((type) => (
            <button key={type} type="button" aria-pressed={filter === type} onClick={() => {
              if (filter === type) return
              window.clearTimeout(pending.current)
              pending.current = undefined
              setLoading(false)
              setFilter(type)
              setLimit(feedPageSize)
            }}>{categories[type]}</button>
          ))}
        </div>
        <p className="sr-only" role="status">{loading ? '게시물을 불러오는 중' : `${posts.length}개 중 ${Math.min(limit, posts.length)}개 표시`}</p>
        {posts.length === 0 && <p className="feed-end">등록된 게시물이 없어요.</p>}
        <FeedMasonry busy={loading}>
          {posts.slice(0, limit).map((work) => (
            <FeedMasonryItem key={work.id}><FeedPost work={work} state={state} onLike={() => toggleLike(work)} /></FeedMasonryItem>
          ))}
          {loading && posts.slice(limit, limit + feedPageSize).map((work) => (
            <FeedMasonryItem key={work.id}>
              <FeedPostSkeleton ratio={work.images[0] ? artworkPhotoRatio(work.images[0]) : 0} />
            </FeedMasonryItem>
          ))}
        </FeedMasonry>
        {hasMore && (
          <div className="feed-more" ref={more}>
            <Button variant="outline" disabled={loading} onClick={loadMore}>{loading ? '불러오는 중' : '더 보기'}</Button>
          </div>
        )}
        {!hasMore && posts.length > feedPageSize && <p className="feed-end">모든 게시물을 봤어요.</p>}
      </div>
    </section>
  )
})

export const Home = component(function Home({ state, anchor, toggleLike }: { state: MockState; anchor: string; toggleLike: (work: Artwork) => void }) {
  const [selection, setSelection] = useState<{ anchor: string; section: HomeSection }>()
  const [feedJump, setFeedJump] = useState(0)
  const section = selection?.anchor === anchor ? selection.section
    : anchor === 'exhibitions' ? 'excellent'
      : anchor === 'community' ? 'community' : 'contest'

  useEffect(() => {
    if (!anchor) return
    const target = anchor === 'works' || anchor === 'community' ? 'feed' : anchor
    document.getElementById(target)?.scrollIntoView()
  }, [anchor])

  useEffect(() => {
    if (!feedJump) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('feed')?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' })
  }, [feedJump])

  return (
    <main id="main" className="atelier-home" data-feed-jump={feedJump > 0}>
      <ArtisticBackground />
      <div id="discovery" className="wrap">
        <nav id="features" className="feature-tiles" aria-label="아틀리에 둘러보기">
          {(Object.keys(homeSections) as HomeSection[]).map((key) => {
            const { title, Icon } = homeSections[key]
            return (
              <button key={key} type="button" className="feature-tile" data-section={key} aria-pressed={section === key} aria-controls={key === 'community' ? 'feed' : key === 'excellent' ? 'exhibitions' : 'home-highlights'} onClick={() => {
                setSelection({ anchor, section: key })
                if (key === 'community') setFeedJump((count) => count + 1)
              }}>
                <span className="feature-label"><Icon size={21} aria-hidden="true" />{title}</span>
              </button>
            )
          })}
        </nav>
        <HomeHighlights state={state} section={section} />
      </div>
      <FeaturedArtists state={state} />
      <HomeFeed key={anchor + ':' + feedJump} state={state} initialFilter={section === 'community' ? 'community' : 'all'} toggleLike={toggleLike} />
    </main>
  )
})

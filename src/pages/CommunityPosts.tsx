import { component, view, useEffect, useRef, useState } from '@/vue/render'
import { CommunitySidebar } from '@/components/shared/CommunitySidebar'

import { Eye, Plus } from '@lucide/vue'
import { BrowseSort } from '@/components/shared/BrowseSort'
import { ArtworkLikeButton } from '@/components/artwork/ArtworkLikeButton'
import { PostGallery } from '@/components/artwork/PostGallery'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { Button } from '@/components/ui/button'
import { BrowseHeader } from '@/components/shared/BrowseHeader'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

const pageSize = 24
type PostSort = 'latest' | 'likes' | 'views'

const sortLabels: Record<PostSort, string> = { latest: '최신순', likes: '좋아요순', views: '조회수순' }

export const CommunityPosts = component(function CommunityPosts({ state, toggleLike, popularOnly }: { popularOnly: boolean; state: MockState; toggleLike: (work: Artwork) => void }) {
  const [sort, setSort] = useState<PostSort>(popularOnly ? 'likes' : 'latest')
  const [query, setQuery] = useState('')
  const [multiplePhotos, setMultiplePhotos] = useState(false)
  const [limit, setLimit] = useState(pageSize)
  const more = useRef<HTMLDivElement>(null)
  const likeCount = (work: Artwork) => work.likes + (state.likes[work.id]?.length ?? 0)
  const members = new Map(state.members.map((member) => [member.id, member]))
  const searchTerms = query.normalize('NFC').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const works = state.works.filter((work) => {
    if (work.type !== 'community' || (multiplePhotos && work.images.length < 2) || (popularOnly && !likeCount(work))) return false
    const searchText = [work.title, work.genre, work.description, members.get(work.authorId)?.name].join(' ').normalize('NFC').toLowerCase()
    return searchTerms.every((term) => searchText.includes(term))
  }).sort((first, second) => {
    const latestFirst = (second.createdAt ?? '').localeCompare(first.createdAt ?? '')
    if (sort === 'likes') return likeCount(second) - likeCount(first) || latestFirst
    if (sort === 'views') return second.views - first.views || latestFirst
    return latestFirst
  })
  const hasMore = limit < works.length

  useEffect(() => {
    if (!hasMore || !more.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect()
        setLimit(limit + pageSize)
      }
    }, { rootMargin: '240px' })
    observer.observe(more.current)
    return () => observer.disconnect()
  }, [hasMore, limit])

  return (
    <main id="main" className="wrap section community-posts">
      <CommunitySidebar state={state} popularOnly={popularOnly} />
      <div className="community-posts-content">
        <BrowseHeader
          title={popularOnly ? "인기 게시글" : "커뮤니티 게시글"}
          placeholder={"제목, 내용 또는 작성자 이름"}
          query={query}
          onQueryChange={(value) => {
            setQuery(value)
            setLimit(pageSize)
          }}
          action={state.userId ? <Button asChild><a href="#/compose"><Plus /> {"글쓰기"}</a></Button> : undefined}
        >
          <div className="browse-toolbar-start">
            <div className="browse-filters" role="group" aria-label={"게시글 사진 필터"}>
              {[false, true].map((filter) => (
                <Button key={String(filter)} type="button" variant="ghost" size="sm" aria-pressed={multiplePhotos === filter} onClick={() => {
                  setMultiplePhotos(filter)
                  setLimit(pageSize)
                }}>{filter ? "사진 여러 장" : "전체 게시글"}</Button>
              ))}
            </div>
            <span role="status">{"게시글"} {works.length}{"개"}</span>
          </div>
          <BrowseSort labels={sortLabels} value={sort} onChange={value => { setSort(value); setLimit(pageSize) }} />
        </BrowseHeader>
        {works.length === 0 && <EmptyMessage>{searchTerms.length || multiplePhotos || popularOnly ? "조건에 맞는 게시글이 없어요." : "아직 등록된 게시글이 없어요."}</EmptyMessage>}
        <div className="browse-grid">
          {works.slice(0, limit).map((work) => {
            const author = members.get(work.authorId)
            const avatarUrl = author?.avatarUrl
            const liked = state.userId !== null && (state.likes[work.id] ?? []).includes(state.userId)
            const href = `#/artwork/${work.id}`
            return (
              <article className="community-post-card" key={work.id}>
                <PostGallery work={work} href={href} />
                <div className="community-post-card-body">
                  <h2><a href={href}>{work.title}</a></h2>
                  <div className="community-post-card-meta">
                    {author ? (
                      <a className="text-link community-post-author" href={`#/profile/${author.id}`}>
                        <span className="community-post-avatar" aria-hidden="true">
                          {author.name.slice(0, 1)}
                          {avatarUrl && <img src={avatarUrl} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true }} />}
                        </span>
                        <span>{author.name}</span>
                      </a>
                    ) : <span>{"알 수 없는 작성자"}</span>}
                    <div className="community-post-stats">
                      <ArtworkLikeButton liked={liked} label={`좋아요 ${likeCount(work)}`} onClick={() => toggleLike(work)}>
                        {likeCount(work)}
                      </ArtworkLikeButton>
                      <span><Eye size={16} aria-hidden="true" /><span className="sr-only">{"조회수"} </span>{work.views}</span>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
        {hasMore && <div className="community-posts-more" ref={more}>
          <Button variant="outline" onClick={() => setLimit(limit + pageSize)}>{"게시글 더 보기"}</Button>
        </div>}
      </div>
    </main>
  )
})

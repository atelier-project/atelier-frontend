import { api } from '@/services/api'
import { mergePosts, type PostPage } from '@/services/community'
import { CommunitySidebar } from '@/components/shared/CommunitySidebar'
import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Eye, Plus } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { PaintHeart } from '@/components/artwork/PaintHeart'
import { PostGallery } from '@/components/artwork/PostGallery'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { Button } from '@/components/ui/button'
import { BrowseHeader } from '@/components/shared/BrowseHeader'
import { members as sampleMembers } from '@/services/catalog'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

const pageSize = 24
type PostSort = 'latest' | 'likes' | 'views'

const sortLabels: Record<PostSort, string> = { latest: '최신순', likes: '좋아요순', views: '조회수순' }
const sampleAvatars = new Map(sampleMembers.map((member) => [member.id, member.avatarUrl]))
export function CommunityPosts({ state: base, toggleLike, popularOnly, revision }: { revision: number; popularOnly: boolean; state: MockState; toggleLike: (work: Artwork) => void }) {
  const [sort, setSort] = useState<PostSort>(popularOnly ? 'likes' : 'latest')
  const [query, setQuery] = useState('')
  const [multiplePhotos, setMultiplePhotos] = useState(false)
  const [limit, setLimit] = useState(pageSize)
  const more = useRef<HTMLDivElement>(null)
  const [result, setResult] = useState<{ key: string; data: PostPage }>()
  const loaded = useRef<{ key: string; revision: number; pages: PostPage[] } | null>(null)
  const [error, setError] = useState('')
  const key = new URLSearchParams({ keyword: query, sort, multiplePhotos: String(multiplePhotos),
    popularOnly: String(popularOnly), format: 'screen', size: String(pageSize) }).toString()
  const data = result?.key === key ? result.data : undefined
  const state = mergePosts(base, data?.content ?? [])
  const works = state.works
  const likeCount = (work: Artwork) => work.likes + (state.likes[work.id]?.length ?? 0)
  const members = new Map(state.members.map(member => [member.id, member]))
  const hasMore = Boolean(data?.hasNext && works.length >= limit)
  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      try {
        const cached = loaded.current
        const pages = cached?.key === key && cached.revision === revision ? cached.pages.slice(0, limit / pageSize) : []
        while (pages.length < limit / pageSize) {
          const next = await api<PostPage>('/posts?' + key + '&page=' + pages.length, 'GET', undefined, controller.signal)
          pages.push(next)
          if (!next.hasNext) break
        }
        if (!controller.signal.aborted) {
          loaded.current = { key, revision, pages }
          setResult({ key, data: { ...pages[pages.length - 1], content: pages.flatMap(p => p.content) } })
          setError('')
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : '목록을 불러올 수 없어요.')
      }
    }, 180)
    return () => { clearTimeout(timeout); controller.abort() }
  }, [key, limit, revision])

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
          title={popularOnly ? '인기 게시글' : '커뮤니티 게시글'}
          placeholder="제목, 내용 또는 작성자 이름"
          query={query}
          onQueryChange={(value) => {
            setQuery(value)
            setLimit(pageSize)
          }}
          action={state.userId ? <Button asChild><a href="#/compose"><Plus /> 글쓰기</a></Button> : undefined}
        >
          <div className="browse-toolbar-start">
            <div className="browse-filters" role="group" aria-label="게시글 사진 필터">
              {[false, true].map((filter) => (
                <Button key={String(filter)} type="button" variant="ghost" size="sm" aria-pressed={multiplePhotos === filter} onClick={() => {
                  setMultiplePhotos(filter)
                  setLimit(pageSize)
                }}>{filter ? '사진 여러 장' : '전체 게시글'}</Button>
              ))}
            </div>
            <span role="status">게시글 {data?.totalElements ?? 0}개</span>
          </div>
          <div className="community-posts-toolbar-end">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger type="button" className="community-posts-sort" aria-label={`게시글 정렬: ${sortLabels[sort]}`}>
                {sortLabels[sort]} <ChevronDown size={14} aria-hidden="true" />
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="community-posts-sort-menu" align="end" sideOffset={4}>
                  <DropdownMenu.RadioGroup value={sort} onValueChange={(value) => {
                    setSort(value as PostSort)
                    setLimit(pageSize)
                  }}>
                    {Object.entries(sortLabels).map(([value, label]) => (
                      <DropdownMenu.RadioItem className="community-posts-sort-option" key={value} value={value}>
                        {label}
                        <DropdownMenu.ItemIndicator><Check size={14} aria-hidden="true" /></DropdownMenu.ItemIndicator>
                      </DropdownMenu.RadioItem>
                    ))}
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </BrowseHeader>
        {error && <p role="alert">{error}</p>}
        {!data && !error && <p role="status">불러오는 중…</p>}
        {data && works.length === 0 && <EmptyMessage>{query.trim() || multiplePhotos || popularOnly ? '조건에 맞는 게시글이 없어요.' : '아직 등록된 게시글이 없어요.'}</EmptyMessage>}
        <div className="browse-grid">
          {works.slice(0, limit).map((work) => {
            const author = members.get(work.authorId)
            const avatarUrl = author?.avatarUrl ?? sampleAvatars.get(work.authorId)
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
                    ) : <span>알 수 없는 작성자</span>}
                    <div className="community-post-stats">
                      <Button type="button" variant="ghost" size="sm" aria-pressed={liked} aria-label={`좋아요 ${likeCount(work)}`} onClick={() => toggleLike(work)}>
                        <PaintHeart liked={liked} /> {likeCount(work)}
                      </Button>
                      <span><Eye size={16} aria-hidden="true" /><span className="sr-only">조회수 </span>{work.views}</span>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
        {hasMore && <div className="community-posts-more" ref={more}>
          <Button variant="outline" onClick={() => setLimit(limit + pageSize)}>게시글 더 보기</Button>
        </div>}
      </div>
    </main>
  )
}

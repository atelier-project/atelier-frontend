import { component, view, useEffect, useState } from '@/vue/render'

import { Plus } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { ArtworkCard } from '@/components/artwork/ArtworkCard'
import { BrowseSort } from '@/components/shared/BrowseSort'
import { BrowseHeader } from '@/components/shared/BrowseHeader'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { categories } from '@/services/catalog'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

type Filter = keyof typeof categories

const marketFilters = ['sale', 'auction'] as const

export const Works = component(function Works({ state, filter, toggleLike }: {
  state: MockState
  filter: Filter
  toggleLike: (work: Artwork) => void
}) {
  const [query, setQuery] = useState('')
  const [available, setAvailable] = useState(false)
  const [sort, setSort] = useState('latest')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (filter !== 'auction') return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
      return () => clearInterval(timer)
  }, [filter])
  const labels: Record<string, string> = { latest: "최신순", low: "낮은 가격순", high: "높은 가격순", likes: "관심순" }
  if (filter === 'auction') labels.end = "마감 임박순"
  const market = filter === 'sale' || filter === 'auction'
  const filters = Object.keys(categories) as Filter[]
  const search = query.trim().normalize().toLowerCase()
  const authors = new Map(state.members.map(({ id, name }) => [id, name]))
  const works = state.works.filter((work) => (filter === 'all' || work.type === filter)
    && (!available || (!work.closed && !work.reserved && (!work.endsAt || Date.parse(work.endsAt) > now)))
    && `${work.title} ${authors.get(work.authorId) ?? ''}`.normalize().toLowerCase().includes(search))

  if (market) works.sort((a, b) => {
    if (sort === 'low') return a.price - b.price
    if (sort === 'high') return b.price - a.price
    if (sort === 'likes') return b.likes + (state.likes[b.id]?.length ?? 0) - a.likes - (state.likes[a.id]?.length ?? 0)
    if (sort === 'end') {
      const deadline = (w: Artwork) => w.closed || !w.endsAt || Date.parse(w.endsAt) <= now ? Infinity : Date.parse(w.endsAt)
      return deadline(a) - deadline(b)
    }
    return (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
  })

  return (
    <main id="main" className={market ? 'wrap section community-posts market-page' : 'wrap section browse-page'}>
      {market && <aside className="community-posts-sidebar">
        <nav aria-label={"아트마켓 탐색"}>
          <h2>{"아트마켓"}</h2>
          {marketFilters.map((type) => (
            <a key={type} href={`#/works/${type}`} aria-current={type === filter ? 'page' : undefined}>{categories[type]} {"작품"}</a>
          ))}
        </nav>
      </aside>}
      <div className="community-posts-content">
        <BrowseHeader
          title={market ? categories[filter] + " 작품" : "작품 둘러보기"}
          placeholder={"작품 제목 또는 작가 이름"}
          query={query}
          onQueryChange={setQuery}
          action={market || state.userId ? <Button asChild><a href={market ? '#/compose?type=' + filter : '#/compose'}><Plus /> {market ? categories[filter] + " 등록" : "작품 등록"}</a></Button> : undefined}
        >
          <div className="browse-toolbar-start">
            {market && <div className="browse-filters" role="group" aria-label={"거래 상태"}>
              {[false, true].map(value => <Button key={String(value)} size="sm" variant="ghost" aria-pressed={available === value} onClick={() => setAvailable(value)}>
                {value ? filter === 'sale' ? "판매 중" : "진행 중" : "전체 작품"}
              </Button>)}
            </div>}
            {!market && <nav className="browse-filters" aria-label={"작품 유형"}>
              {filters.map((type) => (
                <Button key={type} asChild variant="ghost" size="sm">
                  <a href={type === 'all' ? '#/works' : '#/works/' + type} aria-current={type === filter ? 'page' : undefined}>{categories[type]}</a>
                </Button>
              ))}
            </nav>}
            <span role="status">{"작품"} {works.length}{"개"}</span>
          </div>
          {market && <BrowseSort value={sort} labels={labels} onChange={setSort} />}
        </BrowseHeader>
        {works.length === 0 && <EmptyMessage>{search ? "검색 조건에 맞는 작품이 없어요." : "등록된 작품이 없어요."}</EmptyMessage>}
        <div className="browse-grid browse-art-grid">
          {works.map((work) => (
            <ArtworkCard key={work.id} work={work} state={state} onLike={() => toggleLike(work)} market={market} now={now} />
          ))}
        </div>
      </div>
    </main>
  )
})

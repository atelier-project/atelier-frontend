import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ArtworkCard } from '@/components/artwork/ArtworkCard'
import { BrowseHeader } from '@/components/shared/BrowseHeader'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { categories } from '@/services/display'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

type Filter = keyof typeof categories

const marketFilters = ['sale', 'auction'] as const

export function Works({ state, filter, toggleLike }: {
  state: MockState
  filter: Filter
  toggleLike: (work: Artwork) => void
}) {
  const [query, setQuery] = useState('')
  const market = filter === 'sale' || filter === 'auction'
  const filters = Object.keys(categories) as Filter[]
  const search = query.trim().normalize().toLowerCase()
  const authors = new Map(state.members.map(({ id, name }) => [id, name]))
  const works = state.works.filter((work) => (filter === 'all' || work.type === filter)
    && `${work.title} ${authors.get(work.authorId) ?? ''}`.normalize().toLowerCase().includes(search))

  return (
    <main id="main" className={market ? 'wrap section community-posts market-page' : 'wrap section browse-page'}>
      {market && <aside className="community-posts-sidebar">
        <nav aria-label="아트마켓 탐색">
          <h2>아트마켓</h2>
          {marketFilters.map((type) => (
            <a key={type} href={`#/works/${type}`} aria-current={type === filter ? 'page' : undefined}>{categories[type]} 작품</a>
          ))}
        </nav>
      </aside>}
      <div>
        <BrowseHeader
          title={market ? '아트마켓' : '작품 둘러보기'}
          placeholder="작품 제목 또는 작가 이름"
          query={query}
          onQueryChange={setQuery}
          action={state.userId ? <Button asChild><a href="#/compose"><Plus /> 작품 등록</a></Button> : undefined}
        >
          <div className="browse-toolbar-start">
            {!market && <nav className="browse-filters" aria-label="작품 유형">
              {filters.map((type) => (
                <Button key={type} asChild variant="ghost" size="sm">
                  <a href={type === 'all' ? '#/works' : '#/works/' + type} aria-current={type === filter ? 'page' : undefined}>{categories[type]}</a>
                </Button>
              ))}
            </nav>}
            <span role="status">작품 {works.length}개</span>
          </div>
        </BrowseHeader>
        {works.length === 0 && <EmptyMessage>{search ? '검색 조건에 맞는 작품이 없어요.' : '등록된 작품이 없어요.'}</EmptyMessage>}
        <div className="browse-grid browse-art-grid">
          {works.map((work) => (
            <ArtworkCard key={work.id} work={work} state={state} onLike={() => toggleLike(work)} market={market} />
          ))}
        </div>
      </div>
    </main>
  )
}

import { Button } from '@/components/ui/button'
import { ArtworkCard } from '@/components/artwork/ArtworkCard'
import { categories } from '@/services/catalog'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

type Filter = keyof typeof categories

function Heading({ english, title, description }: { english: string; title: string; description: string }) {
  return (
    <div className="section-heading">
      <p className="eyebrow"><span className="dash" aria-hidden="true" />{english}</p>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}

export function Works({ state, filter, toggleLike }: {
  state: MockState
  filter: Filter
  toggleLike: (work: Artwork) => void
}) {
  const works = state.works.filter((work) => filter === 'all' || work.type === filter)

  return (
    <main id="main" className="wrap section">
      <Heading english="THE ARTWORKS" title={filter === 'all' ? '작품 둘러보기' : categories[filter]} description="새로운 작품을 발견하고, 마음에 드는 한 점을 만나보세요." />
      <nav className="filter-bar" aria-label="작품 유형">
        <div className="work-filters">
          {(Object.keys(categories) as Filter[]).map((type) => (
            <Button key={type} asChild variant={type === filter ? 'secondary' : 'ghost'}>
              <a href={type === 'all' ? '#/works' : '#/works/' + type} aria-current={type === filter ? 'page' : undefined}>{categories[type]}</a>
            </Button>
          ))}
        </div>
        <a className="text-link" href="#/compose">작품 등록 <span aria-hidden="true">＋</span></a>
      </nav>
      {works.length === 0 && <p>등록된 작품이 없어요.</p>}
      <div className="art-grid">
        {works.map((work) => (
          <ArtworkCard key={work.id} work={work} state={state} onLike={() => toggleLike(work)} />
        ))}
      </div>
    </main>
  )
}

import { galleryCover } from '@/services/community'
import { CommunitySidebar } from '@/components/shared/CommunitySidebar'
import { useState } from 'react'
import { BrowseHeader } from '@/components/shared/BrowseHeader'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { LoadingImage } from '@/components/shared/LoadingImage'
import { Button } from '@/components/ui/button'
import { studios } from '@/services/catalog'
import type { MockState } from '@/types/mock-state'

const regions = [...new Set(studios.map((studio) => studio.region))]

export function Studios({ state }: { state: MockState }) {
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('')
  const search = query.trim().normalize().toLowerCase()
  const results = studios.filter((studio) => (!region || region === studio.region)
    && studio.name.normalize().toLowerCase().includes(search))

  return (
    <main id="main" className="wrap section community-posts">
      <CommunitySidebar state={state} />
      <div className="community-posts-content">
        <BrowseHeader title="작업실" placeholder="작업실 이름 검색" query={query} onQueryChange={setQuery}>
          <div className="browse-toolbar-start">
            <div className="browse-filters" role="group" aria-label="작업실 지역">
              {['', ...regions].map((value) => (
                <Button key={value} type="button" variant="ghost" size="sm" aria-pressed={region === value} onClick={() => setRegion(value)}>
                  {value || '전체 작업실'}
                </Button>
              ))}
            </div>
            <span role="status">작업실 {results.length}개</span>
          </div>
        </BrowseHeader>
        {results.length === 0 && <EmptyMessage>조건에 맞는 작업실이 없어요.</EmptyMessage>}
        <div className="browse-grid studio-browse-grid">
          {results.map((studio) => (
            <article key={studio.id} className="studio-browse-card">
              <a href={`#/studio/${studio.id}`}>
                <LoadingImage src={galleryCover(state, studio.id, studio.image)} alt="" loading="lazy" />
                <h2>{studio.name}</h2>
              </a>
              <p>{studio.meeting}</p>
              <p>멤버 {(state.studioCounts?.[studio.id] ?? studio.members) + (state.joined[studio.id]?.length ?? 0)}명</p>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}

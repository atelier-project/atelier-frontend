import { ArtworkCard, Empty } from './SharedUI'
import type { Artwork } from '@/types/artwork'
import type { ScreenProps } from '@/types/screen'

export function WorkGrid({ works, state, toggleLike }: ScreenProps & { works: Artwork[] }) {
  return works.length ? <div className="art-grid">
    {works.map((work) => <ArtworkCard key={work.id} work={work} state={state} onLike={() => toggleLike(work)} />)}
  </div> : <Empty>아직 등록된 작품이 없습니다.</Empty>
}

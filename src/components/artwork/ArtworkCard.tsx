import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { categories } from '@/services/catalog'
import { koreanTime, won } from '@/utils/format'
import { LoadingImage } from '@/components/shared/LoadingImage'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

export function ArtworkCard({ work, state, onLike }: { work: Artwork; state: MockState; onLike: () => void }) {
  const likes = state.likes[work.id] ?? []
  const liked = state.userId !== null && likes.includes(state.userId)

  return (
    <Card className="art-card overflow-hidden rounded-md py-0 gap-0">
      <a className="art-image" href={`#/artwork/${work.id}`}>
        <LoadingImage src={work.images[0]} alt={work.title} loading="lazy" />
        <Badge variant="secondary" className="work-type">{categories[work.type]}</Badge>
      </a>
      <CardContent className="art-copy">
        <h3><a href={`#/artwork/${work.id}`}>{work.title}</a></h3>
        <a className="muted" href={`#/profile/${work.authorId}`}>{state.members.find((member) => member.id === work.authorId)?.name}</a>
        <div className="art-meta">
          <Button variant="ghost" size="sm" className="like px-1" aria-label={`${work.title} 좋아요`} aria-pressed={liked} onClick={onLike}>{liked ? '♥' : '♡'} {work.likes + likes.length}</Button>
          <span>
            {work.type === 'community' ? `조회 ${work.views}` : <>
              {work.type === 'auction' && '현재 입찰가 '}
              <strong className="type-price">{won(work.price)}</strong>
            </>}
          </span>
        </div>
        {work.endsAt && <p className="muted">{koreanTime(work.endsAt)} 종료</p>}
      </CardContent>
    </Card>
  )
}

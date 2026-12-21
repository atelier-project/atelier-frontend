import { Heart, MessageCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { categories } from '@/services/catalog'
import { koreanTime, won } from '@/utils/format'
import { LoadingImage } from '@/components/shared/LoadingImage'
import { PaintHeart } from '@/components/artwork/PaintHeart'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

export function ArtworkCard({ work, state, onLike, market = false }: { work: Artwork; state: MockState; onLike: () => void; market?: boolean }) {
  const likes = state.likes[work.id] ?? []
  const likeCount = work.likes + likes.length
  const liked = state.userId !== null && likes.includes(state.userId)
  const author = state.members.find((member) => member.id === work.authorId)
  const href = `#/artwork/${work.id}`
  const likeButton = (
    <Button variant="ghost" size="sm" className={market ? 'market-card-like' : 'like px-1'} aria-label={`${work.title} 좋아요 ${likeCount}개`} aria-pressed={liked} onClick={onLike}>
      <PaintHeart liked={liked} />{!market && likeCount}
    </Button>
  )

  if (market) return (
    <article className="market-card">
      <div className="market-card-cover">
        <a className="art-image" href={href} aria-label={`${work.title} 상세 보기`}>
          <LoadingImage src={work.images[0]} alt="" loading="lazy" />
        </a>
        {likeButton}
      </div>
      <div className="market-card-summary">
        <p className="market-card-price">{work.type === 'auction' && <span>현재 입찰가 </span>}<strong>{won(work.price)}</strong></p>
        <div className="market-card-counts">
          <span><MessageCircle size={14} aria-hidden="true" /><span className="sr-only">채팅 </span>0</span>
          <span><Heart size={14} aria-hidden="true" /><span className="sr-only">좋아요 </span>{likeCount}</span>
        </div>
      </div>
      <h2><a href={href}>{work.title}</a></h2>
      <div className="market-card-meta">
        {author && <a className="text-link" href={`#/profile/${author.id}`}>{author.name}</a>}
        {work.endsAt && <span>{koreanTime(work.endsAt)} 종료</span>}
      </div>
    </article>
  )

  return (
    <Card className="art-card overflow-hidden rounded-md py-0 gap-0">
      <a className="art-image" href={`#/artwork/${work.id}`}>
        {work.images.length ? <LoadingImage src={work.images[0]} alt={work.title} loading="lazy" /> : <span className="art-card-text-cover"><span>커뮤니티 이야기</span><strong>{work.description}</strong></span>}
        <Badge variant="secondary" className="work-type">{categories[work.type]}</Badge>
      </a>
      <CardContent className="art-copy">
        <h3><a href={`#/artwork/${work.id}`}>{work.title}</a></h3>
        <a className="muted" href={`#/profile/${work.authorId}`}>{author?.name}</a>
        <div className="art-meta">
          {likeButton}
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

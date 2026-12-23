import { component, view, Fragment } from '@/vue/render'
import { Heart, Eye } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { categories } from '@/services/catalog'
import { koreanTime, won } from '@/utils/format'
import { LoadingImage } from '@/components/shared/LoadingImage'
import { ArtworkLikeButton } from '@/components/artwork/ArtworkLikeButton'
import type { Artwork } from '@/types/artwork'
import type { MockState } from '@/types/mock-state'

export const ArtworkCard = component(function ArtworkCard({ work, state, onLike, market = false, now = 0 }: { work: Artwork; state: MockState; onLike: () => void; market?: boolean; now?: number }) {
  const likes = state.likes[work.id] ?? []
  const likeCount = work.likes + likes.length
  const liked = state.userId !== null && likes.includes(state.userId)
  const author = state.members.find((member) => member.id === work.authorId)
  const href = `#/artwork/${work.id}`
  const likeButton = (
    <ArtworkLikeButton className={market ? 'market-card-like' : 'like px-1'} label={`${work.title} 좋아요 ${likeCount}개`} liked={liked} onClick={onLike}>
      {!market && likeCount}
    </ArtworkLikeButton>
  )

  const closed = work.closed || (work.endsAt && Date.parse(work.endsAt) <= now)
  if (market) return (
    <article className="market-card">
      <div className="market-card-cover">
        <a className="art-image" href={href} aria-label={`${work.title} 상세 보기`}>
          <LoadingImage src={work.images[0]} alt="" loading="lazy" />
        </a>
        {work.type === 'sale' && (work.sold || work.reserved) && <span className="market-deadline">{work.sold ? '판매 완료' : '예약 중'}</span>}
        {work.endsAt && <span className="market-deadline">{closed ? "경매 종료" : Date.parse(work.endsAt) - now < 86400000 ? "마감 임박" : 'D-' + Math.floor((Date.parse(work.endsAt) - now) / 86400000)}</span>}
        {likeButton}
      </div>
      <div className="market-card-summary">
        <p className="market-card-price">{work.type === 'auction' && <span>{closed ? "최종가" : "현재가"} </span>}<strong>{won(work.price)}</strong></p>
      </div>
      <h2><a href={href}>{work.title}</a></h2>
      <div className="market-card-meta">
        {author && <a className="text-link" href={`#/profile/${author.id}`}>{author.name}</a>}
        <div className="market-card-counts">
          <span><Eye size={14} aria-hidden="true" /><span className="sr-only">{"조회"} </span>{work.views}</span>
          <span><Heart size={14} aria-hidden="true" /><span className="sr-only">{"좋아요"} </span>{likeCount}</span>
        </div>
      </div>
      {work.endsAt && <p className="market-card-meta">{koreanTime(work.endsAt)} {"종료"}</p>}
    </article>
  )

  return (
    <Card className="art-card overflow-hidden rounded-md py-0 gap-0">
      <a className="art-image" href={`#/artwork/${work.id}`}>
        {work.images.length ? <LoadingImage src={work.images[0]} alt={work.title} loading="lazy" /> : <span className="art-card-text-cover"><span>{"커뮤니티 이야기"}</span><strong>{work.description}</strong></span>}
        <Badge variant="secondary" className="work-type">{categories[work.type]}</Badge>
      </a>
      <CardContent className="art-copy">
        <h3><a href={`#/artwork/${work.id}`}>{work.title}</a></h3>
        <a className="muted" href={`#/profile/${work.authorId}`}>{author?.name}</a>
        <div className="art-meta">
          {likeButton}
          <span>
            {work.type === 'community' ? `조회 ${work.views}` : <>
              {work.type === 'auction' && (closed ? "최종가 " : "현재가 ")}
              <strong className="type-price">{won(work.price)}</strong>
            </>}
          </span>
        </div>
        {work.endsAt && <p className="muted">{koreanTime(work.endsAt)} {"종료"}</p>}
      </CardContent>
    </Card>
  )
})

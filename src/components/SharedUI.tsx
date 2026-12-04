import type { ReactElement, ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Empty as EmptyState, EmptyDescription } from '@/components/ui/empty'
import { categories } from '@/services/catalog'
import { koreanTime, won } from '@/utils/format'
import { LoadingImage } from '@/components/LoadingImage'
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

export function PhotoViewer({ image, title, children }: { image: string; title: string; children: ReactElement }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="photo-viewer sm:max-w-[min(1100px,94vw)]" aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        <LoadingImage src={image} alt={title} />
      </DialogContent>
    </Dialog>
  )
}

export function Detail({ title, description, titleClassName, children }: { title: string; description?: string; titleClassName?: 'type-exhibition' | 'type-editorial'; children?: ReactNode }) {
  return (
    <main id="main" className="wrap detail">
      <p><a className="text-link" href="#">← 홈</a></p>
      <h1 className={titleClassName}>{title}</h1>
      {description && <p className="detail-description">{description}</p>}
      {children}
    </main>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <EmptyState className="bg-muted p-5"><EmptyDescription>{children}</EmptyDescription></EmptyState>
}

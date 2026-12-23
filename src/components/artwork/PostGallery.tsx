import { component, view, Fragment, useState } from '@/vue/render'

import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { LoadingImage } from '@/components/shared/LoadingImage'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import type { Artwork } from '@/types/artwork'

export const PostGallery = component(function PostGallery({ work, href }: { work: Artwork; href?: string }) {
  const [slide, setSlide] = useState(0)
  const count = work.images.length
  const index = Math.min(slide, Math.max(0, count - 1))
  const image = work.images[index]
  const alt = `${work.title} 사진 ${index + 1}`
  const changeSlide = (offset: number) => setSlide((index + offset + count) % count)
  const controls = count > 1 && (
    <>
      <Button type="button" className="post-gallery-prev" size="icon-sm" aria-label="이전 사진" onClick={() => changeSlide(-1)}><ChevronLeft /></Button>
      <Button type="button" className="post-gallery-next" size="icon-sm" aria-label="다음 사진" onClick={() => changeSlide(1)}><ChevronRight /></Button>
    </>
  )

  if (!count) return href ? <a className="post-gallery post-gallery-text-only" href={href} aria-label={`${work.title} 게시글 보기`}>
    <span>커뮤니티 이야기</span>
    <p>{work.description}</p>
  </a> : null

  if (href) return (
    <div className="post-gallery">
      <a href={href} aria-label={`${work.title} 상세 보기`}><LoadingImage key={index} src={image} alt={alt} loading="lazy" /></a>
      {controls}
      {count > 1 && <span className="post-gallery-count" aria-live="polite">{index + 1}/{count}</span>}
    </div>
  )

  return (
    <Dialog>
      <div className="post-gallery">
        <DialogTrigger asChild>
          <button type="button" className="post-gallery-image" aria-label="작품 사진 전체 화면 보기"><LoadingImage key={index} src={image} alt={alt} /></button>
        </DialogTrigger>
        {controls}
      </div>
      {count > 1 && <div className="post-gallery-thumbnails" role="group" aria-label={`전체 ${count}장 중 ${index + 1}번째 사진`}>
        {work.images.map((source, position) => (
          <button key={source + position} type="button" aria-label={`${position + 1}번째 사진 보기`} aria-pressed={index === position} onClick={() => setSlide(position)}>
            <LoadingImage src={source} alt="" loading="lazy" />
          </button>
        ))}
        <span className="post-gallery-position" aria-live="polite">{index + 1} / {count}</span>
      </div>}
      <DialogContent className="post-gallery-dialog" aria-describedby={undefined}>
        <DialogTitle className="sr-only">{work.title}</DialogTitle>
        <DialogClose asChild>
          <button type="button" className="post-gallery-full-image" aria-label="전체 화면 닫기"><LoadingImage key={index} src={image} alt={alt} /></button>
        </DialogClose>
        {controls}
      </DialogContent>
    </Dialog>
  )
})

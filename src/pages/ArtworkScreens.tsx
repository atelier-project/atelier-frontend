import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
import { useEffect, useRef, useState } from 'react'
import { TextForm } from '@/components/shared/TextForm'
import { LoadingImage } from '@/components/shared/LoadingImage'
import type { FormEvent } from 'react'
import { mockPhotos } from '@/assets/mock-artworks'
import { categories } from '@/services/catalog'
import { koreanTime, won } from '@/utils/format'
import type { Artwork, ArtworkType } from '@/types/artwork'
import { mockApi } from '@/services/mock-api'
import type { ScreenProps } from '@/types/screen'
import { DetailLayout } from '@/components/shared/DetailLayout'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { PhotoViewer } from '@/components/artwork/PhotoViewer'

export function ArtworkDetail({ work, state, update, toggleLike }: ScreenProps & { work: Artwork }) {
  const [slide, setSlide] = useState(0)
  const [note, setNote] = useState('')
  const counted = useRef(false)
  const userId = state.userId
  const author = state.members.find((member) => member.id === work.authorId)
  const comments = state.comments[work.id] ?? []
  const liked = userId !== null && (state.likes[work.id] ?? []).includes(userId)
  const request = state.transactions.some((item) => item.workId === work.id && item.authorId === userId && item.type === '구매 요청')
  const ended = work.endsAt !== undefined && Date.parse(work.endsAt) <= Date.now()

  useEffect(() => {
    if (counted.current) return
    counted.current = true
    update(mockApi.viewWork(work.id))
  }, [update, work.id])

  function trade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId) {
      location.hash = '/login'
      return
    }
    if (work.authorId === userId || ended || request || work.type === 'community') return
    const isAuction = work.type === 'auction'
    const price = isAuction ? Number(new FormData(event.currentTarget).get('price')) : work.price
    if (!Number.isSafeInteger(price) || (isAuction && price < work.price + 1000)) {
      setNote('현재 입찰가보다 1,000원 이상 높은 금액을 입력하세요.')
      return
    }
    update(mockApi.recordTrade(work, userId, price))
    event.currentTarget.reset()
    setNote(isAuction ? '입찰을 기록했습니다.' : '구매 요청을 기록했습니다.')
  }

  return <DetailLayout title={work.title} description={categories[work.type]}>
    <div className="work-detail-grid">
      <div>
        <PhotoViewer image={work.images[slide]} title={work.title}>
          <Button type="button" variant="ghost" className="detail-image h-auto p-0" aria-label="작품 이미지 확대"><LoadingImage key={work.images[slide]} src={work.images[slide]} alt={work.title} /></Button>
        </PhotoViewer>
        {work.images.length > 1 && <div className="slide-controls">
          <Button variant="outline" size="icon-lg" aria-label="이전 이미지" onClick={() => setSlide((slide + work.images.length - 1) % work.images.length)}>←</Button>
          <span>{slide + 1} / {work.images.length}</span>
          <Button variant="outline" size="icon-lg" aria-label="다음 이미지" onClick={() => setSlide((slide + 1) % work.images.length)}>→</Button>
        </div>}
      </div>
      <div className="stack">
        <a className="text-link" href={`#/profile/${work.authorId}`}>{author?.name} ↗</a>
        <p>{work.description}</p>
        <div className="actions">
          <Button variant="outline" size="lg" aria-pressed={liked} onClick={() => toggleLike(work)}>{liked ? '♥' : '♡'} 좋아요 {work.likes + (state.likes[work.id]?.length ?? 0)}</Button>
          <span className="muted">조회 {work.views}</span>
          {userId === work.authorId && <Button asChild size="lg" variant="outline"><a href={`#/compose/${work.id}`}>작품 수정</a></Button>}
        </div>
        {work.type !== 'community' && <Card className="surface stack">
          <p>{work.type === 'auction' ? '현재 입찰가' : '판매 가격'} <strong className="type-price">{won(work.price)}</strong></p>
          {work.endsAt && <p className="muted">{koreanTime(work.endsAt)} 종료</p>}
          {work.authorId === userId ? <p>내가 등록한 작품입니다.</p> : ended ? <p>경매가 종료되었습니다.</p> : request ? <p>구매 요청을 보냈습니다.</p> :
            <form className="inline-form" onSubmit={trade}>
              {work.type === 'auction' && <Label><span className="sr-only">입찰 금액</span><Input name="price" type="number" min={work.price + 1000} required placeholder={`${won(work.price + 1000)} 이상`} /></Label>}
              <Button size="lg">{work.type === 'auction' ? '입찰하기' : '구매 요청'}</Button>
            </form>}
          {note && <p role="status">{note} <a className="text-link" href="#/me/trades">거래 내역 →</a></p>}
        </Card>}
      </div>
    </div>
    <section className="detail-section stack">
      <h2>댓글 {comments.length}</h2>
      <ul className="entry-list">{comments.map((comment) => <li key={comment.id}>
        <a className="text-link" href={`#/profile/${comment.authorId}`}>{state.members.find((member) => member.id === comment.authorId)?.name}</a>
        <p>{comment.text}</p>
        {comment.authorId === userId && <Button variant="link" className="h-auto p-0" onClick={() => update(mockApi.deleteComment(work.id, comment.id, userId))}>댓글 삭제</Button>}
      </li>)}</ul>
      {userId ? <TextForm label="작품에 대한 감상을 남겨주세요" submit="댓글 등록" onSubmit={(text) => update(mockApi.addEntry('comments', work.id, userId, text))} /> : <a className="text-link" href="#/login">로그인하고 댓글 남기기 →</a>}
    </section>
  </DetailLayout>
}

export function Compose({ work, state, update }: ScreenProps & { work?: Artwork }) {
  const [type, setType] = useState<ArtworkType>(work?.type ?? 'community')
  const [error, setError] = useState('')
  const userId = state.userId

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId || (work && work.authorId !== userId)) return
    const data = new FormData(event.currentTarget)
    const title = String(data.get('title')).trim()
    const description = String(data.get('description')).trim()
    if (!title || !description) {
      setError('작품 제목과 설명을 입력해주세요.')
      return
    }
    const file = data.get('image')
    let images = work?.images ?? mockPhotos(62)
    if (file instanceof File && file.size) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 750_000) {
        setError('750KB 이하의 JPG, PNG, WebP 파일을 선택해주세요.')
        return
      }
      try {
        const reader = new FileReader()
        const source = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = reject
          reader.readAsDataURL(file)
        })
        images = [source]
      } catch {
        setError('이미지를 읽지 못했습니다. 다시 선택해주세요.')
        return
      }
    }
    const id = work?.id ?? crypto.randomUUID()
    const price = type === 'community' ? 0 : Number(data.get('price'))
    const end = type === 'auction' ? new Date(`${data.get('end')}T20:00:00+09:00`) : undefined
    if (type === 'auction' && (!end || !Number.isFinite(end.valueOf()) || end.valueOf() <= Date.now())) {
      setError('경매 종료일을 미래로 선택해주세요.')
      return
    }
    const entry: Artwork = { id, authorId: userId, title, description, images, type, price, endsAt: end?.toISOString(), likes: work?.likes ?? 0, views: work?.views ?? 0 }
    update(mockApi.saveWork(entry, Boolean(work)))
    location.hash = `/artwork/${id}`
  }

  if (!userId) return <DetailLayout title="작품 등록"><Button asChild size="lg"><a href="#/login">로그인</a></Button></DetailLayout>
  if (work && work.authorId !== userId) return <DetailLayout title="작품 수정"><EmptyMessage>내 작품만 수정할 수 있습니다.</EmptyMessage></DetailLayout>
  return <DetailLayout title={work ? '작품 수정' : '작품 등록'}>
    <form className="field-form" onSubmit={(event) => { void submit(event) }}>
      <Label>작품 제목<Input name="title" required maxLength={70} defaultValue={work?.title} /></Label>
      <Label>작품 설명<Textarea name="description" required maxLength={600} rows={4} defaultValue={work?.description} /></Label>
      <Label>이미지<Input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></Label>
      <p className="muted">750KB 이하. 새 작품에 이미지를 선택하지 않으면 샘플 이미지가 표시됩니다.</p>
      <Label>작품 유형<NativeSelect value={type} onChange={(event) => setType(event.target.value as ArtworkType)}>
        <NativeSelectOption value="community">커뮤니티</NativeSelectOption><NativeSelectOption value="sale">판매</NativeSelectOption><NativeSelectOption value="auction">경매</NativeSelectOption>
      </NativeSelect></Label>
      {type !== 'community' && <Label>{type === 'sale' ? '판매 가격' : '시작 입찰가'}<Input name="price" type="number" min="1000" max="1000000000" required defaultValue={work?.price || undefined} /></Label>}
      {type === 'auction' && <Label>종료일 (한국 시간 오후 8시)<Input name="end" type="date" required defaultValue={work?.endsAt ? new Date(Date.parse(work.endsAt) + 9 * 3600000).toISOString().slice(0, 10) : undefined} /></Label>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <Button size="lg">저장하기</Button>
    </form>
  </DetailLayout>
}

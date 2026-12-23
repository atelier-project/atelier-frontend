import { component, view, Fragment, useEffect, useRef, useState } from '@/vue/render'
import { suggestDraft, type AiDraft } from '@/services/ai-draft'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { Sparkles } from '@lucide/vue'

import type { ChangeEvent, FormEvent } from '@/vue/jsx-types'
import { ImagePlus, X } from '@lucide/vue'
import { DetailLayout } from '@/components/shared/DetailLayout'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { LoadingImage } from '@/components/shared/LoadingImage'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { storeArtworkImages } from '@/services/artwork-images'
import { apiBase } from '@/services/api-base'
import { communityRequest, loadMarket, loadDetail, savePost } from '@/services/community'
import { mockApi } from '@/services/mock-api'
import { categories } from '@/services/catalog'
import { won } from '@/utils/format'
import type { Artwork, ArtworkType } from '@/types/artwork'
import type { ScreenProps } from '@/types/screen'
import { authHref } from '@/utils/auth-navigation'

const maxPhotos = 10
const maxPhotoSize = 10 * 1024 * 1024
const photoTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
const maxTitleLength = 100
const maxContentLength = 2000
function seoulDate(value: string) {
  return new Date(Date.parse(value) + 9 * 3600000).toISOString().slice(0, 16)
}

type Photo = { id: string; source: string; file?: File }

export const PostCompose = component(function PostCompose({ work, state, update, kind }: Pick<ScreenProps, 'state' | 'update'> & {
  work?: Artwork
  kind: ArtworkType
}) {
  const market = kind !== 'community'
  const auction = kind === 'auction'
  const listLink = { href: '#/works/' + kind, label: market ? categories[kind] + " 작품" : "커뮤니티" }
  const [price, setPrice] = useState(work?.price ? String(work.price) : '')
  const [buyNow, setBuyNow] = useState(work?.buyNow ? String(work.buyNow) : '')
  const [end, setEnd] = useState(work?.endsAt ? seoulDate(work.endsAt) : '')
  const [delivery, setDelivery] = useState(work?.delivery ?? '택배 · 배송비 포함')
  const pickup = delivery === '직거래'
  const [place, setPlace] = useState(work?.location ?? '')
  const invalidBuy = auction && !!buyNow && Number(buyNow) <= Number(price)
  const [title, setTitle] = useState(work?.title ?? '')
  const [description, setDescription] = useState(work?.description ?? '')
  const [photos, setPhotos] = useState<Photo[]>(() => work?.images.map((source, index) => ({ id: String(index), source })) ?? [])
  const [selectedId, setSelectedId] = useState<string>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<AiDraft>()
  const [draftBusy, setDraftBusy] = useState(false)
  const [draftError, setDraftError] = useState('')
  const draftRequest = useRef<AbortController | undefined>(undefined)
  const fileInput = useRef<HTMLInputElement>(null)
  const previews = useRef(new Set<string>())
  const saveInProgress = useRef(false)
  const active = useRef(false)
  const selected = photos.find((photo) => photo.id === selectedId) ?? photos[0]
  const heading = market ? categories[kind] + (work ? " 작품 수정" : " 작품 등록") : work ? "게시글 수정" : "게시글 작성"
  const userId = state.userId
  const canSubmit = Boolean(title.trim()) && title.length <= maxTitleLength && description.length <= maxContentLength && (market
    ? photos.length > 0 && Number(price) >= 1000 && Number(price) <= 1000000000 && !invalidBuy && (!auction || !!end) && (!pickup || !!place.trim())
    : photos.length > 0 || Boolean(description.trim()))

  useEffect(() => {
    active.current = true
    const urls = previews.current
    return () => {
      active.current = false
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  useEffect(() => () => draftRequest.current?.abort(), [])

  async function generateDraft(form: HTMLFormElement | null) {
    if (!selected || draftRequest.current || saving) return
    const controller = new AbortController()
    draftRequest.current = controller
    setDraftBusy(true)
    setDraftError('')
    try {
      const fields = market && form ? new FormData(form) : undefined
      const details = fields ? {
        dimensions: String(fields.get('dimensions') ?? ''),
        condition: String(fields.get('condition') ?? ''),
        delivery,
      } : undefined
      const result = await suggestDraft(kind, selected.source, selected.file, controller.signal, details)
      if (!controller.signal.aborted) setDraft(result)
    } catch (error) {
      if (!controller.signal.aborted) setDraftError(error instanceof Error ? error.message : 'AI 초안을 만들지 못했어요.')
    } finally {
      if (!controller.signal.aborted) setDraftBusy(false)
      draftRequest.current = undefined
    }
  }

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (!files.length) return
    if (photos.length + files.length > maxPhotos) {
      setError("작품 사진은 최대 10장까지 추가할 수 있어요.")
      return
    }
    if (files.some((file) => !photoTypes.includes(file.type) || file.size === 0 || file.size > maxPhotoSize)) {
      setError("장당 10MB 이하의 JPG, PNG, GIF, WebP 사진을 선택해 주세요.")
      return
    }
    const added = files.map((file) => {
      const source = URL.createObjectURL(file)
      previews.current.add(source)
      return { id: crypto.randomUUID(), source, file }
    })
    setPhotos([...photos, ...added])
    setError('')
  }

  function removePhoto(photo: Photo) {
    if (photo.file) {
      previews.current.delete(photo.source)
      URL.revokeObjectURL(photo.source)
    }
    setPhotos(photos.filter((item) => item.id !== photo.id))
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!userId || (work && work.authorId !== userId) || !canSubmit || draftBusy || saveInProgress.current) return
    const data = new FormData(event.currentTarget)
    const endsAt = Date.parse(end + ':00+09:00')
    if (auction && (!Number.isFinite(endsAt) || endsAt <= Date.now())) {
      setError("경매 종료 일시는 현재보다 늦어야 합니다.")
      return
    }
    saveInProgress.current = true
    setSaving(true)
    setError('')
    try {
      if (market && !work && apiBase && userId !== '-11006') {
        const imageIds = []
        for (const photo of photos) {
          if (!photo.file) continue
          const upload = new FormData()
          upload.append('file', photo.file)
          imageIds.push((await communityRequest<{ id: number }>('/posts/images', 'POST', upload)).id)
        }
        const post = await communityRequest<number>('/chat/listings', 'POST', {
          title: trimmedTitle, description: description.trim(), imageIds, kind, price: Number(price),
          dimensions: String(data.get('dimensions')).trim(), condition: String(data.get('condition')),
          delivery, place: pickup ? place.trim() : undefined,
          ...(auction && { endsAt: end + ':00', buyNow: Number(buyNow) || undefined }),
        })
        update(await loadMarket(new AbortController().signal))
        if (active.current) location.hash = '/artwork/market-' + post
        return
      }
      if (!market && apiBase && (!work || work.remote)) {
        const savedId = await savePost(work, trimmedTitle, description.trim(), photos)
        update(await loadDetail(savedId))
        if (active.current) location.hash = '/artwork/' + savedId
        return
      }
      const newSources = await storeArtworkImages(photos.flatMap((photo) => photo.file ? [photo.file] : []))
      if (!active.current) return
      let nextSource = 0
      const images = photos.map((photo) => photo.file ? newSources[nextSource++] : photo.source)
      const now = new Date().toISOString()
      const id = work?.id ?? crypto.randomUUID()
      update(mockApi.saveWork({
        id, authorId: userId, title: trimmedTitle, description: description.trim(), images,
        type: kind, price: Number(price),
        ...(market && {
          dimensions: String(data.get('dimensions')).trim(), condition: String(data.get('condition')),
          delivery, location: pickup ? place.trim() : undefined,
        }),
        ...(auction && {
          endsAt: new Date(endsAt).toISOString(), startingPrice: Number(price), buyNow: Number(buyNow) || undefined,
        }),
        likes: work?.likes ?? 0, views: work?.views ?? 0,
        createdAt: work ? work.createdAt : now, updatedAt: work ? now : undefined,
      }, Boolean(work)))
      location.hash = `/artwork/${id}`
    } catch {
      if (active.current) setError("게시글 저장 결과를 확인할 수 없어요. 새로고침 후 확인해 주세요.")
    } finally {
      saveInProgress.current = false
      if (active.current) setSaving(false)
    }
  }

  if (!userId) return <DetailLayout title={heading} back={listLink} description={"로그인한 회원만 게시글을 작성할 수 있어요."}>
    <Button asChild size="lg"><a href={authHref('login')}>{"로그인"}</a></Button>
  </DetailLayout>
  if (work && work.authorId !== userId) return <DetailLayout title={heading} back={listLink}><EmptyMessage>{"내 게시글만 수정할 수 있어요."}</EmptyMessage></DetailLayout>

  if (work?.marketSeed) return <DetailLayout title={heading} back={listLink}>마켓에 공개된 작품은 이 화면에서 수정할 수 없습니다.</DetailLayout>
  if (work && market && (work.closed || (work.endsAt && Date.parse(work.endsAt) <= Date.now())
    || state.transactions.some(t => t.workId === work.id))) {
    return <DetailLayout title={heading} back={listLink}>{"거래가 시작되었거나 종료된 작품은 수정할 수 없습니다."}</DetailLayout>
  }

  return (
    <DetailLayout title={heading} back={listLink} description={market ? "첫 사진이 대표 이미지가 됩니다. 일반 회원의 새 작품은 마켓에 공개됩니다." : "작품 사진을 올리거나, 함께 나누고 싶은 이야기를 글로 적어 보세요."}>
      <form className="post-compose" onSubmit={(event) => { void submit(event) }}>
        <fieldset disabled={saving || draftBusy} className="post-compose-grid">
          <section aria-labelledby="post-photo-heading">
            <div className="post-compose-section-heading">
              <h2 id="post-photo-heading">{"사진"} <span className="muted">{market ? "(필수)" : "(선택)"}</span></h2><span>{photos.length} / {maxPhotos}</span>
            </div>
            <input type="file" ref={fileInput} hidden multiple accept={photoTypes.join(',')} onChange={addPhotos} aria-label={"게시글 사진 파일"} />
            {selected ? <div className="post-compose-preview">
              <LoadingImage src={selected.source} alt={"선택한 사진 미리보기"} />
              {selected.id === photos[0].id && <span className="post-gallery-count">{"대표 사진"}</span>}
            </div> : <button type="button" className="post-compose-placeholder" onClick={() => fileInput.current?.click()}>
              <ImagePlus size={32} aria-hidden="true" /><strong>{"사진 추가하기"}</strong>
              <span>{!market && "사진 없이 글만 올려도 좋아요 · "}{"JPG, PNG, GIF, WebP · 장당 10MB 이하"}</span>
            </button>}
            {photos.length > 0 && <>
              <div className="post-compose-thumbnails">
                {photos.map((photo, index) => (
                  <div key={photo.id} className="post-compose-thumbnail">
                    <button type="button" aria-label={`${index + 1}번째 사진 미리보기`} aria-pressed={selected?.id === photo.id} onClick={() => setSelectedId(photo.id)}>
                      <LoadingImage src={photo.source} alt="" />
                    </button>
                    <Button type="button" size="icon-xs" aria-label={`${index + 1}번째 사진 삭제`} onClick={() => removePhoto(photo)}><X /></Button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" className="w-full" disabled={photos.length >= maxPhotos} onClick={() => fileInput.current?.click()}><ImagePlus /> {"사진 추가"}</Button>
            </>}
          </section>
          <section className="post-compose-fields" aria-labelledby="post-info-heading">
            <div className="post-compose-section-heading"><h2 id="post-info-heading">{market ? "작품 정보" : "게시글"}</h2></div>
            <div className="stack">
              <Button type="button" variant="outline" disabled={!selected || draftBusy}
                onClick={event => void generateDraft(event.currentTarget.form)}>
                <Sparkles /> {draftBusy ? 'AI 초안 만드는 중…' : 'AI 초안 만들기'}
              </Button>
              <p className="muted">{selected
                ? market ? '선택한 사진과 작품 크기, 상태, 거래 방식을 GMS에 보내 초안을 만들어요.' : '초안을 만들면 선택한 사진 한 장을 GMS로 보내요.'
                : '작품 사진을 추가하면 AI 초안을 만들 수 있어요.'}</p>
              {draftBusy && <p role="status" className="sr-only">AI 초안을 만드는 중입니다.</p>}
              {draftError && <Alert variant="destructive" role="alert"><AlertDescription>{draftError}</AlertDescription></Alert>}
            </div>
            <div className="post-compose-field">
              <Label for="post-title">{"제목"} <span className="muted">{"(필수)"}</span></Label>
              <Input id="post-title" name="title" placeholder={"제목을 입력해 주세요"} required maxlength={maxTitleLength} value={title} onChange={(event) => setTitle(event.target.value)} />
              <span className="post-field-count">{title.length} / {maxTitleLength}</span>
            </div>
            {market && <>
              <div className="market-field-row">
                <div className="post-compose-field">
                  <Label for="price">{auction ? "시작가" : "판매가"} {"(원)"}</Label>
                  <Input id="price" inputmode="numeric" required placeholder={"금액 입력"} value={price} onChange={e => setPrice(e.target.value.replace(/\D/g, '').slice(0, 11))} />
                  {price && <small>{Number(price) < 1000 || Number(price) > 1000000000 ? "1,000원에서 10억 원 사이로 입력해 주세요." : won(Number(price))}</small>}
                </div>
                {auction && <div className="post-compose-field">
                  <Label for="buy-now">{"즉시 구매가 (선택)"}</Label>
                  <Input id="buy-now" inputmode="numeric" placeholder={"금액 입력"} value={buyNow} onChange={e => setBuyNow(e.target.value.replace(/\D/g, '').slice(0, 11))} />
                  {invalidBuy ? <small role="alert">{"시작가보다 높게 설정해 주세요."}</small> : buyNow && <small>{won(Number(buyNow))}</small>}
                </div>}
                {!auction && <div className="post-compose-field"><Label for="dimensions">{"작품 크기 (선택)"}</Label>
                  <Input id="dimensions" name="dimensions" maxlength={50} defaultValue={work?.dimensions} placeholder={"예: 30 × 40 cm"} /></div>}
              </div>
              {auction && <>
                <div className="post-compose-field"><Label for="deadline">{"종료 일시 (한국 시간)"}</Label>
                  <Input id="deadline" type="datetime-local" required value={end} onChange={e => setEnd(e.target.value)} />
                  <small>{"입찰은 현재가보다 1,000원 이상 높게 받습니다."}</small>
                </div>
                <div className="post-compose-field"><Label for="dimensions">{"작품 크기 (선택)"}</Label>
                  <Input id="dimensions" name="dimensions" maxlength={50} defaultValue={work?.dimensions} placeholder={"예: 30 × 40 cm"} /></div>
              </>}
              <div className="market-field-row">
                <div className="post-compose-field"><Label for="condition">{"작품 상태"}</Label>
                  <select name="condition" id="condition" defaultValue={work?.condition}><option value="새 작품">{"새 작품"}</option><option value="전시 이력 있음">{"전시 이력 있음"}</option><option value="사용감 있음">{"사용감 있음"}</option></select>
                </div>
                <div className="post-compose-field"><Label for="delivery">{"거래 방식"}</Label>
                  <select id="delivery" value={delivery} onChange={e => setDelivery(e.target.value)}><option value="택배 · 배송비 포함">{"택배 · 배송비 포함"}</option><option value="택배 · 착불">{"택배 · 착불"}</option><option value="직거래">{"직거래"}</option></select>
                </div>
              </div>
              {pickup && <div className="post-compose-field"><Label for="place">{"직거래 희망 장소"}</Label>
                <Input id="place" required maxlength={80} placeholder={"동네 또는 가까운 역"} value={place} onChange={e => setPlace(e.target.value)} /></div>}
            </>}
            <div className="post-compose-field">
              <Label for="post-description">{"내용"} <span className="muted">{market || photos.length ? "(선택)" : "(필수)"}</span></Label>
              <Textarea id="post-description" name="description" placeholder={market ? "작품의 재료, 제작 연도, 보관 상태 등을 알려 주세요" : "작품 이야기, 질문, 일상 등 함께 나누고 싶은 이야기를 적어 주세요"} rows={8} maxlength={maxContentLength} required={!market && !photos.length} value={description} onChange={(event) => setDescription(event.target.value)} />
              <span className="post-field-count">{description.length} / {maxContentLength.toLocaleString('ko-KR')}</span>
            </div>
          </section>
        </fieldset>
        {error && <Alert variant="destructive" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
        <div className="post-compose-actions">
          <Button type="button" variant="outline" size="lg" disabled={saving} onClick={() => { location.hash = work ? `/artwork/${work.id}` : listLink.href }}>{"취소"}</Button>
          <Button type="submit" size="lg" disabled={saving || draftBusy || !canSubmit}>{saving ? "저장 중…" : heading}</Button>
        </div>
      </form>
      <Dialog open={Boolean(draft)} onOpenChange={open => { if (!open) setDraft(undefined) }}>
        <DialogContent>
          <DialogTitle>AI 초안</DialogTitle>
          <DialogDescription>사진을 바탕으로 만든 초안이에요. 적용한 뒤 내용을 확인하고 수정할 수 있어요.</DialogDescription>
          {draft && <div className="max-h-[45dvh] overflow-y-auto whitespace-pre-wrap">
            <strong>{draft.title}</strong>
            <p className="mt-2">{draft.description}</p>
          </div>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDraft(undefined)}>닫기</Button>
            <Button type="button" onClick={() => {
              if (!draft) return
              setTitle(draft.title)
              setDescription(draft.description)
              setDraft(undefined)
            }}>{title || description ? '제목과 본문 교체' : '초안 적용'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DetailLayout>
  )
})

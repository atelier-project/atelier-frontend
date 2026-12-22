import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ImagePlus, X } from 'lucide-react'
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
import { loadDetail, savePost } from '@/services/community'
import { mockApi } from '@/services/mock-api'
import type { Artwork } from '@/types/artwork'
import type { ScreenProps } from '@/types/screen'
import { authHref } from '@/utils/auth-navigation'

const maxPhotos = 10
const maxPhotoSize = 10 * 1024 * 1024
const photoTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
const maxTitleLength = 100
const maxContentLength = 2000
const listLink = { href: '#/works/community', label: '커뮤니티' }

type Photo = { id: string; source: string; file?: File }

export function PostCompose({ work, state, update }: Pick<ScreenProps, 'state' | 'update'> & { work?: Artwork }) {
  const [title, setTitle] = useState(work?.title ?? '')
  const [description, setDescription] = useState(work?.description ?? '')
  const [photos, setPhotos] = useState<Photo[]>(() => work?.images.map((source, index) => ({ id: String(index), source })) ?? [])
  const [selectedId, setSelectedId] = useState<string>()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const previews = useRef(new Set<string>())
  const saveInProgress = useRef(false)
  const active = useRef(false)
  const selected = photos.find((photo) => photo.id === selectedId) ?? photos[0]
  const heading = work ? '게시글 수정' : '게시글 작성'
  const userId = state.userId
  const canSubmit = Boolean(title.trim()) && title.length <= maxTitleLength && description.length <= maxContentLength && (photos.length > 0 || Boolean(description.trim()))

  useEffect(() => {
    active.current = true
    const urls = previews.current
    return () => {
      active.current = false
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (!files.length) return
    if (photos.length + files.length > maxPhotos) {
      setError('작품 사진은 최대 10장까지 추가할 수 있어요.')
      return
    }
    if (files.some((file) => !photoTypes.includes(file.type) || file.size === 0 || file.size > maxPhotoSize)) {
      setError('장당 10MB 이하의 JPG, PNG, GIF, WebP 사진을 선택해 주세요.')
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
    if (!userId || (work && work.authorId !== userId) || !canSubmit || saveInProgress.current) return
    saveInProgress.current = true
    setSaving(true)
    setError('')
    try {
      if (apiBase && (!work || work.remote)) {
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
        type: 'community', price: 0, likes: work?.likes ?? 0, views: work?.views ?? 0,
        createdAt: work ? work.createdAt : now, updatedAt: work ? now : undefined,
      }, Boolean(work)))
      location.hash = `/artwork/${id}`
    } catch {
      if (active.current) setError('게시글 저장 결과를 확인할 수 없어요. 새로고침 후 확인해 주세요.')
    } finally {
      saveInProgress.current = false
      if (active.current) setSaving(false)
    }
  }

  if (!userId) return <DetailLayout title={heading} back={listLink} description="로그인한 회원만 게시글을 작성할 수 있어요.">
    <Button asChild size="lg"><a href={authHref('login')}>로그인</a></Button>
  </DetailLayout>
  if (work && work.authorId !== userId) return <DetailLayout title={heading} back={listLink}><EmptyMessage>내 게시글만 수정할 수 있어요.</EmptyMessage></DetailLayout>

  return (
    <DetailLayout title={heading} back={listLink} description="작품 사진을 올리거나, 함께 나누고 싶은 이야기를 글로 적어 보세요.">
      <form className="post-compose" onSubmit={(event) => { void submit(event) }}>
        <fieldset disabled={saving} className="post-compose-grid">
          <section aria-labelledby="post-photo-heading">
            <div className="post-compose-section-heading">
              <h2 id="post-photo-heading">사진 <span className="muted">(선택)</span></h2><span>{photos.length} / {maxPhotos}</span>
            </div>
            <input type="file" ref={fileInput} hidden multiple accept={photoTypes.join(',')} onChange={addPhotos} aria-label="게시글 사진 파일" />
            {selected ? <div className="post-compose-preview">
              <LoadingImage src={selected.source} alt="선택한 사진 미리보기" />
              {selected.id === photos[0].id && <span className="post-gallery-count">대표 사진</span>}
            </div> : <button type="button" className="post-compose-placeholder" onClick={() => fileInput.current?.click()}>
              <ImagePlus size={32} aria-hidden="true" /><strong>사진 추가하기</strong>
              <span>사진 없이 글만 올려도 좋아요 · JPG, PNG, GIF, WebP · 장당 10MB 이하</span>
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
              <Button type="button" variant="outline" className="w-full" disabled={photos.length >= maxPhotos} onClick={() => fileInput.current?.click()}><ImagePlus /> 사진 추가</Button>
            </>}
          </section>
          <section className="post-compose-fields" aria-labelledby="post-info-heading">
            <div className="post-compose-section-heading"><h2 id="post-info-heading">게시글</h2></div>
            <div className="post-compose-field">
              <Label htmlFor="post-title">제목 <span className="muted">(필수)</span></Label>
              <Input id="post-title" name="title" placeholder="제목을 입력해 주세요" required maxLength={maxTitleLength} value={title} onChange={(event) => setTitle(event.target.value)} />
              <span className="post-field-count">{title.length} / {maxTitleLength}</span>
            </div>
            <div className="post-compose-field">
              <Label htmlFor="post-description">내용 <span className="muted">{photos.length ? '(선택)' : '(필수)'}</span></Label>
              <Textarea id="post-description" name="description" placeholder="작품 이야기, 질문, 일상 등 함께 나누고 싶은 이야기를 적어 주세요" rows={8} maxLength={maxContentLength} required={!photos.length} value={description} onChange={(event) => setDescription(event.target.value)} />
              <span className="post-field-count">{description.length} / {maxContentLength.toLocaleString('ko-KR')}</span>
            </div>
          </section>
        </fieldset>
        {error && <Alert variant="destructive" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
        <div className="post-compose-actions">
          <Button type="button" variant="outline" size="lg" disabled={saving} onClick={() => { location.hash = work ? `/artwork/${work.id}` : '/works/community' }}>취소</Button>
          <Button type="submit" size="lg" disabled={saving || !canSubmit}>{saving ? '저장 중…' : heading}</Button>
        </div>
      </form>
    </DetailLayout>
  )
}

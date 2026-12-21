import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
import { Eye, MessageCircle } from 'lucide-react'
import { useState } from 'react'
// import { TextForm } from '@/components/shared/TextForm'
import { LoadingImage } from '@/components/shared/LoadingImage'
import type { FormEvent } from 'react'
import { categories } from '@/services/display'
import { koreanTime, won } from '@/utils/format'
import type { Artwork } from '@/types/artwork'
import { mutate } from '@/services/api'
import type { PostComment } from '@/services/community'
import { usePagedList } from '@/services/usePagedList'
// import { mockApi } from '@/services/mock-api'
import type { ScreenProps } from '@/types/screen'
import { DetailLayout } from '@/components/shared/DetailLayout'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { PhotoViewer } from '@/components/artwork/PhotoViewer'
import { PaintHeart } from '@/components/artwork/PaintHeart'
import { PostGallery } from '@/components/artwork/PostGallery'
import { authHref } from '@/utils/auth-navigation'

export function ArtworkDetail({ work, state, toggleLike }: ScreenProps & { work: Artwork }) {
  const [slide, setSlide] = useState(0)
  const [note, setNote] = useState('')
  const [recommended, setRecommended] = useState(false)
  const [commentText, setCommentText] = useState('')
  // const counted = useRef(false)
  const community = work.type === 'community'
  const userId = state.userId
  const author = state.members.find((member) => member.id === work.authorId)
  const replies = usePagedList<PostComment>(community
    ? `/posts/${work.id}/comments?format=screen&sort=${recommended ? 'likes' : 'latest'}` : '', 20, work.comments)
  const comments = community ? replies.rows : state.comments[work.id] ?? []
  const liked = userId !== null && (state.likes[work.id] ?? []).includes(userId)
  const request = state.transactions.some((item) => item.workId === work.id && item.authorId === userId && item.type === '구매 요청')
  const ended = work.endsAt !== undefined && Date.parse(work.endsAt) <= Date.now()

  /* 아트마켓 목업 조회수 비활성화
  useEffect(() => {
    if (counted.current) return
    counted.current = true
    if (!community) update(mockApi.viewWork(work.id))
  }, [community, update, work.id])
  */

  function trade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId) {
      location.hash = authHref('login')
      return
    }
    if (work.authorId === userId || ended || request || work.type === 'community') return
    const isAuction = work.type === 'auction'
    const price = isAuction ? Number(new FormData(event.currentTarget).get('price')) : work.price
    if (!Number.isSafeInteger(price) || (isAuction && price < work.price + 1000)) {
      setNote('현재 입찰가보다 1,000원 이상 높은 금액을 입력하세요.')
      return
    }
    setNote('거래 API가 연결되지 않았습니다.')
    /* update(mockApi.recordTrade(work, userId, price))
    event.currentTarget.reset()
    setNote(isAuction ? '입찰을 기록했습니다.' : '구매 요청을 기록했습니다.') */
  }

  if (community) return <main id="main" className="wrap community-detail">
    <a className="community-detail-back" href="#/works/community">← 커뮤니티로 돌아가기</a>
    <div className={`community-detail-layout${work.images.length ? '' : ' community-detail-text-only'}`}>
      {work.images.length > 0 && <section className="community-detail-media" aria-label="게시글 사진">
        <PostGallery work={work} />
      </section>}
      <article className="community-detail-panel">
        <header className="community-detail-author">
          <a className="community-detail-avatar" href={`#/profile/${work.authorId}`} aria-label={`${author?.name ?? '작성자'} 프로필`}>
            {author?.avatarUrl ? <img src={author.avatarUrl} alt="" /> : author?.name.slice(0, 1) ?? '?'}
          </a>
          <div>
            <a href={`#/profile/${work.authorId}`}>{author?.name ?? '알 수 없는 작성자'}</a>
            <p>{work.createdAt && <time dateTime={work.createdAt}>{koreanTime(work.createdAt)}</time>}{work.updatedAt && <span>{work.createdAt ? ' · ' : ''}수정됨</span>}</p>
          </div>
          {userId === work.authorId && <>
            <Button asChild variant="ghost" size="sm"><a href={`#/compose/${work.id}`}>수정</a></Button>
            <Button variant="ghost" size="sm" onClick={async () => {
              if (confirm('게시글을 삭제하시겠습니까?') && await mutate('/posts/' + work.id, 'DELETE')) location.hash = '/works/community'
            }}>삭제</Button>
          </>}
        </header>
        <div className="community-detail-body">
          <p className="community-detail-kicker">커뮤니티</p>
          <h1>{work.title}</h1>
          {work.description && <p className="post-detail-content">{work.description}</p>}
        </div>
        <div className="community-detail-engagement" aria-label="게시글 반응">
          <Button variant="ghost" size="sm" className="community-detail-like" aria-pressed={liked} onClick={() => toggleLike(work)}><PaintHeart key={work.id} liked={liked} /> 좋아요 {work.likes + (state.likes[work.id]?.length ?? 0)}</Button>
          <button type="button" onClick={() => document.getElementById('post-comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><MessageCircle size={18} aria-hidden="true" /> 댓글 {replies.total}</button>
          <span><Eye size={18} aria-hidden="true" /> 조회 {work.views}</span>
        </div>
        <section id="post-comments" className="community-detail-comments" aria-labelledby="post-comments-title">
          <div className="flex items-center justify-between">
            <h2 id="post-comments-title">댓글 <span>{replies.total}</span></h2>
            <select aria-label="댓글 정렬" value={recommended ? 'likes' : 'latest'} onChange={event => {
              setRecommended(event.target.value === 'likes')
            }}>
              <option value="latest">최신순</option><option value="likes">추천순</option>
            </select>
          </div>
          {replies.rows.length ? <ul className="community-detail-comment-list">{replies.rows.map((comment) => {
            const member = comment.author
            return <li key={comment.id}>
              <a className="community-detail-avatar community-detail-comment-avatar" href={`#/profile/${comment.authorId}`} aria-label={`${member?.name ?? '작성자'} 프로필`}>
                {member?.avatarUrl ? <img src={member.avatarUrl} alt="" /> : member?.name.slice(0, 1) ?? '?'}
              </a>
              <div><a className="community-detail-comment-author" href={`#/profile/${comment.authorId}`}>{member?.name ?? '알 수 없는 작성자'}</a><p>{comment.text}</p></div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" aria-pressed={comment.liked} onClick={() => {
                  if (!userId) { location.hash = authHref('login'); return }
                  void mutate(`/posts/${work.id}/comments/${comment.id}/like`, comment.liked ? 'DELETE' : 'PUT')
                }}>좋아요 {comment.likes ?? 0}</Button>
                {comment.authorId === userId && <>
                  <Button variant="ghost" size="sm" onClick={() => {
                    const content = prompt('댓글 수정', comment.text)?.trim()
                    if (content && content !== comment.text) void mutate(`/posts/${work.id}/comments/${comment.id}`, 'PUT', { content })
                  }}>수정</Button>
                  <Button variant="ghost" size="sm" onClick={() => {
                    if (confirm('댓글을 삭제하시겠습니까?')) void mutate(`/posts/${work.id}/comments/${comment.id}`, 'DELETE')
                  }}>삭제</Button>
                </>}
              </div>
            </li>
          })}</ul> : !replies.loading && !replies.error && <p className="community-detail-empty">첫 댓글로 이야기를 시작해 보세요.</p>}
          {replies.loading && <p role="status">댓글을 불러오는 중…</p>}
          {replies.error && <p role="alert">{replies.error} <Button onClick={replies.retry}>다시 시도</Button></p>}
          {replies.hasMore && !replies.error && <Button variant="outline" disabled={replies.loading} onClick={replies.loadMore}>댓글 더 보기</Button>}
          {userId ? <form className="community-detail-comment-form" onSubmit={async (event) => {
            event.preventDefault()
            const text = commentText.trim()
            if (!text || text.length > 1000) return
            if (!await mutate('/posts/' + work.id + '/comments', 'POST', { content: text })) return
            setCommentText('')
          }}>
            <Label htmlFor="post-comment-input" className="sr-only">댓글 내용</Label>
            <Textarea id="post-comment-input" value={commentText} onChange={(event) => setCommentText(event.target.value)} maxLength={1000} rows={3} placeholder="작품과 이야기에 대한 생각을 남겨 보세요" />
            <div><span>{commentText.length} / 1,000</span><Button type="submit" size="sm" disabled={!commentText.trim()}>댓글 등록</Button></div>
          </form> : <a className="community-detail-login" href={authHref('login')}>로그인하고 댓글 남기기 →</a>}
        </section>
      </article>
    </div>
  </main>

  return <DetailLayout title={work.title} description={categories[work.type]} back={community ? { href: '#/works/community', label: '작품 목록' } : undefined}>
    <div className="work-detail-grid">
      <div>
        {community ? <PostGallery work={work} /> : <>
          <PhotoViewer image={work.images[slide]} title={work.title}>
            <Button type="button" variant="ghost" className="detail-image h-auto p-0" aria-label="작품 이미지 확대"><LoadingImage key={work.images[slide]} src={work.images[slide]} alt={work.title} /></Button>
          </PhotoViewer>
          {work.images.length > 1 && <div className="slide-controls">
            <Button variant="outline" size="icon-lg" aria-label="이전 이미지" onClick={() => setSlide((slide + work.images.length - 1) % work.images.length)}>←</Button>
            <span>{slide + 1} / {work.images.length}</span>
            <Button variant="outline" size="icon-lg" aria-label="다음 이미지" onClick={() => setSlide((slide + 1) % work.images.length)}>→</Button>
          </div>}
        </>}
      </div>
      <div className="stack">
        <a className="text-link" href={`#/profile/${work.authorId}`}>{author?.name ?? '알 수 없는 작성자'} ↗</a>
        {community && (work.createdAt || work.updatedAt) && <p className="muted">
          {work.createdAt && <time dateTime={work.createdAt}>{koreanTime(work.createdAt)}</time>}
          {work.updatedAt && <span>{work.createdAt ? ' · ' : ''}수정됨</span>}
        </p>}
        {work.description && <p className={community ? 'post-detail-content' : undefined}>{work.description}</p>}
        <div className="actions">
          <Button variant="outline" size="lg" aria-pressed={liked} onClick={() => toggleLike(work)}><PaintHeart key={work.id} liked={liked} /> 좋아요 {work.likes + (state.likes[work.id]?.length ?? 0)}</Button>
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
        {/* {comment.authorId === userId && <Button variant="link" className="h-auto p-0" onClick={() => update(mockApi.deleteComment(work.id, comment.id, userId))}>댓글 삭제</Button>} */}
      </li>)}</ul>
      {/* {userId ? <TextForm label="작품에 대한 감상을 남겨주세요" submit="댓글 등록" onSubmit={(text) => update(mockApi.addEntry('comments', work.id, userId, text))} /> : <a className="text-link" href={authHref('login')}>로그인하고 댓글 남기기 →</a>} */}
    </section>
  </DetailLayout>
}

export function TradeCompose({ work, state }: ScreenProps & { work: Artwork }) {
  const type = work.type
  const [error, setError] = useState('')
  const userId = state.userId

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId || work.authorId !== userId) return
    setError('거래 API가 연결되지 않았습니다.')
    /* const data = new FormData(event.currentTarget)
    const title = String(data.get('title')).trim()
    const description = String(data.get('description')).trim()
    if (!title || !description) {
      setError('작품 제목과 설명을 입력해주세요.')
      return
    }
    const file = data.get('image')
    let images = work.images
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
    const id = work.id
    const price = Number(data.get('price'))
    const end = type === 'auction' ? new Date(`${data.get('end')}T20:00:00+09:00`) : undefined
    if (type === 'auction' && (!end || !Number.isFinite(end.valueOf()) || end.valueOf() <= Date.now())) {
      setError('경매 종료일을 미래로 선택해주세요.')
      return
    }
    const entry: Artwork = { ...work, title, description, images, price, endsAt: end?.toISOString() }
    update(mockApi.saveWork(entry, true))
    location.hash = `/artwork/${id}` */
  }

  if (!userId) return <DetailLayout title="작품 수정"><Button asChild size="lg"><a href={authHref('login')}>로그인</a></Button></DetailLayout>
  if (work.authorId !== userId) return <DetailLayout title="작품 수정"><EmptyMessage>내 작품만 수정할 수 있습니다.</EmptyMessage></DetailLayout>
  return <DetailLayout title="작품 수정">
    <form className="field-form" onSubmit={(event) => { void submit(event) }}>
      <Label>작품 제목<Input name="title" required maxLength={70} defaultValue={work?.title} /></Label>
      <Label>작품 설명<Textarea name="description" required maxLength={600} rows={4} defaultValue={work?.description} /></Label>
      <Label>이미지<Input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></Label>
      <p className="muted">750KB 이하. 사진을 선택하지 않으면 기존 사진을 유지합니다.</p>
      <Label>{type === 'sale' ? '판매 가격' : '시작 입찰가'}<Input name="price" type="number" min="1000" max="1000000000" required defaultValue={work.price || undefined} /></Label>
      {type === 'auction' && <Label>종료일 (한국 시간 오후 8시)<Input name="end" type="date" required defaultValue={work?.endsAt ? new Date(Date.parse(work.endsAt) + 9 * 3600000).toISOString().slice(0, 10) : undefined} /></Label>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <Button size="lg">저장하기</Button>
    </form>
  </DetailLayout>
}

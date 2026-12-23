import { component, view, Fragment, useEffect, useState } from '@/vue/render'
import { canChat } from '@/services/chat'
import { ProfileSidebar } from './ProfileSidebar'
import { Copy, Grid3X3, Heart, Images, MessageCircle, ReceiptText } from '@lucide/vue'
import { ArtworkLikeButton } from '@/components/artwork/ArtworkLikeButton'
import type { Artwork } from '@/types/artwork'
import type { StudioInfo } from '@/types/mock-state'
import '@/assets/profile.css'
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

import { LoadingImage } from '@/components/shared/LoadingImage'
import { ContestEntries } from '@/components/contest/ContestEntries'
import { exhibitions, prompts, studios } from '@/services/catalog'
import { koreanTime, won } from '@/utils/format'
import { TextForm } from '@/components/shared/TextForm'
import { WorkGrid } from '@/components/artwork/WorkGrid'
import type { ScreenProps } from '@/types/screen'
import { communityRequest, galleryCover } from '@/services/community'
import { mockApi } from '@/services/mock-api'
import { DetailLayout } from '@/components/shared/DetailLayout'
import { EmptyMessage } from '@/components/shared/EmptyMessage'
import { authHref } from '@/utils/auth-navigation'

export const Exhibition = component(function Exhibition({ id, ...props }: ScreenProps & { id: string }) {
  const item = exhibitions.find((exhibition) => exhibition.id === id)
  if (!item) return <DetailLayout title="전시를 찾을 수 없습니다" />
  return <DetailLayout title={item.title} description={item.description} titleClassName="type-exhibition">
    <div className="detail-banner"><LoadingImage src={galleryCover(props.state, item.id, item.cover)} alt="" /></div>
    <p className="muted">{item.kind} · {item.period}</p>
    <section className="detail-section stack">
      <h2>전시 작품</h2>
      <WorkGrid {...props} works={props.state.works.filter((work) => (props.state.galleries?.[id] ?? item.works).includes(work.id))} />
    </section>
  </DetailLayout>
})

const studioTabs = ['소개', '모임', '공동 갤러리', '채팅'] as const

export const Studio = component(function Studio({ id, state, update, toggleLike }: ScreenProps & { id: string }) {
  const [tab, setTab] = useState<(typeof studioTabs)[number]>('소개')
  const [error, setError] = useState('')
  const [chat, setChat] = useState<{ id: string; name: string; text: string }[]>([])
  const [revision, setRevision] = useState(0)
  const remote = Boolean(state.studioCounts)
  const isMember = Boolean(state.userId && state.joined[id]?.includes(state.userId))
  useEffect(() => {
    if (!remote || !isMember || tab !== '채팅') return
    const controller = new AbortController()
    communityRequest<typeof chat>('/studios/' + id + '/messages', 'GET', undefined, controller.signal)
      .then(setChat).catch(() => { if (!controller.signal.aborted) setError('대화를 불러오지 못했습니다.') })
    return () => controller.abort()
  }, [id, isMember, remote, tab, revision, state.userId])
  const studio: StudioInfo | undefined = (state.studios ?? studios).find((item) => item.id === id)
  if (!studio) return <DetailLayout title="작업실을 찾을 수 없습니다" />
  const userId = state.userId
  const joinedMembers = state.joined[id] ?? []
  const joined = userId !== null && joinedMembers.includes(userId)
  const messages = remote ? (joined ? chat : []) : (state.messages[id] ?? []).map(message => ({
    ...message, name: state.members.find(member => member.id === message.authorId)?.name,
  }))
  async function changeMembership() {
    if (!userId) return
    setError('')
    if (remote) {
      try { await communityRequest('/studios/' + id + '/membership', joined ? 'DELETE' : 'PUT') }
      catch { setError('가입 상태를 변경하지 못했습니다.'); return }
    }
    update(mockApi.toggleStudio(id, userId))
  }
  async function send(text: string) {
    if (!userId) return
    if (!remote) return update(mockApi.addEntry('messages', id, userId, text))
    try {
      await communityRequest('/studios/' + id + '/messages', 'POST', { text })
      setRevision(value => value + 1)
    } catch { setError('메시지를 보내지 못했습니다.') }
  }
  return <DetailLayout title={studio.name} description={studio.description}>
    <div className="detail-banner"><LoadingImage src={studio.detailImage ?? studio.image} alt="" /></div>
    <div className="actions studio-actions">
      <p>멤버 {(state.studioCounts?.[studio.id] ?? studio.members) + joinedMembers.length}명</p>
      {userId ?
        <Button variant={joined ? "outline" : "default"} size="lg" onClick={() => void changeMembership()}>{joined ? '작업실 탈퇴' : '작업실 가입'}</Button> : <Button asChild size="lg"><a href={authHref('login')}>로그인하고 가입</a></Button>}
    </div>
    {error && <p role="alert">{error}</p>}
    <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
      <TabsList variant="line" aria-label="작업실 메뉴">
        {studioTabs.map((item) => <TabsTrigger key={item} value={item}>{item}</TabsTrigger>)}
      </TabsList>
      <TabsContent value={tab} className="detail-section stack">
      {tab === '소개' && <p>{studio.description}</p>}
      {tab === '모임' && <><h2>다음 정기 모임</h2><p>{studio.meeting}</p><p>최근 작업 한 점을 가져와 서로 감상을 나눕니다.</p></>}
      {tab === '공동 갤러리' && <WorkGrid state={state} update={update} toggleLike={toggleLike} works={state.works.filter((work) => (state.galleries?.[id] ?? studio.works).includes(work.id))} />}
      {tab === '채팅' && <>
        <h2>작업실 채팅</h2>
        <ul className="entry-list" aria-live="polite">{messages.map((message) => <li key={message.id}>
          <strong>{message.name}</strong><p>{message.text}</p>
        </li>)}</ul>
        {userId && joined ? <TextForm label="메시지를 입력하세요" submit="전송" onSubmit={send} /> : <p className="muted">작업실에 가입하면 메시지를 보낼 수 있습니다.</p>}
      </>}
      </TabsContent>
    </Tabs>
  </DetailLayout>
})

export const Prompt = component(function Prompt({ id, state, update, toggleLike }: ScreenProps & { id: string }) {
  const [note, setNote] = useState('')
  const prompt = prompts.find((item) => item.id === id)
  if (!prompt) return <DetailLayout title="그림 주제를 찾을 수 없습니다" />
  const userId = state.userId
  const submissions = state.submissions[id] ?? []
  const myWorks = state.works.filter((work) => work.authorId === userId && work.type === 'community' && work.images.length > 0)
  return <DetailLayout title={prompt.title} description={prompt.description} titleClassName="type-editorial">
    <Card className="surface stack">
      <h2>{prompt.label}</h2>
      <p>커뮤니티에 등록한 작품을 선택해 참여할 수 있어요.</p>
      {userId ? myWorks.length ? <form className="inline-form" onSubmit={async (event) => {
        event.preventDefault()
        const workId = String(new FormData(event.currentTarget).get('work'))
        if (!myWorks.some((work) => work.id === workId)) return
        if (submissions.some((entry) => entry.authorId === userId && entry.workId === workId)) {
          setNote('이미 제출한 작품입니다.')
          return
        }
        if (myWorks.find(work => work.id === workId)?.remote) {
          try { await communityRequest('/contests/' + id + '/entries', 'POST', { postId: Number(workId) }) }
          catch { setNote('출품에 실패했습니다. 참가 기간과 로그인 상태를 확인해 주세요.'); return }
        }
        update(mockApi.submitWork(id, workId, userId))
        setNote('작품을 제출했습니다.')
      }}>
        <Label><span className="sr-only">제출할 작품</span><NativeSelect name="work">{myWorks.map((work) => <NativeSelectOption key={work.id} value={work.id}>{work.title}</NativeSelectOption>)}</NativeSelect></Label>
        <Button size="lg">작품 제출</Button>
      </form> : <Button asChild size="lg"><a href="#/compose">참여할 작품 등록</a></Button> : <Button asChild size="lg"><a href={authHref('login')}>로그인하고 참여</a></Button>}
      <p role="status">{note}</p>
    </Card>
    <section className="detail-section stack">
      <h2>참여 작품</h2>
      {id === 'contest'
        ? <ContestEntries state={state} />
        : <WorkGrid state={state} update={update} toggleLike={toggleLike} works={state.works.filter((work) => submissions.some((entry) => entry.workId === work.id))} />}
    </section>
  </DetailLayout>
})

const profileTabs = [
  ['', '내 작품', Grid3X3],
  ['likes', '좋아요한 작품', Heart],
  ['comments', '내 댓글', MessageCircle],
  ['trades', '거래 내역', ReceiptText],
] as const

const ProfileGallery = component(function ProfileGallery({ works, state, toggleLike, empty }: Pick<ScreenProps, 'state' | 'toggleLike'> & { works: Artwork[]; empty: string }) {
  if (!works.length) return <div className="profile-empty"><Images size={36} strokeWidth={1.3} />{empty}</div>
  return <div className="profile-gallery">
    {works.map(work => {
      const likes = state.likes[work.id] ?? []
      const count = work.likes + likes.length
      return <article key={work.id}>
        <a href={'#/artwork/' + work.id}>
          <img src={work.images[0]} alt={work.title} loading="lazy" />
          {work.images.length > 1 && <Copy className="profile-multiple" size={18} aria-label="여러 장" />}
          <span>{work.title}</span>
        </a>
        <ArtworkLikeButton className="profile-heart" label={work.title + ' 좋아요 ' + count + '개'}
          liked={!!state.userId && likes.includes(state.userId)} onClick={() => toggleLike(work)}>
          {count}
        </ArtworkLikeButton>
      </article>
    })}
  </div>
})

export const Profile = component(function Profile({ id, tab, state, update, toggleLike, onLogout }: ScreenProps & { id: string; tab?: string; onLogout: () => void }) {
  const [activity, setActivity] = useState<{ postId: string; amount: number; createdAt: string; kind: string }[]>()
  const [activityFailed, setActivityFailed] = useState(false)
  const remoteActivity = state.userId === id && canChat(id)
  useEffect(() => {
    if (!remoteActivity) return
    const ctrl = new AbortController()
    communityRequest<NonNullable<typeof activity>>('/chat/history', 'GET', undefined, ctrl.signal)
      .then(items => { if (!ctrl.signal.aborted) setActivity(items) })
      .catch(() => { if (!ctrl.signal.aborted) setActivityFailed(true) })
    return () => ctrl.abort()
  }, [id, remoteActivity])
  const [deleting, setDeleting] = useState<string>()
  const [deleteError, setDeleteError] = useState('')
  const [historyFailed, setHistoryFailed] = useState(false)
  const [historyComments, setHistoryComments] = useState<{ id: string; workId: string; text: string }[]>()
  const remote = state.userId === id && tab === 'comments' && /^-?\d+$/.test(id) && id !== '-11006'
  useEffect(() => {
    if (!remote) return
    const controller = new AbortController()
    async function load() {
      type Reply = { id: string; postId: string; content: string }
      const all: Reply[] = []
      for (let page = 0; ; page++) {
        const batch = await communityRequest<Reply[]>('/members/me/comments?page=' + page, 'GET', undefined, controller.signal)
        all.push(...batch)
        if (batch.length < 20) break
      }
      setHistoryComments(all.map(c => ({ id: c.id, workId: c.postId, text: c.content })))
    }
    void load().catch(() => { if (!controller.signal.aborted) setHistoryFailed(true) })
    return () => controller.abort()
  }, [id, remote])
  const member = state.members.find((item) => item.id === id)
  if (!member) return <DetailLayout title="프로필을 찾을 수 없습니다" />
  const own = state.userId === id
  const works = state.works.filter((work) => work.authorId === id)
  const likedWorks = state.works.filter((work) => state.likes[work.id]?.includes(id))
  const localComments = Object.entries(state.comments).flatMap(([workId, comments]) =>
    comments.filter((comment) => comment.authorId === id).map((comment) => ({ ...comment, workId })),
  )
  const myComments = historyComments ?? localComments

  async function deleteMyComment(workId: string, commentId: string) {
    if (!own || deleting || !window.confirm('댓글을 삭제하시겠어요?')) return
    setDeleting(commentId)
    setDeleteError('')
    try {
      if (remote || state.works.some(w => w.id === workId && w.remote && w.type === 'community')) {
        await communityRequest('/posts/' + workId + '/comments/' + commentId, 'DELETE')
      }
      setHistoryComments(list => list?.filter(c => c.id !== commentId))
      update(current => ({
        ...mockApi.deleteComment(workId, commentId, id)(current),
        works: current.works.map(w => w.id === workId && w.comments
          ? { ...w, comments: w.comments - 1 } : w),
      }))
    } catch {
      setDeleteError('댓글을 삭제하지 못했습니다. 다시 시도해 주세요.')
    } finally {
      setDeleting(undefined)
    }
  }
  const history = [
    ...(remoteActivity ? activity ?? [] : []).map((a, index) => ({ id: 'deal-' + index, workId: 'market-' + a.postId,
      price: a.amount, date: a.createdAt + '+09:00', type: a.kind })),
    ...state.transactions.filter(item => item.authorId === id),
  ]

  return <main id="main" className="wrap profile-page">
    <ProfileSidebar member={member} works={works} state={state} update={update} onLogout={onLogout}
      bidWorkIds={history.filter(item => item.type === '입찰').map(item => item.workId)}
      bidStatus={remoteActivity && !activity ? activityFailed ? 'error' : 'loading' : undefined} />
    <div className="profile-feed">
      <nav aria-label="프로필 메뉴">
        {own ? profileTabs.map(([key, label, Icon]) =>
          <a key={key} href={key ? '#/me/' + key : '#/me'} aria-current={(tab || '') === key ? 'page' : undefined}>
            <Icon size={18} />{label}
          </a>
        ) : <span><Grid3X3 size={18} />작품 {works.length}</span>}
      </nav>
      <section className="stack">
      {own && tab === 'likes' ?
        <ProfileGallery works={likedWorks} state={state} toggleLike={toggleLike} empty="좋아요한 작품이 없습니다." />
      : own && tab === 'comments' ? <>
        <h2>내 댓글</h2>
        {deleteError && <p role="alert">{deleteError}</p>}
        {remote && historyFailed ? <p role="alert">댓글 목록을 불러오지 못했습니다.</p>
          : remote && !historyComments ? <p role="status">댓글을 불러오는 중입니다.</p>
          : myComments.length ? <ul className="entry-list">{myComments.map((comment) => <li key={comment.id}>
          <a className="text-link" href={`#/artwork/${comment.workId}`}>{state.works.find((work) => work.id === comment.workId)?.title ?? '삭제된 작품'}</a>
          <div className="profile-comment">
            <p>{comment.text}</p>
            <Button variant="ghost" size="sm" disabled={!!deleting}
              onClick={() => void deleteMyComment(comment.workId, comment.id)}>삭제</Button>
          </div>
        </li>)}</ul> : <EmptyMessage>작성한 댓글이 없습니다.</EmptyMessage>}
      </> : own && tab === 'trades' ? <>
        <h2>거래 내역</h2>
        {remoteActivity && activityFailed ? <p role="alert">거래 내역을 불러오지 못했습니다.</p>
          : remoteActivity && !activity ? <p role="status">거래 내역을 불러오는 중입니다.</p>
          : history.length ? <ul className="entry-list">{history.map((item) => <li key={item.id}>
          <a href={`#/artwork/${item.workId}`} className="text-link">{state.works.find((work) => work.id === item.workId)?.title}</a>
          <p>{item.type} · <strong className="type-price">{won(item.price)}</strong> · {koreanTime(item.date)}</p>
        </li>)}</ul> : <EmptyMessage>구매 요청과 입찰 내역이 여기에 표시됩니다.</EmptyMessage>}
      </> :
        <ProfileGallery works={works} state={state} toggleLike={toggleLike} empty="아직 등록된 작품이 없습니다." />
      }
      </section>
    </div>
  </main>
})

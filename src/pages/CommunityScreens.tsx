import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useEffect, useState } from 'react'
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

export function Exhibition({ id, ...props }: ScreenProps & { id: string }) {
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
}

const studioTabs = ['소개', '모임', '공동 갤러리', '채팅'] as const

export function Studio({ id, state, update, toggleLike }: ScreenProps & { id: string }) {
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
  const studio = studios.find((item) => item.id === id)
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
    <div className="detail-banner"><LoadingImage src={galleryCover(state, studio.id, studio.image)} alt="" /></div>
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
}

export function Prompt({ id, state, update, toggleLike }: ScreenProps & { id: string }) {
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
}

export function Profile({ id, tab, state, update, toggleLike, onLogout }: ScreenProps & { id: string; tab?: string; onLogout: () => void }) {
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
    void load().catch(() => { if (!controller.signal.aborted) setHistoryComments(undefined) })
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
  const myComments = remote && historyComments ? historyComments : localComments
  const history = state.transactions.filter((item) => item.authorId === id)
  const journal = state.journal[id] ?? []

  return <DetailLayout title={own ? `${member.name}의 마이페이지` : member.name} description={member.bio}>
    {member.avatarUrl && <img src={member.avatarUrl} className="size-24 rounded-full object-cover" alt={member.name} />}
    {own && <div className="profile-menu">
      <Button asChild variant="ghost"><a href="#/me" aria-current={!tab ? 'page' : undefined}>내 작품</a></Button>
      <Button asChild variant="ghost"><a href="#/me/likes" aria-current={tab === 'likes' ? 'page' : undefined}>좋아요한 작품</a></Button>
      <Button asChild variant="ghost"><a href="#/me/comments" aria-current={tab === 'comments' ? 'page' : undefined}>내 댓글</a></Button>
      <Button asChild variant="ghost"><a href="#/me/journal" aria-current={tab === 'journal' ? 'page' : undefined}>그림 성장 기록</a></Button>
      <Button asChild variant="ghost"><a href="#/me/trades" aria-current={tab === 'trades' ? 'page' : undefined}>거래 내역</a></Button>
      <Button variant="link" className="h-auto p-0" onClick={onLogout}>로그아웃</Button>
    </div>}
    <section className="detail-section stack">
      {own && tab === 'likes' ? <>
        <h2>좋아요한 작품</h2>
        {likedWorks.length ? <WorkGrid works={likedWorks} state={state} update={update} toggleLike={toggleLike} /> : <EmptyMessage>좋아요한 작품이 없습니다.</EmptyMessage>}
      </> : own && tab === 'comments' ? <>
        <h2>내 댓글</h2>
        {myComments.length ? <ul className="entry-list">{myComments.map((comment) => <li key={comment.id}>
          <a className="text-link" href={`#/artwork/${comment.workId}`}>{state.works.find((work) => work.id === comment.workId)?.title ?? '삭제된 작품'}</a>
          <p>{comment.text}</p>
        </li>)}</ul> : <EmptyMessage>작성한 댓글이 없습니다.</EmptyMessage>}
      </> : own && tab === 'journal' ? <>
        <h2>그림 성장 기록</h2>
        {journal.length ? <ul className="entry-list">{journal.map((entry) => <li key={entry.id}>{entry.text}</li>)}</ul> : <EmptyMessage>첫 작업 기록을 남겨보세요.</EmptyMessage>}
        <TextForm label="오늘의 연습과 발견을 기록해 보세요" submit="기록 추가" onSubmit={(text) => update(mockApi.addEntry('journal', id, id, text))} />
      </> : own && tab === 'trades' ? <>
        <h2>거래 내역</h2>
        {history.length ? <ul className="entry-list">{history.map((item) => <li key={item.id}>
          <a href={`#/artwork/${item.workId}`} className="text-link">{state.works.find((work) => work.id === item.workId)?.title}</a>
          <p>{item.type} · <strong className="type-price">{won(item.price)}</strong> · {koreanTime(item.date)}</p>
        </li>)}</ul> : <EmptyMessage>구매 요청과 입찰 내역이 여기에 표시됩니다.</EmptyMessage>}
      </> : <>
        <div className="actions"><h2>{own ? '내 작품' : '작품'}</h2>{own && <a href="#/compose" className="text-link">작품 등록 ＋</a>}</div>
        <WorkGrid works={works} state={state} update={update} toggleLike={toggleLike} />
      </>}
    </section>
  </DetailLayout>
}

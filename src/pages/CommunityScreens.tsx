import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useState } from 'react'
import { LoadingImage } from '@/components/shared/LoadingImage'
import { ContestEntries } from '@/components/contest/ContestEntries'
import { exhibitions, prompts, studios } from '@/services/catalog'
import { koreanTime, won } from '@/utils/format'
import { TextForm } from '@/components/shared/TextForm'
import { WorkGrid } from '@/components/artwork/WorkGrid'
import type { ScreenProps } from '@/types/screen'
import { mockApi } from '@/services/mock-api'
import { DetailLayout } from '@/components/shared/DetailLayout'
import { EmptyMessage } from '@/components/shared/EmptyMessage'

export function Exhibition({ id, ...props }: ScreenProps & { id: string }) {
  const item = exhibitions.find((exhibition) => exhibition.id === id)
  if (!item) return <DetailLayout title="전시를 찾을 수 없습니다" />
  return <DetailLayout title={item.title} description={item.description} titleClassName="type-exhibition">
    <div className="detail-banner"><LoadingImage src={item.cover} alt="" /></div>
    <p className="muted">{item.kind} · {item.period}</p>
    <section className="detail-section stack">
      <h2>전시 작품</h2>
      <WorkGrid {...props} works={props.state.works.filter((work) => item.works.includes(work.id))} />
    </section>
  </DetailLayout>
}

const studioTabs = ['소개', '모임', '공동 갤러리', '채팅'] as const

export function Studio({ id, state, update, toggleLike }: ScreenProps & { id: string }) {
  const [tab, setTab] = useState<(typeof studioTabs)[number]>('소개')
  const studio = studios.find((item) => item.id === id)
  if (!studio) return <DetailLayout title="작업실을 찾을 수 없습니다" />
  const userId = state.userId
  const joinedMembers = state.joined[id] ?? []
  const joined = userId !== null && joinedMembers.includes(userId)
  const messages = state.messages[id] ?? []
  return <DetailLayout title={studio.name} description={studio.description}>
    <div className="detail-banner"><LoadingImage src={studio.image} alt="" /></div>
    <div className="actions studio-actions">
      <p>멤버 {studio.members + joinedMembers.length}명</p>
      {userId ?
        <Button variant={joined ? "outline" : "default"} size="lg" onClick={() => update(mockApi.toggleStudio(id, userId))}>{joined ? '작업실 탈퇴' : '작업실 가입'}</Button> : <Button asChild size="lg"><a href="#/login">로그인하고 가입</a></Button>}
    </div>
    <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
      <TabsList variant="line" aria-label="작업실 메뉴">
        {studioTabs.map((item) => <TabsTrigger key={item} value={item}>{item}</TabsTrigger>)}
      </TabsList>
      <TabsContent value={tab} className="detail-section stack">
      {tab === '소개' && <p>{studio.description}</p>}
      {tab === '모임' && <><h2>다음 정기 모임</h2><p>{studio.meeting}</p><p>최근 작업 한 점을 가져와 서로 감상을 나눕니다.</p></>}
      {tab === '공동 갤러리' && <WorkGrid state={state} update={update} toggleLike={toggleLike} works={state.works.filter((work) => studio.works.includes(work.id))} />}
      {tab === '채팅' && <>
        <h2>작업실 채팅</h2>
        <ul className="entry-list" aria-live="polite">{messages.map((message) => <li key={message.id}>
          <strong>{state.members.find((member) => member.id === message.authorId)?.name}</strong><p>{message.text}</p>
        </li>)}</ul>
        {userId && joined ? <TextForm label="메시지를 입력하세요" submit="전송" onSubmit={(text) => update(mockApi.addEntry('messages', id, userId, text))} /> : <p className="muted">작업실에 가입하면 메시지를 보낼 수 있습니다.</p>}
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
  const myWorks = state.works.filter((work) => work.authorId === userId && work.type === 'community')
  return <DetailLayout title={prompt.title} description={prompt.description} titleClassName="type-editorial">
    <Card className="surface stack">
      <h2>{prompt.label}</h2>
      <p>커뮤니티에 등록한 작품을 선택해 참여할 수 있어요.</p>
      {userId ? myWorks.length ? <form className="inline-form" onSubmit={(event) => {
        event.preventDefault()
        const workId = String(new FormData(event.currentTarget).get('work'))
        if (!myWorks.some((work) => work.id === workId)) return
        if (submissions.some((entry) => entry.authorId === userId && entry.workId === workId)) {
          setNote('이미 제출한 작품입니다.')
          return
        }
        update(mockApi.submitWork(id, workId, userId))
        setNote('작품을 제출했습니다.')
      }}>
        <Label><span className="sr-only">제출할 작품</span><NativeSelect name="work">{myWorks.map((work) => <NativeSelectOption key={work.id} value={work.id}>{work.title}</NativeSelectOption>)}</NativeSelect></Label>
        <Button size="lg">작품 제출</Button>
      </form> : <Button asChild size="lg"><a href="#/compose">참여할 작품 등록</a></Button> : <Button asChild size="lg"><a href="#/login">로그인하고 참여</a></Button>}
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

export function Auth({ state, update, signup }: ScreenProps & { signup: boolean }) {
  const [error, setError] = useState('')
  return <DetailLayout title={signup ? '회원가입' : '로그인'} description="프로토타입 계정으로 Atelier를 이용할 수 있습니다.">
    <form className="field-form" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const email = String(data.get('email')).trim().toLowerCase()
      const existing = state.members.find((member) => member.email === email)
      if (signup) {
        const name = String(data.get('name')).trim()
        if (!name || existing) {
          setError(existing ? '이미 사용 중인 이메일입니다.' : '이름을 입력해주세요.')
          return
        }
        update(mockApi.signUp(name, email))
      } else if (existing) {
        update(mockApi.changeSession(existing.id))
      } else {
        setError('이메일을 확인하거나 회원가입을 진행해주세요.')
        return
      }
      location.hash = '/me'
    }}>
      {signup && <Label>이름<Input name="name" required maxLength={30} autoComplete="name" /></Label>}
      <Label>이메일<Input type="email" name="email" required autoComplete="email" /></Label>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <Button size="lg">{signup ? '가입하기' : '로그인'}</Button>
      {signup ? <a href="#/login" className="text-link">이미 계정이 있나요? 로그인</a> : <>
        <Button type="button" variant="outline" size="lg" onClick={() => {
          update(mockApi.changeSession('guest'))
          location.hash = '/me'
        }}>체험 계정으로 시작</Button>
        <a href="#/signup" className="text-link">처음 방문했나요? 회원가입</a>
      </>}
    </form>
  </DetailLayout>
}

export function Profile({ id, tab, state, update, toggleLike }: ScreenProps & { id: string; tab?: string }) {
  const member = state.members.find((item) => item.id === id)
  if (!member) return <DetailLayout title="프로필을 찾을 수 없습니다" />
  const own = state.userId === id
  const works = state.works.filter((work) => work.authorId === id)
  const history = state.transactions.filter((item) => item.authorId === id)
  const journal = state.journal[id] ?? []

  return <DetailLayout title={own ? `${member.name}의 마이페이지` : member.name} description={member.bio}>
    {own && <div className="profile-menu">
      <Button asChild variant={!tab ? 'secondary' : 'ghost'}><a href="#/me" aria-current={!tab ? 'page' : undefined}>내 작품</a></Button>
      <Button asChild variant={tab === 'journal' ? 'secondary' : 'ghost'}><a href="#/me/journal" aria-current={tab === 'journal' ? 'page' : undefined}>그림 성장 기록</a></Button>
      <Button asChild variant={tab === 'trades' ? 'secondary' : 'ghost'}><a href="#/me/trades" aria-current={tab === 'trades' ? 'page' : undefined}>거래 내역</a></Button>
      <Button variant="link" className="h-auto p-0" onClick={() => {
        update(mockApi.changeSession(null))
        location.hash = '/login'
      }}>로그아웃</Button>
    </div>}
    <section className="detail-section stack">
      {own && tab === 'journal' ? <>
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

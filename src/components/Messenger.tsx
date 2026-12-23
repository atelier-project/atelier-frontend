import { component, view, Fragment, useEffect, useRef, useState } from '@/vue/render'

import { ArrowLeft, ArrowUp, Maximize2, Minimize2, Search, Send, X } from '@lucide/vue'
import { apiBase } from '@/services/api-base'
import { communityRequest as request, loadMarket } from '@/services/community'
import type { Message, Room } from '@/services/chat'
import type { ScreenProps } from '@/types/screen'
import type { Artwork } from '@/types/artwork'
import { won } from '@/utils/format'
import '@/assets/messenger.css'

const labels = { all: '전체', direct: '일반', sale: '판매', auction: '경매' }
const clock = (stamp: string) => stamp.slice(11, 16)
const path = (id: number) => '/chat/rooms/' + id

const Avatar = component(function Avatar({ room }: { room: Room }) {
  return room.avatar ? <img className="dm-avatar" src={room.avatar} alt="" /> :
    <span className="dm-avatar">{room.name.slice(0,1)}</span>
})

export const Messenger = component(function Messenger({ me, state, update }: Pick<ScreenProps, 'state' | 'update'> & { me: string }) {
  const opening = useRef(0)
  const [open, show] = useState(false)
  const [wide, expand] = useState(false)
  const [rooms, setRooms] = useState<Room[]>([])
  const [marketTick, refreshMarket] = useState(0)
  const [active, select] = useState<number>()
  const [filter, setFilter] = useState('all')
  const [listing, setListing] = useState<string>()
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [tick, refresh] = useState(0)
  const room = rooms.find(r => r.id === active)
  const unread = rooms.reduce((total, r) => total + r.unread, 0)
  const badge = unread > 0 && <b className="dm-badge">{unread > 99 ? '99+' : unread}</b>
  const visible = rooms.filter(r => (!listing || r.postId === listing) && (filter === 'all' || filter === r.kind) &&
    (r.name + ' ' + (r.title ?? '')).toLowerCase().includes(search.trim().toLowerCase()))

  useEffect(() => {
    const stream = new EventSource(apiBase + '/chat/events', { withCredentials: true })
    const sync = () => refresh(n => n + 1)
    stream.onmessage = e => {
      sync()
      if (e.data === 'market') refreshMarket(n => n + 1)
    }
    const interval = window.setInterval(() => {
      if (!document.hidden && (stream.readyState !== EventSource.OPEN || open)) sync()
    }, 15000)
    async function start(event: Event) {
      event.preventDefault()
      const token = ++opening.current
      select(undefined)
      setListing(undefined)
      show(true)
      setError('')
      try {
        const id = await request<number>('/chat/rooms', 'POST', (event as CustomEvent).detail)
        if (opening.current === token) select(id)
        sync()
      } catch { setError('대화를 시작할 수 없습니다. 로그인 상태를 확인해주세요.') }
    }
    function inquiries(event: Event) {
      opening.current++
      setListing((event as CustomEvent<string>).detail)
      setFilter('all')
      setSearch('')
      select(undefined)
      show(true)
      sync()
    }
    window.addEventListener('atelier-inquiries', inquiries)
    window.addEventListener('atelier-chat', start)
    window.addEventListener('focus', sync)
    return () => {
      stream.close()
      clearInterval(interval)
      window.removeEventListener('atelier-inquiries', inquiries)
      window.removeEventListener('atelier-chat', start)
      window.removeEventListener('focus', sync)
    }
  }, [open])

  useEffect(() => {
    const ctrl = new AbortController()
    request<Room[]>('/chat/rooms', 'GET', undefined, ctrl.signal).then(data => {
      if (!ctrl.signal.aborted) setRooms(data)
    }).catch(() => { if (!ctrl.signal.aborted) setError('메시지 목록을 불러올 수 없습니다.') })
    return () => ctrl.abort()
  }, [tick])

  const item = state.works.find(w => w.id === 'market-' + room?.postId)
  useEffect(() => {
    if (!marketTick && (!open || !room?.postId)) return
    const ctrl = new AbortController()
    loadMarket(ctrl.signal).then(change => { if (!ctrl.signal.aborted) update(change) }).catch(() => {})
    return () => ctrl.abort()
  }, [room?.postId, open, marketTick, update])

  if (!open) return <button className="dm-launch" onClick={() => show(true)}>
    <Send size={19} />메시지{badge}{rooms[0] && <Avatar room={rooms[0]} />}
  </button>

  const controls = <>
    <button className="dm-expand" aria-label={wide ? '축소' : '확대'} onClick={() => expand(!wide)}>
      {wide ? <Minimize2 /> : <Maximize2 />}
    </button>
    <button aria-label="메시지 닫기" onClick={() => show(false)}><X /></button>
  </>
  return <aside className="dm-panel" data-wide={wide} data-chat={!!room} aria-label="메시지">
    <div className="dm-inbox">
      <header><strong>메시지</strong>{badge}<span className="dm-space" />{controls}</header>
      {listing && <button className="dm-selected" onClick={() => setListing(undefined)}>{state.works.find(w => w.id === 'market-' + listing)?.title} ×</button>}
      <label className="dm-search"><Search size={16} /><input aria-label="대화 검색" placeholder="대화 상대 또는 작품 검색" value={search} onChange={e => setSearch(e.target.value)} /></label>
      <div className="dm-filters">{Object.entries(labels).map(([key,label]) =>
        <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}</div>
      <div className="dm-list">
        {visible.map(r => <button key={r.id} aria-pressed={active === r.id} onClick={() => { opening.current++; select(r.id) }}>
          <Avatar room={r} />
          <span className="dm-summary"><strong>{r.name}</strong>
            {r.title && <small>{labels[r.kind]} · {r.title}</small>}
            <span>{r.preview || '대화를 시작해보세요.'}</span>
          </span>
          <span className="dm-meta">{r.sentAt && <time>{r.sentAt.slice(5,10)} {clock(r.sentAt)}</time>}
            {!!r.unread && <b className="dm-badge">{r.unread}</b>}</span>
        </button>)}
        {!visible.length && <p className="dm-empty">{listing ? '이 작품에 대한 문의가 아직 없습니다.' : rooms.length ? '일치하는 대화가 없습니다.' : '작가 프로필이나 마켓 작품에서 대화를 시작해보세요.'}</p>}
      </div>
    </div>
    {room ? <div className="dm-chat">
      <header><button aria-label="대화 목록" onClick={() => select(undefined)}><ArrowLeft /></button>
        <a className="dm-person" onClick={() => show(false)} href={'#/profile/' + room.peer}><Avatar room={room} /><strong>{room.name}</strong></a>
        <span className="dm-space" />{controls}
      </header>
      <Thread key={room.id} close={() => show(false)} me={me} room={room} item={item} tick={tick} sync={() => refresh(n => n + 1)} />
    </div> : wide && <p className="dm-empty dm-choose">대화를 선택해주세요.</p>}
    {error && <button className="dm-error" onClick={() => { setError(''); refresh(n => n + 1) }}>{error} · 다시 시도</button>}
  </aside>
})

const Thread = component(function Thread({ room, me, item, tick, sync, close }: {close: () => void; room: Room; me: string; item?: Artwork; tick: number; sync: () => void}) {
  const [rows, setRows] = useState<Message[]>([])
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const area = useRef<HTMLDivElement>(null)
  const bottom = useRef(true)
  const cursor = useRef(0)
  const url = path(room.id)
  const last = rows.at(-1)
  useEffect(() => {
    const ctrl = new AbortController()
    request<Message[]>(url, 'GET', undefined, ctrl.signal).then(batch => {
      if (ctrl.signal.aborted) return
      if (!cursor.current || (batch.length && batch[0].id > cursor.current)) setMore(batch.length === 40)
      if (batch.length && batch[batch.length-1].id !== cursor.current) {
        cursor.current = batch[batch.length-1].id
        setRows(old => old.length && !batch.some(m => m.id === old[old.length-1].id) ? batch :
          [...old.filter(m => m.id < batch[0].id), ...batch])
        if (bottom.current) requestAnimationFrame(() => area.current?.scrollTo(0, area.current.scrollHeight))
      }
    }).catch(() => { if (!ctrl.signal.aborted) setError('대화를 불러오지 못했습니다.') })
    return () => ctrl.abort()
  }, [url, tick])

  useEffect(() => {
    if (!room.unread || !last || document.hidden || !bottom.current) return
    void request(url + '/read?through=' + last.id, 'PUT', {}).catch(() => setError('읽음 처리에 실패했습니다.'))
  }, [room.unread, last?.id, url, tick])

  async function older() {
    if (busy || !rows.length) return
    setBusy(true)
    try {
      const batch = await request<Message[]>(url + '?before=' + rows[0].id)
      const height = area.current?.scrollHeight ?? 0
      setRows(old => [...batch, ...old])
      setMore(batch.length === 40)
      requestAnimationFrame(() => { if (area.current) area.current.scrollTop += area.current.scrollHeight - height })
    } catch { setError('이전 메시지를 불러오지 못했습니다.') }
    finally { setBusy(false) }
  }

  async function submit(action?: string) {
    if (busy || (!action && !draft.trim())) return
    setBusy(true)
    setError('')
    try {
      if (action) await request(url + '/deal?action=' + action, 'PUT', {})
      else {
        await request(url, 'POST', { body: draft.trim() })
        setDraft('')
      }
      bottom.current = true
    } catch { setError(action ? '거래 상태를 확인해주세요.' : '전송하지 못했습니다. 다시 시도해주세요.') }
    finally { setBusy(false); sync() }
  }

  const auction = item?.type === 'auction'
  const ended = item?.closed || (item?.endsAt && Date.parse(item.endsAt) <= Date.now())
  const status = item?.sold ? '거래 완료' : auction ? ended ? room.selected ? '낙찰' : '경매 종료' : '경매 중' : item?.reserved ? '예약 중' : '판매 중'
  return <>
    {item && <div className="dm-product">
      <a onClick={close} href={'#/artwork/' + item.id}><img src={item.images[0]} alt="" /><span>{item.title}<strong>{won(item.price)} · {status}</strong></span></a>
      {item.authorId === me && !item.sold && <div>
        {!auction && !item.reserved && <button disabled={busy} onClick={() => submit('reserve')}>예약하기</button>}
        {!auction && room.selected && <button disabled={busy} onClick={() => submit('cancel')}>예약 취소</button>}
        {room.selected && (!auction || ended) && <button disabled={busy} onClick={() => {
          if (confirm('이 상대와 거래를 완료하시겠어요?')) void submit('complete')
        }}>거래 완료</button>}
      </div>}
    </div>}
    <div ref={area} className="dm-history" onScroll={e => {
      const el = e.currentTarget
      bottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 35
      if (el.scrollTop < 8 && more) void older()
      if (bottom.current && room.unread && last && !document.hidden) void request(url + '/read?through=' + last.id,'PUT',{}).catch(() => {})
    }}>
      {more && <button disabled={busy} onClick={older}>이전 메시지</button>}
      {!rows.length && <p className="dm-empty">{room.name}님에게 첫 메시지를 보내보세요.</p>}
      {rows.map((m,i) => <div key={m.id}>
        {m.sentAt.slice(0,10) !== rows[i-1]?.sentAt.slice(0,10) && <time className="dm-day">{m.sentAt.slice(0,10)}</time>}
        <div className="dm-line" data-mine={m.sender === me}>
          <p>{m.body}</p><time>{m.sender === me && room.peerRead >= m.id && last?.id === m.id && '읽음 '}{clock(m.sentAt)}</time>
        </div>
      </div>)}
    </div>
    {error && <p role="alert">{error}</p>}
    <form onSubmit={e => { e.preventDefault(); void submit() }}>
      <textarea rows={1} aria-label="메시지 입력" placeholder="메시지를 입력하세요" maxlength={1000} value={draft}
        onChange={e => setDraft(e.target.value)} readonly={busy} onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); void submit() }
        }} />
      <button aria-label="전송" disabled={busy || !draft.trim()}><ArrowUp /></button>
    </form>
  </>
})

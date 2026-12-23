import { component, view, Fragment, useEffect, useRef, useState } from '@/vue/render'
import { canChat, showInquiries, startChat } from '@/services/chat'
import { communityRequest, loadMarket } from '@/services/community'
import { ArtworkLikeButton } from '@/components/artwork/ArtworkLikeButton'

import { ChevronRight, Clock3, Eye, Gavel, Heart, Minus, Plus, Share2 } from '@lucide/vue'
import { TextForm } from '@/components/shared/TextForm'
import { PostGallery } from '@/components/artwork/PostGallery'
import { LoadingImage } from '@/components/shared/LoadingImage'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { mockApi } from '@/services/mock-api'
import { categories } from '@/services/catalog'
import { authHref } from '@/utils/auth-navigation'
import { koreanTime, won } from '@/utils/format'
import type { Artwork } from '@/types/artwork'
import type { ScreenProps } from '@/types/screen'

function countdown(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(seconds / 86400)
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map(part => String(part).padStart(2, '0')).join(':')
  return (days ? days + '일 ' : '') + clock
}

type Action = '구매 요청' | '입찰' | '즉시 구매'

export const MarketDetail = component(function MarketDetail({ work, state, update, toggleLike }: ScreenProps & { work: Artwork }) {
  const post = work.id.slice(7)
  const [offers, setOffers] = useState<{ amount: number; createdAt: string; mine: boolean }[]>([])
  useEffect(() => {
    if (!work.marketSeed || work.type !== 'auction') return
    const controller = new AbortController()
    communityRequest<typeof offers>('/chat/listings/' + post + '/bids', 'GET', undefined, controller.signal)
      .then(setOffers).catch(() => {})
    return () => controller.abort()
  }, [post, work.marketSeed, work.type, work.price, state.userId])
  const auction = work.type === 'auction'
  const seller = state.members.find(m => m.id === work.authorId)
  const shared = work.marketSeed && !!state.userId && !canChat(state.userId)
  const own = state.userId === work.authorId
  const likes = state.likes[work.id] ?? []
  const liked = !!state.userId && likes.includes(state.userId)
  const questions = state.comments[work.id] ?? []
  const trades = state.transactions.filter(t => t.workId === work.id)
  const bids = work.marketSeed ? offers.map((o, i) => ({ id: String(i), date: o.createdAt + '+09:00', price: o.amount, authorId: o.mine ? state.userId : '' })) : trades.filter(t => t.type === '입찰')
  const requested = trades.some(t => t.authorId === state.userId && t.type === '구매 요청')
  const minimum = work.price + 1000
  const [amount, setAmount] = useState(String(minimum))
  const [now, setNow] = useState(Date.now)
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [action, setAction] = useState<Action>()
  const viewed = useRef(false)
  const remaining = work.endsAt ? Date.parse(work.endsAt) - now : 0
  const closed = work.closed || (auction && remaining <= 0)
  const price = action === '즉시 구매' ? (work.buyNow ?? work.price) : action === '입찰' ? Number(amount) : work.price
  const validBid = Number.isSafeInteger(Number(amount)) && Number(amount) >= minimum
    && (!work.buyNow || Number(amount) < work.buyNow)

  useEffect(() => {
    if (!viewed.current) {
      viewed.current = true
      update(mockApi.viewWork(work.id))
    }
    if (!auction || closed) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [work.id, auction, closed, update])

  function begin(next: Action) {
    if (!state.userId) { location.hash = authHref('login'); return }
    setAction(next)
  }

  async function confirm() {
    if (!action || !state.userId || own || closed || requested) return
    if (work.endsAt && Date.parse(work.endsAt) <= Date.now()) {
      setAction(undefined)
      setNow(Date.now())
      return
    }
    if (action === '입찰' && !validBid) return
    if (work.marketSeed && action === '구매 요청') {
      if (sending || work.reserved) return
      setSending(true)
      try {
        const room = await communityRequest<number>('/chat/rooms', 'POST', { peer: work.authorId, postId: post })
        await communityRequest('/chat/rooms/' + room, 'POST', { body: '안녕하세요. 이 작품을 구매하고 싶습니다. 거래 가능할까요?' })
        setNote('판매자에게 구매 요청을 보냈습니다.')
        startChat(work.authorId, post)
      } catch {
        setNote('구매 요청을 확인하지 못했습니다. 채팅 내역을 확인해주세요.')
      } finally {
        setSending(false)
        setAction(undefined)
      }
      return
    }
    if (work.marketSeed) {
      setAction(undefined)
      try {
        await communityRequest('/chat/listings/' + post + '/bids?amount=' + price, 'POST', {})
        setAmount(String(price + 1000))
        setNote(action + ' 완료')
        if (action === '즉시 구매') startChat(work.authorId, post)
      } catch { setNote('입찰할 수 없습니다. 로그인과 현재 가격을 확인해주세요.') }
      try { update(await loadMarket(new AbortController().signal)) } catch { setNote('마켓을 새로고침해주세요.') }
      return
    }
    update(mockApi.recordTrade(work, state.userId, price, action === '즉시 구매'))
    setNote(won(price) + ' ' + action + " 내역을 이 브라우저에 저장했습니다.")
    setAmount(String(price + 1000))
    setAction(undefined)
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(location.href)
      setNote(work.marketSeed ? "링크를 복사했습니다." : "이 작품은 이 브라우저에서만 열립니다.")
    } catch { setNote("주소창에서 작품 링크를 복사해 주세요.") }
  }

  return <main id="main" className="wrap community-detail market-detail">
    <a className="community-detail-back" href={'#/works/' + work.type}>← {categories[work.type]} {"작품"}</a>
    <div className="community-detail-layout">
      <section className="community-detail-media" aria-label={"작품 사진"}><PostGallery work={work} /></section>
      <article className="market-info">
        <div className="market-line">
          <span className="market-kind">{auction ? closed ? "경매 종료" : "경매 진행 중" : work.sold ? "판매 완료" : work.reserved ? "예약 중" : "판매 중"}</span>
          <div className="market-stats"><Eye size={15} /> {work.views} <Heart size={14} /> {work.likes + likes.length}</div>
        </div>
        <h1>{work.title}</h1>
        <div className="market-price">{auction && <span>{closed ? "최종가" : "현재가"}</span>}<strong>{won(work.price)}</strong></div>
        {auction && <section className="auction-summary" aria-label={"경매 정보"}>
          <div className="market-line"><span><Clock3 size={17} /> {"남은 시간"}</span><strong>{closed ? "종료" : countdown(remaining)}</strong></div>
          <div className="market-line"><span>{"종료 일시"}</span>{work.endsAt && koreanTime(work.endsAt)}</div>
          <div className="market-line"><span>{"시작가"}</span>{won(work.startingPrice ?? work.price)}</div>
          {work.buyNow && <div className="market-line"><span>{"즉시 구매가"}</span>{won(work.buyNow)}</div>}
          <details><summary>{"입찰 내역 ·"} {bids.length}{"건"}</summary>
            {bids.length ? bids.map(bid => <div className="market-line" key={bid.id}>
              <span>{koreanTime(bid.date)} {bid.authorId === state.userId && "· 나"}</span>{won(bid.price)}
            </div>) : <p>{"아직 입찰이 없습니다."}</p>}
          </details>
        </section>}
        <dl className="market-specs">
          <dt>{"작품 상태"}</dt><dd>{work.condition ?? '새 작품'}</dd>
          {work.dimensions && <><dt>{"작품 크기"}</dt><dd>{work.dimensions}</dd></>}
          <dt>{"거래 방식"}</dt><dd>{work.delivery ?? '택배 · 배송비 포함'}</dd>
          {work.location && <><dt>{"거래 장소"}</dt><dd>{work.location}</dd></>}
        </dl>
        <p className="market-description">{work.description}</p>
        {auction && !closed && !own && !shared && (!work.buyNow || minimum < work.buyNow) && <>
          <label for="bid-price" className="market-line"><strong>{"입찰 금액"}</strong> <small>{"최소"} {won(minimum)}</small></label>
          <div className="bid-stepper">
            <Input id="bid-price" inputmode="numeric" value={amount ? Number(amount).toLocaleString('ko-KR') : ''} onChange={e => setAmount(e.target.value.replace(/\D/g, '').slice(0, 12))} />
            <Button variant="outline" size="icon-lg" aria-label={"천 원 내리기"} disabled={Number(amount) <= minimum} onClick={() => setAmount(String(Math.max(minimum, Number(amount) - 1000)))}><Minus /></Button>
            <Button variant="outline" size="icon-lg" aria-label={"천 원 올리기"} disabled={!!work.buyNow && Number(amount) + 1000 >= work.buyNow} onClick={() => setAmount(String(Math.max(minimum, Number(amount) + 1000)))}><Plus /></Button>
          </div>
          {!validBid && <p role="alert">{"최소 입찰가 이상"}{work.buyNow ? ", 즉시 구매가 미만" : ''}{"으로 입력해 주세요."}</p>}
        </>}
        <div className="market-actions">
          <div className="market-trade-buttons">
            {shared && <Button disabled>개인 계정으로 이용해주세요</Button>}
            {!shared && work.marketSeed && !own && !work.sold && <>
              {!auction && <Button disabled={work.reserved || sending} onClick={() => begin('구매 요청')}>
                {work.reserved ? '예약 중' : '구매하기'}
              </Button>}
              <Button variant="outline" onClick={() => startChat(work.authorId, post)}>채팅하기</Button>
            </>}
            {shared ? null : work.marketSeed && own ? <Button onClick={() => showInquiries(post)}>작품 문의 채팅</Button> : closed ? <Button disabled>{"거래 종료"}</Button> : own ? (
              trades.length ? <Button disabled>{"거래 진행 중"}</Button> : <Button asChild><a href={'#/compose/' + work.id}>{"작품 수정"}</a></Button>
            ) : auction ? <>
              {(!work.buyNow || minimum < work.buyNow) && <Button disabled={!validBid} onClick={() => begin('입찰')}><Gavel /> {"입찰하기"}</Button>}
              {work.buyNow && <Button variant="outline" onClick={() => begin('즉시 구매')}>{"즉시 구매"}</Button>}
            </> : work.marketSeed ? null : <Button disabled={requested} onClick={() => begin('구매 요청')}>{requested ? "구매 요청 완료" : "구매하기"}</Button>}
          </div>
          <ArtworkLikeButton variant="outline" size="icon-lg" label={"관심 작품"} liked={liked} onClick={() => toggleLike(work)} />
          <Button variant="outline" size="icon-lg" aria-label={"링크 복사"} onClick={share}><Share2 /></Button>
        </div>
        <p className="market-note" role="status">{note || (work.marketSeed ? "결제 없이 채팅으로 거래 조건을 협의하세요." : "이 브라우저에만 저장된 작품입니다.")}</p>
        <a className="market-seller" href={'#/profile/' + work.authorId}>
          {seller?.avatarUrl ? <LoadingImage src={seller.avatarUrl} alt="" /> : <span>{seller?.name[0] ?? "작"}</span>}
          <div><strong>{seller?.name ?? "작가"}</strong><p>{seller?.bio || "작가 프로필 보기"}</p></div>
          <ChevronRight size={18} />
        </a>
        {!work.marketSeed && <section className="stack" aria-label={"작품 문의"}>
          <h2 className="font-semibold">{"작품 문의"} {questions.length}</h2>
          {questions.length > 0 && <ul className="entry-list">{questions.map(question =>
            <li key={question.id}>
              <strong>{state.members.find(member => member.id === question.authorId)?.name ?? "회원"}
                {question.authorId === work.authorId && " · 판매자"}</strong>
              <p className="whitespace-pre-wrap">{question.text}</p>
              {question.authorId === state.userId && <Button variant="link" size="sm" onClick={() =>
                update(mockApi.deleteComment(work.id, question.id, question.authorId))}>{"삭제"}</Button>}
            </li>)}</ul>}
          {state.userId ? <TextForm label={own ? "작품에 대한 답변을 남겨 주세요" : "작품이나 거래 조건을 문의해 보세요"}
            submit={own ? "답변 등록" : "문의 등록"} onSubmit={text => {
              if (state.userId) update(mockApi.addEntry('comments', work.id, state.userId, text))
            }} /> : <a className="text-link" href={authHref('login')}>{"로그인하고 문의하기 →"}</a>}
        </section>}
        <Dialog open={!!action} onOpenChange={open => { if (!open) setAction(undefined) }}>
          <DialogContent>
            <DialogTitle>{action && action} {"확인"}</DialogTitle>
            <DialogDescription>‘{work.title}’ · {won(price)}<br />{work.marketSeed && action === '구매 요청' ? "판매자에게 구매 의사를 채팅으로 보냅니다. 결제나 예약은 진행되지 않습니다." : work.marketSeed ? "결제 없이 입찰 내역을 저장합니다." : "이 브라우저에 거래 내역을 남깁니다."}</DialogDescription>
            <DialogFooter><Button variant="outline" onClick={() => setAction(undefined)}>{"취소"}</Button>
              <Button className="market-confirm" disabled={!!closed || sending || (action === '구매 요청' && work.reserved)} onClick={confirm}>{closed ? "경매 종료" : work.marketSeed && action === '구매 요청' ? '구매 요청 보내기' : action}</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </article>
    </div>
  </main>
})

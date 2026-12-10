import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList } from '@/components/ui/navigation-menu'
import type { Artwork } from '@/types/artwork'
import { mockApi } from '@/services/mock-api'
import type { MockChange } from '@/types/mock-state'
import { DetailLayout } from '@/components/shared/DetailLayout'
import { ScreenSkeleton } from '@/pages/ScreenSkeleton'

const Home = lazy(() => import('@/pages/Home').then((module) => ({ default: module.Home })))
const Works = lazy(() => import('@/pages/Works').then((module) => ({ default: module.Works })))
const CommunityPosts = lazy(() => import('@/pages/CommunityPosts').then((module) => ({ default: module.CommunityPosts })))
const PostCompose = lazy(() => import('@/pages/PostCompose').then((module) => ({ default: module.PostCompose })))
const ArtworkDetail = lazy(() => import('@/pages/ArtworkScreens').then((module) => ({ default: module.ArtworkDetail })))
const TradeCompose = lazy(() => import('@/pages/ArtworkScreens').then((module) => ({ default: module.TradeCompose })))
const Auth = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Auth })))
const Exhibition = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Exhibition })))
const Profile = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Profile })))
const Prompt = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Prompt })))
const Studio = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Studio })))
const Studios = lazy(() => import('@/pages/Studios').then((module) => ({ default: module.Studios })))

const logo = `${import.meta.env.BASE_URL}brand/atelier-logo.png`

const info = {
  notice: {
    title: '공지사항',
    items: [
      ['12월 온라인 전시가 열렸습니다', '이달의 전시에서 월간 미술대회 선정작과 토요일의 작업실 공동 전시를 관람할 수 있습니다.'],
      ['12월 미술대회 참여 안내', '홈의 월간 미술대회에서 대회 안내 및 참여를 선택한 뒤 커뮤니티에 등록한 작품으로 참여할 수 있습니다.'],
    ],
  },
  faq: {
    title: '자주 묻는 질문',
    items: [
      ['어떻게 작품을 올리나요?', '로그인한 뒤 작품 등록에서 제목과 설명, 작품 사진을 추가하세요. 작품 유형은 커뮤니티, 판매, 경매 중 선택할 수 있습니다.'],
      ['작업실 채팅은 어디에 있나요?', '작업실에 가입한 뒤 해당 작업실의 채팅 탭에서 메시지를 보낼 수 있습니다.'],
      ['구매 요청과 입찰은 어디에서 보나요?', '마이페이지의 거래 내역에서 확인할 수 있습니다.'],
    ],
  },
  terms: {
    title: '이용약관',
    items: [
      ['작품 등록', '본인이 제작했거나 게시 권한이 있는 작품을 등록하고, 다른 창작자의 권리를 존중해주세요.'],
      ['프로토타입 이용', '작품 등록과 거래 활동은 이 브라우저에서 체험할 수 있으며 결제나 실제 입찰은 발생하지 않습니다.'],
    ],
  },
}

export function App() {
  const [state, setState] = useState(mockApi.load)
  const [route, setRoute] = useState(() => location.hash.slice(1))
  const [saved, setSaved] = useState(true)
  const [page, id = ''] = route.startsWith('/') ? route.slice(1).split('/') : []
  const user = state.members.find((member) => member.id === state.userId)

  useEffect(() => {
    const handleRoute = () => setRoute(location.hash.slice(1))
    window.addEventListener('hashchange', handleRoute)
    return () => window.removeEventListener('hashchange', handleRoute)
  }, [])

  useEffect(() => {
    if (!route || route.startsWith('/')) window.scrollTo(0, 0)
  }, [route])

  useEffect(() => {
    const frame = requestAnimationFrame(() => setSaved(mockApi.save(state)))
    return () => cancelAnimationFrame(frame)
  }, [state])

  const update = useCallback((change: MockChange) => setState(change), [])

  function toggleLike(work: Artwork) {
    const userId = state.userId
    if (!userId) {
      location.hash = '/login'
      return
    }
    update(mockApi.toggleLike(work.id, userId))
  }

  const props = { state, update, toggleLike }
  const work = state.works.find((item) => item.id === id)
  let screen

  switch (page) {
    case undefined: screen = <Home state={state} anchor={route} toggleLike={toggleLike} />; break
    case 'works': screen = id === 'community'
      ? <CommunityPosts state={state} toggleLike={toggleLike} />
      : <Works state={state} filter={id === 'sale' || id === 'auction' ? id : 'all'} toggleLike={toggleLike} />; break
    case 'artwork': screen = work ? <ArtworkDetail key={id} work={work} {...props} /> : <DetailLayout title="작품을 찾을 수 없습니다" />; break
    case 'compose': {
      if (id && !work) screen = <DetailLayout title="작품을 찾을 수 없습니다" />
      else if (work && work.type !== 'community') screen = <TradeCompose key={id} work={work} {...props} />
      else screen = <PostCompose key={id} work={work} state={state} update={update} />
      break
    }
    case 'exhibition': screen = <Exhibition id={id} {...props} />; break
    case 'studio': screen = <Studio key={id} id={id} {...props} />; break
    case 'prompt': screen = <Prompt key={id} id={id} {...props} />; break
    case 'prompts': screen = <Prompt key="contest" id="contest" {...props} />; break
    case 'studios': screen = <Studios state={state} />; break
    case 'login':
    case 'signup': screen = <Auth key={page} signup={page === 'signup'} {...props} />; break
    case 'profile': screen = <Profile id={id} {...props} />; break
    case 'me': screen = user ? <Profile id={user.id} tab={id} {...props} /> : <DetailLayout title="마이페이지"><Button asChild><a href="#/login">로그인</a></Button></DetailLayout>; break
    case 'notice':
    case 'faq':
    case 'terms': screen = <DetailLayout title={info[page].title}>
      <Accordion type="multiple">
        {info[page].items.map(([title, description]) => (
          <AccordionItem key={title} value={title}>
            <AccordionTrigger>{title}</AccordionTrigger>
            <AccordionContent>{description}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </DetailLayout>; break
    default: screen = <DetailLayout title="페이지를 찾을 수 없습니다" />
  }

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <a className="wordmark" href="#"><img src={logo} alt="Atelier 홈" /></a>
          <NavigationMenu viewport={false} aria-label="주 메뉴" className="site-navigation">
            <NavigationMenuList>
              <NavigationMenuItem><NavigationMenuLink href="#/works/community" aria-current={page === 'works' && id === 'community' ? 'page' : undefined}>커뮤니티</NavigationMenuLink></NavigationMenuItem>
              <NavigationMenuItem><NavigationMenuLink href="#/studios" aria-current={page === 'studios' ? 'page' : undefined}>작업실</NavigationMenuLink></NavigationMenuItem>
              <NavigationMenuItem><NavigationMenuLink href="#/works/sale" aria-current={page === 'works' && (id === 'sale' || id === 'auction') ? 'page' : undefined}>아트마켓</NavigationMenuLink></NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
          <div className="header-actions">
            <Button asChild variant="ghost"><a href={user ? '#/me' : '#/login'}>{user ? '마이페이지' : '로그인'}</a></Button>
            <Button asChild><a href="#/compose"><span aria-hidden="true">＋</span> 작품 등록</a></Button>
          </div>
        </div>
      </header>
      {!saved && <Alert role="status"><AlertDescription>브라우저 저장 공간을 사용할 수 없어 새로고침하면 변경사항이 사라질 수 있습니다.</AlertDescription></Alert>}
      <Suspense fallback={<ScreenSkeleton page={page} />}>{screen}</Suspense>
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div><a href="#" className="wordmark"><img src={logo} alt="Atelier 홈" /></a><p>커뮤니티 · 전시관 · 작업실 · 아트마켓</p></div>
          <nav aria-label="서비스 안내">
            <Button asChild variant="link" className="px-0"><a href="#/notice">공지사항</a></Button>
            <Button asChild variant="link" className="px-0"><a href="#/faq">FAQ</a></Button>
            <Button asChild variant="link" className="px-0"><a href="#/terms">이용약관</a></Button>
          </nav>
        </div>
      </footer>
    </>
  )
}

import { component, view, Fragment, lazy, Suspense, useCallback, useEffect, useState } from '@/vue/render'
import { Messenger } from '@/components/Messenger'
import { canChat } from '@/services/chat'
import { PreferencesMenu } from '@/components/shared/PreferencesMenu'
import { usePreferences } from '@/services/preferences'

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { PaintLayers } from '@/components/ui/PaintLayers'
import PagePaint from '@/components/shared/PagePaint.vue'
import { usePaint } from '@/components/ui/usePaint'
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList } from '@/components/ui/navigation-menu'
import type { Artwork } from '@/types/artwork'
import { apiBase } from '@/services/api-base'
import { communityRequest, loadCommunity, loadGalleries, loadMarket } from '@/services/community'
import { mockApi } from '@/services/mock-api'
import { authApi, AuthApiError } from '@/services/auth'
import type { MockChange } from '@/types/mock-state'
import type { Member } from '@/types/artwork'
import { DetailLayout } from '@/components/shared/DetailLayout'
import { ScreenSkeleton } from '@/pages/ScreenSkeleton'
import { FaqScreen, NoticeDetail, NoticeList } from '@/pages/SupportScreens'
import { authHref } from '@/utils/auth-navigation'

const Home = lazy(() => import('@/pages/Home').then((module) => ({ default: module.Home })))
const Works = lazy(() => import('@/pages/Works').then((module) => ({ default: module.Works })))
const CommunityPosts = lazy(() => import('@/pages/CommunityPosts').then((module) => ({ default: module.CommunityPosts })))
const PostCompose = lazy(() => import('@/pages/PostCompose').then((module) => ({ default: module.PostCompose })))
const ArtworkDetail = lazy(() => import('@/pages/ArtworkScreens').then((module) => ({ default: module.ArtworkDetail })))
const MarketDetail = lazy(() => import('@/pages/MarketDetail').then(module => ({ default: module.MarketDetail })))
const LoginScreen = lazy(() => import('@/pages/AuthScreens').then((module) => ({ default: module.LoginScreen })))
const SignupScreen = lazy(() => import('@/pages/AuthScreens').then((module) => ({ default: module.SignupScreen })))
const Exhibition = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Exhibition })))
const Profile = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Profile })))
const Prompt = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Prompt })))
const Studio = lazy(() => import('@/pages/CommunityScreens').then((module) => ({ default: module.Studio })))
const Studios = lazy(() => import('@/pages/Studios').then((module) => ({ default: module.Studios })))

const logo = `${import.meta.env.BASE_URL}brand/atelier-logo.png`

const info = {
  terms: {
    title: '이용약관',
    items: [
      ['작품 등록', '본인이 제작했거나 게시 권한이 있는 작품을 등록하고, 다른 창작자의 권리를 존중해주세요.'],
    ],
  },
}

const PaintedNavItem = component(function PaintedNavItem({ href, label, active }: { href: string; label: string; active: boolean }) {
  const { layers, addPaint } = usePaint(href)
  return <NavigationMenuItem>
    <NavigationMenuLink href={href} className="relative isolate hover:bg-transparent"
      aria-current={active ? 'page' : undefined} onClick={addPaint}>
      <PaintLayers layers={layers} />
      {label}
    </NavigationMenuLink>
  </NavigationMenuItem>
})

export const App = component(function App() {
  const { paint, dark } = usePreferences()
  const [state, setState] = useState(mockApi.load)
  const [route, setRoute] = useState(() => location.hash.slice(1))
  const [saved, setSaved] = useState(true)
  const [authError, setAuthError] = useState('')
  const [logoutPending, setLogoutPending] = useState(false)
  const [sessionChecking, setSessionChecking] = useState(authApi.configured)
  const [path, query = ''] = route.split('?')
  const [page, id = '', subpage = ''] = path.startsWith('/') ? path.slice(1).split('/') : []
  const user = state.members.find((member) => member.id === state.userId)
  const work = state.works.find((item) => item.id === id)
  const composeType = new URLSearchParams(query).get('type')
  const kind = work?.type ?? (composeType === 'sale' || composeType === 'auction' ? composeType : 'community')
  const marketPage = page === 'works' ? id === 'sale' || id === 'auction'
    : (page === 'artwork' || page === 'compose') && kind !== 'community'
  const authPage = page === 'login' || page === 'signup'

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

  useEffect(() => {
    if (!authApi.configured) return
    let active = true
    authApi.me().then((member) => {
      if (!active) return
      setState((current) => ({
        ...current,
        userId: member.id,
        members: [...current.members.filter((item) => item.id !== member.id), member],
      }))
    }).catch((error: unknown) => {
      // 서버 세션이 만료됐으면 브라우저에 남은 로그인 상태도 지운다.
      if (active && error instanceof AuthApiError && error.status === 401) setState(mockApi.changeSession(null))
    }).finally(() => { if (active) setSessionChecking(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!sessionChecking && !logoutPending && !user && (page === 'me' || (page === 'compose' && (!id || work)))) {
      location.hash = authHref('login', route)
    }
  }, [id, logoutPending, page, route, sessionChecking, user, work])

  useEffect(() => {
    if (!logoutPending || user) return
    if (page) location.hash = '/'
    else setLogoutPending(false)
  }, [logoutPending, page, user])

  useEffect(() => {
    if (!apiBase || sessionChecking) return
    const controller = new AbortController()
    loadMarket(controller.signal).then(change => {
      if (!controller.signal.aborted) setState(change)
    }).catch(() => {
      if (!controller.signal.aborted) setAuthError('판매·경매 작품을 불러오지 못했습니다.')
    })
    loadGalleries(controller.signal).then(change => {
      if (!controller.signal.aborted) setState(change)
    }).catch(() => {
      if (!controller.signal.aborted) setAuthError("갤러리 작품을 불러오지 못했습니다.")
    })
    loadCommunity(controller.signal).then(change => {
      if (!controller.signal.aborted) setState(change)
    }).catch(() => {
      if (!controller.signal.aborted) setAuthError("커뮤니티 서버에 연결하지 못해 저장된 예시를 표시합니다.")
    })
    return () => controller.abort()
  }, [sessionChecking, state.userId])

  const update = useCallback((change: MockChange) => setState(change), [])
  const onAuthenticated = useCallback((member: Member) => {
    setState((current) => ({
      ...current,
      userId: member.id,
      members: [...current.members.filter((item) => item.id !== member.id), member],
    }))
  }, [])
  const logout = useCallback(async () => {
    if (authApi.configured) {
      try { await authApi.logout() }
      catch (error) {
        // 401은 서버 세션이 이미 끝난 것이므로 그대로 로그아웃한다.
        if (!(error instanceof AuthApiError && error.status === 401)) { setAuthError("로그아웃을 완료하지 못했습니다. 다시 시도해 주세요."); return }
      }
    }
    setAuthError('')
    setState(mockApi.changeSession(null))
    setLogoutPending(true)
  }, [])

  function toggleLike(work: Artwork) {
    const userId = state.userId
    if (!userId) {
      location.hash = authHref('login')
      return
    }
    if (work.remote) {
      const liked = state.likes[work.id]?.includes(userId)
      void communityRequest('/posts/' + work.id + '/like', liked ? 'DELETE' : 'PUT')
        .then(() => update(current => ({ ...current, likes: { ...current.likes, [work.id]: liked ? [] : [userId] } })))
        .catch(() => setAuthError("좋아요 변경을 저장하지 못했습니다."))
      return
    }
    update(mockApi.toggleLike(work.id, userId))
  }

  const props = { state, update, toggleLike }
  let screen

  switch (page) {
    case undefined:
    case '': screen = <Home state={state} anchor={route} toggleLike={toggleLike} />; break
    case 'works': screen = id === 'community'
      ? <CommunityPosts key={subpage} popularOnly={subpage === 'popular'} state={state} toggleLike={toggleLike} />
      : <Works key={id} state={state} filter={id === 'sale' || id === 'auction' ? id : 'all'} toggleLike={toggleLike} />; break
    case 'artwork': {
      const Detail = marketPage ? MarketDetail : ArtworkDetail
      screen = work ? <Detail key={id} work={work} {...props} /> : <DetailLayout title={"작품을 찾을 수 없습니다"} />
      break
    }
    case 'compose': {
      if (id && !work) screen = <DetailLayout title={"작품을 찾을 수 없습니다"} />
      else if (!user) screen = null
      else screen = <PostCompose key={route} kind={kind} work={work} state={state} update={update} />
      break
    }
    case 'exhibition': screen = <Exhibition id={id} {...props} />; break
    case 'studio': screen = <Studio key={id} id={id} {...props} />; break
    case 'prompt': screen = <Prompt key={id} id={id} {...props} />; break
    case 'prompts': screen = <Prompt key="contest" id="contest" {...props} />; break
    case 'studios': screen = <Studios state={state} />; break
    case 'login': screen = <LoginScreen query={query} userId={state.userId} onAuthenticated={onAuthenticated} />; break
    case 'signup': screen = <SignupScreen query={query} />; break
    case 'profile': screen = <Profile key={route} id={id} onLogout={logout} {...props} />; break
    case 'me': screen = user ? <Profile key={route} id={user.id} tab={id} onLogout={logout} {...props} /> : null; break
    case 'notice': {
      const pageNumber = Number(subpage)
      screen = id && id !== 'page'
        ? <NoticeDetail id={id} />
        : <NoticeList page={Number.isSafeInteger(pageNumber) && pageNumber > 1 ? pageNumber - 1 : 0} query={query} />
      break
    }
    case 'faq': screen = <FaqScreen />; break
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
    default: screen = <DetailLayout title={"페이지를 찾을 수 없습니다"} />
  }

  return (
    <>
      <div className={authPage ? undefined : 'site-content'}>
        {authPage && <div className="auth-settings"><PreferencesMenu /></div>}
        {!authPage && <header className="site-header">
          <div className="wrap header-inner">
            <a className="wordmark" href="#"><img src={logo} alt={"Atelier 홈"} /></a>
            <NavigationMenu viewport={false} aria-label={"주 메뉴"} className="site-navigation">
              <NavigationMenuList>
                {[
                  { href: '#/works/community', label: "커뮤니티", active: page === 'works' && id === 'community' },
                  { href: '#/studios', label: "작업실", active: page === 'studios' },
                  { href: '#/works/sale', label: "아트마켓", active: marketPage },
                  { href: '#/notice', label: "공지사항", active: page === 'notice' },
                  { href: '#/faq', label: 'FAQ', active: page === 'faq' },
                ].map(item => <PaintedNavItem key={item.href} {...item} />)}
              </NavigationMenuList>
            </NavigationMenu>
            <div className="header-actions">
              {user ? <>
                <Button asChild variant="ghost"><a href="#/me">{"마이페이지"}</a></Button>
                <Button variant="ghost" onClick={logout}>{"로그아웃"}</Button>
              </> : <Button asChild paintKey="header-login"><a href={authHref('login')}>{"로그인"}</a></Button>}
              <PreferencesMenu />
            </div>
          </div>
        </header>}
        {authError && <Alert variant="destructive" role="alert"><AlertDescription>{authError}</AlertDescription></Alert>}
        {!saved && <Alert role="status"><AlertDescription>{"브라우저 저장 공간을 사용할 수 없어 새로고침하면 변경사항이 사라질 수 있습니다."}</AlertDescription></Alert>}
        <Suspense fallback={<ScreenSkeleton page={page} />}>
          {screen}
        </Suspense>
      </div>
      {user && canChat(user.id) && !authPage && <Messenger key={user.id} me={user.id} state={state} update={update} />}
      {paint && <PagePaint dark={dark} />}
      {!authPage && <footer className="site-footer">
        <div className="wrap footer-inner">
          <div><a href="#" className="wordmark"><img src={logo} alt={"Atelier 홈"} /></a><p>{"커뮤니티 · 전시관 · 작업실 · 아트마켓"}</p></div>
          <nav aria-label={"서비스 안내"}>
            <Button asChild variant="link" className="px-0"><a href="#/notice">{"공지사항"}</a></Button>
            <Button asChild variant="link" className="px-0"><a href="#/faq">FAQ</a></Button>
            <Button asChild variant="link" className="px-0"><a href="#/terms">{"이용약관"}</a></Button>
          </nav>
        </div>
      </footer>}
    </>
  )
})

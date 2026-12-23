import { component, view } from '@/vue/render'
import { studios } from '@/services/catalog'
import type { MockState } from '@/types/mock-state'

export const CommunitySidebar = component(function CommunitySidebar({ state, popularOnly }: { state: MockState; popularOnly?: boolean }) {
  const userId = state.userId
  const joinedStudios = userId ? (state.studios ?? studios).filter((studio) => (state.joined[studio.id] ?? []).includes(userId)) : []

  return (
    <aside className="community-posts-sidebar" aria-label="커뮤니티 탐색">
      <div role="group" aria-label="커뮤니티">
        <h2>커뮤니티</h2>
        <a href="#/works/community" aria-current={popularOnly === false ? 'page' : undefined}>전체 게시글</a>
        <a href="#/works/community/popular" aria-current={popularOnly === true ? 'page' : undefined}>인기 게시글</a>
      </div>
      <nav aria-label="창작 활동">
        <h2>창작 활동</h2>
        <a href="#/prompt/monthly">공통 그림 주제</a>
        <a href="#/prompts">미술대회</a>
      </nav>
      <nav aria-label="작업실">
        <h2>작업실</h2>
        {joinedStudios.length ? joinedStudios.map((studio) => <a key={studio.id} href={`#/studio/${studio.id}`}>{studio.name}</a>) : <p className="community-posts-studio-empty">가입한 작업실이 없습니다.</p>}
      </nav>
    </aside>
  )
})

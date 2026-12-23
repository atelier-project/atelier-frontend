import { component, view, Fragment, useEffect, useRef, useState } from '@/vue/render'
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronDown, Eye, MessageCircle } from '@lucide/vue'

import { koreanTime } from '@/utils/format'
import type { Artwork } from '@/types/artwork'
import { COMMENT_BATCH_SIZE, communityRequest, loadDetail, loadMoreReplies } from '@/services/community'
import { mockApi } from '@/services/mock-api'
import type { ScreenProps } from '@/types/screen'
import { ArtworkLikeButton } from '@/components/artwork/ArtworkLikeButton'
import { PostGallery } from '@/components/artwork/PostGallery'
import { authHref } from '@/utils/auth-navigation'

const COMMENT_PAGE_SIZE = 5

export const ArtworkDetail = component(function ArtworkDetail({ work, state, update, toggleLike }: ScreenProps & { work: Artwork }) {
  const [note, setNote] = useState('')
  const [commentText, setCommentText] = useState('')
  const [commentLimit, setCommentLimit] = useState(COMMENT_PAGE_SIZE)
  const scrollBox = useRef<HTMLDivElement>(null)
  const pendingPage = useRef<AbortController | null>(null)
  const nextPage = useRef(1)
  const [initialLoading, setInitialLoading] = useState(Boolean(work.remote))
  const [loadingMore, setLoadingMore] = useState(false)
  const [pageError, setPageError] = useState(false)
  const [exhausted, setExhausted] = useState(false)
  const counted = useRef(false)
  const [editing, setEditing] = useState<{ id: string; text: string }>()
  const [saving, setSaving] = useState(false)
  const [pendingLikes, setPendingLikes] = useState<ReadonlySet<string>>(new Set())
  const likeRequests = useRef(new Set<string>())
  const userId = state.userId
  const author = state.members.find((member) => member.id === work.authorId)
  const comments = state.comments[work.id] ?? []
  const total = work.remote ? work.comments ?? comments.length : comments.length
  const visibleComments = work.remote ? comments.slice(0, commentLimit) : comments.slice(-commentLimit).reverse()
  const hasMore = visibleComments.length < comments.length || (!exhausted && comments.length < total)

  const [below, setBelow] = useState(0)
  const [scrolling, setScrolling] = useState(false)
  const remaining = below + (hasMore ? Math.max(0, total - visibleComments.length) : 0)

  useEffect(() => {
    const box = scrollBox.current
    if (!box) return
    let timer: number
    function measure() {
      if (!box) return
      const bottom = box.getBoundingClientRect().bottom
      const rows = box.querySelectorAll('li')
      let count = 0
      for (let i = rows.length - 1; i >= 0 && rows[i].getBoundingClientRect().bottom > bottom + 1; i--) count++
      setBelow(count)
      setScrolling(false)
    }
    function onScroll() {
      setScrolling(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(measure, 180)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    const list = box.querySelector('ul')
    if (list) observer.observe(list)
    box.addEventListener('scroll', onScroll)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      box.removeEventListener('scroll', onScroll)
    }
  }, [initialLoading, visibleComments.length])

  function advanceComments() {
    const box = scrollBox.current
    if (!box) return
    box.focus({ preventScroll: true })
    const step = Math.max(1, box.clientHeight - 48)
    if (box.scrollHeight - box.scrollTop - box.clientHeight <= step) void showMore()
    requestAnimationFrame(() => box.scrollBy({
      top: step, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    }))
  }

  async function showMore() {
    if (!hasMore || pendingPage.current || initialLoading || saving) return
    const controller = new AbortController()
    pendingPage.current = controller
    setLoadingMore(true)
    setPageError(false)
    try {
      if (work.remote && commentLimit >= comments.length) {
        const result = await loadMoreReplies(work.id, nextPage.current, controller.signal)
        if (controller.signal.aborted) return
        update(result.change)
        nextPage.current++
        setExhausted(result.last)
      }
      setCommentLimit(limit => limit + COMMENT_PAGE_SIZE)
    } catch {
      if (!controller.signal.aborted) setPageError(true)
    } finally {
      if (!controller.signal.aborted) {
        pendingPage.current = null
        setLoadingMore(false)
      }
    }
  }
  const liked = userId !== null && (state.likes[work.id] ?? []).includes(userId)

  useEffect(() => {
    if (work.remote) {
      const controller = new AbortController()
      nextPage.current = 1
      loadDetail(work.id, controller.signal).then(change => {
        if (!controller.signal.aborted) update(change)
      }).catch(() => { if (!controller.signal.aborted) setNote("게시글을 새로 불러오지 못했습니다.") })
        .finally(() => { if (!controller.signal.aborted) setInitialLoading(false) })
      return () => {
        controller.abort()
        pendingPage.current?.abort()
        pendingPage.current = null
      }
    }
    if (counted.current) return
    counted.current = true
    update(mockApi.viewCommunityPost(work.id))
  }, [update, work.id, work.remote, userId])

  async function deletePost() {
    if (saving || userId !== work.authorId || !window.confirm('게시글을 삭제하시겠어요?')) return
    setSaving(true)
    try {
      if (work.remote) await communityRequest('/posts/' + work.id, 'DELETE')
      pendingPage.current?.abort()
      update(current => {
        const comments = { ...current.comments }
        const likes = { ...current.likes }
        delete comments[work.id]
        delete likes[work.id]
        return { ...current, comments, likes, works: current.works.filter(item => item.id !== work.id) }
      })
      location.hash = '/works/community'
    } catch {
      setNote('게시글을 삭제하지 못했습니다. 다시 시도해 주세요.')
      setSaving(false)
    }
  }

  async function saveComment(text?: string, commentId?: string) {
    if (!userId || saving) return
    if (commentId && !comments.some(c => c.id === commentId && c.authorId === userId)) return
    if (text === undefined && !window.confirm('댓글을 삭제하시겠어요?')) return
    setSaving(true)
    setNote('')
    try {
      if (commentId && text !== undefined) {
        if (work.remote) await communityRequest('/posts/' + work.id + '/comments/' + commentId, 'PUT', { content: text })
        update(current => ({
          ...current, comments: { ...current.comments, [work.id]: (current.comments[work.id] ?? []).map(
            c => c.id === commentId ? { ...c, text } : c
          ) },
        }))
        setEditing(undefined)
        return
      }
      if (!work.remote) {
        update(commentId ? mockApi.deleteComment(work.id, commentId, userId)
          : mockApi.addEntry('comments', work.id, userId, text!))
      } else {
        const path = '/posts/' + work.id + '/comments'
        if (commentId) await communityRequest(path + '/' + commentId, 'DELETE')
        else await communityRequest(path, 'POST', { content: text })
        pendingPage.current?.abort()
        pendingPage.current = null
        setLoadingMore(false)
        setPageError(false)
        setExhausted(false)
        const limit = commentId ? commentLimit : COMMENT_PAGE_SIZE
        update(await loadDetail(work.id, undefined, limit))
        nextPage.current = Math.ceil(limit / COMMENT_BATCH_SIZE)
      }
      if (!commentId) {
        setCommentText('')
        setCommentLimit(COMMENT_PAGE_SIZE)
        scrollBox.current?.scrollTo(0, 0)
      }
    } catch {
      setNote('댓글 변경을 확인할 수 없습니다. 새로고침해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleCommentLike(commentId: string, next: boolean) {
    if (!userId) {
      location.hash = authHref('login')
      return
    }
    if (likeRequests.current.has(commentId)) return
    likeRequests.current.add(commentId)
    setPendingLikes(new Set(likeRequests.current))
    try {
      if (work.remote) {
        await communityRequest(`/posts/${work.id}/comments/${commentId}/like`, next ? 'PUT' : 'DELETE')
      }
      update(current => {
        if (current.userId !== userId) return current
        return {
          ...current,
          comments: {
            ...current.comments,
            [work.id]: (current.comments[work.id] ?? []).map(comment => {
              if (comment.id !== commentId) return comment
              if (!work.remote) {
                const voters = new Set(comment.likedBy)
                if (next) voters.add(userId)
                else voters.delete(userId)
                return { ...comment, likedBy: [...voters] }
              }
              const delta = Number(next) - Number(Boolean(comment.liked))
              return { ...comment, liked: next, likes: Math.max(0, (comment.likes ?? 0) + delta) }
            }),
          },
        }
      })
      setNote('')
    } catch {
      setNote('댓글 좋아요를 변경하지 못했어요. 다시 시도해 주세요.')
    } finally {
      likeRequests.current.delete(commentId)
      setPendingLikes(new Set(likeRequests.current))
    }
  }

  return <main id="main" className="wrap community-detail">
    <a className="community-detail-back" href="#/works/community">{"← 커뮤니티로 돌아가기"}</a>
    <div className={`community-detail-layout${work.images.length ? '' : ' community-detail-text-only'}`}>
      {work.images.length > 0 && <section className="community-detail-media" aria-label={"게시글 사진"}>
        <PostGallery work={work} />
      </section>}
      <article className="community-detail-panel">
        <header className="community-detail-author">
          <a className="community-detail-avatar" href={`#/profile/${work.authorId}`} aria-label={`${author?.name ?? '작성자'} 프로필`}>
            {author?.avatarUrl ? <img src={author.avatarUrl} alt="" /> : author?.name.slice(0, 1) ?? '?'}
          </a>
          <div>
            <a href={`#/profile/${work.authorId}`}>{author?.name ?? "알 수 없는 작성자"}</a>
            <p>{work.createdAt && <time datetime={work.createdAt}>{koreanTime(work.createdAt)}</time>}{work.updatedAt && <span>{work.createdAt ? ' · ' : ''}{"수정됨"}</span>}</p>
          </div>
          {userId === work.authorId && <div className="post-owner-actions">
            <Button asChild variant="ghost" size="sm"><a href={`#/compose/${work.id}`}>{"수정"}</a></Button>
            <Button variant="ghost" size="sm" disabled={saving || initialLoading} onClick={deletePost}>삭제</Button>
          </div>}
        </header>
        <div className="community-detail-body">
          <p className="community-detail-kicker">{work.genre ?? "커뮤니티"}</p>
          {note && <p role="alert">{note}</p>}
          <h1>{work.title}</h1>
          {work.description && <p className="post-detail-content">{work.description}</p>}
        </div>
        <div className="community-detail-engagement" aria-label={"게시글 반응"}>
          <ArtworkLikeButton className="community-detail-like" liked={liked} label={`좋아요 ${work.likes + (state.likes[work.id]?.length ?? 0)}`} onClick={() => toggleLike(work)}>
            {"좋아요"}{work.likes + (state.likes[work.id]?.length ?? 0)}
          </ArtworkLikeButton>
          <button type="button" onClick={() => document.getElementById('post-comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><MessageCircle size={18} aria-hidden="true" /> {"댓글"} {total}</button>
          <span><Eye size={18} aria-hidden="true" /> {"조회"} {work.views}</span>
        </div>
        <section id="post-comments" className="community-detail-comments" aria-labelledby="post-comments-title">
          <h2 id="post-comments-title">{"댓글"} <span>{total}</span></h2>
          {userId ? <form className="community-detail-comment-form" onSubmit={(event) => {
            event.preventDefault()
            const text = commentText.trim()
            if (!text || text.length > 1000 || saving) return
            void saveComment(text)
          }}>
            <Label for="post-comment-input" className="sr-only">{"댓글 내용"}</Label>
            <Textarea id="post-comment-input" value={commentText} onChange={(event) => setCommentText(event.target.value)}
              onKeyDown={event => {
                if (event.key !== 'Enter' || event.shiftKey || event.isComposing
                  || event.keyCode === 229) return
                event.preventDefault()
                if (!event.repeat) event.currentTarget.form?.requestSubmit()
              }} maxlength={1000} rows={3} placeholder={"작품과 이야기에 대한 생각을 남겨 보세요"} />
            <div><span>{commentText.length} / 1,000</span><Button type="submit" size="sm" disabled={saving || !commentText.trim()}>{"댓글 등록"}</Button></div>
          </form> : <a className="community-detail-login" href={authHref('login')}>{"로그인하고 댓글 남기기 →"}</a>}
          <div className="comment-window">
            <div className="comment-scroll" ref={scrollBox} role="region" aria-label="댓글 목록"
              tabindex={0} aria-busy={initialLoading || loadingMore}
              onWheel={({ currentTarget: box, deltaY }) => {
                if (!pageError && deltaY > 0 && box.scrollHeight <= box.clientHeight) void showMore()
              }}
              onScroll={({ currentTarget: box }) => {
                if (!pageError && box.scrollTop > 0 && box.scrollHeight - box.clientHeight - box.scrollTop <= 12) void showMore()
              }}>
              {!initialLoading && (comments.length ? <ul className="community-detail-comment-list">{visibleComments.map((comment) => {
                const member = state.members.find((item) => item.id === comment.authorId)
                const commentLiked = Boolean(userId && (work.remote ? comment.liked : comment.likedBy?.includes(userId)))
                const count = (comment.likes ?? 0) + (work.remote ? 0 : comment.likedBy?.length ?? 0)
                return <li key={comment.id}>
                  <a className="community-detail-avatar community-detail-comment-avatar" href={`#/profile/${comment.authorId}`} aria-label={`${member?.name ?? '작성자'} 프로필`}>
                    {member?.avatarUrl ? <img src={member.avatarUrl} alt="" /> : member?.name.slice(0, 1) ?? '?'}
                  </a>
                  <div><a className="community-detail-comment-author" href={`#/profile/${comment.authorId}`}>{member?.name ?? "알 수 없는 작성자"}</a>
                    {comment.authorId === userId && editing?.id === comment.id ?
                      <form onSubmit={event => {
                        event.preventDefault()
                        if (editing.text.trim()) void saveComment(editing.text.trim(), comment.id)
                      }}>
                        <Textarea autofocus aria-label="댓글 수정" maxlength={1000} value={editing.text} disabled={saving}
                          onChange={event => setEditing({ id: comment.id, text: event.target.value })} />
                        <Button type="button" variant="ghost" size="xs" disabled={saving} onClick={() => setEditing(undefined)}>취소</Button>
                        <Button type="submit" size="xs" disabled={saving || !editing.text.trim()}>저장</Button>
                      </form> : <>
                        <p>{comment.text}</p>
                        {comment.authorId === userId && <div className="comment-owner-actions">
                          <Button variant="ghost" size="xs" disabled={saving || !!editing}
                            onClick={() => setEditing({ id: comment.id, text: comment.text })}>수정</Button>
                          <Button variant="ghost" size="xs" disabled={saving}
                            onClick={() => void saveComment(undefined, comment.id)}>삭제</Button>
                        </div>}
                      </>}

                  </div>
                  <ArtworkLikeButton className="comment-like" size="icon-lg" liked={commentLiked}
                    label={`댓글 좋아요 ${count}개`} disabled={pendingLikes.has(comment.id)}
                    onClick={() => void toggleCommentLike(comment.id, !commentLiked)}>
                    <span aria-hidden="true">{count}</span>
                  </ArtworkLikeButton>
                </li>
              })}</ul> : <p className="community-detail-empty">{"첫 댓글로 이야기를 시작해 보세요."}</p>)}
              {(initialLoading || loadingMore) && Array.from({ length: initialLoading ? 5 : 2 }, (_, index) => (
                <div key={index} className="comment-placeholder">
                  <Skeleton className="size-9 rounded-full" />
                  <div className="flex-1"><Skeleton className="h-3 w-20 rounded" /><Skeleton className="mt-3 h-4 w-3/4 rounded" /></div>
                </div>
              ))}
              {pageError && <Button variant="ghost" onClick={() => void showMore()}>댓글 다시 불러오기</Button>}
            </div>
            {!initialLoading && !loadingMore && !pageError && remaining > 0 && (
              <div className="comment-fade" data-scrolling={scrolling} data-first={commentLimit === COMMENT_PAGE_SIZE}>
                <button type="button" onClick={advanceComments}>
                  <ChevronDown size={16} aria-hidden="true" /> 댓글 {remaining}개 더
                </button>
              </div>
            )}
          </div>
        </section>
      </article>
    </div>
  </main>
})

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Eye, MessageCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { koreanTime } from '@/utils/format'
import type { Artwork } from '@/types/artwork'
import { communityRequest, loadDetail } from '@/services/community'
import { mockApi } from '@/services/mock-api'
import type { ScreenProps } from '@/types/screen'
import { ArtworkLikeButton } from '@/components/artwork/ArtworkLikeButton'
import { PostGallery } from '@/components/artwork/PostGallery'
import { authHref } from '@/utils/auth-navigation'

export function ArtworkDetail({ work, state, update, toggleLike }: ScreenProps & { work: Artwork }) {
  const [note, setNote] = useState('')
  const [commentText, setCommentText] = useState('')
  const counted = useRef(false)
  const submittingComment = useRef(false)
  const [pendingLikes, setPendingLikes] = useState<ReadonlySet<string>>(new Set())
  const likeRequests = useRef(new Set<string>())
  const userId = state.userId
  const author = state.members.find((member) => member.id === work.authorId)
  const comments = state.comments[work.id] ?? []
  const liked = userId !== null && (state.likes[work.id] ?? []).includes(userId)

  useEffect(() => {
    if (work.remote) {
      const controller = new AbortController()
      loadDetail(work.id, controller.signal).then(change => {
        if (!controller.signal.aborted) update(change)
      }).catch(() => { if (!controller.signal.aborted) setNote("게시글을 새로 불러오지 못했습니다.") })
      return () => controller.abort()
    }
    if (counted.current) return
    counted.current = true
    update(mockApi.viewCommunityPost(work.id))
  }, [update, work.id, work.remote, userId])

  async function saveComment(text?: string, commentId?: string) {
    if (!userId) return
    if (!work.remote) {
      update(commentId ? mockApi.deleteComment(work.id, commentId, userId)
        : mockApi.addEntry('comments', work.id, userId, text!))
    } else {
      try {
        const path = '/posts/' + work.id + '/comments'
        if (commentId) await communityRequest(path + '/' + commentId, 'DELETE')
        else await communityRequest(path, 'POST', { content: text })
        update(await loadDetail(work.id))
        setNote('')
      } catch { setNote("댓글 변경을 확인할 수 없습니다. 새로고침해 주세요."); return }
    }
    if (!commentId) setCommentText('')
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
            <p>{work.createdAt && <time dateTime={work.createdAt}>{koreanTime(work.createdAt)}</time>}{work.updatedAt && <span>{work.createdAt ? ' · ' : ''}{"수정됨"}</span>}</p>
          </div>
          {userId === work.authorId && <Button asChild variant="ghost" size="sm"><a href={`#/compose/${work.id}`}>{"수정"}</a></Button>}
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
          <button type="button" onClick={() => document.getElementById('post-comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><MessageCircle size={18} aria-hidden="true" /> {"댓글"} {comments.length}</button>
          <span><Eye size={18} aria-hidden="true" /> {"조회"} {work.views}</span>
        </div>
        <section id="post-comments" className="community-detail-comments" aria-labelledby="post-comments-title">
          <h2 id="post-comments-title">{"댓글"} <span>{comments.length}</span></h2>
          {comments.length ? <ul className="community-detail-comment-list">{comments.map((comment) => {
            const member = state.members.find((item) => item.id === comment.authorId)
            const commentLiked = Boolean(userId && (work.remote ? comment.liked : comment.likedBy?.includes(userId)))
            const count = (comment.likes ?? 0) + (work.remote ? 0 : comment.likedBy?.length ?? 0)
            return <li key={comment.id}>
              <a className="community-detail-avatar community-detail-comment-avatar" href={`#/profile/${comment.authorId}`} aria-label={`${member?.name ?? '작성자'} 프로필`}>
                {member?.avatarUrl ? <img src={member.avatarUrl} alt="" /> : member?.name.slice(0, 1) ?? '?'}
              </a>
              <div><a className="community-detail-comment-author" href={`#/profile/${comment.authorId}`}>{member?.name ?? "알 수 없는 작성자"}</a><p>{comment.text}</p>
                {comment.authorId === userId && <Button className="comment-delete" variant="ghost" size="xs" onClick={() => void saveComment(undefined, comment.id)}>삭제</Button>}
              </div>
              <ArtworkLikeButton className="comment-like" size="icon-lg" liked={commentLiked}
                label={`댓글 좋아요 ${count}개`} disabled={pendingLikes.has(comment.id)}
                onClick={() => void toggleCommentLike(comment.id, !commentLiked)}>
                <span aria-hidden="true">{count}</span>
              </ArtworkLikeButton>
            </li>
          })}</ul> : <p className="community-detail-empty">{"첫 댓글로 이야기를 시작해 보세요."}</p>}
          {userId ? <form className="community-detail-comment-form" onSubmit={(event) => {
            event.preventDefault()
            const text = commentText.trim()
            if (!text || text.length > 1000 || submittingComment.current) return
            submittingComment.current = true
            void saveComment(text).finally(() => { submittingComment.current = false })
          }}>
            <Label htmlFor="post-comment-input" className="sr-only">{"댓글 내용"}</Label>
            <Textarea id="post-comment-input" value={commentText} onChange={(event) => setCommentText(event.target.value)}
              onKeyDown={event => {
                if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing
                  || event.nativeEvent.keyCode === 229) return
                event.preventDefault()
                if (!event.repeat) event.currentTarget.form?.requestSubmit()
              }} maxLength={1000} rows={3} placeholder={"작품과 이야기에 대한 생각을 남겨 보세요"} />
            <div><span>{commentText.length} / 1,000</span><Button type="submit" size="sm" disabled={!commentText.trim()}>{"댓글 등록"}</Button></div>
          </form> : <a className="community-detail-login" href={authHref('login')}>{"로그인하고 댓글 남기기 →"}</a>}
        </section>
      </article>
    </div>
  </main>
}

import { component, view, useRef, useState } from '@/vue/render'

import type { CSSProperties } from 'vue'
import type { PointerEvent, WheelEvent } from '@/vue/jsx-types'
import { Button } from '@/components/ui/button'
import { LoadingImage } from '@/components/shared/LoadingImage'
import type { MockState } from '@/types/mock-state'

const wrap = (index: number, count: number) => (index % count + count) % count

export const RankedExhibition = component(function RankedExhibition({ state }: { state: MockState }) {
  const ranked = state.works.filter((work) => work.images.length > 0)
    .map((work) => ({ work, likes: work.likes + (state.likes[work.id]?.length ?? 0) }))
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 10)
  const [selected, setSelected] = useState(0)
  const [dragOffset, setDragOffset] = useState(0)
  const drag = useRef<{ id: number; start: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const wheel = useRef({ total: 0, last: 0, locked: false })
  if (!ranked.length) return null

  const current = wrap(selected, ranked.length)
  const { work: featured, likes } = ranked[current]
  const artist = state.members.find((member) => member.id === featured.authorId)
  const move = (step: number) => setSelected((index) => wrap(index + step, ranked.length))

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || ranked.length < 2) return
    suppressClick.current = false
    drag.current = { id: event.pointerId, start: event.clientX, moved: false }
  }

  function trackDrag(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current
    if (!active || active.id !== event.pointerId) return
    const distance = event.clientX - active.start
    if (!active.moved && Math.abs(distance) > 6) {
      active.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    if (active.moved) setDragOffset(Math.max(-150, Math.min(150, distance)))
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const active = drag.current
    if (!active || active.id !== event.pointerId) return
    const distance = event.clientX - active.start
    suppressClick.current = active.moved
    drag.current = null
    setDragOffset(0)
    if (active.moved && !cancelled && Math.abs(distance) >= 32) move(distance < 0 ? 1 : -1)
  }

  function scroll(event: WheelEvent<HTMLDivElement>) {
    const delta = event.shiftKey && Math.abs(event.deltaX) < Math.abs(event.deltaY) ? event.deltaY : event.deltaX
    if (!delta || (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY))) return
    const now = performance.now()
    const gesture = wheel.current
    if (now - gesture.last > 140) {
      gesture.total = 0
      gesture.locked = false
    }
    gesture.last = now
    if (gesture.locked) return
    gesture.total += event.deltaMode === 0 ? delta : delta * 20
    if (Math.abs(gesture.total) >= 24) {
      move(gesture.total > 0 ? 1 : -1)
      gesture.locked = true
    }
  }

  return (
    <div className="ranked-exhibition" role="group" aria-label="이달의 우수작">
      <div
        className="ranked-wall"
        data-dragging={dragOffset !== 0}
        style={{ '--drag-offset': `${dragOffset}px` } as CSSProperties}
        onPointerDown={startDrag}
        onPointerMove={trackDrag}
        onPointerUp={endDragEvent => endDrag(endDragEvent)}
        onPointerCancel={event => endDrag(event, true)}
        onLostpointercapture={event => endDrag(event, true)}
        onPointerLeave={event => { if (!drag.current?.moved) endDrag(event, true) }}
        onWheel={scroll}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          move(event.key === 'ArrowRight' ? 1 : -1)
        }}
        onClickCapture={event => {
          if (event.detail && suppressClick.current) {
            event.preventDefault()
            event.stopPropagation()
          }
          suppressClick.current = false
        }}
      >
        {ranked.map(({ work }, index) => {
          const half = Math.floor(ranked.length / 2)
          const offset = wrap(index - current + half, ranked.length) - half
          return (
            <a
              key={work.id}
              className="ranked-slide"
              data-distance={Math.abs(offset)}
              aria-hidden={Math.abs(offset) > 2}
              tabindex={offset === 0 ? 0 : -1}
              aria-label={`${index + 1}위 ${work.title}`}
              style={{ '--offset': offset } as CSSProperties}
              href={`#/artwork/${work.id}`}
              draggable={false}
              onClick={event => {
                if (!offset) return
                event.preventDefault()
                move(offset)
              }}
            >
              <div className="ranked-frame">
                {index === 0 && <span className="ranked-crown" aria-hidden="true" />}
                <div className="ranked-mat"><LoadingImage src={work.images[0]} alt="" draggable={false} loading={Math.abs(offset) > 2 ? 'lazy' : 'eager'} /></div>
              </div>
            </a>
          )
        })}
      </div>
      <div className="ranked-caption">
        <Button type="button" variant="outline" size="icon-lg" aria-label="이전 작품" onClick={() => move(-1)} disabled={ranked.length < 2}>←</Button>
        <div aria-live="polite" aria-atomic="true">
          <p className="muted">{current + 1}위 / {ranked.length}점 · 좋아요 {likes}</p>
          <h3 className="type-exhibition"><a href={`#/artwork/${featured.id}`}>{featured.title}</a></h3>
          <p className="muted">{artist?.name}</p>
        </div>
        <Button type="button" variant="outline" size="icon-lg" aria-label="다음 작품" onClick={() => move(1)} disabled={ranked.length < 2}>→</Button>
      </div>
    </div>
  )
})

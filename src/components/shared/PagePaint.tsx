import { useEffect, useState } from 'react'
import { PaintLayers } from '@/components/ui/PaintLayers'
import type { PaintLayer } from '@/components/ui/usePaint'

type Mark = PaintLayer & { x: number; y: number; size: number; fading?: boolean }

export function PagePaint({ dark }: { dark: boolean }) {
  const [marks, setMarks] = useState<Mark[]>([])

  useEffect(() => {
    let id = 0
    function paint(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof HTMLElement) || event.defaultPrevented || !event.detail || event.button !== 0) return
      if (target.closest('a,button,input,textarea,select,label,summary,[contenteditable],[tabindex],[role="button"],[role="dialog"],[role="menu"],[data-radix-popper-content-wrapper],img,video,canvas,.loading-image,.artistic-hero')) return
      if (window.getSelection()?.toString() || getComputedStyle(target).cursor === 'pointer') return
      for (const node of target.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue
        const range = document.createRange()
        range.selectNodeContents(node)
        if (Array.from(range.getClientRects()).some(rect =>
          event.clientX >= rect.left && event.clientX <= rect.right &&
          event.clientY >= rect.top && event.clientY <= rect.bottom)) return
      }
      const hue = Math.random() * 360
      const saturation = 50 + Math.random() * 45
      const lightness = 48 + Math.random() * 32
      const mark = {
        id: id++, x: event.pageX, y: event.pageY,
        size: 150 + Math.random() * 100,
        color: `hsl(${hue} ${saturation}% ${lightness}%)`,
      }
      setMarks(previous => [...previous.slice(-99), mark])
    }
    function undoPaint(event: KeyboardEvent) {
      if (event.key !== 'Delete' || event.defaultPrevented || event.repeat || event.isComposing) return
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      const target = event.target
      if (target instanceof Element && target.closest('input,textarea,select,[contenteditable],[role="textbox"],[role="dialog"],[role="menu"]')) return
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      setMarks(previous => {
        const last = previous.findLast(mark => !mark.fading)
        if (!last) return previous
        if (reducedMotion) return previous.filter(mark => mark !== last)
        return previous.map(mark => mark === last ? { ...mark, fading: true } : mark)
      })
    }

    document.addEventListener('click', paint)
    document.addEventListener('keydown', undoPaint)
    return () => {
      document.removeEventListener('click', paint)
      document.removeEventListener('keydown', undoPaint)
    }
  }, [])

  return <div className="page-paint" aria-hidden="true">
    {marks.map(mark => <span key={mark.id} data-fading={mark.fading}
      style={{ left: mark.x, top: mark.y, width: mark.size }}
      onAnimationEnd={event => {
        if (event.animationName === 'paint-fade-out') {
          setMarks(previous => previous.filter(item => item.id !== mark.id))
        }
      }}>
      {dark ? <span className="night-star" /> : <PaintLayers layers={[mark]} />}
    </span>)}
  </div>
}

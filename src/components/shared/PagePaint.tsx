import { useEffect, useState } from 'react'
import { PaintLayers } from '@/components/ui/PaintLayers'
import type { PaintLayer } from '@/components/ui/usePaint'

type Mark = PaintLayer & { x: number; y: number; size: number }

export function PagePaint() {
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
    document.addEventListener('click', paint)
    return () => document.removeEventListener('click', paint)
  }, [])

  return <div className="page-paint" aria-hidden="true">
    {marks.map(mark => <span key={mark.id} style={{ left: mark.x, top: mark.y, width: mark.size }}>
      <PaintLayers layers={[mark]} />
    </span>)}
  </div>
}

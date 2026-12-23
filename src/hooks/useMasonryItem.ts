import { useLayoutEffect, useRef } from '@/vue/render'

export function useMasonryItem() {
  const item = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const container = item.current
    const body = content.current
    if (!container || !body || typeof ResizeObserver === 'undefined') return

    function fit() {
      if (container && body) container.style.gridRowEnd = `span ${Math.max(1, Math.ceil(body.getBoundingClientRect().height))}`
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(body)
    return () => observer.disconnect()
  }, [])

  return { item, content }
}

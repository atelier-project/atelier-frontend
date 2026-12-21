import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

type Page<T> = { content: T[]; totalElements: number; hasNext: boolean }
type Result<T> = { key: string; rows: T[]; pages: number; total?: number; more: boolean; error?: string; retryReload?: boolean }

// Home returns a page envelope. Comments use a fixed-size array and the post's comment count.
export function usePagedList<T extends { id: string }>(path: string, size: number, total?: number) {
  const [result, setResult] = useState<Result<T>>()
  const [busy, setBusy] = useState(false)
  const last = useRef<Result<T> | undefined>(undefined)
  const request = useRef<AbortController | undefined>(undefined)

  const fetchPage = useCallback(async (reload: boolean) => {
    if (!path || (!reload && request.current)) return
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const prior = last.current?.key === path ? last.current : undefined
    const first = reload ? 0 : prior?.pages ?? 0
    const end = reload ? Math.max(1, prior?.pages ?? 0) : first + 1
    const rows = new Map((reload ? [] : prior?.rows ?? []).map(item => [item.id, item]))
    setBusy(true)
    try {
      for (let page = first; page < end; page++) {
        const data = await api<T[] | Page<T>>(path + '&page=' + page, 'GET', undefined, controller.signal)
        if (controller.signal.aborted) return
        const items = Array.isArray(data) ? data : data.content
        for (const item of items) rows.set(item.id, item)
        const more = Array.isArray(data) ? items.length === size : data.hasNext
        if (!more || page + 1 === end) {
          last.current = { key: path, rows: [...rows.values()], pages: page + 1, more,
            total: Array.isArray(data) ? undefined : data.totalElements }
          setResult(last.current)
          break
        }
      }
    } catch (cause) {
      if (!controller.signal.aborted) {
        setResult({ ...(prior ?? { key: path, rows: [], pages: 0, more: true }),
          retryReload: reload, error: cause instanceof Error ? cause.message : '목록을 불러오지 못했어요.' })
      }
    } finally {
      if (request.current === controller) {
        request.current = undefined
        setBusy(false)
      }
    }
  }, [path, size])

  useEffect(() => {
    const reload = () => { void fetchPage(true) }
    const start = window.setTimeout(reload, 0)
    window.addEventListener('atelier-refresh', reload)
    return () => {
      window.clearTimeout(start)
      window.removeEventListener('atelier-refresh', reload)
      request.current?.abort()
      request.current = undefined
    }
  }, [fetchPage])

  const loadMore = useCallback(() => { void fetchPage(false) }, [fetchPage])
  const retry = useCallback(() => { void fetchPage(result?.retryReload ?? true) }, [fetchPage, result?.retryReload])
  const current = result?.key === path ? result : undefined
  return {
    rows: current?.rows ?? [], total: current?.total ?? total ?? 0, loadMore, retry,
    loading: !!path && (busy || !current), error: current?.error,
    hasMore: !!current?.more && (total === undefined || current.rows.length < total),
  }
}

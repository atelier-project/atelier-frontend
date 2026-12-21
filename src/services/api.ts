export const apiBase = (import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? 'http://' + location.hostname + ':8080' : location.origin)).trim().replace(/\/+$/, '')
export const demo = import.meta.env.DEV && !import.meta.env.VITE_AUTH_API_BASE_URL && import.meta.env.VITE_DEMO !== 'false'

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(status === 401 ? '로그인이 필요합니다.' : status === 403 ? '접근 권한이 없어요.'
      : status === 404 ? '요청한 데이터를 찾지 못했어요.' : status === 409 ? '이미 제출했거나 접수가 끝났어요.'
      : status === 400 || status === 413 || status === 415 ? '입력한 내용과 파일 형식을 확인해 주세요.'
      : '서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.')
  }
}

export async function api<T>(path: string, method = 'GET', data?: unknown, signal?: AbortSignal): Promise<T> {
  const file = data instanceof FormData
  const response = await fetch(apiBase + path, {
    method, signal, credentials: 'include',
    headers: data && !file ? { 'Content-Type': 'application/json' } : undefined,
    body: file ? data : data === undefined ? undefined : JSON.stringify(data),
  }).catch((error) => { throw signal?.aborted ? error : new ApiError(0) })
  if (!response.ok) throw new ApiError(response.status)
  return response.status === 204 ? undefined as T : response.json()
}

export const refresh = () => window.dispatchEvent(new Event('atelier-refresh'))

export async function mutate(path: string, method: string, body?: unknown) {
  try {
    await api(path, method, body)
    refresh()
    return true
  } catch (error) {
    window.alert(error instanceof Error ? error.message : '요청을 처리하지 못했어요.')
    return false
  }
}

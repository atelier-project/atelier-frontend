import { api, demo } from './api'
import type { Member } from '@/types/artwork'

export type VerificationChannel = 'phone' | 'email'

export type RegisterRequest = {
  phone: string
  phoneCode: string
  email: string
  emailCode: string
  password: string
  nickname: string
  name: string
  birthDate: string
  agreedToTerms: true
}

export class AuthApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
    this.name = 'AuthApiError'
  }
}

const baseUrl = import.meta.env.VITE_AUTH_API_BASE_URL?.trim().replace(/\/$/, '')
// The paths and response shape are the frontend integration boundary until the backend contract is agreed.
const paths = {
  login: '/login',
  logout: '/logout',
  me: '/me',
  register: '/register',
  nicknameAvailability: (nickname: string) => `/nicknames/${encodeURIComponent(nickname)}/availability`,
  verification: (channel: VerificationChannel) => `/verifications/${channel}`,
  verify: (channel: VerificationChannel) => `/verifications/${channel}/verify`,
  resetRequest: '/password-resets',
  resetConfirm: '/password-resets/confirm',
}

async function request<T>(path: string, body?: object, method = 'POST'): Promise<T> {
  if (!baseUrl) throw new AuthApiError('인증 서버가 아직 연결되지 않았습니다. API 계약이 정해지면 연결할 수 있습니다.')

  let response: Response
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new AuthApiError('인증 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.')
  }

  const payload = await response.json().catch(() => null) as { message?: string } | null
  if (!response.ok) {
    const fallback = response.status === 423 ? '로그인 시도가 잠겼습니다. 10분 후 다시 시도해 주세요.'
      : response.status === 429 ? '요청 횟수가 많습니다. 잠시 후 다시 시도해 주세요.'
      : response.status === 401 ? '입력한 정보를 확인해 주세요.'
        : '요청을 처리하지 못했습니다. 다시 시도해 주세요.'
    throw new AuthApiError(payload?.message || fallback, response.status)
  }
  return payload as T
}

export const authApi = {
  configured: Boolean(baseUrl) || demo,
  startDemo: () => api<Member>('/demo/session', 'POST'),
  async login(identifier: string, password: string) {
    const result = await request<{ member: Member }>(paths.login, { identifier, password })
    if (!result?.member?.id || !result.member.name) throw new AuthApiError('로그인 응답에 회원 정보가 없습니다.')
    return result.member
  },
  async me() {
    if (demo) return api<Member>('/demo/session')
    const result = await request<{ member: Member }>(paths.me, undefined, 'GET')
    if (!result?.member?.id || !result.member.name) throw new AuthApiError('회원 응답에 회원 정보가 없습니다.')
    return result.member
  },
  logout: () => {
    if (demo) return api<void>('/demo/session', 'DELETE')
    return request<void>(paths.logout)
  },
  register: (data: RegisterRequest) => request<void>(paths.register, data),
  async nicknameAvailable(nickname: string) {
    const result = await request<{ available: boolean }>(paths.nicknameAvailability(nickname), undefined, 'GET')
    if (typeof result?.available !== 'boolean') throw new AuthApiError('닉네임 확인 응답을 읽지 못했습니다.')
    return result.available
  },
  sendVerification: (channel: VerificationChannel, value: string) => request<void>(paths.verification(channel), { value }),
  verify: (channel: VerificationChannel, value: string, code: string) => request<void>(paths.verify(channel), { value, code }),
  requestPasswordReset: (email: string) => request<void>(paths.resetRequest, { email }),
  confirmPasswordReset: (token: string, password: string) => request<void>(paths.resetConfirm, { token, password }),
}

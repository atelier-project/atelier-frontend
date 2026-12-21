import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { demo } from '@/services/api'
import { ArrowRight, Heart, MessageCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authApi, type VerificationChannel } from '@/services/auth'
import type { Member } from '@/types/artwork'
import { authHref, authReturnTo } from '@/utils/auth-navigation'
import { ageCutoff, normalizePhone, oldEnough, validCode, validEmail, validNickname, validPassword, validPhone } from '@/utils/auth-validation'

const logo = `${import.meta.env.BASE_URL}brand/atelier-logo.png`
const photo = (number: number) => `${import.meta.env.BASE_URL}mock/mock-${number}.webp`

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : '요청을 처리하지 못했습니다. 다시 시도해 주세요.'
}

function AuthShell({ children }: { children: ReactNode }) {
  return <main id="main" className="auth-layout">
    <section className="auth-story" aria-label="Atelier 소개">
      <a className="auth-story-logo" href="#"><img src={logo} alt="Atelier 홈" /></a>
      <div className="auth-story-copy">
        <p className="auth-eyebrow">작품이 머무는 공간</p>
        <h2>오늘의 작품을<br /><em>함께 나누는 곳.</em></h2>
        <p>그림을 올리고, 마음에 남은 작품에 좋아요와 감상을 전해 보세요.</p>
      </div>
      <div className="auth-artworks" aria-hidden="true">
        <div className="auth-artwork auth-artwork-back"><img src={photo(47)} alt="" /></div>
        <div className="auth-artwork auth-artwork-main"><img src={photo(63)} alt="" /></div>
        <div className="auth-artwork auth-artwork-front"><img src={photo(62)} alt="" /></div>
        <span className="auth-artwork-mark auth-artwork-heart"><Heart size={24} fill="currentColor" /></span>
        <span className="auth-artwork-mark auth-artwork-comment"><MessageCircle size={22} /></span>
      </div>
      <p className="auth-story-note">작품 사진은 서비스 화면용 예시입니다.</p>
    </section>
    <section className="auth-panel">
      <div className="auth-panel-inner">{children}</div>
      <p className="auth-panel-footer">© Atelier · <a href="#/terms">이용약관</a></p>
    </section>
  </main>
}

function FormError({ message }: { message: string }) {
  return message && <Alert variant="destructive" role="alert"><AlertDescription>{message}</AlertDescription></Alert>
}

export function LoginScreen({ query, userId, onAuthenticated }: {
  query: string
  userId: string | null
  onAuthenticated: (member: Member) => void
}) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [redirect, setRedirect] = useState(false)
  const returnTo = authReturnTo(query)
  const registered = new URLSearchParams(query).has('registered')

  useEffect(() => {
    if (redirect && userId) location.hash = returnTo
  }, [redirect, returnTo, userId])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const identifier = String(data.get('identifier') ?? '').trim()
    const password = String(data.get('password') ?? '')
    if (!identifier || !password) { setError('아이디와 비밀번호를 입력해 주세요.'); return }
    setPending(true)
    setError('')
    try {
      onAuthenticated(await authApi.login(identifier, password))
      setRedirect(true)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return <AuthShell>
    <div className="auth-form-heading">
      <p className="auth-eyebrow">ATELIER</p>
      <h1>다시 만나 반가워요.</h1>
      <p>작품을 감상하고 나만의 이야기를 이어가세요.</p>
    </div>
    {registered && <Alert role="status"><AlertDescription>가입이 완료되었습니다. 로그인해 주세요.</AlertDescription></Alert>}
    <form className="auth-form" onSubmit={(event) => { void submit(event) }}>
      <Label>휴대폰 번호, 이메일 또는 닉네임<Input name="identifier" autoComplete="username" required placeholder="휴대폰 번호, 이메일 또는 닉네임" /></Label>
      <Label>비밀번호<Input name="password" type="password" autoComplete="current-password" required placeholder="비밀번호" /></Label>
      <FormError message={error} />
      <Button size="lg" disabled={pending}>{pending ? '로그인 중…' : '로그인'} <ArrowRight size={17} aria-hidden="true" /></Button>
    </form>
    {demo && <Button variant="outline" disabled={pending} onClick={async () => {
      setPending(true)
      try { onAuthenticated(await authApi.startDemo()); setRedirect(true) }
      catch (error) { setError(errorMessage(error)) }
      finally { setPending(false) }
    }}>체험 계정으로 시작하기</Button>}
    <a className="auth-subtle-link" href={authHref('reset-password', returnTo)}>비밀번호를 잊으셨나요?</a>
    <div className="auth-divider"><span>처음 오셨나요?</span></div>
    <Button asChild variant="outline" size="lg" className="auth-secondary-button"><a href={authHref('signup', returnTo)}>회원가입</a></Button>
  </AuthShell>
}

type Contact = { value: string; code: string; verified: boolean }
const emptyContact: Contact = { value: '', code: '', verified: false }

function VerificationField({ channel, contact, onChange }: {
  channel: VerificationChannel
  contact: Contact
  onChange: (contact: Contact) => void
}) {
  const [sentAt, setSentAt] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const label = channel === 'phone' ? '휴대폰 번호' : '이메일 주소'
  const cooldown = Math.max(0, Math.ceil((sentAt + 60_000 - now) / 1000))
  const expires = sentAt ? Math.max(0, Math.ceil((sentAt + 180_000 - now) / 1000)) : 0

  useEffect(() => {
    if (!sentAt || (cooldown === 0 && expires === 0)) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [cooldown, expires, sentAt])

  async function send() {
    const value = channel === 'phone' ? normalizePhone(contact.value) : contact.value.trim().toLowerCase()
    if (!(channel === 'phone' ? validPhone(value) : validEmail(value))) {
      setError(`${label} 형식을 확인해 주세요.`)
      return
    }
    setPending(true)
    setError('')
    try {
      await authApi.sendVerification(channel, value)
      onChange({ value, code: '', verified: false })
      setSentAt(Date.now())
      setNow(Date.now())
    } catch (error) { setError(errorMessage(error)) }
    finally { setPending(false) }
  }

  async function verify() {
    if (!validCode(contact.code)) { setError('6자리 인증번호를 입력해 주세요.'); return }
    if (!expires) { setError('인증번호가 만료되었습니다. 다시 발송해 주세요.'); return }
    setPending(true)
    setError('')
    try {
      await authApi.verify(channel, contact.value, contact.code)
      onChange({ ...contact, verified: true })
    } catch (error) { setError(errorMessage(error)) }
    finally { setPending(false) }
  }

  return <div className="auth-verification">
    <Label>{label}<Input type={channel === 'phone' ? 'tel' : 'email'} inputMode={channel === 'phone' ? 'tel' : 'email'} autoComplete={channel === 'phone' ? 'tel' : 'email'} disabled={pending} value={contact.value} onChange={(event) => { onChange({ value: event.target.value, code: '', verified: false }); setSentAt(0); setError('') }} required placeholder={channel === 'phone' ? '숫자만 입력해 주세요' : 'name@example.com'} /></Label>
    <Button type="button" variant="outline" disabled={pending || contact.verified || cooldown > 0} onClick={() => { void send() }}>{cooldown ? `${cooldown}초 후 재발송` : sentAt ? '다시 보내기' : '인증번호 받기'}</Button>
    <div className="auth-code-row">
      <Label>인증번호<Input type="text" inputMode="numeric" maxLength={6} disabled={pending} value={contact.code} onChange={(event) => onChange({ ...contact, code: event.target.value.replace(/\D/g, '').slice(0, 6), verified: false })} placeholder="6자리 숫자" /></Label>
      <Button type="button" variant="outline" disabled={pending || contact.verified || !validCode(contact.code)} onClick={() => { void verify() }}>{contact.verified ? '인증 완료' : '인증 확인'}</Button>
    </div>
    <p className="auth-field-help" role="status">{contact.verified ? `${label} 인증이 완료되었습니다.` : sentAt ? `인증번호 유효 시간 ${Math.floor(expires / 60)}:${String(expires % 60).padStart(2, '0')} · 재발송은 1분 간격, 하루 최대 5회` : '인증번호는 3분 동안 유효합니다.'}</p>
    <FormError message={error} />
  </div>
}

export function SignupScreen({ query }: { query: string }) {
  const returnTo = authReturnTo(query)
  const [phone, setPhone] = useState<Contact>(emptyContact)
  const [email, setEmail] = useState<Contact>(emptyContact)
  const [nickname, setNickname] = useState('')
  const [nicknameAvailable, setNicknameAvailable] = useState(false)
  const [nicknameChecking, setNicknameChecking] = useState(false)
  const [nicknameError, setNicknameError] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const password = String(data.get('password') ?? '')
    const confirmation = String(data.get('passwordConfirmation') ?? '')
    const name = String(data.get('name') ?? '').trim()
    const birthDate = String(data.get('birthDate') ?? '')
    if (!phone.verified || !email.verified) { setError('휴대폰 번호와 이메일을 모두 인증해 주세요.'); return }
    if (!validPassword(password)) { setError('비밀번호는 영문과 숫자를 포함한 8~64자로 입력해 주세요.'); return }
    if (password !== confirmation) { setError('비밀번호 확인이 일치하지 않습니다.'); return }
    if (!validNickname(nickname)) { setError('닉네임은 영문 소문자·숫자·_·.을 사용해 3~26자로 입력해 주세요.'); return }
    if (!nicknameAvailable) { setError('닉네임 중복 확인을 완료해 주세요.'); return }
    if (!name) { setError('이름을 입력해 주세요.'); return }
    if (!oldEnough(birthDate)) { setError('만 14세 이상만 가입할 수 있습니다.'); return }
    if (data.get('agreedToTerms') !== 'on') { setError('필수 약관에 동의해 주세요.'); return }
    setPending(true)
    setError('')
    try {
      await authApi.register({ phone: normalizePhone(phone.value), phoneCode: phone.code, email: email.value.trim().toLowerCase(), emailCode: email.code, password, nickname, name, birthDate, agreedToTerms: true })
      location.hash = `${authHref('login', returnTo)}&registered=1`
    } catch (error) { setError(errorMessage(error)) }
    finally { setPending(false) }
  }

  return <AuthShell>
    <div className="auth-form-heading">
      <p className="auth-eyebrow">ATELIER</p>
      <h1>작품의 자리를 만드세요.</h1>
      <p>가입 후 작품을 올리고, 좋아요와 댓글로 감상을 나눌 수 있습니다.</p>
    </div>
    <form className="auth-form" onSubmit={(event) => { void submit(event) }}>
      <VerificationField channel="phone" contact={phone} onChange={setPhone} />
      <VerificationField channel="email" contact={email} onChange={setEmail} />
      <Label>비밀번호<Input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={64} required placeholder="영문·숫자 포함 8~64자" /></Label>
      <Label>비밀번호 확인<Input name="passwordConfirmation" type="password" autoComplete="new-password" required placeholder="비밀번호 다시 입력" /></Label>
      <div className="auth-nickname-field">
        <div className="auth-nickname">
          <Label>닉네임<Input name="nickname" autoComplete="nickname" minLength={3} maxLength={26} required disabled={nicknameChecking} aria-invalid={Boolean(nicknameError)} aria-describedby={nicknameError ? 'nickname-error' : undefined} value={nickname} onChange={(event) => { setNickname(event.target.value); setNicknameAvailable(false); setNicknameError('') }} placeholder="영문 소문자·숫자·_·. 3~26자" /></Label>
          <Button type="button" variant="outline" disabled={nicknameChecking || nicknameAvailable} onClick={() => { void (async () => {
            if (!validNickname(nickname)) { setNicknameError('영문 소문자·숫자·_·.을 사용해 3~26자로 입력해 주세요.'); return }
            setNicknameChecking(true)
            setNicknameError('')
            try {
              const available = await authApi.nicknameAvailable(nickname)
              setNicknameAvailable(available)
              if (!available) setNicknameError('이미 사용 중인 닉네임입니다.')
            } catch (error) { setNicknameError(errorMessage(error)) }
            finally { setNicknameChecking(false) }
          })() }}>{nicknameAvailable ? '사용 가능' : nicknameChecking ? '확인 중…' : '중복 확인'}</Button>
        </div>
        {nicknameError && <p id="nickname-error" className="auth-inline-error" role="alert">{nicknameError}</p>}
      </div>
      <Label>이름<Input name="name" autoComplete="name" required placeholder="실명 입력" /></Label>
      <Label>생년월일<Input name="birthDate" type="date" max={ageCutoff()} required /></Label>
      <Label className="auth-consent"><input name="agreedToTerms" type="checkbox" required /><span><a href="#/terms" target="_blank" rel="noreferrer">이용약관</a>을 확인했으며 필수 약관에 동의합니다.</span></Label>
      <FormError message={error} />
      <Button size="lg" disabled={pending}>{pending ? '가입 처리 중…' : '회원가입'}</Button>
    </form>
    <p className="auth-switch">이미 계정이 있나요? <a href={authHref('login', returnTo)}>로그인</a></p>
  </AuthShell>
}

export function ResetPasswordScreen({ query }: { query: string }) {
  const params = new URLSearchParams(query)
  const token = params.get('token')
  const returnTo = authReturnTo(query)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim().toLowerCase()
    const password = String(data.get('password') ?? '')
    if (!token && !validEmail(email)) { setError('등록한 이메일 주소를 입력해 주세요.'); return }
    if (token && !validPassword(password)) { setError('비밀번호는 영문과 숫자를 포함한 8~64자로 입력해 주세요.'); return }
    if (token && password !== data.get('passwordConfirmation')) { setError('비밀번호 확인이 일치하지 않습니다.'); return }
    setPending(true)
    setError('')
    try {
      if (token) await authApi.confirmPasswordReset(token, password)
      else await authApi.requestPasswordReset(email)
      setSuccess(true)
    } catch (error) { setError(errorMessage(error)) }
    finally { setPending(false) }
  }

  return <AuthShell>
    <div className="auth-form-heading">
      <p className="auth-eyebrow">계정 찾기</p>
      <h1>{token ? '새 비밀번호 설정' : '비밀번호 재설정'}</h1>
      <p>{token ? '새 비밀번호를 입력해 주세요.' : '가입한 이메일로 30분 동안 유효한 1회용 재설정 링크를 보내드립니다.'}</p>
    </div>
    {success ? <div className="auth-success" role="status"><p>{token ? '비밀번호가 변경되었습니다. 다시 로그인해 주세요.' : '재설정 링크를 보냈습니다. 이메일을 확인해 주세요.'}</p><Button asChild variant="outline"><a href={authHref('login', returnTo)}>로그인으로 돌아가기</a></Button></div> :
      <form className="auth-form" onSubmit={(event) => { void submit(event) }}>
        {token ? <>
          <Label>새 비밀번호<Input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={64} placeholder="영문·숫자 포함 8~64자" /></Label>
          <Label>새 비밀번호 확인<Input name="passwordConfirmation" type="password" autoComplete="new-password" required /></Label>
        </> : <Label>등록한 이메일<Input name="email" type="email" autoComplete="email" required placeholder="name@example.com" /></Label>}
        <FormError message={error} />
        <Button size="lg" disabled={pending}>{pending ? '처리 중…' : token ? '비밀번호 변경' : '재설정 링크 보내기'}</Button>
      </form>}
    {!success && <a className="auth-subtle-link" href={authHref('login', returnTo)}>로그인으로 돌아가기</a>}
  </AuthShell>
}

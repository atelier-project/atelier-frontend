export function normalizePhone(value: string) {
  return value.replace(/[^\d]/g, '')
}

export function validPhone(value: string) {
  return /^\d{10,11}$/.test(normalizePhone(value))
}

export function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function validPassword(value: string) {
  return value.length >= 8 && value.length <= 64 && /[A-Za-z]/.test(value) && /\d/.test(value) && /^[A-Za-z\d]+$/.test(value)
}

export function validNickname(value: string) {
  return /^[a-z0-9_.]{3,26}$/.test(value)
}

export function validCode(value: string) {
  return /^\d{6}$/.test(value)
}

export function ageCutoff() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${Number(value('year')) - 14}-${value('month')}-${value('day')}`
}

export function oldEnough(birthDate: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && birthDate >= '1900-01-01' && birthDate <= ageCutoff()
}

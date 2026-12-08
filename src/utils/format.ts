export const won = (price: number) => new Intl.NumberFormat('ko-KR').format(price) + '원'

export const koreanTime = (date: string) => new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul',
}).format(new Date(date))

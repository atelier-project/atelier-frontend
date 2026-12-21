import type { ArtworkType } from '@/types/artwork'

export const art = (name: string) => `${import.meta.env.BASE_URL}art/${name}.jpg`

export const backgrounds = [
  ['cliff', '푸르빌의 절벽 산책', '클로드 모네'],
  ['bedroom', '아를의 침실', '빈센트 반 고흐'],
  ['bridge', '일본식 다리', '클로드 모네'],
  ['sunday', '그랑드 자트 섬의 일요일 오후', '조르주 쇠라'],
  ['lilies', '수련', '클로드 모네'],
  ['wheat', '밀짚 더미, 여름의 끝', '클로드 모네'],
  ['parasol', '양산을 든 여인', '클로드 모네'],
  ['dali', '기억의 지속', '살바도르 달리'],
] as const

export const categories = { all: '전체', community: '커뮤니티', sale: '판매', auction: '경매' } as const satisfies Record<'all' | ArtworkType, string>

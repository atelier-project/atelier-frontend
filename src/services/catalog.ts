import { mockPhotos, mockPhotoRatio } from '@/assets/mock-artworks'
import type { Artwork, ArtworkType, Member } from '@/types/artwork'

export const art = (name: string) => `${import.meta.env.BASE_URL}art/${name}.jpg`

export function artworkPhotoRatio(source: string | undefined) {
  return mockPhotoRatio(source) ?? 4 / 3
}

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
export const members: Member[] = [
  { id: 'minji', name: '윤민지', avatarUrl: mockPhotos(63)[0], bio: '빛이 바뀌는 짧은 순간을 기록합니다.' },
  { id: 'jiwoo', name: '한지우', avatarUrl: mockPhotos(62)[0], bio: '평범한 공간을 천천히 관찰합니다.' },
  { id: 'soeun', name: '김소은', avatarUrl: mockPhotos(47)[0], bio: '산과 들을 걸으며 작업합니다.' },
  { id: 'hyun', name: '이현', avatarUrl: mockPhotos(56)[0], bio: '사라지는 풍경을 사진에 담습니다.' },
  { id: 'guest', name: '정하루', email: 'haru@example.com', bio: '일상에서 그림의 소재를 찾습니다.' },
]

const sampleWorks: Artwork[] = [
  { id: 'morning', authorId: 'minji', title: '안개가 걷히기 전', description: '해가 오르기 직전, 차가운 공기와 따뜻한 빛이 겹치는 순간을 담았습니다.', images: mockPhotos(63, 41), type: 'community', likes: 128, views: 604, price: 0 },
  { id: 'room', authorId: 'jiwoo', title: '아무도 없는 오후', description: '오후의 빛이 오래 머무는 방입니다. 사물 사이의 여백을 따라가 보세요.', images: mockPhotos(62, 24), type: 'community', likes: 94, views: 438, price: 0 },
  { id: 'lake', authorId: 'soeun', title: '산 아래의 고요', description: '잔잔한 수면에 비친 능선을 담은 피그먼트 프린트입니다.', images: mockPhotos(47), type: 'sale', likes: 62, views: 315, price: 85000 },
  { id: 'green', authorId: 'hyun', title: '잎 사이의 빛', description: '창가의 초록을 담은 한정판 아트 프린트입니다.', images: mockPhotos(56), type: 'auction', likes: 48, views: 290, price: 110000, endsAt: '2027-06-15T11:00:00Z' },
  { id: 'field', authorId: 'minji', title: '들에서 보낸 하루', description: '바람이 부는 들판에서 보낸 시간을 사진으로 남겼습니다.', images: mockPhotos(61, 57), type: 'community', likes: 73, views: 381, price: 0 },
  { id: 'sunset-path', authorId: 'jiwoo', title: '해 질 무렵의 산책', description: '하루가 저물 무렵, 빛이 물러나는 풍경을 담았습니다.', images: mockPhotos(23, 42, 50), type: 'community', likes: 86, views: 402, price: 0 },
  { id: 'ridge-line', authorId: 'soeun', title: '능선의 선', description: '산을 오르며 발견한 능선의 선과 바위의 결입니다.', images: mockPhotos(53), type: 'community', likes: 59, views: 314, price: 0 },
  { id: 'forest-light', authorId: 'hyun', title: '숲이 숨 쉬는 시간', description: '나뭇잎 사이로 비치는 오후의 빛을 기록했습니다.', images: mockPhotos(56, 60), type: 'community', likes: 54, views: 286, price: 0 },
  { id: 'rolling-wave', authorId: 'minji', title: '파도가 남긴 흰 선', description: '일렁이는 물결 끝에서 잠깐 모습을 드러낸 흰 선입니다.', images: mockPhotos(46), type: 'community', likes: 43, views: 231, price: 0 },
  { id: 'sand-wind', authorId: 'soeun', title: '바람의 결', description: '바람이 모래 위에 남긴 곡선을 따라가 보았습니다.', images: mockPhotos(38, 49), type: 'community', likes: 37, views: 198, price: 0 },
  { id: 'still-water-print', authorId: 'minji', title: '잔물결 에디션', description: '해 질 무렵의 수면을 담은 소형 피그먼트 프린트입니다.', images: mockPhotos(63), type: 'sale', likes: 24, views: 102, price: 65000 },
  { id: 'forest-print', authorId: 'hyun', title: '숲의 가장자리', description: '숲의 색을 무광 종이 위에 옮긴 한정판 프린트입니다.', images: mockPhotos(56, 60), type: 'sale', likes: 19, views: 89, price: 72000 },
  { id: 'coast-notes', authorId: 'jiwoo', title: '바닷가에서 고른 세 가지 색', description: '모래와 파도 사이에서 계속 달라지는 푸른색을 사진으로 남겼어요. 다음에는 이 색을 섞어 작은 풍경화를 그려보고 싶습니다.', images: mockPhotos(40, 46, 52), type: 'community', likes: 31, views: 162, price: 0 },
  { id: 'quiet-room-study', authorId: 'minji', title: '창가에 놓인 물건들', description: '오후가 되면 방 안에서 가장 먼저 빛을 받는 자리를 살펴봤어요. 같은 구도에서 빛만 달라지는 순간이 좋아요.', images: mockPhotos(45, 39, 55), type: 'community', likes: 42, views: 201, price: 0 },
  { id: 'winter-ridge-print', authorId: 'soeun', title: '겨울 능선 프린트', description: '겹겹이 이어지는 산의 윤곽을 담은 무광 프린트입니다. A4 크기이며 액자 없이 발송합니다.', images: mockPhotos(44), type: 'sale', likes: 27, views: 137, price: 49000 },
  { id: 'walk-after-rain', authorId: 'hyun', title: '비가 그친 뒤의 산책', description: '비에 젖은 나무가 평소보다 짙어 보여 평소 지나치던 길에서 잠깐 멈췄어요.', images: mockPhotos(36, 48, 59), type: 'community', likes: 35, views: 174, price: 0 },
  { id: 'late-afternoon-print', authorId: 'jiwoo', title: '늦은 오후의 들판', description: '해가 낮아질 때 길게 누운 그림자를 담은 사진 프린트예요. 여백을 포함해 20×25cm입니다.', images: mockPhotos(60, 61), type: 'sale', likes: 16, views: 96, price: 42000 },
  { id: 'water-reflection-study', authorId: 'soeun', title: '물 위에 비친 하늘 연습', description: '수면을 보며 밝은 부분과 어두운 부분을 어디까지 단순하게 나눌 수 있는지 기록했습니다.', images: mockPhotos(37, 43, 54), type: 'community', likes: 23, views: 129, price: 0 },
  { id: 'objects-on-the-desk', authorId: 'minji', title: '오늘 작업대 위의 풍경', description: '그림을 시작하기 전에 책상에 놓인 물건들을 찍어봤어요. 작업할 때 자주 쓰는 색이 한눈에 보이네요.', images: mockPhotos(62, 45, 55), type: 'community', likes: 18, views: 110, price: 0 },
  { id: 'shoreline-print', authorId: 'hyun', title: '작은 바다 사진집', description: '바람이 센 날의 해안 사진을 모았습니다. 책상이나 선반에 올려두기 좋은 작은 판형입니다.', images: mockPhotos(52, 40, 46), type: 'sale', likes: 22, views: 141, price: 32000 },
  { id: 'garden-color-notes', authorId: 'jiwoo', title: '정원에서 찾은 초록', description: '그늘에 있는 잎과 볕을 받은 잎을 번갈아 보며 색을 기록했어요. 사진마다 다른 초록이 어떤 안료와 닮았는지도 궁금합니다.', images: mockPhotos(51, 58, 39), type: 'community', likes: 29, views: 151, price: 0 },
  { id: 'open-window-sea', authorId: 'jiwoo', title: '창을 열면 바다가', description: '커튼 사이로 들어오는 빛과 멀리 보이는 바다를 그렸어요.', images: mockPhotos(24, 52), type: 'community', likes: 28, views: 142, price: 0 },
  { id: 'flowers-at-the-window', authorId: 'minji', title: '창가의 작은 꽃다발', description: '창가에 두고 색이 바래는 모습까지 지켜본 꽃을 그린 정물화입니다.', images: mockPhotos(39), type: 'sale', likes: 18, views: 88, price: 62000 },
  { id: 'mist-beyond-the-bank', authorId: 'soeun', title: '물가 너머의 안개', description: '물과 산 사이의 경계가 흐려지는 아침을 담았습니다.', images: mockPhotos(41, 47), type: 'community', likes: 21, views: 116, price: 0 },
  { id: 'portrait-in-warm-light', authorId: 'hyun', title: '볕을 마주한 얼굴', description: '얼굴의 윤곽보다 뺨에 번지는 빛을 먼저 그려봤어요.', images: mockPhotos(42, 50), type: 'community', likes: 26, views: 123, price: 0 },
  { id: 'blue-and-coral-study', authorId: 'soeun', title: '파랑과 산호빛', description: '차가운 파랑 옆에 따뜻한 주홍을 얹어 두 색이 서로 어떻게 보이는지 살펴봤어요.', images: mockPhotos(43, 37, 54), type: 'community', likes: 14, views: 83, price: 0 },
  { id: 'lights-after-the-rain', authorId: 'hyun', title: '비가 그친 뒤의 불빛', description: '빗물에 반사된 간판과 가로등을 담은 세로형 프린트입니다.', images: mockPhotos(48, 59), type: 'sale', likes: 23, views: 132, price: 54000 },
  { id: 'ochre-in-layers', authorId: 'minji', title: '겹쳐 바른 황토색', description: '마른 물감 위로 새 색을 덧칠하며 남은 가장자리의 질감을 기록했어요.', images: mockPhotos(49, 38), type: 'community', likes: 16, views: 77, price: 0 },
  { id: 'white-cloth-portrait', authorId: 'jiwoo', title: '흰 천과 옆얼굴', description: '밝은 천과 머리카락의 어두운 부분을 함께 관찰한 인물 습작이에요.', images: mockPhotos(50), type: 'community', likes: 19, views: 93, price: 0 },
  { id: 'warm-geometric-print', authorId: 'soeun', title: '온기가 남은 면', description: '주홍과 청록의 면을 겹쳐 만든 추상 작품입니다. 소형 무광 프린트로 준비했어요.', images: mockPhotos(54, 49), type: 'sale', likes: 13, views: 79, price: 46000 },
  { id: 'graphite-apple', authorId: 'minji', title: '연필로 그린 사과', description: '사과 표면과 천의 주름을 연필의 압력만 바꿔 표현해 봤어요.', images: mockPhotos(55), type: 'community', likes: 17, views: 91, price: 0 },
  { id: 'walker-in-the-meadow', authorId: 'jiwoo', title: '꽃 사이를 걷는 사람', description: '들꽃 사이의 인물이 배경과 자연스럽게 이어지도록 밝은 색을 여러 번 덧칠했어요.', images: mockPhotos(57, 60), type: 'community', likes: 25, views: 139, price: 0 },
  { id: 'sunflowers-print', authorId: 'hyun', title: '해바라기가 있는 정물', description: '짙은 노랑과 마른 줄기의 대비를 담은 정사각형 프린트입니다.', images: mockPhotos(58, 39), type: 'sale', likes: 33, views: 167, price: 58000 },
  { id: 'evening-shopfront', authorId: 'hyun', title: '불이 켜진 가게 앞', description: '가게의 불빛이 빈 길에 번지는 저녁 풍경을 그렸어요.', images: mockPhotos(59, 36, 48), type: 'community', likes: 20, views: 104, price: 0 },
]

export const initialWorks = sampleWorks.map((work, index): Artwork => ({
  ...work,
  createdAt: new Date(Date.UTC(2026, 11, 4) - index * 3_600_000).toISOString(),
}))

export const exhibitions = [
  { id: 'light', kind: '월간 미술대회 선정작', title: '빛이 머문 자리', description: '일상의 풍경에 남은 빛을 각자의 시선으로 포착한 작품을 소개합니다.', period: '2026.12.01 – 12.31', cover: mockPhotos(63)[0], works: ['morning', 'room', 'field'] },
]

export const studios = [
  { id: 'saturday', name: '토요일의 작업실', region: '온라인', description: '주말마다 만나 서로의 작업을 보고, 한 달에 한 번 작은 전시를 엽니다.', members: 18, image: mockPhotos(62)[0], meeting: '매주 토요일 오후 2시 · 온라인', works: ['lake', 'green', 'field'] },
  { id: 'urban', name: '동네 스케치 클럽', region: '서울', description: '익숙한 골목을 걸으며 오늘 눈에 들어온 풍경을 그립니다.', members: 12, image: mockPhotos(48)[0], meeting: '매월 둘째 일요일 오전 11시 · 서울', works: ['morning', 'room'] },
]

export const prompts = [
  { id: 'weekly', label: '이번 주의 그림 주제', title: '내가 머무는 자리', cover: mockPhotos(55)[0], description: '매일 앉는 의자, 책이 쌓인 책상, 볕이 드는 창가. 익숙한 자리를 새로운 시선으로 그려보세요.' },
  { id: 'monthly', label: '이달의 공통 주제', title: '겨울의 색', cover: mockPhotos(44)[0], description: '겨울을 떠올릴 때 가장 먼저 생각나는 색으로 한 장면을 그려보세요.' },
  { id: 'contest', label: '월간 미술대회', title: '12월의 빛', cover: mockPhotos(60)[0], description: '겨울의 짧은 낮에서 발견한 빛을 작품으로 남겨주세요.' },
]

import { art, initialWorks, members, retiredMarketIds } from './catalog'
import { mockPhotos } from '@/assets/mock-artworks'
import type { Artwork } from '@/types/artwork'
import type { MockChange, MockState } from '@/types/mock-state'

const storageKey = 'atelier-v3-prototype-v1'
const samplesById = new Map(initialWorks.map((work) => [work.id, work]))
const previousSampleImages = new Set(
  ['coast', 'field', 'room', 'hills', 'garden', 'water', 'ridge', 'woods', 'sea', 'dunes', 'desk', 'studio'].map(art),
)
const previousArtworkFolder = `${import.meta.env.BASE_URL}artworks/`
const isPreviousArtwork = (image: string) => previousSampleImages.has(image) || (
  image.startsWith(previousArtworkFolder) && /^artwork-\d{2}\.webp$/.test(image.slice(previousArtworkFolder.length))
)
const sampleContestEntries = [
  { authorId: 'minji', workId: 'morning' },
  { authorId: 'jiwoo', workId: 'room' },
  { authorId: 'soeun', workId: 'ridge-line' },
  { authorId: 'hyun', workId: 'forest-light' },
]

const initialState: MockState = {
  authVersion: 2,
  works: initialWorks,
  members,
  userId: null,
  likes: {},
  comments: { morning: [{ id: 'first-comment', authorId: 'jiwoo', text: '부드러운 색이 새벽 공기를 떠올리게 해요.' }] },
  messages: { saturday: [{ id: 'first-message', authorId: 'minji', text: '이번 토요일엔 겨울 풍경 작업을 함께 보고 싶어요!' }] },
  joined: {},
  submissions: {
    weekly: [{ authorId: 'jiwoo', workId: 'room' }],
    monthly: [{ authorId: 'minji', workId: 'field' }],
    contest: sampleContestEntries,
  },
  transactions: [],
  journal: { guest: [{ id: 'first-note', authorId: 'guest', text: '창가의 빛을 관찰하며 첫 명암 연습을 했어요.' }] },
}

export const mockApi = {
  load(): MockState {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const state = JSON.parse(saved) as MockState
        const knownWorks = new Set(state.works.map((work) => work.id))
        const works = state.works.filter(work => !retiredMarketIds.has(work.id) && !work.marketSeed).map((work) => {
          const sample = samplesById.get(work.id)
          const datedWork = !work.createdAt && sample?.createdAt ? { ...work, createdAt: sample.createdAt } : work
          if (!work.images.some(isPreviousArtwork)) return datedWork
          if (sample && work.images.every(isPreviousArtwork)) return { ...datedWork, images: sample.images }
          return { ...datedWork, images: work.images.map((image) => isPreviousArtwork(image) ? mockPhotos(62)[0] : image) }
        })
        const contest = state.submissions.contest ?? []
        const submitted = new Set(contest.map((entry) => entry.workId))
        return {
          ...state,
          authVersion: 2,
          userId: null,
          works: [...works, ...initialWorks.filter((work) => !knownWorks.has(work.id))],
          submissions: { ...state.submissions, contest: [...contest, ...sampleContestEntries.filter((entry) => !submitted.has(entry.workId))] },
        }
      }
    } catch {
      // The prototype can still run without browser storage.
    }
    return initialState
  },
  save(state: MockState) {
    try {
      // Never restore server posts or per-session reactions from browser storage.
      const localOnly = (id: string) => !/^-?\d+$/.test(id)
      const local = {
        ...state, userId: null, galleries: undefined, studios: undefined, studioCounts: undefined,
        joined: state.studioCounts ? {} : state.joined,
        works: state.works.filter(work => !work.remote && !work.marketSeed),
        members: state.members.filter(member => localOnly(member.id)),
        comments: Object.fromEntries(Object.entries(state.comments).filter(([id]) => localOnly(id))),
        likes: Object.fromEntries(Object.entries(state.likes).filter(([id]) => localOnly(id))),
        submissions: Object.fromEntries(Object.entries(state.submissions)
          .map(([key, entries]) => [key, entries.filter(entry => localOnly(entry.workId))])),
      }
      localStorage.setItem(storageKey, JSON.stringify(local))
      return true
    } catch {
      return false
    }
  },
  viewWork(workId: string): MockChange {
    return (state) => ({
      ...state,
      works: state.works.map((work) => work.id === workId ? { ...work, views: work.views + 1 } : work),
    })
  },
  viewCommunityPost(workId: string): MockChange {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format()
    return (state) => {
      const keys = state.postViews?.day === day ? state.postViews.keys : []
      const key = JSON.stringify([state.userId, workId])
      if (keys.includes(key)) return state
      return { ...mockApi.viewWork(workId)(state), postViews: { day, keys: [...keys, key] } }
    }
  },
  toggleLike(workId: string, memberId: string): MockChange {
    return (state) => {
      const likes = state.likes[workId] ?? []
      return { ...state, likes: { ...state.likes, [workId]: toggleMember(likes, memberId) } }
    }
  },
  saveWork(work: Artwork, editing: boolean): MockChange {
    return (state) => ({
      ...state,
      works: editing ? state.works.map((item) => item.id === work.id ? work : item) : [work, ...state.works],
    })
  },
  recordTrade(work: Artwork, memberId: string, price: number, purchase = false): MockChange {
    const id = crypto.randomUUID()
    const date = new Date().toISOString()
    const auction = work.type === 'auction' && !purchase
    return (state) => ({
      ...state,
      works: state.works.map(item => item.id === work.id && (auction || purchase)
          ? { ...item, startingPrice: item.startingPrice ?? item.price, price, closed: purchase } : item),
      transactions: [{ id, authorId: memberId, workId: work.id, price, type: auction ? '입찰' : '구매 요청', date }, ...state.transactions],
    })
  },
  addEntry(collection: 'comments' | 'messages' | 'journal', key: string, authorId: string, text: string): MockChange {
    const entry = { id: crypto.randomUUID(), authorId, text }
    return (state) => ({
      ...state,
      [collection]: { ...state[collection], [key]: [...(state[collection][key] ?? []), entry] },
    })
  },
  deleteComment(workId: string, commentId: string, authorId: string): MockChange {
    return (state) => ({
      ...state,
      comments: {
        ...state.comments,
        [workId]: (state.comments[workId] ?? []).filter((entry) => entry.id !== commentId || entry.authorId !== authorId),
      },
    })
  },
  toggleStudio(studioId: string, memberId: string): MockChange {
    return (state) => ({
      ...state,
      joined: { ...state.joined, [studioId]: toggleMember(state.joined[studioId] ?? [], memberId) },
    })
  },
  submitWork(promptId: string, workId: string, authorId: string): MockChange {
    return (state) => {
      const entries = state.submissions[promptId] ?? []
      if (entries.some((entry) => entry.workId === workId && entry.authorId === authorId)) return state
      return { ...state, submissions: { ...state.submissions, [promptId]: [...entries, { authorId, workId }] } }
    }
  },
  changeSession(userId: string | null): MockChange {
    return (state) => ({ ...state, userId })
  },
}

function toggleMember(members: string[], memberId: string) {
  return members.includes(memberId) ? members.filter((id) => id !== memberId) : [...members, memberId]
}

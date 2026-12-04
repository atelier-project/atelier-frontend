import type { Artwork } from './artwork'
import type { MockChange, MockState } from './mock-state'

export interface ScreenProps {
  state: MockState
  update: (change: MockChange) => void
  toggleLike: (work: Artwork) => void
}

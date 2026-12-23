import { component, view } from '@/vue/render'
import { LoadingImage } from '@/components/shared/LoadingImage'
import type { MockState } from '@/types/mock-state'

export const ContestEntries = component(function ContestEntries({ state, limit }: { state: MockState; limit?: number }) {
  const ids = new Set((state.submissions.contest ?? []).map((entry) => entry.workId))
  const works = state.works.filter((work) => ids.has(work.id)).slice(0, limit)

  if (!works.length) return <p>아직 참가작이 없어요.</p>

  return (
    <div className="contest-strip">
      {works.map((work) => (
        <a key={work.id} className="contest-preview" href={'#/artwork/' + work.id}>
          <div className="contest-preview-heading">
            <h3>{work.title}</h3>
            <span>{state.members.find((member) => member.id === work.authorId)?.name}</span>
          </div>
          <div className="contest-preview-image">
            <LoadingImage src={work.images[0]} alt="" loading="lazy" />
            {work.images.length > 1 && <span className="feed-photo-count" aria-label={`사진 ${work.images.length}장`}>1/{work.images.length}</span>}
          </div>
        </a>
      ))}
    </div>
  )
})

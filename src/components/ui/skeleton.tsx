import { component, view } from '@/vue/render'
export const Skeleton = component(function Skeleton({ className = '', ratio }: { className?: string; ratio?: number }) {
  return <span className={'skeleton-block ' + className} style={ratio ? { aspectRatio: ratio } : undefined} aria-hidden="true" />
})

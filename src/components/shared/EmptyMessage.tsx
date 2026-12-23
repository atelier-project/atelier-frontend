import { component, view } from '@/vue/render'
import type { VNodeChild } from 'vue'
import { Empty as EmptyState, EmptyDescription } from '@/components/ui/empty'

export const EmptyMessage = component(function EmptyMessage({ children }: { children: VNodeChild }) {
  return <EmptyState className="bg-muted p-5"><EmptyDescription>{children}</EmptyDescription></EmptyState>
})

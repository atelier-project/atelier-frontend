import type { ReactNode } from 'react'
import { Empty as EmptyState, EmptyDescription } from '@/components/ui/empty'

export function EmptyMessage({ children }: { children: ReactNode }) {
  return <EmptyState className="bg-muted p-5"><EmptyDescription>{children}</EmptyDescription></EmptyState>
}

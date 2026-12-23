import { component, view, useRef } from '@/vue/render'
import type { VNodeChild } from 'vue'
import { Search, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export const BrowseHeader = component(function BrowseHeader({ title, placeholder, query, onQueryChange, action, children }: {
  title: string
  placeholder: string
  query: string
  onQueryChange: (value: string) => void
  action?: VNodeChild
  children: VNodeChild
}) {
  const input = useRef<HTMLInputElement>(null)

  return (
    <header className="browse-header">
      <div className="browse-intro">
        <div className="browse-heading">
          <h1>{title}</h1>
          {action}
        </div>
        <div className="browse-search" role="search" aria-label={placeholder}>
          <Search size={19} aria-hidden="true" />
          <Input ref={input} type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={(event) => onQueryChange(event.target.value)} />
          {query && <Button type="button" variant="ghost" size="icon-sm" aria-label="검색어 지우기" onClick={() => {
            onQueryChange('')
            input.current?.focus()
          }}><X /></Button>}
        </div>
      </div>
      <div className="browse-toolbar">{children}</div>
    </header>
  )
})

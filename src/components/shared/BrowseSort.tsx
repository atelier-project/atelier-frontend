import { component, view } from '@/vue/render'
import { Check, ChevronDown } from '@lucide/vue'
import { DropdownMenu } from '@/vue/primitives'

export const BrowseSort = component(function BrowseSort<T extends string>({ labels, value, onChange }: {
  labels: Record<T, string>
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="community-posts-toolbar-end">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger type="button" className="community-posts-sort" aria-label={`정렬: ${labels[value]}`}>
          {labels[value]} <ChevronDown size={14} aria-hidden="true" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className="community-posts-sort-menu" align="end" sideOffset={4}>
            <DropdownMenu.RadioGroup value={value} onValueChange={value => onChange(value as T)}>
              {Object.entries<string>(labels).map(([value, label]) => (
                <DropdownMenu.RadioItem className="community-posts-sort-option" key={value} value={value}>
                  {label}
                  <DropdownMenu.ItemIndicator><Check size={14} aria-hidden="true" /></DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
})

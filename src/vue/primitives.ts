import { cloneVNode, defineComponent, h, isVNode } from 'vue'
import type { Component, VNodeArrayChildren, VNodeChild } from 'vue'
import * as Reka from 'reka-ui'
import type { ComponentProps } from './jsx-types'

type Aliases = Record<string, string>
type WithAliases<Props, Map extends Aliases> = {
  [Key in keyof Map]?: Map[Key] extends keyof Props ? Props[Map[Key]] : never
}
type PrimitiveProps = ComponentProps<'div'> & {
  asChild?: boolean
  disabled?: boolean
  forceMount?: boolean
  href?: string
  type?: string
}
type PrimitiveView<Props> = (props: Props) => VNodeChild

function primitive<T extends Component, Map extends Aliases = Record<never, never>>(
  target: T, aliases?: Map,
): PrimitiveView<Omit<PrimitiveProps, keyof ComponentProps<T>> & ComponentProps<T> & WithAliases<ComponentProps<T>, Map> & { className?: string }> {
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => {
        const props = { ...attrs }
        for (const [from, to] of Object.entries({ className: 'class', ...aliases })) {
          if (from in props) { props[to] = props[from]; delete props[from] }
        }
        return h(target, props, slots)
      }
    },
  }) as unknown as PrimitiveView<Omit<PrimitiveProps, keyof ComponentProps<T>> & ComponentProps<T> & WithAliases<ComponentProps<T>, Map> & { className?: string }>
}

export const Accordion = {
  Root: primitive(Reka.AccordionRoot),
  Item: primitive(Reka.AccordionItem),
  Header: primitive(Reka.AccordionHeader),
  Trigger: primitive(Reka.AccordionTrigger),
  Content: primitive(Reka.AccordionContent),
}

const open = { onOpenChange: 'onUpdate:open' } as const
const model = { value: 'modelValue', onValueChange: 'onUpdate:modelValue' } as const

export const Dialog = {
  Root: primitive(Reka.DialogRoot, open),
  Trigger: primitive(Reka.DialogTrigger),
  Portal: primitive(Reka.DialogPortal),
  Close: primitive(Reka.DialogClose),
  Overlay: primitive(Reka.DialogOverlay),
  Content: primitive(Reka.DialogContent),
  Title: primitive(Reka.DialogTitle),
  Description: primitive(Reka.DialogDescription),
}

export const DropdownMenu = {
  Root: primitive(Reka.DropdownMenuRoot, open),
  Trigger: primitive(Reka.DropdownMenuTrigger),
  Portal: primitive(Reka.DropdownMenuPortal),
  Content: primitive(Reka.DropdownMenuContent),
  RadioGroup: primitive(Reka.DropdownMenuRadioGroup, model),
  RadioItem: primitive(Reka.DropdownMenuRadioItem),
  ItemIndicator: primitive(Reka.DropdownMenuItemIndicator),
}

export const Popover = {
  Root: primitive(Reka.PopoverRoot, open),
  Trigger: primitive(Reka.PopoverTrigger),
  Portal: primitive(Reka.PopoverPortal),
  Content: primitive(Reka.PopoverContent),
  Close: primitive(Reka.PopoverClose),
}

export const Switch = {
  Root: primitive(Reka.SwitchRoot, { checked: 'modelValue', onCheckedChange: 'onUpdate:modelValue' } as const),
  Thumb: primitive(Reka.SwitchThumb),
}

export const Label = { Root: primitive(Reka.Label) }

export const NavigationMenu = {
  Root: primitive(Reka.NavigationMenuRoot, model),
  List: primitive(Reka.NavigationMenuList),
  Item: primitive(Reka.NavigationMenuItem),
  Trigger: primitive(Reka.NavigationMenuTrigger),
  Content: primitive(Reka.NavigationMenuContent),
  Viewport: primitive(Reka.NavigationMenuViewport),
  Link: primitive(Reka.NavigationMenuLink),
  Indicator: primitive(Reka.NavigationMenuIndicator),
}

export const Tabs = {
  Root: primitive(Reka.TabsRoot, model),
  List: primitive(Reka.TabsList),
  Trigger: primitive(Reka.TabsTrigger),
  Content: primitive(Reka.TabsContent),
}

export const Slot = {
  Root: defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => {
        const nodes = slots.default?.() ?? []
        const child = nodes.at(-1)
        if (!isVNode(child)) return null
        const props = { ...attrs, class: attrs.className }
        delete (props as Record<string, unknown>).className
        const merged = cloneVNode(child, props)
        if (nodes.length === 1) return merged
        const children = Array.isArray(child.children) ? child.children : [child.children]
        return h(merged.type as string, merged.props ?? {}, [...nodes.slice(0, -1), ...children] as VNodeArrayChildren)
      }
    },
  }) as unknown as <Tag extends 'button' | 'span'>(props: ComponentProps<Tag>) => VNodeChild,
}

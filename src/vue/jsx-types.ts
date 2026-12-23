import type { Component, VNode, VNodeChild } from 'vue'
import type { JSX as VueJsx } from 'vue/jsx-runtime'

type TargetEvent<E extends Event, T extends EventTarget> = E & { currentTarget: T; target: T }
export type FormEvent<T extends EventTarget> = TargetEvent<SubmitEvent, T>
export type ChangeEvent<T extends EventTarget> = TargetEvent<Event, T>
export type PointerEvent<T extends EventTarget> = TargetEvent<globalThis.PointerEvent, T>
export type WheelEvent<T extends EventTarget> = TargetEvent<globalThis.WheelEvent, T>

type Tag = keyof VueJsx.IntrinsicElements
type DomNode<K> = K extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[K] : Element
type Handler<E> = { handle(event: E): void }['handle']
type DomProps<K extends Tag> = Omit<VueJsx.IntrinsicElements[K],
  'ref' | 'onChange' | 'onSubmit' | 'onClick' | 'onScroll' | 'onPointerDown' | 'onPointerMove' |
  'onPointerUp' | 'onPointerCancel' | 'onPointerLeave' | 'onLostpointercapture' | 'onError' | 'onWheel' | 'onKeyDown'> & {
  children?: VNodeChild
  className?: string
  defaultValue?: string | number
  for?: string
  ref?: { current: DomNode<K> | null } | ((element: DomNode<K> | null) => void)
  onChange?: (event: ChangeEvent<DomNode<K>>) => void
  onSubmit?: (event: FormEvent<DomNode<K>>) => void
  onClick?: Handler<TargetEvent<MouseEvent, DomNode<K>>>
  onClickCapture?: (event: TargetEvent<MouseEvent, DomNode<K>>) => void
  onError?: (event: TargetEvent<Event, DomNode<K>>) => void
  onScroll?: (event: TargetEvent<Event, DomNode<K>>) => void
  onPointerDown?: (event: PointerEvent<DomNode<K>>) => void
  onPointerMove?: (event: PointerEvent<DomNode<K>>) => void
  onPointerUp?: (event: PointerEvent<DomNode<K>>) => void
  onPointerCancel?: (event: PointerEvent<DomNode<K>>) => void
  onPointerLeave?: (event: PointerEvent<DomNode<K>>) => void
  onLostpointercapture?: (event: PointerEvent<DomNode<K>>) => void
  onWheel?: (event: WheelEvent<DomNode<K>>) => void
  onKeyDown?: (event: TargetEvent<KeyboardEvent, DomNode<K>>) => void
  onDoubleClick?: (event: TargetEvent<MouseEvent, DomNode<K>>) => void
}

export type ComponentProps<T> =
  T extends Tag ? DomProps<T>
  : T extends (props: infer P) => unknown ? P
  : T extends abstract new (...args: never[]) => { $props: infer P } ? P
  : never

export type ComponentPropsWithoutRef<T extends Tag> = Omit<DomProps<T>, 'ref'>

declare global {
  // TypeScript resolves the classic JSX factory through the global JSX namespace.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    type Element = VNode
    type ElementType = Component | string | ((props: never) => VNodeChild)
    type IntrinsicElements = { [K in keyof VueJsx.IntrinsicElements]: DomProps<K> }
    type IntrinsicAttributes = Pick<VueJsx.IntrinsicAttributes, 'key'> & { className?: string }
    type ElementChildrenAttribute = { children: unknown }
  }
}

import {
  Fragment as VueFragment, Suspense as VueSuspense, defineAsyncComponent, defineComponent, h, isVNode, nextTick,
  onBeforeUnmount, shallowRef, useId as vueId,
} from 'vue'
import type { Component, VNodeChild } from 'vue'

export const Fragment = VueFragment as unknown as (props: { children?: VNodeChild }) => VNodeChild
export const Suspense = VueSuspense as unknown as (props: { fallback: VNodeChild; children?: VNodeChild }) => VNodeChild

type Render = (...args: never[]) => unknown
type Effect = () => void | (() => void)
type EffectSlot = { deps?: readonly unknown[]; cleanup?: () => void; revision: number }
type RenderScope = { cursor: number; slots: unknown[]; effects: Set<EffectSlot>; active: boolean; id: string }
let current: RenderScope | undefined
const views = new WeakSet<object>()

// Each view owns its state and schedules DOM effects after Vue patches its subtree.
export function component<F extends Render>(render: F): F {
  const viewComponent = defineComponent({
    name: render.name,
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      const scope: RenderScope = { cursor: 0, slots: [], effects: new Set(), active: true, id: vueId() }
      onBeforeUnmount(() => {
        scope.active = false
        scope.effects.forEach(effect => effect.cleanup?.())
      })
      return () => {
        const previous = current
        current = scope
        scope.cursor = 0
        try {
          const { viewChildren, elementRef, ...props } = attrs
          const children = viewChildren as unknown[] | undefined ?? slots.default?.()
          return (render as unknown as (props: object) => VNodeChild)({
            ...props, ...(elementRef ? { ref: elementRef } : {}),
            children: children?.length === 1 ? children[0] : children,
          })
        } finally {
          current = previous
        }
      }
    },
  })
  views.add(viewComponent)
  return viewComponent as unknown as F
}

function slot<T>(initial: () => T): T {
  if (!current) throw new Error('View state must be read while rendering a component')
  const index = current.cursor++
  if (!(index in current.slots)) current.slots[index] = initial()
  return current.slots[index] as T
}

type Setter<T> = (value: T | ((current: T) => T)) => void

export function useState<T>(initial: T | (() => T)): [T, Setter<T>]
export function useState<T = undefined>(): [T | undefined, Setter<T | undefined>]
export function useState<T>(initial?: T | (() => T)): [T | undefined, Setter<T | undefined>] {
  const state = slot(() => {
    const value = shallowRef(typeof initial === 'function' ? (initial as () => T)() : initial)
    const set: Setter<T | undefined> = next => {
      value.value = typeof next === 'function' ? (next as (old: T | undefined) => T | undefined)(value.value) : next
    }
    return { value, set }
  })
  return [state.value.value, state.set]
}

export function useRef<T>(value: T): { current: T }
export function useRef<T>(value: T | null): { current: T | null }
export function useRef<T>(value: T | null) {
  return slot(() => ({ current: value }))
}

function sameDeps(a?: readonly unknown[], b?: readonly unknown[]) {
  return !!a && !!b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]))
}

export function useEffect(effect: Effect, deps?: readonly unknown[]) {
  const scope = current!
  const state = slot<EffectSlot>(() => ({ revision: 0 }))
  if (sameDeps(state.deps, deps)) return
  state.deps = deps
  const revision = ++state.revision
  scope.effects.add(state)
  void nextTick(() => {
    if (!scope.active || state.revision !== revision) return
    state.cleanup?.()
    state.cleanup = effect() || undefined
  })
}

export const useLayoutEffect = useEffect

export function useCallback<T>(callback: T, deps: readonly unknown[]): T {
  const state = slot(() => ({ callback, deps }))
  if (!sameDeps(state.deps, deps)) Object.assign(state, { callback, deps })
  return state.callback
}

export function useId() {
  return slot(() => current!.id + '-' + current!.cursor)
}

export function lazy<F extends Render>(load: () => Promise<{ default: F }>): F {
  const asyncView = defineAsyncComponent(async () => (await load()).default as unknown as Component)
  return asyncView as unknown as F
}

const nativeNames: Record<string, string> = {
  className: 'class',
  onDoubleClick: 'onDblclick',
  onKeyDown: 'onKeydown',
  onPointerCancel: 'onPointercancel',
  onPointerDown: 'onPointerdown',
  onPointerLeave: 'onPointerleave',
  onPointerMove: 'onPointermove',
  onPointerUp: 'onPointerup',
}

export function view(type: unknown, rawProps: Record<string, unknown> | null, ...children: VNodeChild[]) {
  const props = { ...rawProps }
  if (!children.length && props.children !== undefined) children = [props.children as VNodeChild]
  delete props.children
  delete props.__source
  delete props.__self
  if (typeof type === 'string') {
    for (const [from, to] of Object.entries(nativeNames)) {
      if (from in props) {
        props[to] = to === 'class' && props[to] ? [props[to], props[from]] : props[from]
        delete props[from]
      }
    }
    if (props.onChange && (type === 'textarea' || (type === 'input' && !['file', 'checkbox', 'radio'].includes(String(props.type))))) {
      props.onInput = props.onChange
      delete props.onChange
    }
    if (props.defaultValue !== undefined && ['input', 'select', 'textarea'].includes(type)) {
      const initial = String(props.defaultValue)
      delete props.defaultValue
      props.onVnodeMounted = (node: { el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement }) => {
        if ('defaultValue' in node.el) node.el.defaultValue = initial
        node.el.value = initial
      }
    }
    if (props.ref && typeof props.ref === 'object' && 'current' in props.ref) {
      const ref = props.ref
      props.ref = (element: unknown) => { ref.current = element }
    }
    return h(type, props, children)
  }
  if (type === Fragment) return h(VueFragment, props, children)
  if (type === Suspense) {
    const fallback = props.fallback as VNodeChild
    return h(VueSuspense, null, { default: () => children, fallback: () => fallback })
  }
  if (isVNode(type)) return type
  if (type && typeof type === 'object' && views.has(type)) {
    if (props.ref) { props.elementRef = props.ref; delete props.ref }
    return h(type as Component, { ...props, viewChildren: children.length ? children : undefined })
  }
  if (typeof type === 'function' && props.className) {
    props.class = props.className
    delete props.className
  }
  return h(type as Component, props, children.length ? { default: () => children } : undefined)
}

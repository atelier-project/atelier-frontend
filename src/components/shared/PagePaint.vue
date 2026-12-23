<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue'
import { PaintLayers } from '@/components/ui/PaintLayers'
import type { PaintLayer } from '@/components/ui/usePaint'

defineProps<{ dark: boolean }>()

type Mark = PaintLayer & { x: number; y: number; size: number; fading?: boolean }
const marks = shallowRef<Mark[]>([])
let id = 0
function paint(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof HTMLElement) || event.defaultPrevented || !event.detail || event.button !== 0) return
  if (target.closest('a,button,input,textarea,select,label,summary,[contenteditable],[tabindex],[role="button"],[role="dialog"],[role="menu"],[data-reka-popper-content-wrapper],img,video,canvas,.loading-image,.artistic-hero')) return
  if (window.getSelection()?.toString() || getComputedStyle(target).cursor === 'pointer') return
  for (const node of target.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    if (Array.from(range.getClientRects()).some(rect =>
      event.clientX >= rect.left && event.clientX <= rect.right &&
      event.clientY >= rect.top && event.clientY <= rect.bottom)) return
  }
  const hue = Math.random() * 360
  const saturation = 50 + Math.random() * 45
  const lightness = 48 + Math.random() * 32
  const mark = {
    id: id++, x: event.pageX, y: event.pageY,
    size: 150 + Math.random() * 100,
    color: `hsl(${hue} ${saturation}% ${lightness}%)`,
  }
  marks.value = [...marks.value.slice(-99), mark]
}
function undoPaint(event: KeyboardEvent) {
  if (event.key !== 'Delete' || event.defaultPrevented || event.repeat || event.isComposing) return
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const target = event.target
  if (target instanceof Element && target.closest('input,textarea,select,[contenteditable],[role="textbox"],[role="dialog"],[role="menu"]')) return
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const last = marks.value.findLast(mark => !mark.fading)
  if (!last) return
  marks.value = reducedMotion
    ? marks.value.filter(mark => mark !== last)
    : marks.value.map(mark => mark === last ? { ...mark, fading: true } : mark)
}

onMounted(() => {
  document.addEventListener('click', paint)
  document.addEventListener('keydown', undoPaint)
})

onUnmounted(() => {
  document.removeEventListener('click', paint)
  document.removeEventListener('keydown', undoPaint)
})

function finishFade(event: AnimationEvent, id: number) {
  if (event.animationName === 'paint-fade-out') {
    marks.value = marks.value.filter(mark => mark.id !== id)
  }
}
</script>

<template>
  <div class="page-paint" aria-hidden="true">
    <span v-for="mark in marks" :key="mark.id" :data-fading="mark.fading"
      :style="{ left: mark.x + 'px', top: mark.y + 'px', width: mark.size + 'px' }"
      @animationend="finishFade($event, mark.id)">
      <span v-if="dark" class="night-star" />
      <PaintLayers v-else :layers="[mark]" />
    </span>
  </div>
</template>

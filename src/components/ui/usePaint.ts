import { useState } from '@/vue/render'

export type PaintLayer = { id: number; color: string }
const savedLayers = new Map<string, PaintLayer[]>()

export function randomPaintColor() {
  return `hsl(${Math.random() * 360} 78% 68%)`
}

export function usePaint(key?: string) {
  const [layers, setLayers] = useState<PaintLayer[]>(() => key ? savedLayers.get(key) ?? [] : [])
  function addPaint() {
    const id = (layers.at(-1)?.id ?? -1) + 1
    const color = randomPaintColor()
    const next = [...layers.slice(-2), { id, color }]
    if (key) savedLayers.set(key, next)
    setLayers(next)
  }
  return { layers, addPaint }
}

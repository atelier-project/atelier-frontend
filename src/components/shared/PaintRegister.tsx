import { useState } from 'react'
import { Button } from '@/components/ui/button'

const paints = [
  { color: '#41cedd', left: '36%', angle: 0 },
  { color: '#ff929b', left: '63%', angle: 76 },
  { color: '#ffc147', left: '48%', angle: 175 },
  { color: '#988aff', left: '31%', angle: 230 },
  { color: '#64d69b', left: '68%', angle: 315 },
]

export function PaintRegister() {
  const [count, setCount] = useState(0)
  const layers = Math.min(count, 3)
  return <Button asChild variant="ghost" className="paint-register">
    <a href="#/compose" onClick={() => setCount(value => value + 1)}>
      {Array.from({ length: layers }, (_, i) => {
        const id = count - layers + i
        const { color, left, angle } = paints[id % paints.length]
        return <svg key={id} aria-hidden="true" className="register-splash" viewBox="0 0 100 100"
          style={{ left, color, width: 66, height: 56 }}>
          <defs>
            <filter id={`wash-${id}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="4" seed={id + 1} result="grain" />
              <feDisplacementMap in="SourceGraphic" in2="grain" scale="19" xChannelSelector="R" yChannelSelector="G" result="edge" />
              <feComposite in="edge" in2="grain" operator="in" result="pigment" />
              <feMerge><feMergeNode in="pigment" /><feMergeNode in="pigment" /></feMerge>
            </filter>
          </defs>
          <g fill="currentColor" filter={`url(#wash-${id})`} transform={`rotate(${angle} 50 50)`}>
            <path d="M15 46Q15 31 28 27L19 12 35 22Q47 15 55 20L62 6 61 22Q78 24 81 38L94 35 82 44Q90 62 72 70L80 87 64 76Q41 87 30 73L12 81 23 67Q14 61 16 50L4 44Z" />
            <circle cx="15" cy="21" r="4" /><circle cx="83" cy="24" r="3" />
            <circle cx="43" cy="88" r="5" /><circle cx="88" cy="66" r="3" />
          </g>
        </svg>
      })}
      작품 등록
    </a>
  </Button>
}

import { useState } from 'react'
import type { ComponentPropsWithoutRef } from 'react'

export function LoadingImage({ src, ...props }: ComponentPropsWithoutRef<'img'>) {
  const [result, setResult] = useState<{ src: string | undefined; status: 'loaded' | 'failed' }>()
  const status = !src ? 'failed' : result?.src === src ? result?.status ?? 'loading' : 'loading'

  return (
    <span className="loading-image" data-image-state={status}>
      {src && <img {...props} src={src} onLoad={() => setResult({ src, status: 'loaded' })} onError={() => setResult({ src, status: 'failed' })} />}
    </span>
  )
}

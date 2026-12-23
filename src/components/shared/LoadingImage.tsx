import { component, view, useEffect, useState } from '@/vue/render'

import type { ComponentPropsWithoutRef } from '@/vue/jsx-types'
import { isStoredArtworkImage, readArtworkImage } from '@/services/artwork-images'

export const LoadingImage = component(function LoadingImage({ src, ...props }: ComponentPropsWithoutRef<'img'>) {
  if (src && isStoredArtworkImage(src)) return <StoredImage key={src} source={src} {...props} />
  return <ImageWithLoadingState src={src} {...props} />
})

const StoredImage = component(function StoredImage({ source, ...props }: ComponentPropsWithoutRef<'img'> & { source: string }) {
  const [url, setUrl] = useState<string | null>()

  useEffect(() => {
    let active = true
    let objectUrl: string | undefined
    void readArtworkImage(source).then((blob) => {
      if (!active) return
      objectUrl = blob && URL.createObjectURL(blob)
      setUrl(objectUrl ?? null)
    }).catch(() => { if (active) setUrl(null) })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [source])

  if (url === undefined) return <span className="loading-image" data-image-state="loading" />
  return <ImageWithLoadingState src={url ?? undefined} {...props} />
})

const ImageWithLoadingState = component(function ImageWithLoadingState({ src, ...props }: ComponentPropsWithoutRef<'img'>) {
  const [result, setResult] = useState<{ src: string | undefined; status: 'loaded' | 'failed' }>()
  const status = !src ? 'failed' : result?.src === src ? result?.status ?? 'loading' : 'loading'

  return (
    <span className="loading-image" data-image-state={status}>
      {src && <img {...props} src={src} onLoad={() => setResult({ src, status: 'loaded' })} onError={() => setResult({ src, status: 'failed' })} />}
    </span>
  )
})

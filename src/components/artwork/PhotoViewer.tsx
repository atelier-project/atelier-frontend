import type { ReactElement } from 'react'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { LoadingImage } from '@/components/shared/LoadingImage'

export function PhotoViewer({ image, title, children }: { image: string; title: string; children: ReactElement }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="photo-viewer sm:max-w-[min(1100px,94vw)]" aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        <LoadingImage src={image} alt={title} />
      </DialogContent>
    </Dialog>
  )
}

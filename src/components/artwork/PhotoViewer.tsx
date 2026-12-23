import { component, view } from '@/vue/render'
import type { VNode } from 'vue'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { LoadingImage } from '@/components/shared/LoadingImage'

export const PhotoViewer = component(function PhotoViewer({ image, title, children }: { image: string; title: string; children: VNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="photo-viewer sm:max-w-[min(1100px,94vw)]" aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        <LoadingImage src={image} alt={title} />
      </DialogContent>
    </Dialog>
  )
})

import { component, view } from '@/vue/render'
import type { ComponentProps } from '@/vue/jsx-types'
import { cn } from "@/utils/cn"
import { Label as LabelPrimitive } from '@/vue/primitives'

const Label = component(function Label({
  className,
  ...props
}: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
})

export { Label }

import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { PaintHeart } from './PaintHeart'

type LikeProps = Pick<ComponentProps<typeof Button>, 'variant' | 'size' | 'className' | 'disabled' | 'onClick' | 'children'> & {
  liked: boolean
  label: string
}

export function ArtworkLikeButton({ liked, label, children, variant = 'ghost', size = 'sm', ...props }: LikeProps) {
  return (
    <Button type="button" variant={variant} size={size} aria-pressed={liked} aria-label={label} {...props}>
      <PaintHeart liked={liked} />
      {children}
    </Button>
  )
}

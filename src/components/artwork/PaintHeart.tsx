import { useState } from 'react'
import { Heart } from 'lucide-react'

export function PaintHeart({ liked }: { liked: boolean }) {
  // A saved like is already filled when the icon first appears.
  const [initiallyLiked, setInitiallyLiked] = useState(liked)
  if (initiallyLiked && !liked) setInitiallyLiked(false)

  return (
    <span className="paint-heart" data-liked={liked} data-animate={liked && !initiallyLiked} aria-hidden="true">
      <span className="paint-heart-icon">
        <Heart />
        <Heart className="paint-heart-fill" fill="currentColor" />
      </span>
      <span className="paint-heart-drop" />
      <span className="paint-heart-drop" />
      <span className="paint-heart-drop" />
      <span className="paint-heart-drop" />
      <span className="paint-heart-drop" />
    </span>
  )
}

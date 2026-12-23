import { component, view } from '@/vue/render'
import type { VNodeChild } from 'vue'

export const DetailLayout = component(function DetailLayout({ title, description, titleClassName, back, className, children }: {
  title: string
  description?: string
  titleClassName?: 'type-exhibition' | 'type-editorial'
  back?: { href: string; label: string }
  className?: string
  children?: VNodeChild
}) {
  return (
    <main id="main" className={className ? `wrap detail ${className}` : 'wrap detail'}>
      <p><a className="text-link" href={back?.href ?? '#'}>← {back?.label ?? '홈'}</a></p>
      <h1 className={titleClassName}>{title}</h1>
      {description && <p className="detail-description">{description}</p>}
      {children}
    </main>
  )
})

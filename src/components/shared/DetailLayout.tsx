import type { ReactNode } from 'react'

export function DetailLayout({ title, description, titleClassName, children }: { title: string; description?: string; titleClassName?: 'type-exhibition' | 'type-editorial'; children?: ReactNode }) {
  return (
    <main id="main" className="wrap detail">
      <p><a className="text-link" href="#">← 홈</a></p>
      <h1 className={titleClassName}>{title}</h1>
      {description && <p className="detail-description">{description}</p>}
      {children}
    </main>
  )
}

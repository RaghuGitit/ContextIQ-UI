import { Layers3 } from 'lucide-react'

export function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span aria-hidden="true" className={`brand-mark${small ? ' small' : ''}`}>
      <Layers3 size={small ? 17 : 23} strokeWidth={2.15} />
    </span>
  )
}

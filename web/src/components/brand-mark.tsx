import { cn } from '@/lib/cn'

// The Signal Star: a gold spark sending waves out to both sides.
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={cn('size-7', className)} aria-hidden>
      <g fill="none" stroke="#5eead4" strokeLinecap="round" strokeWidth="24">
        <path d="M100.4 257.5A115 115 0 0 1 100.4 142.5" />
        <path d="M299.6 142.5A115 115 0 0 1 299.6 257.5" />
      </g>
      <path d="M200 48L226 174L300 200L226 226L200 352L174 226L100 200L174 174Z" fill="#f5b91e" />
    </svg>
  )
}

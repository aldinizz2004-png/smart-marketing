import type { CSSProperties, ReactNode } from 'react'
import { useBrandProfile } from '@/features/brand/api'
import { useWorkspace } from './workspace-context'

const fallback = '#0f7667'

function luminance(hex: string) {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

// The letter that stands for the shop; the Arabic article "ال" is skipped, so التسويق shows ت.
export function shopInitial(name?: string | null) {
  const trimmed = (name ?? '').trim()
  return (trimmed.startsWith('ال') && trimmed.length > 2 ? trimmed.charAt(2) : trimmed.charAt(0)).toUpperCase()
}

export function shopColors(color?: string | null) {
  const shop = color && /^#[0-9a-f]{6}$/i.test(color) ? color : fallback
  return { shop, shopInk: luminance(shop) > 0.45 ? '#10201d' : '#ffffff' }
}

// Gives every page the shop's own brand color as --shop, with a readable text color as --shop-ink.
export function ShopColor({ children }: { children: ReactNode }) {
  const { businessId } = useWorkspace()
  const profile = useBrandProfile(businessId)
  const { shop, shopInk } = shopColors(profile.data?.colorPalette?.[0])
  return (
    <div className="contents" style={{ '--shop': shop, '--shop-ink': shopInk } as CSSProperties}>
      {children}
    </div>
  )
}

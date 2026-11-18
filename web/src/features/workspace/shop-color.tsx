import type { CSSProperties, ReactNode } from 'react'
import { useBrandProfile } from '@/features/brand/api'
import { shopColors } from './shop-identity'
import { useWorkspace } from './workspace-context'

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

import { Binoculars, ChartNoAxesCombined, FileText, House, Megaphone, MessageCircleHeart, MessagesSquare, Package, Settings, Sparkles, type LucideIcon } from 'lucide-react'

export type NavGroup = 'today' | 'content' | 'growth' | 'account'

export type NavItem = {
  to: string
  labelKey: string
  icon: LucideIcon
  group: NavGroup
  // Shown in the phone's bottom bar; the rest go under "More".
  bottom?: boolean
}

export const navGroups: NavGroup[] = ['today', 'content', 'growth']

export const navItems: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: House, group: 'today', bottom: true },
  { to: '/content', labelKey: 'nav.content', icon: Sparkles, group: 'content', bottom: true },
  { to: '/inbox', labelKey: 'nav.inbox', icon: MessagesSquare, group: 'today', bottom: true },
  { to: '/comments', labelKey: 'nav.comments', icon: MessageCircleHeart, group: 'today', bottom: true },
  { to: '/campaigns', labelKey: 'nav.campaigns', icon: Megaphone, group: 'content' },
  { to: '/catalog', labelKey: 'nav.catalog', icon: Package, group: 'content' },
  { to: '/insights', labelKey: 'nav.insights', icon: ChartNoAxesCombined, group: 'growth' },
  { to: '/competitors', labelKey: 'nav.competitors', icon: Binoculars, group: 'growth' },
  { to: '/reports', labelKey: 'nav.reports', icon: FileText, group: 'growth' },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings, group: 'account' },
]

import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { cn } from '@/lib/cn'
import { ApiStatus } from './api-status'
import { BusinessSwitcher } from '@/features/workspace/business-switcher'
import { Brand } from './brand'
import { navGroups, navItems, type NavItem } from './nav-items'

function SideLink({ item }: { item: NavItem }) {
  const { t } = useTranslation()
  const { to, labelKey, icon: Icon } = item
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
          isActive ? 'bg-surface-2 font-semibold text-ink' : 'text-muted hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cn('size-[18px]', isActive && 'text-sun-400')} aria-hidden />
          <span className="flex-1">{t(labelKey)}</span>
          {isActive && (
            <svg viewBox="0 0 24 24" className="size-3 text-sun-400" aria-hidden>
              <path d="M12 1.5 13.6 10.4 22.5 12 13.6 13.6 12 22.5 10.4 13.6 1.5 12 10.4 10.4Z" fill="currentColor" />
            </svg>
          )}
        </>
      )}
    </NavLink>
  )
}

export function Sidebar() {
  const { t } = useTranslation()
  const settings = navItems.filter((item) => item.group === 'account')
  return (
    <aside className="night sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto p-5 md:flex">
      <Brand />
      <div className="mt-6">
        <BusinessSwitcher />
      </div>
      <nav aria-label={t('nav.main')} className="mt-6 flex flex-1 flex-col gap-5">
        {navGroups.map((group) => (
          <div key={group}>
            <p className="mb-1 px-3 text-xs text-muted/80">{t(`nav.groups.${group}`)}</p>
            <div className="flex flex-col gap-0.5">
              {navItems.filter((item) => item.group === group).map((item) => <SideLink key={item.to} item={item} />)}
            </div>
          </div>
        ))}
        <div className="mt-auto flex flex-col gap-0.5 border-t border-line pt-4">
          {settings.map((item) => <SideLink key={item.to} item={item} />)}
        </div>
      </nav>
      <div className="mt-4 px-3">
        <ApiStatus />
      </div>
    </aside>
  )
}

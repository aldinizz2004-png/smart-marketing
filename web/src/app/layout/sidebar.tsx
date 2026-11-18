import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { cn } from '@/lib/cn'
import { ApiStatus } from './api-status'
import { BusinessSwitcher } from '@/features/workspace/business-switcher'
import { Brand } from './brand'
import { navItems } from './nav-items'

export function Sidebar() {
  const { t } = useTranslation()
  return (
    <aside className="night sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto p-5 md:flex">
      <Brand />
      <div className="mt-6">
        <BusinessSwitcher />
      </div>
      <nav aria-label={t('nav.main')} className="mt-6 flex flex-1 flex-col gap-1">
        {navItems.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition-colors',
                isActive ? 'bg-sun-400 font-semibold text-night' : 'text-muted hover:bg-surface-2 hover:text-ink',
              )
            }
          >
            <Icon className="size-5" aria-hidden />
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>
      <div className="mt-4 rounded-2xl border border-line bg-surface p-3">
        <ApiStatus />
      </div>
    </aside>
  )
}

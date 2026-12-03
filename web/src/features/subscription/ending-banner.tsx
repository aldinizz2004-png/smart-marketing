import { Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { can } from '@/auth/roles'
import { useSession } from '@/auth/use-session'
import { useWorkspace } from '@/features/workspace/workspace-context'
import { daysLeft } from './api'

// A quiet line at the top of every page during the trial, or in the last week of a paid plan.
export function EndingBanner() {
  const { t } = useTranslation()
  const session = useSession()
  const { tenant } = useWorkspace()
  const current = tenant.currentSubscription
  if (!current) return null

  const left = daysLeft(current)
  if (!current.isTrial && left > 7) return null

  const urgent = left <= 7
  const text = current.isTrial ? t('subscriptionBanner.trial', { count: left }) : t('subscriptionBanner.plan', { count: left })

  return (
    <div
      role="status"
      className={
        urgent
          ? 'mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-sun-400/50 bg-sun-300/20 px-4 py-3 text-sm'
          : 'mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line bg-surface px-4 py-3 text-sm'
      }
    >
      <Clock className={urgent ? 'size-4 shrink-0 text-amber-700 dark:text-sun-300' : 'size-4 shrink-0 text-muted'} aria-hidden />
      <span className="font-semibold">{text}</span>
      {can(session.tenant.role, 'owner') ? (
        <Link to="/settings?tab=plan" className="ms-auto font-semibold text-brand-600 hover:underline dark:text-brand-400">
          {t('subscriptionBanner.choose')}
        </Link>
      ) : (
        <span className="ms-auto text-muted">{t('subscriptionBanner.askOwner')}</span>
      )}
    </div>
  )
}

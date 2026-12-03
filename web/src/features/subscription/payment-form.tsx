import { Clock, Landmark } from 'lucide-react'
import { Trans, useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { legalContact } from '@/features/legal/types'
import { formatMoney } from '@/lib/format'
import type { Subscription } from './api'

type AwaitingPaymentProps = {
  subscription: Subscription
  onChangePlan?: () => void
  changing?: boolean
}

// There is no card gateway yet: the owner pays by transfer, sends the receipt, and the team activates the plan.
export function AwaitingPayment({ subscription, onChangePlan, changing }: AwaitingPaymentProps) {
  const { t, i18n } = useTranslation()

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="night rounded-[20px] p-6">
        <p className="text-sm text-white/80">{t('plans.yourChoice')}</p>
        <p className="mt-1 text-2xl font-bold">
          {t(`plans.names.${subscription.plan ?? 'Basic'}`)} · {t(`plans.durations.${subscription.duration ?? 'OneMonth'}`)}
        </p>
        <p className="mt-3 text-3xl font-bold" dir="ltr">{formatMoney(subscription.price ?? 0, subscription.currency ?? 'USD', i18n.language)}</p>
      </div>

      <div className="flex gap-3 rounded-2xl border border-line bg-surface p-4">
        <Landmark className="mt-0.5 size-5 shrink-0 text-brand-500" aria-hidden />
        <div className="text-sm">
          <p className="font-semibold">{t('plans.howToPay')}</p>
          <p className="mt-1 text-muted">
            <Trans
              i18nKey="plans.howToPayHint"
              values={{ email: legalContact.email }}
              components={{ mail: <a href={`mailto:${legalContact.email}`} dir="ltr" className="font-semibold text-brand-600 hover:underline dark:text-brand-400" /> }}
            />
          </p>
        </div>
      </div>

      <div className="flex gap-3 rounded-2xl border border-sun-400/40 bg-sun-300/15 p-4" role="status">
        <Clock className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-sun-300" aria-hidden />
        <div className="text-sm">
          <p className="font-semibold">{t('plans.awaiting')}</p>
          <p className="mt-1 text-muted">{t('plans.awaitingHint')}</p>
        </div>
      </div>

      {onChangePlan && (
        <Button type="button" variant="ghost" onClick={onChangePlan} disabled={changing}>
          {changing && <Spinner />}
          {t('plans.changePlan')}
        </Button>
      )}
    </div>
  )
}

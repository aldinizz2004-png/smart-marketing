import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { z } from 'zod'
import { Brand } from '@/app/layout/brand'
import { LanguageToggle } from '@/app/layout/language-toggle'
import { ErrorState } from '@/components/error-state'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { FullPageSpinner, SectionSpinner, Spinner } from '@/components/ui/spinner'
import { useToast } from '@/components/ui/toast-context'
import { useAdminActivate, useAdminSubscriptions, useMe, type AdminStatus, type AdminSubscription } from '@/features/subscription/api'
import { cn } from '@/lib/cn'
import { formatDate, formatMoney } from '@/lib/format'
import { NotFoundPage } from '@/pages/not-found-page'

const filters: AdminStatus[] = ['Pending', 'Active', 'Canceled']

// For the team running the platform: confirm payments that arrived, so the shop's plan starts.
// Outside the shop layout: an admin does not need a shop or a plan of their own.
export function AdminSubscriptionsPage() {
  const me = useMe()
  if (me.isPending) return <FullPageSpinner />
  return <Frame>{me.data?.isPlatformAdmin ? <Requests /> : <NotFoundPage />}</Frame>
}

function Frame({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation()
  const Back = i18n.dir() === 'rtl' ? ArrowRight : ArrowLeft
  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between px-5 py-4 sm:px-10">
        <Brand compact />
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <Link to="/" className="flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
            <Back className="size-4" aria-hidden />
            {t('admin.back')}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-8">{children}</main>
    </div>
  )
}

function Requests() {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState<AdminStatus>('Pending')
  const [activating, setActivating] = useState<AdminSubscription | null>(null)
  const list = useAdminSubscriptions(status)
  const items = list.data?.items ?? []

  return (
    <>
      <PageHeader title={t('admin.title')} subtitle={t('admin.subtitle')} />
      <div role="tablist" aria-label={t('admin.title')} className="mb-5 flex w-fit gap-1 rounded-2xl bg-surface-2 p-1">
        {filters.map((f) => (
          <button
            key={f}
            role="tab"
            type="button"
            aria-selected={status === f}
            onClick={() => setStatus(f)}
            className={cn('rounded-xl px-4 py-2 text-sm font-semibold', status === f ? 'bg-surface shadow' : 'text-muted')}
          >
            {t(`admin.filters.${f}`)}
          </button>
        ))}
      </div>

      <Card className="p-2">
        {list.isPending ? (
          <SectionSpinner />
        ) : list.isError ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : items.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">{t(`admin.empty.${status}`)}</p>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                <div className="min-w-48 flex-1">
                  <p dir="auto" className="font-semibold [overflow-wrap:anywhere]">{s.tenantName}</p>
                  <p className="flex flex-wrap gap-x-3 text-sm text-muted [overflow-wrap:anywhere]">
                    {s.ownerName && <bdi>{s.ownerName}</bdi>}
                    <bdi dir="ltr">{s.ownerEmail}</bdi>
                  </p>
                </div>
                <div className="text-sm">
                  <p className="font-semibold">
                    {s.isTrial ? t('settings.plan.trial') : `${t(`plans.names.${s.plan ?? 'Basic'}`)} · ${t(`plans.durations.${s.duration ?? 'OneMonth'}`)}`}
                  </p>
                  <p className="text-muted">{t('admin.asked', { date: formatDate(s.createdAt, i18n.language) })}</p>
                </div>
                <p className="w-24 text-end font-bold" dir="ltr">{formatMoney(s.price ?? 0, s.currency ?? 'USD', i18n.language)}</p>
                <StatusBadge status={s.status} />
                {s.status?.code === 'Pending' && (
                  <Button size="sm" onClick={() => setActivating(s)}>{t('admin.activate')}</Button>
                )}
                {s.paymentReference && (
                  <p className="w-full text-xs text-muted">
                    {t('plans.reference')}: <span dir="ltr">{s.paymentReference}</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {activating && <ActivateDialog subscription={activating} onClose={() => setActivating(null)} />}
    </>
  )
}

const schema = z.object({ paymentReference: z.string().trim().min(3, 'validation.paymentReference').max(200, 'validation.tooLong') })
type Values = z.infer<typeof schema>

function ActivateDialog({ subscription, onClose }: { subscription: AdminSubscription; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const activate = useAdminActivate()
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { paymentReference: '' } })

  const submit = handleSubmit((v) =>
    activate.mutateAsync({ id: subscription.id!, paymentReference: v.paymentReference }).then(
      () => {
        toast.success(t('admin.activated', { name: subscription.tenantName }))
        onClose()
      },
      (error) => toast.error(error),
    ),
  )

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('admin.activateTitle', { name: subscription.tenantName })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="activate-form" disabled={activate.isPending}>
            {activate.isPending && <Spinner />}
            {t('admin.activate')}
          </Button>
        </>
      }
    >
      <form id="activate-form" onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-muted">
          {t('admin.activateHint', {
            amount: formatMoney(subscription.price ?? 0, subscription.currency ?? 'USD', i18n.language),
            plan: t(`plans.names.${subscription.plan ?? 'Basic'}`),
          })}
        </p>
        <Field label={t('plans.reference')} hint={t('admin.referenceHint')} error={formState.errors.paymentReference?.message}>
          <Input dir="ltr" {...register('paymentReference')} />
        </Field>
      </form>
    </Dialog>
  )
}

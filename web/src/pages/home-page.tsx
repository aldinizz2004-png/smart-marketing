import {
  ArrowLeft, CalendarClock, CheckCircle2, Circle, FileText, Hourglass, MessageCircleQuestion, MessageCircleWarning, MessagesSquare, Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useSession } from '@/auth/use-session'
import { BrandMark } from '@/components/brand-mark'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/card'
import {
  useAttentionCounts, useCommentMix, useLatestReport, usePreviousWeekPerformance, useSetupProgress, useTopRecommendation, useUpcomingJobs,
  useWeekPerformance,
} from '@/features/dashboard/api'
import { readPayload } from '@/features/insights/api'
import { usePlatformName } from '@/features/platforms/api'
import { useWorkspace } from '@/features/workspace/workspace-context'
import { cn } from '@/lib/cn'
import { formatDate, formatNumber, formatPercent } from '@/lib/format'

export function HomePage() {
  const { t, i18n } = useTranslation()
  const session = useSession()
  const { business, businessId } = useWorkspace()
  const week = useWeekPerformance(businessId)
  const counts = useAttentionCounts(businessId)
  const firstName = (session.user.fullName ?? '').trim().split(/\s+/)[0]
  const reach = week.data?.totals?.reach ?? 0
  const waiting = counts.data ? counts.data.conversationsWaiting + counts.data.commentsToAnswer : 0

  const headline = week.isPending
    ? '…'
    : reach > 0
      ? t('home.headline.reach', { business: business.name, reach: formatNumber(reach, i18n.language) })
      : t('home.headline.start')
  const followUp = counts.isPending ? '' : waiting > 0 ? t('home.headline.waiting', { count: waiting }) : t('home.headline.clear')

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-3xl">
          <p className="text-muted">{firstName ? t('home.hello', { name: firstName }) : t('home.greeting')}</p>
          <h1 className="mt-2 text-3xl leading-snug font-bold md:text-[2.6rem] md:leading-[1.35]">
            {headline} {followUp}
          </h1>
        </div>
        <Link to="/content/new" className={buttonVariants({ variant: 'sun', size: 'lg' })}>
          <Sparkles aria-hidden />
          {t('actions.createPost')}
        </Link>
      </section>

      <SetupChecklist />
      <KpiRow />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <AiSuggestion />
        <AttentionList />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <UpcomingPosts />
        <CommentMix />
        <LatestReport />
      </div>
    </div>
  )
}

function DeltaChip({ value, points }: { value: number | null; points?: boolean }) {
  const { i18n } = useTranslation()
  if (value === null || !Number.isFinite(value)) return null
  const up = value >= 0
  const text = points
    ? `${up ? '+' : ''}${formatNumber(value, i18n.language, 1)} pt`
    : `${up ? '+' : ''}${formatPercent(value, i18n.language, 0)}`
  return (
    <span
      dir="ltr"
      className={cn(
        'rounded-full px-2.5 py-0.5 text-xs font-bold',
        up ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-200' : 'bg-coral-400/15 text-coral-500',
      )}
    >
      {text}
    </span>
  )
}

const ratio = (current?: number, previous?: number) => (previous && previous > 0 && current !== undefined ? (current - previous) / previous : null)

function KpiRow() {
  const { t, i18n } = useTranslation()
  const { businessId } = useWorkspace()
  const week = useWeekPerformance(businessId)
  const before = usePreviousWeekPerformance(businessId)
  const counts = useAttentionCounts(businessId)
  const now = week.data
  const prev = before.data
  const waiting = counts.data ? counts.data.conversationsWaiting + counts.data.commentsToAnswer : undefined
  const pending = week.isPending

  const cards = [
    { key: 'reach', value: formatNumber(now?.totals?.reach, i18n.language), delta: <DeltaChip value={ratio(now?.totals?.reach, prev?.totals?.reach)} /> },
    {
      key: 'engagement',
      value: formatPercent(now?.totals?.engagementRate, i18n.language),
      delta: prev?.posts ? <DeltaChip points value={((now?.totals?.engagementRate ?? 0) - (prev.totals?.engagementRate ?? 0)) * 100} /> : null,
    },
    { key: 'posts', value: formatNumber(now?.posts, i18n.language), delta: <DeltaChip value={ratio(now?.posts, prev?.posts)} /> },
    { key: 'messages', value: counts.isPending ? '…' : formatNumber(waiting, i18n.language), delta: null },
  ]

  return (
    <section aria-label={t('home.week.title')} className="grid grid-cols-2 overflow-hidden rounded-[20px] border border-line bg-surface xl:grid-cols-4">
      {cards.map((card, index) => (
        <div
          key={card.key}
          className={cn(
            'flex flex-col gap-1.5 border-line px-5 py-4',
            index % 2 === 1 && 'border-s',
            index >= 2 && 'border-t xl:border-t-0',
            index === 2 && 'xl:border-s',
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted">{t(`home.kpi.${card.key}`)}</span>
            {card.delta}
          </div>
          <span dir="ltr" className="text-2xl font-bold tabular-nums rtl:text-right md:text-[1.75rem]">{pending && card.key !== 'messages' ? '…' : card.value}</span>
        </div>
      ))}
      <p className="col-span-full border-t border-line bg-surface-2/50 px-5 py-2 text-xs text-muted">{t('home.kpi.vsLastWeek')}</p>
    </section>
  )
}

function AiSuggestion() {
  const { t, i18n } = useTranslation()
  const { businessId } = useWorkspace()
  const suggestion = useTopRecommendation(businessId)
  const item = suggestion.data
  const payload = readPayload(item?.proposedPayload)
  const text = payload.captionIdea ?? item?.rationale

  return (
    <section className="night relative flex min-h-72 flex-col gap-3 overflow-hidden rounded-[28px] p-7 md:p-8 dark:border dark:border-night-line">
      <BrandMark className="pointer-events-none absolute -bottom-14 -end-14 size-64 opacity-15" />
      <p className="flex items-center gap-2 text-sm font-semibold text-sun-400">
        <Sparkles className="size-4" aria-hidden />
        {t('home.ai.title')}
      </p>
      {item && text ? (
        <>
          {item.actionType && <p className="text-xs text-muted">{t(`insights.recommendations.actions.${item.actionType}`)}</p>}
          <p dir="auto" className="relative line-clamp-4 max-w-2xl font-display text-xl leading-relaxed font-semibold md:text-2xl md:leading-relaxed">{text}</p>
          {item.confidence != null && <p className="text-xs text-muted">{t('home.ai.confidence', { value: formatPercent(item.confidence, i18n.language, 0) })}</p>}
          <Link to="/insights?tab=recommendations" className={cn(buttonVariants({ variant: 'sun' }), 'relative mt-auto self-start')}>
            {t('home.ai.open')}
          </Link>
        </>
      ) : (
        <>
          <p className="relative text-lg font-semibold">{t('home.ai.empty')}</p>
          <p className="relative text-sm text-muted">{t('home.ai.emptyHint')}</p>
          <Link to="/insights?tab=runs" className={cn(buttonVariants({ variant: 'sun' }), 'relative mt-auto self-start')}>
            {t('home.ai.run')}
          </Link>
        </>
      )}
    </section>
  )
}

type Row = { key: string; icon: LucideIcon; tone: string; to: string; value?: number }

function AttentionList() {
  const { t, i18n } = useTranslation()
  const { businessId } = useWorkspace()
  const counts = useAttentionCounts(businessId)
  const rows: Row[] = [
    { key: 'awaitingReview', icon: Hourglass, tone: 'bg-sun-400/20 text-sun-700 dark:text-sun-300', to: '/content?status=InReview', value: counts.data?.awaitingReview },
    { key: 'complaints', icon: MessageCircleWarning, tone: 'bg-coral-400/15 text-coral-500', to: '/comments?category=Complaint&needsReply=true', value: counts.data?.complaints },
    { key: 'conversations', icon: MessagesSquare, tone: 'bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-300', to: '/inbox?status=WaitingForOwner', value: counts.data?.conversationsWaiting },
    { key: 'commentsToAnswer', icon: MessageCircleQuestion, tone: 'bg-grape-400/15 text-grape-500', to: '/comments?needsReply=true', value: counts.data?.commentsToAnswer },
    { key: 'scheduled', icon: CalendarClock, tone: 'bg-surface-2 text-ink', to: '/content?tab=schedule', value: counts.data?.scheduled },
  ]
  return (
    <Card className="p-5" aria-label={t('home.attention')}>
      <h2 className="mb-2 px-1 text-lg font-bold">{t('home.attention')}</h2>
      <ul className="divide-y divide-line">
        {rows.map(({ key, icon: Icon, tone, to, value }) => (
          <li key={key}>
            <Link to={to} className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-surface-2">
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', tone)}>
                <Icon className="size-4.5" aria-hidden />
              </span>
              <span className="flex-1 text-sm">{t(`home.stats.${key}`)}</span>
              <span className="text-lg font-bold">{counts.isPending ? '…' : counts.isError ? '—' : formatNumber(value, i18n.language)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function CommentMix() {
  const { t, i18n } = useTranslation()
  const { businessId } = useWorkspace()
  const mix = useCommentMix(businessId)
  const data = mix.data
  const share = (n: number) => (data && data.total > 0 ? n / data.total : 0)
  const praise = share(data?.praise ?? 0)
  const question = share(data?.question ?? 0)
  const slices = [
    { key: 'praise', color: 'bg-brand-600', value: praise },
    { key: 'question', color: 'bg-sun-400', value: question },
    { key: 'complaint', color: 'bg-coral-500', value: share(data?.complaint ?? 0) },
  ]
  const ring = `conic-gradient(var(--color-brand-600) 0 ${praise * 100}%, var(--color-sun-400) 0 ${(praise + question) * 100}%, var(--color-coral-500) 0 100%)`

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-lg font-bold">{t('home.mix.title')}</h2>
        <Link to="/comments" className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400">{t('home.mix.link')}</Link>
      </div>
      {mix.isPending ? (
        <p className="text-sm text-muted">…</p>
      ) : !data || data.total === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-line p-5 text-center text-sm text-muted">{t('home.mix.none')}</p>
      ) : (
        <div className="flex items-center gap-5">
          <div className="grid size-28 shrink-0 place-items-center rounded-full" style={{ background: ring }} role="img" aria-label={slices.map((s) => `${t(`home.mix.${s.key}`)} ${formatPercent(s.value, i18n.language, 0)}`).join('، ')}>
            <div className="grid size-20 place-items-center rounded-full bg-surface text-center">
              <span className="text-xl font-bold leading-none">{formatPercent(praise, i18n.language, 0)}</span>
              <span className="text-[11px] text-muted">{t('home.mix.happy')}</span>
            </div>
          </div>
          <ul className="flex-1 space-y-3 text-sm">
            {slices.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span className={cn('size-2.5 rounded-sm', s.color)} aria-hidden />
                <span className="flex-1">{t(`home.mix.${s.key}`)}</span>
                <b>{formatPercent(s.value, i18n.language, 0)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}

function UpcomingPosts() {
  const { t, i18n } = useTranslation()
  const { businessId, business } = useWorkspace()
  const jobs = useUpcomingJobs(businessId)
  const platformName = usePlatformName()
  const timeZone = business.timeZoneId ?? undefined
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <h2 className="text-lg font-bold">{t('home.upcoming.title')}</h2>
        <Link to="/content?tab=schedule" className="flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400">
          {t('home.more')}
          <ArrowLeft className="size-4 ltr:rotate-180" aria-hidden />
        </Link>
      </div>
      {jobs.isPending ? (
        <p className="text-sm text-muted">…</p>
      ) : (jobs.data ?? []).length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-line p-5 text-center text-sm text-muted">
          {t('home.upcoming.empty')}
          <Link to="/content/new" className="mt-2 block font-semibold text-brand-700 dark:text-brand-400">{t('actions.createPost')}</Link>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {jobs.data!.map((job, index) => (
            <li key={job.id}>
              <Link to={`/content/${job.contentItemId}`} className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-surface-2">
                <span className={cn('flex w-16 shrink-0 flex-col items-center rounded-xl py-1.5', index === 0 ? 'night' : 'bg-surface-2')}>
                  <span className="text-[11px] text-muted">{formatDate(job.scheduledAt, i18n.language, { weekday: 'short', timeZone })}</span>
                  <span dir="ltr" className="text-sm font-bold">{formatDate(job.scheduledAt, i18n.language, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone })}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{platformName(job.platformCode)}</span>
                  <span className="block text-sm text-muted">{formatDate(job.scheduledAt, i18n.language, { day: 'numeric', month: 'long', timeZone })}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function LatestReport() {
  const { t, i18n } = useTranslation()
  const { businessId } = useWorkspace()
  const report = useLatestReport(businessId)
  const data = report.data
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-brand-700 dark:text-brand-300">
          <FileText className="size-5" aria-hidden />
        </span>
        <h2 className="text-lg font-bold">{t('home.reportCard.title')}</h2>
      </div>
      {data ? (
        <>
          <p className="text-sm text-muted">{t('home.report', { date: formatDate(data.periodEnd, i18n.language, { day: 'numeric', month: 'long' }) })}</p>
          <p dir="auto" className="leading-relaxed font-semibold">{data.headline}</p>
          <Link to={`/reports/${data.id}`} className={cn(buttonVariants({ variant: 'secondary' }), 'mt-auto self-start')}>
            {t('home.reportCard.open')}
          </Link>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">{report.isPending ? '…' : t('home.reportCard.none')}</p>
          <Link to="/reports" className={cn(buttonVariants({ variant: 'secondary' }), 'mt-auto self-start')}>
            {t('home.reportCard.create')}
          </Link>
        </>
      )}
    </Card>
  )
}

function SetupChecklist() {
  const { t } = useTranslation()
  const { businessId } = useWorkspace()
  const setup = useSetupProgress(businessId)
  if (!setup.data || (setup.data.brand && setup.data.account && setup.data.product)) return null
  const steps = [
    { done: setup.data.brand, label: t('home.setup.brand'), to: '/settings' },
    { done: setup.data.account, label: t('home.setup.account'), to: '/settings?tab=accounts' },
    { done: setup.data.product, label: t('home.setup.product'), to: '/catalog' },
  ]
  return (
    <Card className="border-sun-400/50 bg-sun-300/10 p-6">
      <h2 className="text-lg font-bold">{t('home.setup.title')}</h2>
      <p className="mt-1 text-sm text-muted">{t('home.setup.subtitle')}</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-3">
        {steps.map((step) => (
          <li key={step.to}>
            <Link
              to={step.to}
              className={cn('flex items-center gap-2 rounded-xl border p-3 text-sm font-semibold', step.done ? 'border-brand-400/40 text-muted line-through' : 'border-line bg-surface hover:bg-surface-2')}
            >
              {step.done ? <CheckCircle2 className="size-5 text-brand-500" aria-hidden /> : <Circle className="size-5 text-sun-500" aria-hidden />}
              {step.label}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

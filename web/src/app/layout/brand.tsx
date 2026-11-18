import { useTranslation } from 'react-i18next'
import { BrandMark } from '@/components/brand-mark'

export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-night ring-1 ring-night-line">
        <BrandMark />
      </span>
      <div className={compact ? 'hidden leading-tight sm:block' : 'leading-tight'}>
        <p className="font-bold">{t('app.name')}</p>
        <p className="text-xs text-muted">{t('app.tagline')}</p>
      </div>
    </div>
  )
}

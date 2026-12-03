import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { legalDocIds, legalPaths } from './types'

export function LegalLinks({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('legal.label')} className={className}>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        {legalDocIds.map((id) => (
          <li key={id}>
            <Link to={legalPaths[id]} className="hover:text-ink">
              {t(`legal.docs.${id}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

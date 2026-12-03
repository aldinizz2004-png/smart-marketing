import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'
import { Brand } from '@/app/layout/brand'
import { LanguageToggle } from '@/app/layout/language-toggle'
import { ThemeToggle } from '@/app/layout/theme-toggle'
import { legalAr } from '@/features/legal/content-ar'
import { legalEn } from '@/features/legal/content-en'
import { legalContact, legalDocIds, legalPaths, type LegalDocId } from '@/features/legal/types'
import { cn } from '@/lib/cn'

export function LegalPage({ doc }: { doc: LegalDocId }) {
  const { t, i18n } = useTranslation()
  const english = i18n.language.startsWith('en')
  const content = (english ? legalEn : legalAr)[doc]
  const updated = new Intl.DateTimeFormat(english ? 'en-GB' : 'ar-PS-u-nu-latn', { dateStyle: 'long' }).format(
    new Date(legalContact.updated),
  )

  useEffect(() => {
    document.title = `${content.title} | ${t('app.name')}`
  }, [content.title, t])

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-4 sm:px-6">
          <Link to="/welcome" className="rounded-xl" aria-label={t('legal.home')}>
            <Brand compact />
          </Link>
          <div className="ms-auto flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <nav aria-label={t('legal.label')}>
          <ul className="flex flex-wrap gap-2">
            {legalDocIds.map((id) => (
              <li key={id}>
                <NavLink
                  to={legalPaths[id]}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-full border px-4 py-2 text-sm font-semibold',
                      isActive ? 'border-ink bg-ink text-bg' : 'border-line text-muted hover:text-ink',
                    )
                  }
                >
                  {t(`legal.docs.${id}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <article className="mt-10 max-w-[68ch]">
          <h1 className="text-3xl font-bold sm:text-4xl">{content.title}</h1>
          <p className="mt-3 text-sm text-muted">{t('legal.updated', { date: updated })}</p>
          <p className="mt-6 text-lg leading-relaxed">{content.summary}</p>

          {content.sections.map((section) => (
            <section key={section.heading} className="mt-10 border-t border-line pt-8">
              <h2 className="text-xl font-bold">{section.heading}</h2>
              {section.paragraphs?.map((p) => (
                <p key={p} className="mt-3 leading-relaxed text-ink/90">
                  {p}
                </p>
              ))}
              {section.items && (
                <ul className="mt-3 list-disc space-y-2 ps-5 leading-relaxed marker:text-muted">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <p className="mt-12 rounded-[20px] bg-surface-2 p-5 text-sm">
            {t('legal.contact')}{' '}
            <a href={`mailto:${legalContact.email}`} className="font-semibold underline underline-offset-4" dir="ltr">
              {legalContact.email}
            </a>
          </p>
        </article>
      </main>
    </div>
  )
}

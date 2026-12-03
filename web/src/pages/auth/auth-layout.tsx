import { BarChart3, MessageCircleHeart, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Brand } from '@/app/layout/brand'
import { LanguageToggle } from '@/app/layout/language-toggle'
import { LegalLinks } from '@/features/legal/legal-links'

const highlights = [
  { icon: Sparkles, key: 'auth.highlights.ai' },
  { icon: MessageCircleHeart, key: 'auth.highlights.comments' },
  { icon: BarChart3, key: 'auth.highlights.reports' },
]

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <section className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Brand />
          <LanguageToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
        <LegalLinks className="mx-auto w-full max-w-md" />
      </section>

      <aside className="relative hidden overflow-hidden night p-12 lg:flex lg:flex-col lg:justify-center">
                        <div className="relative max-w-lg">
          <p className="font-display text-4xl font-bold leading-snug">{t('auth.pitch')}</p>
          <ul className="mt-10 space-y-5">
            {highlights.map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-4 text-lg">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-sun-400">
                  <Icon className="size-6" aria-hidden />
                </span>
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}

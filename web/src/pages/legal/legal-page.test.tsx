import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { AppRoutes } from '@/app/routes'
import { changeLanguage } from '@/i18n'
import { renderAt, signIn, signOut } from '@/test/render'

describe('legal pages', () => {
  afterEach(async () => {
    await changeLanguage('ar')
  })

  it('shows the privacy policy to a signed-out visitor', async () => {
    signOut()
    renderAt(<AppRoutes />, '/privacy')

    expect(await screen.findByRole('heading', { level: 1, name: 'سياسة الخصوصية' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'المعالجة بالذكاء الاصطناعي' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'privacy@smartmarketing.ps' })).toHaveAttribute(
      'href',
      'mailto:privacy@smartmarketing.ps',
    )
  })

  it('moves between the legal documents', async () => {
    signOut()
    renderAt(<AppRoutes />, '/terms')

    expect(await screen.findByRole('heading', { level: 1, name: 'شروط الاستخدام' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'حذف البيانات' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'حذف البيانات' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'حذف البيانات' })).toHaveAttribute('aria-current', 'page')
  })

  it('shows the English text in English', async () => {
    await changeLanguage('en')
    signOut()
    renderAt(<AppRoutes />, '/data-deletion')

    expect(await screen.findByRole('heading', { level: 1, name: 'Data Deletion' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'What we delete' })).toBeInTheDocument()
  })

  it('stays open for someone signed in', async () => {
    signIn()
    renderAt(<AppRoutes />, '/privacy')

    expect(await screen.findByRole('heading', { level: 1, name: 'سياسة الخصوصية' })).toBeInTheDocument()
  })
})

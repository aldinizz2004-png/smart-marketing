import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { AppRoutes } from '@/app/routes'
import { sessionStore } from '@/auth/session'
import { changeLanguage } from '@/i18n'
import { paged, workspaceRoutes } from '@/test/fixtures'
import { fakeApi, renderAt, signIn } from '@/test/render'

const b = '/api/businesses/b1'

const menu = {
  id: 'k1', businessId: 'b1', sourceType: 'Menu', sourceUrl: null, assetId: null,
  status: { id: 602, code: 'Processed', text: 'جاهز' }, textLength: 30, textPreview: 'لاتيه فستق 14 شيكل',
  extractedText: null, processedAt: '2026-11-20T10:00:00Z', createdAt: '2026-11-20T10:00:00Z',
}

const students = {
  id: 'a1', businessId: 'b1', name: 'طلاب الجامعة', description: 'بعد المحاضرات',
  targetingRules: { ageMin: 18 }, createdAt: '2026-11-20T10:00:00Z',
}

function routes(extra: Parameters<typeof fakeApi>[0] = []) {
  return [
    ...extra,
    ...workspaceRoutes(),
    { path: `${b}/knowledge-sources`, body: paged([menu]) },
    { path: `${b}/audience-segments`, body: paged([students]) },
  ]
}

afterEach(async () => {
  await changeLanguage('ar')
})

describe('knowledge tab', () => {
  it('lists what the AI knows and adds pasted text', async () => {
    signIn('Owner')
    const { calls } = fakeApi(routes([{ method: 'POST', path: `${b}/knowledge-sources`, status: 201, body: menu }]))
    renderAt(<AppRoutes />, '/settings?tab=knowledge')

    expect(await screen.findByText('لاتيه فستق 14 شيكل')).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('النوع'), 'Guidelines')
    await userEvent.type(screen.getByLabelText('النص'), 'نحكي بلهجة نابلسية')
    await userEvent.click(screen.getByRole('button', { name: 'أضف' }))

    await waitFor(() =>
      expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ sourceType: 'Guidelines', text: 'نحكي بلهجة نابلسية' }),
    )
    expect(await screen.findByText('تمت الإضافة. سيستخدمها الذكاء الاصطناعي في المنشورات القادمة.')).toBeInTheDocument()
  })

  it('does not send empty text', async () => {
    signIn('Owner')
    const { calls } = fakeApi(routes())
    renderAt(<AppRoutes />, '/settings?tab=knowledge')

    await userEvent.click(await screen.findByRole('button', { name: 'أضف' }))

    expect(await screen.findByText('هذا الحقل مطلوب')).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'POST')).toBe(false)
  })

  it('stops the AI from using a source', async () => {
    signIn('Owner')
    const { calls } = fakeApi(
      routes([{ method: 'PATCH', path: `${b}/knowledge-sources/k1/status`, body: { ...menu, status: { id: 604, code: 'Disabled', text: 'موقوف' } } }]),
    )
    renderAt(<AppRoutes />, '/settings?tab=knowledge')

    await userEvent.click(await screen.findByRole('button', { name: 'أوقف استخدامها' }))

    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ status: 'Disabled' }))
  })

  it('deletes a source after confirming', async () => {
    signIn('Owner')
    const { calls } = fakeApi(routes([{ method: 'DELETE', path: `${b}/knowledge-sources/k1`, status: 204 }]))
    renderAt(<AppRoutes />, '/settings?tab=knowledge')

    await userEvent.click(await screen.findByRole('button', { name: 'احذف' }))
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'حذف' }))

    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.url.endsWith('/knowledge-sources/k1'))).toBe(true))
  })

  it('is read-only for a viewer', async () => {
    signIn('Viewer')
    fakeApi(routes())
    renderAt(<AppRoutes />, '/settings?tab=knowledge')

    expect(await screen.findByText('لاتيه فستق 14 شيكل')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'أضف' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'أوقف استخدامها' })).not.toBeInTheDocument()
  })
})

describe('audience tab', () => {
  it('adds a customer group', async () => {
    signIn('Owner')
    const { calls } = fakeApi(routes([{ method: 'POST', path: `${b}/audience-segments`, status: 201, body: students }]))
    renderAt(<AppRoutes />, '/settings?tab=audience')

    await userEvent.type(await screen.findByLabelText('اسم المجموعة'), 'عائلات')
    await userEvent.click(screen.getByRole('button', { name: 'أضف المجموعة' }))

    await waitFor(() => expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ name: 'عائلات', description: null }))
    expect(await screen.findByText('تمت إضافة المجموعة')).toBeInTheDocument()
  })

  it('edits a group and keeps its targeting rules', async () => {
    signIn('Owner')
    const { calls } = fakeApi(routes([{ method: 'PUT', path: `${b}/audience-segments/a1`, body: students }]))
    renderAt(<AppRoutes />, '/settings?tab=audience')

    await userEvent.click(await screen.findByRole('button', { name: 'عدّل طلاب الجامعة' }))
    const dialog = await screen.findByRole('dialog')
    const name = screen.getAllByLabelText('اسم المجموعة').find((el) => dialog.contains(el))!
    await userEvent.clear(name)
    await userEvent.type(name, 'طلاب')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() =>
      expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ name: 'طلاب', description: 'بعد المحاضرات', targetingRules: { ageMin: 18 } }),
    )
  })
})

describe('profile tab', () => {
  it('saves the name and switches the language', async () => {
    signIn('Editor')
    const { calls } = fakeApi(
      routes([{ method: 'PATCH', path: '/api/me', body: { id: 'u1', email: 'sara@test.local', fullName: 'Sara H', preferredLanguage: 'en' } }]),
    )
    renderAt(<AppRoutes />, '/settings?tab=profile')

    const name = await screen.findByLabelText('الاسم الكامل')
    expect(screen.getByDisplayValue('sara@test.local')).toHaveAttribute('readonly')
    await userEvent.clear(name)
    await userEvent.type(name, 'Sara H')
    await userEvent.selectOptions(screen.getByLabelText('اللغة'), 'en')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ fullName: 'Sara H', preferredLanguage: 'en' }))
    expect(await screen.findByText('Saved')).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('ltr')
    const state = sessionStore.get()
    expect(state.status === 'authenticated' && state.session.user.fullName).toBe('Sara H')
  })

  it('opens from the user menu', async () => {
    signIn('Owner')
    fakeApi(routes())
    renderAt(<AppRoutes />, '/settings')

    await userEvent.click(await screen.findByRole('button', { name: /Sara Haddad/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'ملفي الشخصي' }))

    expect(await screen.findByLabelText('الاسم الكامل')).toHaveValue('Sara Haddad')
  })

  it('signs out of every device after confirming', async () => {
    signIn('Owner')
    const { calls } = fakeApi(
      routes([
        { method: 'POST', path: '/api/auth/logout-all', body: { sessionsEnded: 3 } },
        { method: 'POST', path: '/api/auth/logout', status: 204 },
      ]),
    )
    renderAt(<AppRoutes />, '/settings?tab=profile')

    await userEvent.click(await screen.findByRole('button', { name: 'الخروج من كل الأجهزة' }))
    const buttons = screen.getAllByRole('button', { name: 'الخروج من كل الأجهزة' })
    await userEvent.click(buttons[buttons.length - 1]!)

    await waitFor(() => expect(calls.some((c) => c.url === '/api/auth/logout-all')).toBe(true))
    await waitFor(() => expect(sessionStore.get().status).toBe('anonymous'))
  })
})

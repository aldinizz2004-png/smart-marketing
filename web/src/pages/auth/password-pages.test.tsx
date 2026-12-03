import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '@/app/routes'
import { sessionStore } from '@/auth/session'
import { workspaceRoutes } from '@/test/fixtures'
import { fakeApi, renderAt, signIn, signOut } from '@/test/render'

const authResponse = {
  accessToken: 'new-token',
  expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
  user: { id: 'u1', email: 'sara@test.local', fullName: 'Sara Haddad', preferredLanguage: 'ar' },
  tenant: { id: 't1', name: 'Sara Cafe', role: 'Owner' },
}

describe('forgot password', () => {
  it('is reachable from the sign-in page', async () => {
    signOut()
    fakeApi([])
    renderAt(<AppRoutes />, '/login')

    await userEvent.click(screen.getByRole('link', { name: 'نسيت كلمة المرور؟' }))

    expect(await screen.findByRole('button', { name: 'أرسل الرابط' })).toBeInTheDocument()
  })

  it('sends the email and says the same thing whether or not it has an account', async () => {
    signOut()
    const { calls } = fakeApi([{ method: 'POST', path: '/api/auth/forgot-password', status: 202 }])
    renderAt(<AppRoutes />, '/forgot-password')

    await userEvent.type(screen.getByLabelText('البريد الإلكتروني'), 'sara@test.local')
    await userEvent.click(screen.getByRole('button', { name: 'أرسل الرابط' }))

    expect(await screen.findByText('إذا كان هناك حساب على sara@test.local، فالرابط في طريقه إليك.')).toBeInTheDocument()
    expect(calls[0]?.body).toEqual({ email: 'sara@test.local' })
  })

  it('checks the email before sending', async () => {
    signOut()
    const { calls } = fakeApi([])
    renderAt(<AppRoutes />, '/forgot-password')

    await userEvent.type(screen.getByLabelText('البريد الإلكتروني'), 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: 'أرسل الرابط' }))

    expect(await screen.findByText('اكتب بريداً إلكترونياً صحيحاً')).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })
})

describe('reset password', () => {
  it('saves the new password and sends the user to sign in', async () => {
    signOut()
    const { calls } = fakeApi([{ method: 'POST', path: '/api/auth/reset-password', status: 204 }])
    renderAt(<AppRoutes />, '/reset-password?token=abc%2B1')

    await userEvent.type(screen.getByLabelText('كلمة المرور الجديدة'), 'newpass12')
    await userEvent.type(screen.getByLabelText('اكتبها مرة أخرى'), 'newpass12')
    await userEvent.click(screen.getByRole('button', { name: 'احفظ كلمة المرور الجديدة' }))

    expect(await screen.findByText('تم تغيير كلمة المرور. سجّل الدخول بالجديدة.')).toBeInTheDocument()
    expect(calls[0]?.body).toEqual({ token: 'abc+1', newPassword: 'newpass12' })
  })

  it('refuses two different passwords', async () => {
    signOut()
    const { calls } = fakeApi([])
    renderAt(<AppRoutes />, '/reset-password?token=abc')

    await userEvent.type(screen.getByLabelText('كلمة المرور الجديدة'), 'newpass12')
    await userEvent.type(screen.getByLabelText('اكتبها مرة أخرى'), 'newpass13')
    await userEvent.click(screen.getByRole('button', { name: 'احفظ كلمة المرور الجديدة' }))

    expect(await screen.findByText('كلمتا المرور غير متطابقتين')).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })

  it('offers a new link when this one is used or expired', async () => {
    signOut()
    fakeApi([
      { method: 'POST', path: '/api/auth/reset-password', status: 400, body: { title: 'Bad request', detail: 'This reset link is invalid or has expired.' } },
    ])
    renderAt(<AppRoutes />, '/reset-password?token=old')

    await userEvent.type(screen.getByLabelText('كلمة المرور الجديدة'), 'newpass12')
    await userEvent.type(screen.getByLabelText('اكتبها مرة أخرى'), 'newpass12')
    await userEvent.click(screen.getByRole('button', { name: 'احفظ كلمة المرور الجديدة' }))

    expect(await screen.findByText('هذا الرابط لم يعد صالحاً')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'أرسل لي رابطاً جديداً' })).toHaveAttribute('href', '/forgot-password')
  })

  it('says the link is broken when it has no token', async () => {
    signOut()
    fakeApi([])
    renderAt(<AppRoutes />, '/reset-password')

    expect(await screen.findByText('هذا الرابط لم يعد صالحاً')).toBeInTheDocument()
  })
})

describe('change password', () => {
  it('changes it and signs this device back in with the new one', async () => {
    signIn('Owner')
    const { calls } = fakeApi([
      { method: 'POST', path: '/api/auth/change-password', status: 204 },
      { method: 'POST', path: '/api/auth/login', body: authResponse },
      ...workspaceRoutes(),
    ])
    renderAt(<AppRoutes />, '/settings?tab=profile')

    await userEvent.type(await screen.findByLabelText('كلمة المرور الحالية'), 'oldpass12')
    await userEvent.type(screen.getByLabelText('كلمة المرور الجديدة'), 'newpass12')
    await userEvent.type(screen.getByLabelText('اكتبها مرة أخرى'), 'newpass12')
    await userEvent.click(screen.getByRole('button', { name: 'غيّر كلمة المرور' }))

    expect(await screen.findByText('تم تغيير كلمة المرور')).toBeInTheDocument()
    expect(calls.find((c) => c.url === '/api/auth/change-password')?.body).toEqual({ currentPassword: 'oldpass12', newPassword: 'newpass12' })
    expect(calls.find((c) => c.url === '/api/auth/login')?.body).toEqual({ email: 'sara@test.local', password: 'newpass12', tenantId: 't1' })
    const state = sessionStore.get()
    expect(state.status === 'authenticated' && state.session.accessToken).toBe('new-token')
  })

  it('says so when the current password is wrong', async () => {
    signIn('Owner')
    fakeApi([
      { method: 'POST', path: '/api/auth/change-password', status: 400, body: { title: 'Bad request', detail: 'The current password is wrong.' } },
      ...workspaceRoutes(),
    ])
    renderAt(<AppRoutes />, '/settings?tab=profile')

    await userEvent.type(await screen.findByLabelText('كلمة المرور الحالية'), 'wrong123')
    await userEvent.type(screen.getByLabelText('كلمة المرور الجديدة'), 'newpass12')
    await userEvent.type(screen.getByLabelText('اكتبها مرة أخرى'), 'newpass12')
    await userEvent.click(screen.getByRole('button', { name: 'غيّر كلمة المرور' }))

    expect(await screen.findByText('كلمة المرور الحالية غير صحيحة')).toBeInTheDocument()
    await waitFor(() => expect(sessionStore.get().status).toBe('authenticated'))
  })
})

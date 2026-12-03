import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '@/app/routes'
import { activeSubscription, paged, plans, tenantWithAccess, tenantWithoutAccess } from '@/test/fixtures'
import { fakeApi, renderAt, signIn } from '@/test/render'

const pending = {
  id: 's9', plan: 'Pro', duration: 'OneMonth', price: 45, currency: 'USD', maxPostsPerDay: 10,
  startsAt: '2026-11-06T00:00:00Z', endsAt: '2026-12-06T00:00:00Z', status: { id: 301, code: 'Pending', text: 'بانتظار الدفع' }, grantsAccessNow: false,
}

const endedTrial = { ...activeSubscription, id: 't0', plan: 'Basic', price: 0, isTrial: true, grantsAccessNow: false }

describe('onboarding', () => {
  it('sends an owner without access from the app to the plan step', async () => {
    signIn('Owner')
    fakeApi([
      { path: '/api/tenant', body: tenantWithoutAccess },
      { path: '/api/plans', body: plans },
      { path: '/api/tenant/subscriptions', body: paged([]) },
    ])
    renderAt(<AppRoutes />, '/')

    expect(await screen.findByRole('heading', { name: 'اختر باقتك' })).toBeInTheDocument()
    expect(await screen.findAllByRole('button', { name: 'اختر الباقة' })).toHaveLength(3)
  })

  it('offers the free trial to an account that never had one, then asks for the shop', async () => {
    signIn('Owner')
    let started = false
    const { calls } = fakeApi([
      { path: '/api/tenant', body: () => (started ? tenantWithAccess : tenantWithoutAccess) },
      { path: '/api/plans', body: plans },
      { path: '/api/tenant/subscriptions', body: () => paged([]) },
      { method: 'POST', path: '/api/tenant/subscriptions/trial', status: 201, body: () => ((started = true), { ...endedTrial, grantsAccessNow: true }) },
      { path: '/api/businesses', body: paged([]) },
    ])
    renderAt(<AppRoutes />, '/onboarding')

    await userEvent.click(await screen.findByRole('button', { name: 'ابدأ التجربة المجانية' }))

    expect(await screen.findByRole('heading', { name: 'عرّفنا على محلك' })).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'POST' && c.url === '/api/tenant/subscriptions/trial')).toBe(true)
  })

  it('after the trial, asks for a plan and waits for the payment to be confirmed', async () => {
    signIn('Owner')
    let asked = false
    const { calls } = fakeApi([
      { path: '/api/tenant', body: tenantWithoutAccess },
      { path: '/api/plans', body: plans },
      { path: '/api/tenant/subscriptions', body: () => paged(asked ? [pending, endedTrial] : [endedTrial]) },
      { method: 'POST', path: '/api/tenant/subscriptions', status: 201, body: () => ((asked = true), pending) },
    ])
    renderAt(<AppRoutes />, '/onboarding')

    expect(await screen.findByRole('heading', { name: 'اختر باقة لتكمل' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'ابدأ التجربة المجانية' })).not.toBeInTheDocument()

    const choose = await screen.findAllByRole('button', { name: 'اختر الباقة' })
    await userEvent.click(choose[1]!)
    expect(await screen.findByRole('heading', { name: 'خطوة أخيرة: الدفع' })).toBeInTheDocument()
    expect(screen.getByText('بانتظار دفعتك')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(calls.find((c) => c.method === 'POST' && c.url === '/api/tenant/subscriptions')!.body).toEqual({ plan: 'Pro', duration: 'OneMonth' })
    expect(calls.some((c) => c.url.endsWith('/activate'))).toBe(false)
  })

  it('tells a team member to ask the owner instead of showing prices', async () => {
    signIn('Editor')
    fakeApi([{ path: '/api/tenant', body: tenantWithoutAccess }])
    renderAt(<AppRoutes />, '/onboarding')

    expect(await screen.findByText('مالك الحساب فقط يستطيع تفعيل الاشتراك. اطلب منه إكماله.')).toBeInTheDocument()
  })
})

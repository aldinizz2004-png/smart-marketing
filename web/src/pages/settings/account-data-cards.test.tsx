import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { RequireAuth } from '@/auth/guards'
import { sessionStore } from '@/auth/session'
import ar from '@/i18n/locales/ar.json'
import { fakeApi, renderAt, signIn } from '@/test/render'
import { ProfileTab } from './profile-tab'

const text = ar.settings.profile

afterEach(() => vi.unstubAllGlobals())

describe('account data', () => {
  it('deletes the whole account for the owner after the password is typed', async () => {
    signIn('Owner')
    const { calls } = fakeApi([{ method: 'POST', path: '/api/me/delete', status: 204 }])
    renderAt(<RequireAuth><ProfileTab /></RequireAuth>)

    await userEvent.click(screen.getByRole('button', { name: text.delete.owner.button }))
    const confirm = screen.getByRole('button', { name: text.delete.owner.confirm })
    expect(confirm).toBeDisabled()

    await userEvent.type(screen.getByLabelText(text.delete.password), 'Passw0rd!234')
    await userEvent.click(confirm)

    await waitFor(() => expect(calls.find((c) => c.url === '/api/me/delete')?.body).toEqual({ password: 'Passw0rd!234' }))
    await waitFor(() => expect(sessionStore.get().status).toBe('anonymous'))
  })

  it('says the password is wrong and stays signed in', async () => {
    signIn('Owner')
    fakeApi([{ method: 'POST', path: '/api/me/delete', status: 400, body: { title: 'Bad request', detail: 'The password is wrong.' } }])
    renderAt(<RequireAuth><ProfileTab /></RequireAuth>)

    await userEvent.click(screen.getByRole('button', { name: text.delete.owner.button }))
    await userEvent.type(screen.getByLabelText(text.delete.password), 'nope')
    await userEvent.click(screen.getByRole('button', { name: text.delete.owner.confirm }))

    expect(await screen.findByText(text.wrongPassword)).toBeInTheDocument()
    expect(sessionStore.get().status).toBe('authenticated')
  })

  it('offers to leave instead of delete to a member of someone else’s account', () => {
    signIn('Editor')
    fakeApi([])
    renderAt(<RequireAuth><ProfileTab /></RequireAuth>)

    expect(screen.getByRole('button', { name: text.delete.member.button })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.delete.owner.button })).not.toBeInTheDocument()
  })

  it('downloads the data file', async () => {
    signIn('Owner')
    const { calls } = fakeApi([{ path: '/api/me/export', body: { account: { email: 'sara@test.local' } } }])
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }))
    renderAt(<RequireAuth><ProfileTab /></RequireAuth>)

    await userEvent.click(screen.getByRole('button', { name: text.dataDownload }))

    await waitFor(() => expect(calls.some((c) => c.url === '/api/me/export')).toBe(true))
    expect(await screen.findByText(text.dataDownloaded)).toBeInTheDocument()
  })
})

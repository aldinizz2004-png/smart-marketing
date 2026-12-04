import { useQueryClient } from '@tanstack/react-query'
import { Download, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ApiError } from '@/api/errors'
import { deleteAccount, downloadMyData } from '@/auth/auth-api'
import { useSession } from '@/auth/use-session'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { Spinner } from '@/components/ui/spinner'
import { useToast } from '@/components/ui/toast-context'
import { describeError, type ErrorText } from '@/lib/error-message'

export function AccountDataCards() {
  return (
    <>
      <ExportCard />
      <DeleteCard />
    </>
  )
}

function ExportCard() {
  const { t } = useTranslation()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function download() {
    setBusy(true)
    try {
      await downloadMyData()
      toast.success(t('settings.profile.dataDownloaded'))
    } catch (error) {
      toast.error(error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-3 p-6">
      <div>
        <h2 className="text-xl font-bold">{t('settings.profile.dataTitle')}</h2>
        <p className="mt-1 text-sm text-muted">{t('settings.profile.dataSubtitle')}</p>
      </div>
      <Button variant="secondary" onClick={() => void download()} disabled={busy}>
        {busy ? <Spinner /> : <Download aria-hidden />}
        {t('settings.profile.dataDownload')}
      </Button>
    </Card>
  )
}

function DeleteCard() {
  const { t } = useTranslation()
  const session = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isOwner = session.tenant.role === 'Owner'
  const kind = isOwner ? 'owner' : 'member'

  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<ErrorText | null>(null)

  function close() {
    if (busy) return
    setOpen(false)
    setPassword('')
    setFailure(null)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!password) return
    setBusy(true)
    setFailure(null)
    try {
      await deleteAccount(password)
      queryClient.clear()
      navigate('/', { replace: true })
    } catch (error) {
      setFailure(
        error instanceof ApiError && error.status === 400 && !error.firstFieldError()
          ? { title: t('settings.profile.wrongPassword'), detail: null }
          : describeError(error, t),
      )
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-3 border-danger/40 p-6">
      <div>
        <h2 className="text-xl font-bold">{t(`settings.profile.delete.${kind}.title`)}</h2>
        <p className="mt-1 text-sm text-muted">{t(`settings.profile.delete.${kind}.subtitle`)}</p>
      </div>
      <Button variant="danger" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden />
        {t(`settings.profile.delete.${kind}.button`)}
      </Button>

      <Dialog
        open={open}
        onClose={close}
        title={t(`settings.profile.delete.${kind}.dialogTitle`)}
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>{t('common.cancel')}</Button>
            <Button type="submit" form="delete-account-form" variant="danger" disabled={busy || !password}>
              {busy && <Spinner />}
              {t(`settings.profile.delete.${kind}.confirm`)}
            </Button>
          </>
        }
      >
        <form id="delete-account-form" onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
          <p className="text-muted">{t(`settings.profile.delete.${kind}.dialogBody`)}</p>
          {failure && <Alert title={failure.title}>{failure.detail}</Alert>}
          <Field label={t('settings.profile.delete.password')}>
            <PasswordInput autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </Field>
        </form>
      </Dialog>
    </Card>
  )
}

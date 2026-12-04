import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { ApiError } from '@/api/errors'
import { changePassword, logoutEverywhere } from '@/auth/auth-api'
import { useSession } from '@/auth/use-session'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { useToast } from '@/components/ui/toast-context'
import { useUpdateProfile } from '@/features/settings/api'
import { changeLanguage } from '@/i18n'
import { describeError, type ErrorText } from '@/lib/error-message'
import { newPassword } from '@/lib/password'
import { AccountDataCards } from './account-data-cards'

const schema = z.object({
  fullName: z.string().trim().min(1, 'validation.required').max(200, 'validation.tooLong'),
  preferredLanguage: z.enum(['ar', 'en']),
})

type Values = z.infer<typeof schema>

export function ProfileTab() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const session = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const update = useUpdateProfile()
  const [confirmingLogout, setConfirmingLogout] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: session.user.fullName ?? '',
      preferredLanguage: session.user.preferredLanguage === 'en' ? 'en' : 'ar',
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync(values)
      await changeLanguage(values.preferredLanguage)
      toast.success(i18n.t('common.saved'))
    } catch (error) {
      toast.error(error)
    }
  })

  async function signOutEverywhere() {
    setLoggingOut(true)
    try {
      await logoutEverywhere()
      queryClient.clear()
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(error)
      setLoggingOut(false)
      setConfirmingLogout(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-6">
        <div>
          <h2 className="text-xl font-bold">{t('settings.profile.title')}</h2>
          <p className="mt-1 text-sm text-muted">{t('settings.profile.subtitle')}</p>
        </div>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <Field label={t('settings.profile.fullName')} error={formState.errors.fullName?.message}>
            <Input autoComplete="name" {...register('fullName')} />
          </Field>
          <Field label={t('settings.profile.email')} hint={t('settings.profile.emailHint')}>
            <Input value={session.user.email} readOnly dir="ltr" />
          </Field>
          <Field label={t('settings.profile.language')}>
            <Select {...register('preferredLanguage')}>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={formState.isSubmitting}>
              {formState.isSubmitting && <Spinner />}
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Card>

      <ChangePasswordCard />

      <Card className="space-y-3 p-6">
        <div>
          <h2 className="text-xl font-bold">{t('settings.profile.sessionsTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{t('settings.profile.sessionsSubtitle')}</p>
        </div>
        <Button variant="secondary" onClick={() => setConfirmingLogout(true)}>
          <LogOut aria-hidden />
          {t('settings.profile.logoutAll')}
        </Button>
      </Card>

      <AccountDataCards />

      <ConfirmDialog
        open={confirmingLogout}
        title={t('settings.profile.logoutAllConfirm')}
        description={t('settings.profile.logoutAllDescription')}
        confirmLabel={t('settings.profile.logoutAll')}
        danger
        busy={loggingOut}
        onClose={() => setConfirmingLogout(false)}
        onConfirm={() => void signOutEverywhere()}
      />
    </div>
  )
}

const passwordSchema = z
  .object({
    current: z.string().min(1, 'validation.required'),
    password: newPassword,
    confirm: z.string().min(1, 'validation.required'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'validation.passwordsDiffer' })

type PasswordValues = z.infer<typeof passwordSchema>

function ChangePasswordCard() {
  const { t } = useTranslation()
  const toast = useToast()
  const [failure, setFailure] = useState<ErrorText | null>(null)
  const { register, handleSubmit, reset, formState } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current: '', password: '', confirm: '' },
  })

  const submit = handleSubmit(async (values) => {
    setFailure(null)
    try {
      await changePassword(values.current, values.password)
      reset()
      toast.success(t('settings.profile.passwordChanged'))
    } catch (error) {
      setFailure(
        error instanceof ApiError && error.status === 400 && !error.firstFieldError()
          ? { title: t('settings.profile.wrongPassword'), detail: null }
          : describeError(error, t),
      )
    }
  })

  return (
    <Card className="space-y-4 p-6">
      <div>
        <h2 className="text-xl font-bold">{t('settings.profile.passwordTitle')}</h2>
        <p className="mt-1 text-sm text-muted">{t('settings.profile.passwordSubtitle')}</p>
      </div>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        {failure && (
          <div className="sm:col-span-2">
            <Alert title={failure.title}>{failure.detail}</Alert>
          </div>
        )}
        <div className="sm:col-span-2 sm:w-1/2 sm:pe-2">
          <Field label={t('settings.profile.currentPassword')} error={formState.errors.current?.message}>
            <PasswordInput autoComplete="current-password" {...register('current')} />
          </Field>
        </div>
        <Field label={t('auth.reset.newPassword')} hint={t('auth.passwordHint')} error={formState.errors.password?.message}>
          <PasswordInput autoComplete="new-password" {...register('password')} />
        </Field>
        <Field label={t('auth.reset.confirm')} error={formState.errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" {...register('confirm')} />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" variant="secondary" disabled={formState.isSubmitting}>
            {formState.isSubmitting && <Spinner />}
            {t('settings.profile.changePassword')}
          </Button>
        </div>
      </form>
    </Card>
  )
}

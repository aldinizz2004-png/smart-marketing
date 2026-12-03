import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { ApiError } from '@/api/errors'
import { resetPassword } from '@/auth/auth-api'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { Spinner } from '@/components/ui/spinner'
import { describeError, type ErrorText } from '@/lib/error-message'
import { newPassword } from '@/lib/password'
import { AuthLayout } from './auth-layout'

const schema = z
  .object({ password: newPassword, confirm: z.string().min(1, 'validation.required') })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'validation.passwordsDiffer' })

type Values = z.infer<typeof schema>

export function ResetPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [failure, setFailure] = useState<ErrorText | null>(null)
  const [linkBroken, setLinkBroken] = useState(token === '')
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async ({ password }) => {
    setFailure(null)
    try {
      await resetPassword(token, password)
      navigate('/login', { replace: true, state: { passwordReset: true } })
    } catch (error) {
      if (error instanceof ApiError && error.status === 400 && !error.firstFieldError()) setLinkBroken(true)
      else setFailure(describeError(error, t))
    }
  })

  if (linkBroken) {
    return (
      <AuthLayout title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')}>
        <div className="space-y-5">
          <Alert title={t('auth.reset.badLink')}>{t('auth.reset.badLinkHint')}</Alert>
          <Link
            to="/forgot-password"
            className="block text-center text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400"
          >
            {t('auth.reset.askAgain')}
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {failure && <Alert title={failure.title}>{failure.detail}</Alert>}
        <Field label={t('auth.reset.newPassword')} hint={t('auth.passwordHint')} error={formState.errors.password?.message}>
          <PasswordInput autoComplete="new-password" {...register('password')} />
        </Field>
        <Field label={t('auth.reset.confirm')} error={formState.errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" {...register('confirm')} />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={formState.isSubmitting}>
          {formState.isSubmitting && <Spinner />}
          {t('auth.reset.submit')}
        </Button>
      </form>
    </AuthLayout>
  )
}

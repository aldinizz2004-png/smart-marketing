import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { z } from 'zod'
import { forgotPassword } from '@/auth/auth-api'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { describeError, type ErrorText } from '@/lib/error-message'
import { AuthLayout } from './auth-layout'

const schema = z.object({
  email: z.string().trim().min(1, 'validation.required').email('validation.email').max(256, 'validation.tooLong'),
})

type Values = z.infer<typeof schema>

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [failure, setFailure] = useState<ErrorText | null>(null)
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async ({ email }) => {
    setFailure(null)
    try {
      await forgotPassword(email)
      setSentTo(email)
    } catch (error) {
      setFailure(describeError(error, t))
    }
  })

  const backToLogin = (
    <p className="text-center text-sm text-muted">
      <Link to="/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
        {t('auth.forgot.backToLogin')}
      </Link>
    </p>
  )

  if (sentTo) {
    return (
      <AuthLayout title={t('auth.forgot.sentTitle')} subtitle={t('auth.forgot.subtitle')}>
        <div className="space-y-5">
          <Alert tone="success" title={t('auth.forgot.sent', { email: sentTo })}>
            {t('auth.forgot.sentHint')}
          </Alert>
          {backToLogin}
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {failure && <Alert title={failure.title}>{failure.detail}</Alert>}
        <Field label={t('auth.email')} error={formState.errors.email?.message}>
          <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={formState.isSubmitting}>
          {formState.isSubmitting && <Spinner />}
          {t('auth.forgot.submit')}
        </Button>
        {backToLogin}
      </form>
    </AuthLayout>
  )
}

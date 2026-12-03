import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { can } from '@/auth/roles'
import { useSession } from '@/auth/use-session'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ErrorState } from '@/components/error-state'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SectionSpinner, Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast-context'
import {
  useAddAudienceSegment,
  useAudienceSegments,
  useDeleteAudienceSegment,
  useUpdateAudienceSegment,
  type AudienceSegment,
} from '@/features/settings/api'
import { useWorkspace } from '@/features/workspace/workspace-context'

const schema = z.object({
  name: z.string().trim().min(1, 'validation.required').max(150, 'validation.tooLong'),
  description: z.string().trim().max(1000, 'validation.tooLong'),
})

type Values = z.infer<typeof schema>

const toBody = (v: Values) => ({ name: v.name, description: v.description === '' ? null : v.description })

export function AudienceTab() {
  const { t } = useTranslation()
  const toast = useToast()
  const session = useSession()
  const { businessId } = useWorkspace()
  const canEdit = can(session.tenant.role, 'edit')
  const segments = useAudienceSegments(businessId)
  const add = useAddAudienceSegment(businessId)
  const remove = useDeleteAudienceSegment(businessId)
  const [editing, setEditing] = useState<AudienceSegment | null>(null)
  const [deleting, setDeleting] = useState<AudienceSegment | null>(null)

  const { register, handleSubmit, reset, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '' },
  })

  const submit = handleSubmit((values) =>
    add.mutateAsync(toBody(values)).then(
      () => {
        toast.success(t('settings.audience.added'))
        reset()
      },
      (error) => toast.error(error),
    ),
  )

  const items = segments.data?.items ?? []

  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-6">
        <div>
          <h2 className="text-xl font-bold">{t('settings.audience.title')}</h2>
          <p className="mt-1 text-sm text-muted">{t('settings.audience.subtitle')}</p>
        </div>

        {segments.isPending ? (
          <SectionSpinner />
        ) : segments.isError ? (
          <ErrorState error={segments.error} onRetry={() => void segments.refetch()} />
        ) : items.length === 0 ? (
          <p className="text-sm text-muted">{t('settings.audience.none')}</p>
        ) : (
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {items.map((segment) => (
              <li key={segment.id} className="flex flex-wrap items-start gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p dir="auto" className="font-semibold [overflow-wrap:anywhere]">{segment.name}</p>
                  {segment.description && (
                    <p dir="auto" className="text-sm text-muted [overflow-wrap:anywhere]">{segment.description}</p>
                  )}
                </div>
                {canEdit && (
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={t('settings.audience.editNamed', { name: segment.name })}
                      onClick={() => setEditing(segment)}
                    >
                      <Pencil aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={t('settings.audience.deleteNamed', { name: segment.name })}
                      onClick={() => setDeleting(segment)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {canEdit && (
          <form onSubmit={submit} className="space-y-4 border-t border-line pt-4" noValidate>
            <Field label={t('settings.audience.name')} hint={t('settings.audience.nameHint')} error={formState.errors.name?.message}>
              <Input dir="auto" {...register('name')} />
            </Field>
            <Field label={t('settings.audience.description')} optional error={formState.errors.description?.message}>
              <Textarea rows={3} dir="auto" {...register('description')} />
            </Field>
            <Button type="submit" variant="secondary" disabled={add.isPending}>
              {add.isPending ? <Spinner /> : <Plus aria-hidden />}
              {t('settings.audience.add')}
            </Button>
          </form>
        )}
      </Card>

      {editing && <EditSegmentDialog businessId={businessId} segment={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={deleting !== null}
        title={t('settings.audience.deleteConfirm', { name: deleting?.name })}
        confirmLabel={t('common.remove')}
        danger
        busy={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          remove.mutate(deleting?.id ?? '', {
            onSuccess: () => {
              toast.success(t('settings.audience.deleted'))
              setDeleting(null)
            },
            onError: (e) => {
              toast.error(e)
              setDeleting(null)
            },
          })
        }
      />
    </div>
  )
}

function EditSegmentDialog({ businessId, segment, onClose }: { businessId: string; segment: AudienceSegment; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const update = useUpdateAudienceSegment(businessId)
  const { register, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: segment.name ?? '', description: segment.description ?? '' },
  })

  const submit = handleSubmit((values) =>
    update.mutateAsync({ id: segment.id!, ...toBody(values), targetingRules: segment.targetingRules ?? null }).then(
      () => {
        toast.success(t('common.saved'))
        onClose()
      },
      (error) => toast.error(error),
    ),
  )

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('settings.audience.edit')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="edit-segment-form" disabled={update.isPending}>
            {update.isPending && <Spinner />}
            {t('common.save')}
          </Button>
        </>
      }
    >
      <form id="edit-segment-form" onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t('settings.audience.name')} error={formState.errors.name?.message}>
          <Input dir="auto" {...register('name')} />
        </Field>
        <Field label={t('settings.audience.description')} optional error={formState.errors.description?.message}>
          <Textarea rows={3} dir="auto" {...register('description')} />
        </Field>
      </form>
    </Dialog>
  )
}

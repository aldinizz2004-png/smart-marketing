import { zodResolver } from '@hookform/resolvers/zod'
import { FileText, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { can } from '@/auth/roles'
import { useSession } from '@/auth/use-session'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ErrorState } from '@/components/error-state'
import { StatusBadge } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Select } from '@/components/ui/select'
import { SectionSpinner, Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast-context'
import {
  knowledgeSourceTypes,
  useAddKnowledgeSource,
  useDeleteKnowledgeSource,
  useKnowledgeSources,
  useSetKnowledgeSourceStatus,
  type KnowledgeSource,
} from '@/features/settings/api'
import { useWorkspace } from '@/features/workspace/workspace-context'
import { formatDate } from '@/lib/format'

const maxTextLength = 50_000
const maxFileBytes = 1_000_000

const schema = z.object({
  sourceType: z.enum(['Menu', 'Guidelines', 'Website', 'HistoricalPost', 'Other']),
  text: z.string().trim().min(1, 'validation.required').max(maxTextLength, 'validation.tooLong'),
})

type Values = z.infer<typeof schema>

export function KnowledgeTab() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const session = useSession()
  const { businessId } = useWorkspace()
  const canEdit = can(session.tenant.role, 'edit')
  const sources = useKnowledgeSources(businessId)
  const add = useAddKnowledgeSource(businessId)
  const setStatus = useSetKnowledgeSourceStatus(businessId)
  const remove = useDeleteKnowledgeSource(businessId)
  const [deleting, setDeleting] = useState<KnowledgeSource | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const { register, handleSubmit, reset, setValue, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { sourceType: 'Menu', text: '' },
  })

  const submit = handleSubmit((values) =>
    add.mutateAsync(values).then(
      () => {
        toast.success(t('settings.knowledge.added'))
        reset({ sourceType: values.sourceType, text: '' })
      },
      (error) => toast.error(error),
    ),
  )

  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > maxFileBytes) {
      toast.error(t('settings.knowledge.fileTooBig'))
      return
    }
    const text = await file.text()
    setValue('text', text.slice(0, maxTextLength), { shouldValidate: true, shouldDirty: true })
  }

  const items = sources.data?.items ?? []

  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-6">
        <div>
          <h2 className="text-xl font-bold">{t('settings.knowledge.title')}</h2>
          <p className="mt-1 text-sm text-muted">{t('settings.knowledge.subtitle')}</p>
        </div>

        {sources.isPending ? (
          <SectionSpinner />
        ) : sources.isError ? (
          <ErrorState error={sources.error} onRetry={() => void sources.refetch()} />
        ) : items.length === 0 ? (
          <p className="text-sm text-muted">{t('settings.knowledge.none')}</p>
        ) : (
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {items.map((source) => {
              const disabled = source.status?.code === 'Disabled'
              return (
                <li key={source.id} className="flex flex-wrap items-start gap-3 p-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{t(`settings.knowledge.types.${source.sourceType ?? 'Other'}`)}</Badge>
                      <StatusBadge status={source.status} />
                      <span className="text-xs text-muted">{formatDate(source.createdAt, i18n.language)}</span>
                    </div>
                    {source.sourceUrl && (
                      <p dir="ltr" className="text-sm text-muted [overflow-wrap:anywhere]">{source.sourceUrl}</p>
                    )}
                    {source.textPreview && (
                      <p dir="auto" className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{source.textPreview}</p>
                    )}
                    {source.status?.code === 'Pending' && !source.textPreview && (
                      <p className="text-xs text-muted">{t('settings.knowledge.pendingHint')}</p>
                    )}
                  </div>
                  {canEdit && (
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={setStatus.isPending}
                        onClick={() =>
                          setStatus.mutate(
                            { id: source.id!, status: disabled ? 'Pending' : 'Disabled' },
                            {
                              onSuccess: () => toast.success(t(disabled ? 'settings.knowledge.enabled' : 'settings.knowledge.disabled')),
                              onError: (e) => toast.error(e),
                            },
                          )
                        }
                      >
                        {t(disabled ? 'settings.knowledge.enable' : 'settings.knowledge.disable')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={t('settings.knowledge.delete')}
                        onClick={() => setDeleting(source)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {canEdit && (
        <Card className="space-y-4 p-6">
          <div>
            <h2 className="text-lg font-bold">{t('settings.knowledge.addTitle')}</h2>
            <p className="mt-1 text-sm text-muted">{t('settings.knowledge.addHint')}</p>
          </div>
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="sm:w-60">
              <Field label={t('settings.knowledge.type')}>
                <Select {...register('sourceType')}>
                  {knowledgeSourceTypes.map((type) => (
                    <option key={type} value={type}>{t(`settings.knowledge.types.${type}`)}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label={t('settings.knowledge.text')} error={formState.errors.text?.message}>
              <Textarea rows={8} dir="auto" {...register('text')} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={add.isPending}>
                {add.isPending ? <Spinner /> : <Plus aria-hidden />}
                {t('settings.knowledge.add')}
              </Button>
              <Button type="button" variant="ghost" onClick={() => fileInput.current?.click()}>
                <FileText aria-hidden />
                {t('settings.knowledge.fromFile')}
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept=".txt,text/plain"
                className="hidden"
                aria-label={t('settings.knowledge.fromFile')}
                onChange={(e) => void loadFile(e)}
              />
            </div>
          </form>
        </Card>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={t('settings.knowledge.deleteConfirm')}
        description={t('settings.knowledge.deleteDescription')}
        confirmLabel={t('common.remove')}
        danger
        busy={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          remove.mutate(deleting?.id ?? '', {
            onSuccess: () => {
              toast.success(t('settings.knowledge.deleted'))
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

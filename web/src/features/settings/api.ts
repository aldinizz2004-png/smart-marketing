import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { unwrap } from '@/api/errors'
import type { components } from '@/api/schema'
import { sessionStore } from '@/auth/session'
import { workspaceKeys } from '@/features/workspace/api'
import type { Language } from '@/i18n'

export type AutomationPolicy = components['schemas']['AutomationPolicyResponse']
export type AutomationPolicyRequest = components['schemas']['AutomationPolicyRequest']
export type RecommendationAction = components['schemas']['RecommendationAction']
export type Member = components['schemas']['MemberResponse']
export type MembershipRole = components['schemas']['MembershipRole']
export type AiUsage = components['schemas']['AiUsageResponse']

export type KnowledgeSource = components['schemas']['KnowledgeSourceResponse']
export type KnowledgeSourceType = components['schemas']['KnowledgeSourceType']
export type AudienceSegment = components['schemas']['AudienceSegmentResponse']

export const knowledgeSourceTypes: KnowledgeSourceType[] = ['Menu', 'Guidelines', 'Website', 'HistoricalPost', 'Other']
export const recommendationActions: RecommendationAction[] = ['NewContent', 'ReviseCopy', 'ChangeFormat', 'ChangeChannel', 'Reschedule', 'Pause']
export const assignableRoles: MembershipRole[] = ['Admin', 'Editor', 'Reviewer', 'Viewer']

const keys = {
  policy: (businessId: string) => ['automation-policy', businessId] as const,
  members: ['members'] as const,
  usage: (days: number) => ['ai-usage', days] as const,
  knowledge: (businessId: string) => ['knowledge-sources', businessId] as const,
  audiences: (businessId: string) => ['audience-segments', businessId] as const,
}

export function useAutomationPolicy(businessId: string) {
  return useQuery({
    queryKey: keys.policy(businessId),
    queryFn: () => unwrap(api.GET('/api/businesses/{businessId}/automation-policy', { params: { path: { businessId } } })),
  })
}

export function useSaveAutomationPolicy(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: AutomationPolicyRequest) =>
      unwrap(api.PUT('/api/businesses/{businessId}/automation-policy', { params: { path: { businessId } }, body })),
    onSuccess: (policy) => queryClient.setQueryData(keys.policy(businessId), policy),
  })
}

export function useMembers() {
  return useQuery({
    queryKey: keys.members,
    queryFn: () => unwrap(api.GET('/api/tenant/members', { params: { query: { PageSize: 100 } } })),
  })
}

export function useAddMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { email: string; role: MembershipRole }) => unwrap(api.POST('/api/tenant/members', { body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.members }),
  })
}

export function useUpdateMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, ...body }: { userId: string; role?: MembershipRole; isActive?: boolean }) =>
      unwrap(api.PATCH('/api/tenant/members/{userId}', { params: { path: { userId } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.members }),
  })
}

export function useRenameTenant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => unwrap(api.PATCH('/api/tenant', { body: { name } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workspaceKeys.tenant }),
  })
}

export function useAiUsage(days: number) {
  return useQuery({
    queryKey: keys.usage(days),
    queryFn: () => {
      const to = new Date()
      const from = new Date(to.getTime() - days * 86_400_000)
      return unwrap(api.GET('/api/tenant/ai-usage', { params: { query: { From: from.toISOString(), To: to.toISOString() } } }))
    },
  })
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: (body: { fullName: string; preferredLanguage: Language }) => unwrap(api.PATCH('/api/me', { body })),
    onSuccess: (me) => {
      const state = sessionStore.get()
      if (state.status !== 'authenticated') return
      sessionStore.set({
        ...state,
        session: {
          ...state.session,
          user: {
            ...state.session.user,
            fullName: me.fullName ?? null,
            preferredLanguage: me.preferredLanguage ?? state.session.user.preferredLanguage,
          },
        },
      })
    },
  })
}

export function useKnowledgeSources(businessId: string) {
  return useQuery({
    queryKey: keys.knowledge(businessId),
    queryFn: () =>
      unwrap(api.GET('/api/businesses/{businessId}/knowledge-sources', { params: { path: { businessId }, query: { PageSize: 100 } } })),
  })
}

export function useAddKnowledgeSource(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { sourceType: KnowledgeSourceType; text: string }) =>
      unwrap(api.POST('/api/businesses/{businessId}/knowledge-sources', { params: { path: { businessId } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.knowledge(businessId) }),
  })
}

// "Disabled" stops the AI from reading it; "Pending" puts it back (pasted text is used again at once).
export function useSetKnowledgeSourceStatus(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'Disabled' | 'Pending' }) =>
      unwrap(api.PATCH('/api/businesses/{businessId}/knowledge-sources/{id}/status', { params: { path: { businessId, id } }, body: { status } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.knowledge(businessId) }),
  })
}

export function useDeleteKnowledgeSource(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.DELETE('/api/businesses/{businessId}/knowledge-sources/{id}', { params: { path: { businessId, id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.knowledge(businessId) }),
  })
}

export function useAudienceSegments(businessId: string) {
  return useQuery({
    queryKey: keys.audiences(businessId),
    queryFn: () =>
      unwrap(api.GET('/api/businesses/{businessId}/audience-segments', { params: { path: { businessId }, query: { PageSize: 100 } } })),
  })
}

export function useAddAudienceSegment(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { name: string; description: string | null }) =>
      unwrap(api.POST('/api/businesses/{businessId}/audience-segments', { params: { path: { businessId } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.audiences(businessId) }),
  })
}

// PUT replaces the whole segment, so targeting rules set elsewhere are sent back unchanged.
export function useUpdateAudienceSegment(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; name: string; description: string | null; targetingRules: unknown }) =>
      unwrap(api.PUT('/api/businesses/{businessId}/audience-segments/{id}', { params: { path: { businessId, id } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.audiences(businessId) }),
  })
}

export function useDeleteAudienceSegment(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      unwrap(api.DELETE('/api/businesses/{businessId}/audience-segments/{id}', { params: { path: { businessId, id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.audiences(businessId) }),
  })
}

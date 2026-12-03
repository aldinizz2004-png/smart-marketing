export const legalDocIds = ['privacy', 'terms', 'dataDeletion'] as const
export type LegalDocId = (typeof legalDocIds)[number]

export type LegalSection = {
  heading: string
  paragraphs?: string[]
  items?: string[]
}

export type LegalDoc = {
  title: string
  summary: string
  sections: LegalSection[]
}

export type LegalContent = Record<LegalDocId, LegalDoc>

export const legalPaths: Record<LegalDocId, string> = {
  privacy: '/privacy',
  terms: '/terms',
  dataDeletion: '/data-deletion',
}

export const legalContact = {
  email: 'privacy@smartmarketing.ps',
  updated: '2026-12-03',
}

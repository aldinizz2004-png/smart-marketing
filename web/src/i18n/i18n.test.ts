import { afterEach, describe, expect, it } from 'vitest'
import i18n, { changeLanguage, storedLanguage } from '@/i18n'
import ar from './locales/ar.json'
import en from './locales/en.json'

function keys(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' && child !== null ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`],
  )
}

describe('i18n', () => {
  afterEach(async () => {
    await changeLanguage('ar')
  })

  it('starts in Arabic, right to left', () => {
    expect(i18n.language).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
  })

  it('switches to English, left to right, and remembers it', async () => {
    await changeLanguage('en')

    expect(i18n.t('nav.home')).toBe('Home')
    expect(document.documentElement.dir).toBe('ltr')
    expect(storedLanguage()).toBe('en')
  })

  // Arabic has six plural forms (zero, one, two, few, many, other) where English has two,
  // so plural keys are compared by their base name.
  const base = (all: string[]) => [...new Set(all.map((k) => k.replace(/_(zero|one|two|few|many|other)$/, '')))].sort()

  it('has the same keys in Arabic and English', () => {
    expect(base(keys(en))).toEqual(base(keys(ar)))
  })

  it('gives every Arabic plural all six forms', () => {
    const forms = ['zero', 'one', 'two', 'few', 'many', 'other']
    const plural = base(keys(ar).filter((k) => /_(one|other)$/.test(k)))
    const missing = plural.flatMap((k) => forms.map((f) => `${k}_${f}`)).filter((k) => !keys(ar).includes(k))
    expect(missing).toEqual([])
  })

  it('counts days the Arabic way', () => {
    expect(i18n.t('settings.plan.daysLeft', { count: 1 })).toBe('بقي يوم واحد')
    expect(i18n.t('settings.plan.daysLeft', { count: 2 })).toBe('بقي يومان')
    expect(i18n.t('settings.plan.daysLeft', { count: 5 })).toBe('بقيت 5 أيام')
    expect(i18n.t('settings.plan.daysLeft', { count: 14 })).toBe('بقي 14 يوماً')
  })
})

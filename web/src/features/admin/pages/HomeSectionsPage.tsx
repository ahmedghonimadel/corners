import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import {
  useCollectionsQuery,
  useHomeSectionsQuery,
  useReorderHomeSections,
  useUpdateHomeSection,
} from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminSelect,
  AdminTextarea,
  FormField,
  StatusBadge,
  pickLocalizedText,
} from '../components/AdminUI'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { LocaleTabs } from '../components/LocaleTabs'
import { useToast } from '../components/ToastContext'
import type { AdminHomeSection, Locale, TranslatableText } from '../types'
import { can } from '../utils/permissions'
import { extractApiError } from '../utils/validation'

interface SlideItem {
  image: string
  mobile_image: string
  heading: TranslatableText
  subheading: TranslatableText
  button_text: TranslatableText
  button_url: string
}

interface FeaturedCollectionSettings {
  title: TranslatableText
  subheading: TranslatableText
  collection_handle: string
  limit: number
  view_all_text: TranslatableText
  view_all_url: string
}

function asTranslatable(value: unknown): TranslatableText {
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    return {
      en: typeof obj.en === 'string' ? obj.en : '',
      ar: typeof obj.ar === 'string' ? obj.ar : '',
    }
  }
  if (typeof value === 'string') {
    return { en: value, ar: '' }
  }
  return { en: '', ar: '' }
}

function parseSlides(settings: Record<string, unknown>): SlideItem[] {
  const raw = settings.slides
  if (!Array.isArray(raw)) return []
  return raw.map((item) => {
    const s = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
    return {
      image: typeof s.image === 'string' ? s.image : '',
      mobile_image: typeof s.mobile_image === 'string' ? s.mobile_image : '',
      heading: asTranslatable(s.heading),
      subheading: asTranslatable(s.subheading),
      button_text: asTranslatable(s.button_text),
      button_url: typeof s.button_url === 'string' ? s.button_url : '',
    }
  })
}

function parseFeaturedCollection(settings: Record<string, unknown>): FeaturedCollectionSettings {
  return {
    title: asTranslatable(settings.title),
    subheading: asTranslatable(settings.subheading),
    collection_handle:
      typeof settings.collection_handle === 'string' ? settings.collection_handle : '',
    limit: typeof settings.limit === 'number' ? settings.limit : 12,
    view_all_text: asTranslatable(settings.view_all_text),
    view_all_url: typeof settings.view_all_url === 'string' ? settings.view_all_url : '',
  }
}

function getSectionSummary(section: AdminHomeSection, locale: Locale): string {
  const settings = section.settings ?? {}
  if (settings.title) {
    const text = pickLocalizedText(asTranslatable(settings.title), locale)
    if (text) return text
  }
  if (settings.heading) {
    const text = pickLocalizedText(asTranslatable(settings.heading), locale)
    if (text) return text
  }
  if (section.type === 'slideshow' && Array.isArray(settings.slides)) {
    return `${settings.slides.length} slides`
  }
  return `#${section.id}`
}

function HomeSectionEditorModal({
  section,
  onClose,
}: {
  section: AdminHomeSection
  onClose: () => void
}) {
  const { t } = useTranslation('admin')
  const { locale } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()
  const updateSection = useUpdateHomeSection()
  const canViewCollections = can(user, 'collections.view')
  const { data: collectionsData } = useCollectionsQuery(
    { per_page: 100 },
    canViewCollections && section.type === 'featured_collection',
  )

  const [activeLocale, setActiveLocale] = useState<Locale>('en')
  const [slides, setSlides] = useState<SlideItem[]>(() =>
    section.type === 'slideshow' ? parseSlides(section.settings ?? {}) : [],
  )
  const [featured, setFeatured] = useState<FeaturedCollectionSettings>(() =>
    section.type === 'featured_collection'
      ? parseFeaturedCollection(section.settings ?? {})
      : parseFeaturedCollection({}),
  )
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(section.settings ?? {}, null, 2),
  )
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [useRawJson, setUseRawJson] = useState(
    section.type !== 'slideshow' && section.type !== 'featured_collection',
  )
  const [slideToDeleteIndex, setSlideToDeleteIndex] = useState<number | null>(null)

  const handleMoveSlide = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= slides.length) return
    setSlides((prev) => {
      const next = [...prev]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return next
    })
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setJsonError(null)

    let nextSettings: Record<string, unknown>

    if (useRawJson) {
      try {
        const parsed = JSON.parse(jsonText) as unknown
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setJsonError(t('homeSections.invalidJson'))
          return
        }
        nextSettings = parsed as Record<string, unknown>
      } catch {
        setJsonError(t('homeSections.invalidJson'))
        return
      }
    } else if (section.type === 'slideshow') {
      nextSettings = {
        ...section.settings,
        slides,
      }
    } else {
      nextSettings = {
        ...section.settings,
        ...featured,
      }
    }

    try {
      await updateSection.mutateAsync({
        id: section.id,
        settings: nextSettings,
      })
      showToast(t('common.savedSuccess'), 'success')
      onClose()
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  const collections = collectionsData?.data ?? []

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="home-section-editor-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-md border border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <div>
            <h2
              id="home-section-editor-title"
              className="text-lg font-semibold text-neutral-950"
              style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
            >
              {t('homeSections.editSection')} — {section.type}
            </h2>
          </div>
          {(section.type === 'slideshow' || section.type === 'featured_collection') ? (
            <AdminButton
              variant="outline"
              size="sm"
              onClick={() => {
                if (!useRawJson) {
                  const snapshot =
                    section.type === 'slideshow'
                      ? { ...section.settings, slides }
                      : { ...section.settings, ...featured }
                  setJsonText(JSON.stringify(snapshot, null, 2))
                }
                setUseRawJson((prev) => !prev)
              }}
            >
              {useRawJson ? t('common.edit') : t('homeSections.jsonSettings')}
            </AdminButton>
          ) : null}
        </div>

        <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {!useRawJson && (
              <div className="flex justify-between items-center">
                <LocaleTabs activeLocale={activeLocale} onChange={setActiveLocale} />
              </div>
            )}

            {useRawJson ? (
              <FormField
                label={t('homeSections.jsonSettings')}
                htmlFor="home-section-json"
                error={jsonError ?? undefined}
              >
                <AdminTextarea
                  id="home-section-json"
                  rows={16}
                  dir="ltr"
                  className="font-mono text-xs"
                  value={jsonText}
                  hasError={Boolean(jsonError)}
                  onChange={(e) => setJsonText(e.target.value)}
                />
              </FormField>
            ) : section.type === 'slideshow' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-neutral-900">
                    {t('homeSections.slides')} ({slides.length})
                  </h3>
                  <AdminButton
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSlides((prev) => [
                        ...prev,
                        {
                          image: '',
                          mobile_image: '',
                          heading: { en: '', ar: '' },
                          subheading: { en: '', ar: '' },
                          button_text: { en: '', ar: '' },
                          button_url: '/collections',
                        },
                      ])
                    }
                  >
                    + {t('homeSections.addSlide')}
                  </AdminButton>
                </div>

                {slides.map((slide, idx) => (
                  <div
                    key={idx}
                    className="space-y-3 rounded-md border border-neutral-200 bg-neutral-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-900">
                        {t('homeSections.slide', { index: idx + 1 })}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <AdminButton
                          variant="outline"
                          size="sm"
                          disabled={idx === 0}
                          onClick={() => handleMoveSlide(idx, -1)}
                        >
                          {t('common.moveUp')}
                        </AdminButton>
                        <AdminButton
                          variant="outline"
                          size="sm"
                          disabled={idx === slides.length - 1}
                          onClick={() => handleMoveSlide(idx, 1)}
                        >
                          {t('common.moveDown')}
                        </AdminButton>
                        <AdminButton
                          variant="danger"
                          size="sm"
                          onClick={() => setSlideToDeleteIndex(idx)}
                        >
                          {t('common.remove')}
                        </AdminButton>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField label={t('homeSections.image')} htmlFor={`slide-img-${idx}`}>
                        <AdminInput
                          id={`slide-img-${idx}`}
                          dir="ltr"
                          value={slide.image}
                          onChange={(e) =>
                            setSlides((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, image: e.target.value } : item,
                              ),
                            )
                          }
                        />
                      </FormField>
                      <FormField
                        label={t('homeSections.mobileImage')}
                        htmlFor={`slide-mimg-${idx}`}
                      >
                        <AdminInput
                          id={`slide-mimg-${idx}`}
                          dir="ltr"
                          value={slide.mobile_image}
                          onChange={(e) =>
                            setSlides((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, mobile_image: e.target.value } : item,
                              ),
                            )
                          }
                        />
                      </FormField>
                    </div>

                    <FormField
                      label={`${t('homeSections.heading')} (${activeLocale.toUpperCase()})`}
                      htmlFor={`slide-heading-${idx}-${activeLocale}`}
                    >
                      <AdminInput
                        id={`slide-heading-${idx}-${activeLocale}`}
                        dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                        value={slide.heading[activeLocale]}
                        onChange={(e) =>
                          setSlides((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    heading: { ...item.heading, [activeLocale]: e.target.value },
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </FormField>

                    <FormField
                      label={`${t('homeSections.subheading')} (${activeLocale.toUpperCase()})`}
                      htmlFor={`slide-sub-${idx}-${activeLocale}`}
                    >
                      <AdminInput
                        id={`slide-sub-${idx}-${activeLocale}`}
                        dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                        value={slide.subheading[activeLocale]}
                        onChange={(e) =>
                          setSlides((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    subheading: {
                                      ...item.subheading,
                                      [activeLocale]: e.target.value,
                                    },
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </FormField>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        label={`${t('homeSections.buttonText')} (${activeLocale.toUpperCase()})`}
                        htmlFor={`slide-btn-text-${idx}-${activeLocale}`}
                      >
                        <AdminInput
                          id={`slide-btn-text-${idx}-${activeLocale}`}
                          dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                          value={slide.button_text[activeLocale]}
                          onChange={(e) =>
                            setSlides((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      button_text: {
                                        ...item.button_text,
                                        [activeLocale]: e.target.value,
                                      },
                                    }
                                  : item,
                              ),
                            )
                          }
                        />
                      </FormField>
                      <FormField
                        label={t('homeSections.buttonUrl')}
                        htmlFor={`slide-btn-url-${idx}`}
                      >
                        <AdminInput
                          id={`slide-btn-url-${idx}`}
                          dir="ltr"
                          value={slide.button_url}
                          onChange={(e) =>
                            setSlides((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, button_url: e.target.value } : item,
                              ),
                            )
                          }
                        />
                      </FormField>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <FormField
                  label={`${t('homeSections.heading')} (${activeLocale.toUpperCase()})`}
                  htmlFor={`fc-title-${activeLocale}`}
                >
                  <AdminInput
                    id={`fc-title-${activeLocale}`}
                    dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                    value={featured.title[activeLocale]}
                    onChange={(e) =>
                      setFeatured((prev) => ({
                        ...prev,
                        title: { ...prev.title, [activeLocale]: e.target.value },
                      }))
                    }
                  />
                </FormField>

                <FormField
                  label={`${t('homeSections.subheading')} (${activeLocale.toUpperCase()})`}
                  htmlFor={`fc-sub-${activeLocale}`}
                >
                  <AdminInput
                    id={`fc-sub-${activeLocale}`}
                    dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                    value={featured.subheading[activeLocale]}
                    onChange={(e) =>
                      setFeatured((prev) => ({
                        ...prev,
                        subheading: { ...prev.subheading, [activeLocale]: e.target.value },
                      }))
                    }
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={t('homeSections.collectionHandle')}
                    htmlFor="fc-collection-handle"
                  >
                    {collections.length > 0 ? (
                      <AdminSelect
                        id="fc-collection-handle"
                        value={featured.collection_handle}
                        onChange={(e) =>
                          setFeatured((prev) => ({ ...prev, collection_handle: e.target.value }))
                        }
                      >
                        <option value="">—</option>
                        {collections.map((c) => (
                          <option key={c.id} value={c.handle}>
                            {pickLocalizedText(c.title, locale)} ({c.handle})
                          </option>
                        ))}
                      </AdminSelect>
                    ) : (
                      <AdminInput
                        id="fc-collection-handle"
                        dir="ltr"
                        value={featured.collection_handle}
                        onChange={(e) =>
                          setFeatured((prev) => ({ ...prev, collection_handle: e.target.value }))
                        }
                      />
                    )}
                  </FormField>

                  <FormField label={t('homeSections.limit')} htmlFor="fc-limit">
                    <AdminInput
                      id="fc-limit"
                      type="number"
                      min="1"
                      max="50"
                      dir="ltr"
                      value={featured.limit}
                      onChange={(e) =>
                        setFeatured((prev) => ({
                          ...prev,
                          limit: Number.parseInt(e.target.value, 10) || 1,
                        }))
                      }
                    />
                  </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={`${t('homeSections.viewAllText')} (${activeLocale.toUpperCase()})`}
                    htmlFor={`fc-viewall-text-${activeLocale}`}
                  >
                    <AdminInput
                      id={`fc-viewall-text-${activeLocale}`}
                      dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                      value={featured.view_all_text[activeLocale]}
                      onChange={(e) =>
                        setFeatured((prev) => ({
                          ...prev,
                          view_all_text: {
                            ...prev.view_all_text,
                            [activeLocale]: e.target.value,
                          },
                        }))
                      }
                    />
                  </FormField>

                  <FormField label={t('homeSections.viewAllUrl')} htmlFor="fc-viewall-url">
                    <AdminInput
                      id="fc-viewall-url"
                      dir="ltr"
                      value={featured.view_all_url}
                      onChange={(e) =>
                        setFeatured((prev) => ({ ...prev, view_all_url: e.target.value }))
                      }
                    />
                  </FormField>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-neutral-200 px-6 py-4">
            <AdminButton variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </AdminButton>
            <AdminButton type="submit" disabled={updateSection.isPending}>
              {updateSection.isPending ? t('common.saving') : t('common.save')}
            </AdminButton>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={slideToDeleteIndex !== null}
        message={t('common.confirmDeleteMessage', {
          name:
            slideToDeleteIndex !== null
              ? t('homeSections.slide', { index: slideToDeleteIndex + 1 })
              : '',
        })}
        onCancel={() => setSlideToDeleteIndex(null)}
        onConfirm={() => {
          if (slideToDeleteIndex === null) return
          setSlides((prev) => prev.filter((_, i) => i !== slideToDeleteIndex))
          setSlideToDeleteIndex(null)
        }}
      />
    </div>
  )
}

export default function HomeSectionsPage() {
  const { t } = useTranslation('admin')
  const { locale } = useLocale()
  const { showToast } = useToast()

  const { data: sections, isLoading } = useHomeSectionsQuery()
  const updateSection = useUpdateHomeSection()
  const reorderSections = useReorderHomeSections()
  const [editingSection, setEditingSection] = useState<AdminHomeSection | null>(null)

  const orderedSections = [...(sections ?? [])].sort((a, b) => a.position - b.position)

  const handleToggleVisible = async (section: AdminHomeSection) => {
    try {
      await updateSection.mutateAsync({
        id: section.id,
        is_visible: !section.is_visible,
      })
      showToast(t('common.savedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= orderedSections.length) return
    const next = [...orderedSections]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    try {
      await reorderSections.mutateAsync(next.map((item) => item.id))
      showToast(t('homeSections.reorderSaved'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('homeSections.title')}
        subtitle={t('homeSections.subtitle')}
      />

      <AdminCard>
        {isLoading ? (
          <AdminLoadingState />
        ) : orderedSections.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">#</th>
                  <th className="px-4 py-3 text-start font-semibold">{t('homeSections.type')}</th>
                  <th className="px-4 py-3 text-start font-semibold">{t('homeSections.heading')}</th>
                  <th className="px-4 py-3 text-start font-semibold">{t('homeSections.visible')}</th>
                  <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {orderedSections.map((section, idx) => (
                  <tr key={section.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3 text-neutral-500">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone="accent">{section.type}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 font-medium text-neutral-900">
                      {getSectionSummary(section, locale)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={section.is_visible}
                        disabled={updateSection.isPending}
                        onClick={() => handleToggleVisible(section)}
                        className={[
                          'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                          section.is_visible
                            ? 'bg-[#e0f4e8] text-[#007a31]'
                            : 'bg-neutral-200 text-neutral-700',
                        ].join(' ')}
                      >
                        {section.is_visible ? t('common.visible') : t('common.hidden')}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="flex items-center justify-end gap-1.5">
                        <AdminButton
                          variant="outline"
                          size="sm"
                          disabled={idx === 0 || reorderSections.isPending}
                          onClick={() => handleMove(idx, -1)}
                        >
                          {t('common.moveUp')}
                        </AdminButton>
                        <AdminButton
                          variant="outline"
                          size="sm"
                          disabled={idx === orderedSections.length - 1 || reorderSections.isPending}
                          onClick={() => handleMove(idx, 1)}
                        >
                          {t('common.moveDown')}
                        </AdminButton>
                        <AdminButton
                          variant="secondary"
                          size="sm"
                          onClick={() => setEditingSection(section)}
                        >
                          {t('common.edit')}
                        </AdminButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {editingSection ? (
        <HomeSectionEditorModal
          key={editingSection.id}
          section={editingSection}
          onClose={() => setEditingSection(null)}
        />
      ) : null}
    </div>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettingQuery, useUpdateSetting } from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminTextarea,
  FormField,
} from '../components/AdminUI'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { LocaleTabs } from '../components/LocaleTabs'
import { useToast } from '../components/ToastContext'
import type { Locale, TranslatableText } from '../types'
import { extractApiError, getFieldError, type ValidationErrors } from '../utils/validation'

type SettingTab = 'announcement' | 'contact' | 'social' | 'text_with_icons'

interface TextWithIconItem {
  icon: string
  title: TranslatableText
  text: TranslatableText
}

const ICON_SUGGESTIONS = [
  'picto-box',
  'picto-customer-support',
  'picto-love',
  'picto-lock',
  'picto-truck',
  'picto-shield',
  'picto-chat',
  'picto-return',
]

function toTranslatable(value: unknown): TranslatableText {
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return {
      en: typeof record.en === 'string' ? record.en : '',
      ar: typeof record.ar === 'string' ? record.ar : '',
    }
  }
  if (typeof value === 'string') {
    return { en: value, ar: '' }
  }
  return { en: '', ar: '' }
}

export default function SettingsPage() {
  const { t } = useTranslation('admin')
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState<SettingTab>('announcement')
  const [activeLocale, setActiveLocale] = useState<Locale>('en')
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  const { data: settingRecord, isLoading } = useSettingQuery(activeTab)
  const updateSetting = useUpdateSetting(activeTab)

  // Announcement state
  const [messages, setMessages] = useState<TranslatableText[]>([])
  const [msgToRemoveIndex, setMsgToRemoveIndex] = useState<number | null>(null)

  // Contact state
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [address, setAddress] = useState<TranslatableText>({ en: '', ar: '' })

  // Social state
  const [social, setSocial] = useState<Record<string, string>>({})

  // Text with icons state
  const [iconItems, setIconItems] = useState<TextWithIconItem[]>([])
  const [iconToRemoveIndex, setIconToRemoveIndex] = useState<number | null>(null)

  useEffect(() => {
    if (!settingRecord) return
    const val = settingRecord.value ?? {}
    setFieldErrors({})

    if (settingRecord.key === 'announcement') {
      const raw = Array.isArray(val.messages) ? val.messages : []
      setMessages(raw.map((item) => toTranslatable(item)))
    } else if (settingRecord.key === 'contact') {
      setEmail(typeof val.email === 'string' ? val.email : '')
      setPhone(typeof val.phone === 'string' ? val.phone : '')
      setWhatsapp(typeof val.whatsapp === 'string' ? val.whatsapp : '')
      setAddress(toTranslatable(val.address))
    } else if (settingRecord.key === 'social') {
      const next: Record<string, string> = {}
      for (const [k, v] of Object.entries(val)) {
        if (typeof v === 'string') next[k] = v
      }
      setSocial(next)
    } else if (settingRecord.key === 'text_with_icons') {
      const raw = Array.isArray(val.items) ? val.items : []
      setIconItems(
        raw.map((item) => {
          const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
          return {
            icon: typeof obj.icon === 'string' ? obj.icon : 'picto-box',
            title: toTranslatable(obj.title),
            text: toTranslatable(obj.text),
          }
        }),
      )
    }
  }, [settingRecord])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFieldErrors({})

    let payload: Record<string, unknown>

    if (activeTab === 'announcement') {
      payload = { messages }
    } else if (activeTab === 'contact') {
      payload = {
        email: email.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || null,
        address: address.en.trim() || address.ar.trim() ? address : null,
      }
    } else if (activeTab === 'social') {
      const cleaned: Record<string, string> = {}
      for (const [k, v] of Object.entries(social)) {
        if (v.trim()) cleaned[k] = v.trim()
      }
      payload = cleaned
    } else {
      payload = { items: iconItems }
    }

    try {
      await updateSetting.mutateAsync(payload)
      showToast(t('common.savedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  const tabs: SettingTab[] = ['announcement', 'contact', 'social', 'text_with_icons']
  const socialKeys = ['instagram', 'tiktok', 'facebook', 'pinterest', 'snapchat', 'youtube']

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div
        role="tablist"
        aria-label={t('settings.title')}
        className="flex flex-wrap gap-2 border-b border-neutral-200 pb-3"
      >
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={[
              'rounded-md px-4 py-2 text-sm font-semibold transition-colors',
              activeTab === tab
                ? 'bg-neutral-950 text-white'
                : 'border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50',
            ].join(' ')}
          >
            {t(`settings.tabs.${tab}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <AdminLoadingState />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <AdminCard className="space-y-5 p-6">
            {activeTab !== 'social' ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
                <LocaleTabs
                  activeLocale={activeLocale}
                  onChange={setActiveLocale}
                  fieldErrors={fieldErrors}
                />
                {activeTab === 'announcement' ? (
                  <AdminButton
                    variant="outline"
                    size="sm"
                    onClick={() => setMessages((prev) => [...prev, { en: '', ar: '' }])}
                  >
                    + {t('settings.addMessage')}
                  </AdminButton>
                ) : activeTab === 'text_with_icons' ? (
                  <AdminButton
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setIconItems((prev) => [
                        ...prev,
                        {
                          icon: 'picto-box',
                          title: { en: '', ar: '' },
                          text: { en: '', ar: '' },
                        },
                      ])
                    }
                  >
                    + {t('settings.addIconItem')}
                  </AdminButton>
                ) : null}
              </div>
            ) : null}

            {activeTab === 'announcement' ? (
              <div className="space-y-4">
                {messages.length === 0 ? (
                  <p className="text-sm text-neutral-500">{t('common.noResults')}</p>
                ) : (
                  messages.map((msg, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <div className="flex-1">
                        <FormField
                          label={`${t('settings.messageLabel', { index: idx + 1 })} (${activeLocale.toUpperCase()})`}
                          htmlFor={`announcement-msg-${idx}-${activeLocale}`}
                          error={getFieldError(
                            fieldErrors,
                            `value.messages.${idx}.${activeLocale}`,
                          )}
                        >
                          <AdminInput
                            id={`announcement-msg-${idx}-${activeLocale}`}
                            dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                            value={msg[activeLocale]}
                            onChange={(e) =>
                              setMessages((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, [activeLocale]: e.target.value }
                                    : item,
                                ),
                              )
                            }
                          />
                        </FormField>
                      </div>
                      <AdminButton
                        variant="danger"
                        size="sm"
                        className="mt-7"
                        onClick={() => setMsgToRemoveIndex(idx)}
                      >
                        {t('common.remove')}
                      </AdminButton>
                    </div>
                  ))
                )}
              </div>
            ) : activeTab === 'contact' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={t('settings.email')}
                  htmlFor="setting-contact-email"
                  error={getFieldError(fieldErrors, 'value.email')}
                >
                  <AdminInput
                    id="setting-contact-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </FormField>
                <FormField
                  label={t('settings.phone')}
                  htmlFor="setting-contact-phone"
                  error={getFieldError(fieldErrors, 'value.phone')}
                >
                  <AdminInput
                    id="setting-contact-phone"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </FormField>
                <FormField
                  label={t('settings.whatsapp')}
                  htmlFor="setting-contact-whatsapp"
                  error={getFieldError(fieldErrors, 'value.whatsapp')}
                >
                  <AdminInput
                    id="setting-contact-whatsapp"
                    dir="ltr"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                  />
                </FormField>
                <FormField
                  label={`${t('settings.address')} (${activeLocale.toUpperCase()})`}
                  htmlFor={`setting-contact-address-${activeLocale}`}
                  error={getFieldError(fieldErrors, `value.address.${activeLocale}`)}
                >
                  <AdminInput
                    id={`setting-contact-address-${activeLocale}`}
                    dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                    value={address[activeLocale]}
                    onChange={(e) =>
                      setAddress((prev) => ({ ...prev, [activeLocale]: e.target.value }))
                    }
                  />
                </FormField>
              </div>
            ) : activeTab === 'social' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {socialKeys.map((key) => (
                  <FormField
                    key={key}
                    label={t(`settings.${key}`, {
                      defaultValue: `${key.charAt(0).toUpperCase()}${key.slice(1)} URL`,
                    })}
                    htmlFor={`setting-social-${key}`}
                  >
                    <AdminInput
                      id={`setting-social-${key}`}
                      type="url"
                      dir="ltr"
                      value={social[key] ?? ''}
                      onChange={(e) =>
                        setSocial((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                    />
                  </FormField>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {iconItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="space-y-3 rounded-md border border-neutral-200 bg-neutral-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-900">
                        #{idx + 1} {item.icon}
                      </span>
                      <AdminButton
                        variant="danger"
                        size="sm"
                        onClick={() => setIconToRemoveIndex(idx)}
                      >
                        {t('common.remove')}
                      </AdminButton>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        label={t('settings.iconName')}
                        htmlFor={`icon-name-${idx}`}
                      >
                        <AdminInput
                          id={`icon-name-${idx}`}
                          dir="ltr"
                          list="admin-icon-suggestions"
                          value={item.icon}
                          onChange={(e) =>
                            setIconItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, icon: e.target.value } : row,
                              ),
                            )
                          }
                        />
                      </FormField>
                      <FormField
                        label={`${t('settings.itemTitle')} (${activeLocale.toUpperCase()})`}
                        htmlFor={`icon-title-${idx}-${activeLocale}`}
                      >
                        <AdminInput
                          id={`icon-title-${idx}-${activeLocale}`}
                          dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                          value={item.title[activeLocale]}
                          onChange={(e) =>
                            setIconItems((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      title: {
                                        ...row.title,
                                        [activeLocale]: e.target.value,
                                      },
                                    }
                                  : row,
                              ),
                            )
                          }
                        />
                      </FormField>
                    </div>
                    <FormField
                      label={`${t('settings.itemText')} (${activeLocale.toUpperCase()})`}
                      htmlFor={`icon-text-${idx}-${activeLocale}`}
                    >
                      <AdminTextarea
                        id={`icon-text-${idx}-${activeLocale}`}
                        rows={2}
                        dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
                        value={item.text[activeLocale]}
                        onChange={(e) =>
                          setIconItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    text: {
                                      ...row.text,
                                      [activeLocale]: e.target.value,
                                    },
                                  }
                                : row,
                            ),
                          )
                        }
                      />
                    </FormField>
                  </div>
                ))}
                <datalist id="admin-icon-suggestions">
                  {ICON_SUGGESTIONS.map((icon) => (
                    <option key={icon} value={icon} />
                  ))}
                </datalist>
              </div>
            )}

            <div className="flex justify-end border-t border-neutral-100 pt-4">
              <AdminButton type="submit" disabled={updateSetting.isPending}>
                {updateSetting.isPending ? t('common.saving') : t('common.save')}
              </AdminButton>
            </div>
          </AdminCard>
        </form>
      )}

      <ConfirmDialog
        open={msgToRemoveIndex !== null}
        message={t('common.confirmDeleteMessage', {
          name:
            msgToRemoveIndex !== null
              ? t('settings.messageLabel', { index: msgToRemoveIndex + 1 })
              : '',
        })}
        onCancel={() => setMsgToRemoveIndex(null)}
        onConfirm={() => {
          if (msgToRemoveIndex === null) return
          setMessages((prev) => prev.filter((_, i) => i !== msgToRemoveIndex))
          setMsgToRemoveIndex(null)
        }}
      />

      <ConfirmDialog
        open={iconToRemoveIndex !== null}
        message={t('common.confirmDeleteMessage', {
          name:
            iconToRemoveIndex !== null
              ? iconItems[iconToRemoveIndex]?.icon ?? `#${iconToRemoveIndex + 1}`
              : '',
        })}
        onCancel={() => setIconToRemoveIndex(null)}
        onConfirm={() => {
          if (iconToRemoveIndex === null) return
          setIconItems((prev) => prev.filter((_, i) => i !== iconToRemoveIndex))
          setIconToRemoveIndex(null)
        }}
      />
    </div>
  )
}

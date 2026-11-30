import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { MenuItem } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { useMenu, useNewsletterSubscribe, useSettings } from '@/lib/queries/storefront'
import { Icon } from '@/components/ui/Icon'
import { PaymentIcons } from '@/components/ui/PaymentIcons'

function isExternalUrl(url: string): boolean {
  return /^(https?:\/\/|mailto:|tel:|\/\/)/i.test(url)
}

function FooterMenuLink({ item }: { item: MenuItem }) {
  if (isExternalUrl(item.url)) {
    return (
      <a
        href={item.url}
        target={item.url.startsWith('http') ? '_blank' : undefined}
        rel={item.url.startsWith('http') ? 'noopener noreferrer' : undefined}
        className="inline-block break-words link-faded"
      >
        {item.title}
      </a>
    )
  }

  return (
    <LocalizedLink to={item.url} className="inline-block break-words link-faded">
      {item.title}
    </LocalizedLink>
  )
}

const SOCIAL_LABELS: Record<string, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  pinterest: 'Pinterest',
  tiktok: 'TikTok',
}

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const { t } = useTranslation('common')
  const { locale, switchLocalePath } = useLocale()
  const { data: settings } = useSettings()
  const { data: footerMenu = [] } = useMenu('footer')
  const newsletterMutation = useNewsletterSubscribe()

  const emailInputId = useId()
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = email.trim()
    if (!trimmed || newsletterMutation.isPending) return

    newsletterMutation.mutate(
      { email: trimmed, website },
      {
        onSuccess: () => {
          setEmail('')
        },
      },
    )
  }

  const newsletterTitle =
    settings?.newsletter?.title || t('footer.newsletterTitle')
  const newsletterText =
    settings?.newsletter?.text || t('footer.newsletterText')

  const menuColumns: MenuItem[] =
    footerMenu.some((item) => item.children.length > 0)
      ? footerMenu
      : footerMenu.length > 0
        ? [{ title: t('nav.menu'), url: '/', children: footerMenu }]
        : []

  const socialEntries = Object.entries(settings?.social ?? {}).filter(
    ([key, url]) => Boolean(url) && key in SOCIAL_LABELS,
  )

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__wrapper">
          <div className="footer__block-list">
            <div className="footer__block footer__block--newsletter">
              <div className="flex flex-col gap-4">
                <p className="h3">{newsletterTitle}</p>
                {newsletterText ? (
                  <p className="text-sm text-subdued">{newsletterText}</p>
                ) : null}

                <form onSubmit={handleSubmit} className="relative">
                  <div className="form-control">
                    <input
                      id={emailInputId}
                      type="email"
                      dir="ltr"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder=" "
                      autoComplete="email"
                      required
                      className="input is-floating"
                    />
                    <label htmlFor={emailInputId} className="floating-label">
                      {t('footer.emailPlaceholder')}
                    </label>

                    <div className="self-submit-button">
                      <button
                        type="submit"
                        disabled={newsletterMutation.isPending}
                        aria-label={t('footer.subscribe')}
                        className="circle-chevron"
                      >
                        <Icon name="chevron-right-small" size={5} flipRtl />
                      </button>
                    </div>
                  </div>

                  {/* Honeypot field */}
                  <input
                    type="text"
                    name="website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                  />

                  {newsletterMutation.isSuccess ? (
                    <p
                      role="status"
                      className="mt-2 text-xs font-semibold text-[rgb(var(--success-text))]"
                    >
                      {t('footer.subscribed')}
                    </p>
                  ) : null}

                  {newsletterMutation.isError ? (
                    <p
                      role="alert"
                      className="mt-2 text-xs font-semibold text-[rgb(var(--error-text))]"
                    >
                      {t('footer.subscribeError')}
                    </p>
                  ) : null}
                </form>
              </div>
            </div>

            {menuColumns.map((col, idx) => (
              <div key={`${col.title}-${idx}`} className="footer__block footer__block--menu">
                <p className="bold">{col.title}</p>
                <ul className="flex flex-col gap-3" role="list">
                  {col.children.map((linkItem, linkIdx) => (
                    <li key={`${linkItem.url}-${linkIdx}`}>
                      <FooterMenuLink item={linkItem} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="footer__aside">
            <div className="footer__aside-top">
              {socialEntries.length > 0 ? (
                <ul className="social-media" role="list">
                  {socialEntries.map(([platform, url]) => (
                    <li key={platform}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t('footer.followOn', {
                          platform: SOCIAL_LABELS[platform],
                        })}
                        className="tap-area"
                      >
                        <Icon
                          name={
                            platform as 'facebook' | 'instagram' | 'pinterest' | 'tiktok'
                          }
                          size={24}
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div />
              )}

              <div className="flex flex-wrap items-center gap-6 text-sm font-bold">
                <span>{t('footer.country')}</span>

                <nav
                  aria-label={t('nav.selectLanguage')}
                  className="inline-flex items-center gap-2"
                >
                  <Link
                    to={switchLocalePath('en')}
                    hrefLang="en"
                    className={cn(
                      'transition-opacity',
                      locale === 'en' ? 'underline' : 'opacity-65 hover:opacity-100',
                    )}
                  >
                    {t('footer.english')}
                  </Link>
                  <span className="text-black/30" aria-hidden="true">
                    /
                  </span>
                  <Link
                    to={switchLocalePath('ar')}
                    hrefLang="ar"
                    className={cn(
                      'transition-opacity',
                      locale === 'ar' ? 'underline' : 'opacity-65 hover:opacity-100',
                    )}
                  >
                    {t('footer.arabic')}
                  </Link>
                </nav>
              </div>
            </div>

            <div className="footer__aside-bottom">
              <PaymentIcons />
              <p className="text-sm text-subdued">
                {t('footer.copyright', { year: CURRENT_YEAR })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

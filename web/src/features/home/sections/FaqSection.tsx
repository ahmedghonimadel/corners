import { useTranslation } from 'react-i18next'
import type { HomeSection } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'
import { sanitizeHtml } from '@/lib/sanitize'
import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { readLocalizedString } from '../utils'

type FaqItemData = {
  question: string
  answer: string
}

function parseFaqItems(rawItems: unknown, locale: 'en' | 'ar'): FaqItemData[] {
  if (!Array.isArray(rawItems)) return []
  return rawItems
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const entry = item as Record<string, unknown>
      const question = readLocalizedString(entry.question, locale)
      const answer = readLocalizedString(entry.answer, locale)
      if (!question && !answer) return null
      return { question, answer }
    })
    .filter((item): item is FaqItemData => item !== null)
}

export function FaqSection({ section }: { section: HomeSection }) {
  const { t } = useTranslation('home')
  const { locale } = useLocale()

  const title = readLocalizedString(section.settings.title, locale)
  const subheading = readLocalizedString(section.settings.subheading, locale)
  const items = parseFaqItems(section.settings.items, locale)

  if (items.length === 0 && !title) return null

  return (
    <section className="faq-section">
      <div className="section section-full">
        <div className="container">
          <div className="section-stack section-stack--center">
            <div className="max-w-[780px] mx-auto text-center prose">
              {title ? <h2 className="h2 text-black">{title}</h2> : null}
              {subheading ? <p className="mt-4 text-black/80">{subheading}</p> : null}
            </div>

            {items.length > 0 ? (
              <div className="w-full max-w-[780px] mx-auto">
                <div className="accordion-box shadow-xs">
                  <Accordion>
                    {items.map((item, idx) => (
                      <AccordionItem key={idx} title={item.question}>
                        <div
                          className="prose text-black/80"
                          dangerouslySetInnerHTML={{
                            __html: sanitizeHtml(item.answer),
                          }}
                        />
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>

                <p className="mt-6 text-center text-xs text-black/65">
                  {t('faq.availability')} · {t('faq.responseTime')}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}

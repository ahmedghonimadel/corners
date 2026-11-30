import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

type LocaleResourceModule = {
  default: Record<string, unknown>
}

const localeModules = import.meta.glob<LocaleResourceModule>('./locales/*/*.json', {
  eager: true,
})

const resources: Record<string, Record<string, Record<string, unknown>>> = {
  en: {},
  ar: {},
}

for (const [path, module] of Object.entries(localeModules)) {
  const match = path.match(/\.\/locales\/([^/]+)\/([^/]+)\.json$/)
  if (!match) continue
  const [, lang, namespace] = match
  if (!resources[lang]) {
    resources[lang] = {}
  }
  resources[lang][namespace] = module.default
}

const initialLng =
  typeof window !== 'undefined' &&
  (window.location.pathname === '/ar' || window.location.pathname.startsWith('/ar/'))
    ? 'ar'
    : 'en'

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: initialLng,
    fallbackLng: 'en',
    defaultNS: 'common',
    interpolation: {
      escapeValue: false,
    },
  })
}

export default i18n

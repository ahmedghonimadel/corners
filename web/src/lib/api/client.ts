import axios from 'axios'

export const CART_TOKEN_STORAGE_KEY = 'shaghaf_cart_token'

export function getActiveLocale(): 'en' | 'ar' {
  if (typeof window === 'undefined') return 'en'
  const pathname = window.location.pathname
  return pathname === '/ar' || pathname.startsWith('/ar/') ? 'ar' : 'en'
}

export function getCartToken(): string | null {
  try {
    return window.localStorage.getItem(CART_TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setCartToken(token: string): void {
  try {
    window.localStorage.setItem(CART_TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
  },
})

api.interceptors.request.use((config) => {
  config.headers['Accept-Language'] = getActiveLocale()
  const cartToken = getCartToken()
  if (cartToken) {
    config.headers['X-Cart-Token'] = cartToken
  }
  return config
})

let csrfPromise: Promise<void> | null = null

export async function ensureCsrf(): Promise<void> {
  if (typeof document !== 'undefined' && document.cookie.includes('XSRF-TOKEN=')) {
    return
  }
  if (!csrfPromise) {
    csrfPromise = axios
      .get('/sanctum/csrf-cookie', { withCredentials: true })
      .then(() => undefined)
      .finally(() => {
        csrfPromise = null
      })
  }
  return csrfPromise
}

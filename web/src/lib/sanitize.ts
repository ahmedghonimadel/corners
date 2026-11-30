import DOMPurify from 'dompurify'

/**
 * Sanitize untrusted/DB HTML before rendering via dangerouslySetInnerHTML.
 */
export function sanitizeHtml(html: string | null | undefined): string {
  if (!html) return ''
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel', 'loading', 'decoding'],
  })
}

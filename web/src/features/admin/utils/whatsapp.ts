/**
 * WhatsApp click-to-chat links for the sales screens (shared by abandoned carts and
 * COD confirmations). Numbers are normalized to international digits, defaulting
 * to the UAE (+971) for local formats like 050 123 4567.
 */
const UAE_COUNTRY_CODE = '971'

export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null
  let digits = raw.replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) digits = digits.slice(1)
  else if (digits.startsWith('00')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = UAE_COUNTRY_CODE + digits.slice(1)
  else if (digits.length === 9 && digits.startsWith('5')) digits = UAE_COUNTRY_CODE + digits

  digits = digits.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15 ? digits : null
}

/** Returns a wa.me link, or null when the number is missing or invalid. */
export function whatsAppLink(phone: string | null | undefined, message: string): string | null {
  const number = normalizePhone(phone)
  if (!number) return null
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

/** tel: link for the call button. */
export function telLink(phone: string | null | undefined): string | null {
  const number = normalizePhone(phone)
  return number ? `tel:+${number}` : null
}

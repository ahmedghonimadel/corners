import axios from 'axios'

export type ValidationErrors = Record<string, string[]>

export interface ExtractedError {
  message: string
  fieldErrors: ValidationErrors
}

/**
 * Extracts Laravel 422 validation errors and human-readable message from an unknown error.
 */
export function extractApiError(error: unknown, fallbackMessage: string): ExtractedError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[] | string> }
      | undefined

    const fieldErrors: ValidationErrors = {}
    if (data?.errors && typeof data.errors === 'object') {
      for (const [key, value] of Object.entries(data.errors)) {
        if (Array.isArray(value)) {
          fieldErrors[key] = value.map(String)
        } else if (typeof value === 'string') {
          fieldErrors[key] = [value]
        }
      }
    }

    return {
      message: data?.message || error.message || fallbackMessage,
      fieldErrors,
    }
  }

  if (error instanceof Error) {
    return { message: error.message || fallbackMessage, fieldErrors: {} }
  }

  return { message: fallbackMessage, fieldErrors: {} }
}

/**
 * Looks up the first validation error for a given field or its dot-path equivalents.
 */
export function getFieldError(fieldErrors: ValidationErrors, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const msgs = fieldErrors[key]
    if (msgs && msgs.length > 0) {
      return msgs[0]
    }
  }
  return undefined
}

/**
 * Checks whether any key matching a prefix (e.g. ".en" or ".ar") has an error.
 */
export function hasLocaleErrors(fieldErrors: ValidationErrors, locale: 'en' | 'ar'): boolean {
  const suffix = `.${locale}`
  return Object.keys(fieldErrors).some((k) => k === locale || k.endsWith(suffix))
}

export type FieldErrors = Record<string, string[]>

export type ParsedApiError = {
  status?: number
  message: string
  fieldErrors: FieldErrors
}

export function extractApiError(error: unknown, fallbackMessage: string): ParsedApiError {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: {
          status?: number
          data?: { message?: string; errors?: Record<string, string[] | string> }
        }
      }
    ).response

    const fieldErrors: FieldErrors = {}
    const rawErrors = response?.data?.errors
    if (rawErrors && typeof rawErrors === 'object') {
      for (const [key, value] of Object.entries(rawErrors)) {
        if (Array.isArray(value)) {
          fieldErrors[key] = value.map(String)
        } else if (typeof value === 'string') {
          fieldErrors[key] = [value]
        }
      }
    }

    return {
      status: response?.status,
      message: response?.data?.message || fallbackMessage,
      fieldErrors,
    }
  }

  if (error instanceof Error && error.message) {
    return { message: error.message || fallbackMessage, fieldErrors: {} }
  }

  return { message: fallbackMessage, fieldErrors: {} }
}

export function getFieldError(fieldErrors: FieldErrors, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const messages = fieldErrors[key]
    if (messages && messages.length > 0) {
      return messages[0]
    }
  }
  return undefined
}

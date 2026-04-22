// ABOUTME: Extracts human-readable messages from RTK Query error objects.
// ABOUTME: Handles both server errors (FetchBaseQueryError) and network errors (SerializedError).

import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'
import type { SerializedError } from '@reduxjs/toolkit'

type RtkError = FetchBaseQueryError | SerializedError | undefined

export function getErrorMessage(error: RtkError, fallback = 'Something went wrong'): string | null {
  if (!error) return null

  // Server responded with an error (e.g. 404, 500)
  if ('data' in error) {
    const data = error.data as { detail?: string } | string | undefined
    if (typeof data === 'string') return data
    if (data && typeof data === 'object' && data.detail) return data.detail
    return `Server error (${error.status})`
  }

  // Network error (e.g. connection refused)
  if ('error' in error) return error.error

  // SerializedError from rejected thunk
  if ('message' in error) return error.message ?? fallback

  return fallback
}

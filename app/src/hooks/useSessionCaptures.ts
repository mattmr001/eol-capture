// ABOUTME: Capture list with polling for live status updates.
// ABOUTME: Polls every 5 seconds to detect VLM processing completion.

import { useListCapturesQuery } from '../core/api'
import { getErrorMessage } from '../core/errors'

const POLL_INTERVAL = 5000

export function useSessionCaptures(sessionId: string) {
  const { data: captures = [], isLoading, isFetching, error, refetch } = useListCapturesQuery(sessionId, {
    pollingInterval: POLL_INTERVAL,
  })

  return {
    captures,
    loading: isLoading,
    fetching: isFetching,
    error: getErrorMessage(error),
    refetch,
  }
}

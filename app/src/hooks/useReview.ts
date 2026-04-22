// ABOUTME: Fetches capture result data and provides correction/approval actions.
// ABOUTME: Manages local edits to extraction items before submitting to server.

import { useEffect, useState } from 'react'
import { Alert } from 'react-native'
import {
  useGetCaptureQuery,
  useUpdateResultMutation,
  useApproveCaptureMutation,
  captureImageUrl,
  ExtractionItem,
} from '../core/api'
import { getErrorMessage } from '../core/errors'

export function useReview(captureId: string) {
  const { data: capture, isLoading, error } = useGetCaptureQuery(captureId)
  const [updateResult] = useUpdateResultMutation()
  const [approveCapture] = useApproveCaptureMutation()

  const [items, setItems] = useState<ExtractionItem[]>([])
  const [submitting, setSubmitting] = useState(false)

  // Seed local items from query data
  useEffect(() => {
    if (!capture?.result) return
    const extraction = capture.result.corrected_extraction ?? capture.result.original_extraction
    if (extraction && 'items' in extraction) {
      setItems((extraction as { items: ExtractionItem[] }).items)
    }
  }, [capture?.result])

  const updateItem = (index: number, updates: Partial<ExtractionItem>) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...updates } : item)))
  }

  const resolveFlag = (index: number, correctedText: string) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, text: correctedText, flagged: false } : item
      )
    )
  }

  const submitCorrections = async () => {
    if (!capture?.result) return
    setSubmitting(true)
    try {
      const corrected = { ...capture.result.original_extraction, items }
      await updateResult({ captureId, correctedExtraction: corrected }).unwrap()
    } catch (e) {
      Alert.alert('Failed to save corrections', e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setSubmitting(false)
    }
  }

  const approve = async () => {
    setSubmitting(true)
    try {
      // Submit any pending corrections first
      if (capture?.result) {
        const corrected = { ...capture.result.original_extraction, items }
        await updateResult({ captureId, correctedExtraction: corrected }).unwrap()
      }
      await approveCapture(captureId).unwrap()
    } catch (e) {
      Alert.alert('Failed to approve', e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setSubmitting(false)
    }
  }

  const hasFlaggedItems = items.some((item) => item.flagged)
  const isReviewed = capture?.status === 'reviewed'
  const imageUrl = captureImageUrl(captureId)

  return {
    capture: capture ?? null,
    items,
    loading: isLoading,
    submitting,
    error: getErrorMessage(error),
    hasFlaggedItems,
    isReviewed,
    imageUrl,
    participantId: capture?.participant_id ?? null,
    participantCode: capture?.participant_code ?? null,
    protocolName: capture?.protocol_name ?? null,
    sessionId: capture?.session_id ?? null,
    updateItem,
    resolveFlag,
    submitCorrections,
    approve,
  }
}

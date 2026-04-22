// ABOUTME: RTK Query API slice and type definitions for the co-design capture backend.
// ABOUTME: Cache invalidation via tags replaces manual refetch logic.

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { SERVER_ADDRESS } from './config'

// ── Types ──────────────────────────────────────────────────

export interface Study {
  id: string
  name: string
  created_at: string
}

export interface Protocol {
  id: string
  name: string
  type: string
  config: Record<string, unknown>
}

export interface Participant {
  id: string
  study_id: string
  code: string
  demographics: Record<string, unknown> | null
  created_at: string
}

export interface Session {
  id: string
  study_id: string
  protocol_id: string
  protocol_name?: string
  capture_count?: number
  date: string
  notes: string | null
  created_at: string
}

export interface Capture {
  id: string
  session_id: string
  participant_id: string
  protocol_id: string
  image_path: string
  status: 'captured' | 'queued' | 'processing' | 'ready_for_review' | 'reviewed'
  model_used: string | null
  created_at: string
  updated_at: string
  participant_code?: string
  protocol_name?: string
}

export interface ExtractionItem {
  text: string
  extracted_text?: string
  reference_text?: string
  confidence?: number
  flagged?: boolean
  category?: string
  rank: number
}

export interface CaptureResult {
  id: string
  capture_id: string
  original_extraction: {
    items: ExtractionItem[]
    flags: string[]
    total_extracted: number
    total_matched?: number
    total_flagged?: number
    unmatched?: { text: string; detected_row: string }[]
  }
  corrected_extraction: Record<string, unknown> | null
  flags: string[] | null
  reviewed_at: string | null
}

export interface CaptureWithResult extends Capture {
  result: CaptureResult | null
}

// ── RTK Query API ──────────────────────────────────────────

export const TAG_TYPES = [
  'Studies', 'Study', 'Participants', 'Protocols', 'Sessions', 'Captures', 'Capture',
] as const

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: SERVER_ADDRESS }),
  refetchOnMountOrArgChange: true,
  tagTypes: TAG_TYPES,
  endpoints: (builder) => ({

    // ── Studies ──

    listStudies: builder.query<Study[], void>({
      query: () => '/studies',
      providesTags: ['Studies'],
    }),

    getStudy: builder.query<Study, string>({
      query: (studyId) => `/studies/${studyId}`,
      providesTags: (_result, _error, studyId) => [{ type: 'Study', id: studyId }],
    }),

    createStudy: builder.mutation<Study, { name: string }>({
      query: (body) => ({ url: '/studies', method: 'POST', body }),
      invalidatesTags: ['Studies'],
    }),

    // ── Protocols ──

    listProtocols: builder.query<Protocol[], void>({
      query: () => '/protocols',
      providesTags: ['Protocols'],
    }),

    // ── Participants ──

    listParticipants: builder.query<Participant[], string>({
      query: (studyId) => `/studies/${studyId}/participants`,
      providesTags: (_result, _error, studyId) => [{ type: 'Participants', id: studyId }],
    }),

    addParticipant: builder.mutation<Participant, { studyId: string; code: string; demographics?: Record<string, unknown> }>({
      query: ({ studyId, ...body }) => ({
        url: `/studies/${studyId}/participants`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { studyId }) => [{ type: 'Participants', id: studyId }],
    }),

    // ── Sessions ──

    listSessions: builder.query<Session[], string>({
      query: (studyId) => `/studies/${studyId}/sessions`,
      providesTags: (_result, _error, studyId) => [{ type: 'Sessions', id: studyId }],
    }),

    createSession: builder.mutation<Session, { studyId: string; protocolId: string; date: string; notes?: string }>({
      query: ({ studyId, protocolId, date, notes }) => ({
        url: `/studies/${studyId}/sessions`,
        method: 'POST',
        body: { protocol_id: protocolId, date, notes },
      }),
      invalidatesTags: (_result, _error, { studyId }) => [{ type: 'Sessions', id: studyId }],
    }),

    // ── Captures ──

    listCaptures: builder.query<Capture[], string>({
      query: (sessionId) => `/captures?session_id=${sessionId}`,
      providesTags: (_result, _error, sessionId) => [{ type: 'Captures', id: sessionId }],
    }),

    getCapture: builder.query<CaptureWithResult, string>({
      query: (captureId) => `/captures/${captureId}`,
      providesTags: (_result, _error, captureId) => [{ type: 'Capture', id: captureId }],
    }),

    uploadCapture: builder.mutation<Capture, { sessionId: string; participantId: string; imageUri: string }>({
      queryFn: async ({ sessionId, participantId, imageUri }, _api, _extraOptions, baseQuery) => {
        const formData = new FormData()
        formData.append('session_id', sessionId)
        formData.append('participant_id', participantId)
        formData.append('image', {
          uri: imageUri,
          type: 'image/jpeg',
          name: 'capture.jpg',
        } as unknown as Blob)

        const result = await baseQuery({
          url: '/captures',
          method: 'POST',
          body: formData,
        })

        if (result.error) return { error: result.error }
        return { data: result.data as Capture }
      },
      invalidatesTags: (_result, _error, { sessionId }) => [{ type: 'Captures', id: sessionId }],
    }),

    // ── Review ──

    updateResult: builder.mutation<{ status: string }, { captureId: string; correctedExtraction: Record<string, unknown> }>({
      query: ({ captureId, correctedExtraction }) => ({
        url: `/captures/${captureId}/result`,
        method: 'PUT',
        body: { corrected_extraction: correctedExtraction },
      }),
      invalidatesTags: (_result, _error, { captureId }) => [{ type: 'Capture', id: captureId }],
    }),

    approveCapture: builder.mutation<{ status: string }, string>({
      query: (captureId) => ({
        url: `/captures/${captureId}/approve`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, captureId) => [{ type: 'Capture', id: captureId }],
    }),

    reassignParticipant: builder.mutation<
      Capture,
      { captureId: string; participantId: string }
    >({
      query: ({ captureId, participantId }) => ({
        url: `/captures/${captureId}/participant`,
        method: 'PATCH',
        body: { participant_id: participantId },
      }),
      invalidatesTags: (_result, _error, { captureId }) => [
        { type: 'Capture', id: captureId },
        'Captures',
      ],
    }),

    retakeCapture: builder.mutation<
      Capture,
      { captureId: string; imageUri: string }
    >({
      queryFn: async ({ captureId, imageUri }, _api, _extraOptions, baseQuery) => {
        const formData = new FormData()
        formData.append('image', {
          uri: imageUri,
          type: 'image/jpeg',
          name: 'retake.jpg',
        } as unknown as Blob)

        const result = await baseQuery({
          url: `/captures/${captureId}/image`,
          method: 'PUT',
          body: formData,
        })

        if (result.error) return { error: result.error }
        return { data: result.data as Capture }
      },
      invalidatesTags: (_result, _error, { captureId }) => [
        { type: 'Capture', id: captureId },
        'Captures',
      ],
    }),
  }),
})

export const {
  useListStudiesQuery,
  useGetStudyQuery,
  useCreateStudyMutation,
  useListProtocolsQuery,
  useListParticipantsQuery,
  useAddParticipantMutation,
  useListSessionsQuery,
  useCreateSessionMutation,
  useListCapturesQuery,
  useGetCaptureQuery,
  useUploadCaptureMutation,
  useUpdateResultMutation,
  useApproveCaptureMutation,
  useReassignParticipantMutation,
  useRetakeCaptureMutation,
} = apiSlice

export function captureImageUrl(captureId: string): string {
  return `${SERVER_ADDRESS}/captures/${captureId}/image`
}


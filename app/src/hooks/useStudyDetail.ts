// ABOUTME: Combines study, participants, sessions, and protocols queries.
// ABOUTME: Provides createSession mutation with automatic cache invalidation.

import {
  useGetStudyQuery,
  useListParticipantsQuery,
  useListSessionsQuery,
  useListProtocolsQuery,
  useCreateSessionMutation,
} from '../core/api'
import { getErrorMessage } from '../core/errors'

export function useStudyDetail(studyId: string) {
  const study = useGetStudyQuery(studyId)
  const participants = useListParticipantsQuery(studyId)
  const sessions = useListSessionsQuery(studyId)
  const protocols = useListProtocolsQuery()
  const [createSession] = useCreateSessionMutation()

  const loading = study.isLoading || participants.isLoading || sessions.isLoading || protocols.isLoading
  const error = getErrorMessage(study.error) || getErrorMessage(participants.error) || getErrorMessage(sessions.error)

  return {
    study: study.data ?? null,
    participants: participants.data ?? [],
    sessions: sessions.data ?? [],
    protocols: protocols.data ?? [],
    loading,
    error,
    createSession: (protocolId: string) => {
      const today = new Date().toISOString().split('T')[0]
      return createSession({ studyId, protocolId, date: today }).unwrap()
    },
  }
}

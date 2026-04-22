// ABOUTME: Study list data and create mutation via RTK Query.
// ABOUTME: Provides loading, error, refetch, and createStudy for the home screen.

import { useListStudiesQuery, useCreateStudyMutation } from '../core/api'
import { getErrorMessage } from '../core/errors'

export function useStudies() {
  const { data: studies = [], isLoading, isFetching, error, refetch } = useListStudiesQuery()
  const [createStudy] = useCreateStudyMutation()

  return {
    studies,
    loading: isLoading,
    fetching: isFetching,
    error: getErrorMessage(error),
    refetch,
    createStudy: (name: string) => createStudy({ name }).unwrap(),
  }
}

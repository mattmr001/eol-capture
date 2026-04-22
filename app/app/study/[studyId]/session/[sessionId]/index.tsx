// ABOUTME: Capture inbox — all captures for a session with live status polling.
// ABOUTME: Navigate to camera for new captures or review for completed ones.

import { useState } from 'react'
import { View, Text, FlatList, Pressable, ActivityIndicator, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { CaptureRow } from '../../../../../src/components/CaptureRow'
import { EmptyState } from '../../../../../src/components/EmptyState'
import { Separator } from '../../../../../src/components/Separator'
import { useGetStudyQuery } from '../../../../../src/core/api'
import { useSessionCaptures } from '../../../../../src/hooks/useSessionCaptures'
import { theme } from '../../../../../src/theme'

export default function CaptureInboxScreen() {
  const { studyId, sessionId } = useLocalSearchParams<{ studyId: string; sessionId: string }>()
  const router = useRouter()
  const { captures, loading, refetch } = useSessionCaptures(sessionId!)
  const { data: study } = useGetStudyQuery(studyId!)
  const readyCount = captures.filter((c) => c.status === 'ready_for_review').length
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  const handleCapture = () => {
    router.push(`/study/${studyId}/session/${sessionId}/capture`)
  }

  const handleCapturePress = (captureId: string, status: string) => {
    if (status === 'ready_for_review' || status === 'reviewed') {
      router.push(`/study/${studyId}/session/${sessionId}/review/${captureId}`)
    }
  }

  if (loading && captures.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.text.muted} />
      </View>
    )
  }

  if (captures.length === 0) {
    return (
      <>
        <Stack.Screen options={{ title: 'Session' }} />
        <EmptyState
          message="No captures yet. Photograph cards or sticky notes to begin."
          actionLabel="Capture Photo"
          onAction={handleCapture}
        />
      </>
    )
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Session' }} />
      <View style={styles.container}>
        {readyCount > 0 && (
          <View style={styles.headerBar}>
            <Text style={styles.headerText}>
              {study?.name ?? 'Session'} · {readyCount} ready
            </Text>
          </View>
        )}
        <FlatList
          data={captures}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <CaptureRow
              participantCode={item.participant_code || item.participant_id.slice(0, 8)}
              protocolName={item.protocol_name || item.protocol_id.slice(0, 8)}
              status={item.status}
              onPress={() => handleCapturePress(item.id, item.status)}
            />
          )}
          ItemSeparatorComponent={Separator}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          contentContainerStyle={styles.list}
        />
        <View style={styles.footer}>
          <Pressable
            style={({ pressed }) => [
              styles.captureButton,
              pressed && { opacity: theme.button.pressedOpacity },
            ]}
            onPress={handleCapture}
          >
            <Text style={styles.captureButtonText}>Capture Photo</Text>
          </Pressable>
        </View>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.bg.primary,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.bg.primary,
  },
  list: {
    flexGrow: 1,
  },
  footer: {
    padding: theme.spacing.md,
    borderTopWidth: theme.separator.height,
    borderTopColor: theme.separator.color,
  },
  captureButton: {
    backgroundColor: theme.button.primary.bg,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.button.primary.text,
  },
  headerBar: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.bg.surface,
    borderBottomWidth: theme.separator.height,
    borderBottomColor: theme.separator.color,
  },
  headerText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.label,
    color: theme.text.primary,
  },
})

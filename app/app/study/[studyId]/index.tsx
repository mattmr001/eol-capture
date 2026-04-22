// ABOUTME: Study detail — participant summary card + protocol-based session list.
// ABOUTME: Tap a protocol to start a new session. Tap a session to enter capture inbox.

import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { Separator } from '../../../src/components/Separator'
import { ErrorMessage } from '../../../src/components/ErrorMessage'
import { useStudyDetail } from '../../../src/hooks/useStudyDetail'
import { theme } from '../../../src/theme'

export default function StudyDetailScreen() {
  const { studyId } = useLocalSearchParams<{ studyId: string }>()
  const router = useRouter()
  const { study, participants, sessions, protocols, loading, error, createSession } = useStudyDetail(studyId!)

  const handleAddParticipant = () => {
    router.push(`/study/${studyId}/add-participant`)
  }

  const handleNewSession = async (protocolId: string) => {
    try {
      await createSession(protocolId)
    } catch (e) {
      Alert.alert('Failed to create session', e instanceof Error ? e.message : 'Unknown error')
    }
  }

  if (loading && !study) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.text.muted} />
      </View>
    )
  }

  if (error && !study) {
    return <ErrorMessage message={error} />
  }

  return (
    <>
      <Stack.Screen options={{ title: study?.name || 'Study' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Participant summary card */}
        <Pressable
          style={({ pressed }) => [
            styles.participantCard,
            pressed && { backgroundColor: theme.bg.pressed },
          ]}
          onPress={handleAddParticipant}
          accessibilityLabel={participants.length > 0
            ? `${participants.length} participants: ${participants.map(p => p.code).join(', ')}`
            : 'Add participants'
          }
        >
          <View style={styles.participantCardContent}>
            <Text style={styles.participantCount}>
              {participants.length} {participants.length === 1 ? 'Participant' : 'Participants'}
            </Text>
            {participants.length > 0 ? (
              <Text style={styles.participantCodes} numberOfLines={1}>
                {participants.map((p) => p.code).join(' · ')}
              </Text>
            ) : (
              <Text style={styles.participantHint}>Tap to add participants</Text>
            )}
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        {/* New session — protocol pills */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Sessions</Text>
        </View>
        <View style={styles.protocolPills}>
          {protocols.map((p) => (
            <Pressable
              key={p.id}
              style={({ pressed }) => [
                styles.protocolPill,
                pressed && { opacity: theme.button.pressedOpacity },
              ]}
              onPress={() => handleNewSession(p.id)}
            >
              <Text style={styles.protocolPillText}>+ {p.name}</Text>
            </Pressable>
          ))}
        </View>

        {/* Session list */}
        {sessions.length === 0 ? (
          <Text style={styles.emptyText}>Start a session by tapping a protocol above.</Text>
        ) : (
          sessions.map((s, i) => {
            const dateStr = new Date(s.date + 'T00:00:00').toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })
            return (
              <View key={s.id}>
                {i > 0 && <Separator />}
                <Pressable
                  style={({ pressed }) => [
                    styles.sessionRow,
                    pressed && { backgroundColor: theme.bg.pressed },
                  ]}
                  onPress={() => router.push(`/study/${studyId}/session/${s.id}`)}
                  accessibilityLabel={`${s.protocol_name} session ${dateStr}`}
                >
                  <View style={styles.sessionLeft}>
                    <Text style={styles.sessionDate}>{dateStr}</Text>
                    <Text style={styles.sessionMeta}>
                      {s.protocol_name}{s.capture_count ? ` · ${s.capture_count} captures` : ''}
                    </Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              </View>
            )
          })
        )}
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.bg.primary,
  },
  content: {
    paddingBottom: theme.spacing.xxxl,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.bg.primary,
  },
  participantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.bg.surface,
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.button.radius,
  },
  participantCardContent: {
    flex: 1,
  },
  participantCount: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
    marginBottom: theme.spacing.xs,
  },
  participantCodes: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
  },
  participantHint: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.placeholder,
  },
  chevron: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.heading,
    color: theme.text.disabled,
    marginLeft: theme.spacing.sm,
  },
  sectionHeader: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.subtitle,
    color: theme.text.primary,
  },
  protocolPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  protocolPill: {
    backgroundColor: theme.bg.inverse,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.button.radius,
    minHeight: theme.touchTarget,
    justifyContent: 'center',
  },
  protocolPillText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.label,
    color: theme.text.inverse,
  },
  emptyText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.body,
    color: theme.text.muted,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    minHeight: theme.touchTarget,
  },
  sessionLeft: {
    flex: 1,
  },
  sessionDate: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
    marginBottom: theme.spacing.xs,
  },
  sessionMeta: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
  },
})

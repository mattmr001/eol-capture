// ABOUTME: Capture list row — participant code, protocol, status chip + marker.
// ABOUTME: Finished-processing rows get a left-edge marker and a status chip.

import { Text, Pressable, View, StyleSheet } from 'react-native'
import { theme } from '../theme'

type CaptureStatus = 'captured' | 'queued' | 'processing' | 'ready_for_review' | 'reviewed'

interface CaptureRowProps {
  participantCode: string
  protocolName: string
  status: CaptureStatus
  onPress: () => void
}

const STATUS_LABELS: Record<CaptureStatus, string> = {
  captured: 'Captured',
  queued: 'Queued',
  processing: 'Processing...',
  ready_for_review: 'Ready for review',
  reviewed: 'Reviewed',
}

export function CaptureRow({ participantCode, protocolName, status, onPress }: CaptureRowProps) {
  const isReady = status === 'ready_for_review'
  const isReviewed = status === 'reviewed'
  const isFinishedProcessing = isReady || isReviewed

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        pressed && { backgroundColor: theme.bg.pressed },
      ]}
      onPress={onPress}
    >
      {isFinishedProcessing && <View style={styles.marker} />}
      <View style={styles.content}>
        <View style={styles.left}>
          <Text style={styles.participant}>{participantCode}</Text>
          <Text style={styles.protocol}>{protocolName}</Text>
        </View>

        {isReady && (
          <View style={styles.chipReady}>
            <Text style={styles.chipReadyText}>Ready for review</Text>
          </View>
        )}
        {isReviewed && (
          <View style={styles.chipReviewed}>
            <Text style={styles.chipReviewedText}>Reviewed</Text>
          </View>
        )}
        {!isReady && !isReviewed && (
          <Text style={styles.statusText}>{STATUS_LABELS[status]}</Text>
        )}

        {isFinishedProcessing && <Text style={styles.chevron}>›</Text>}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    minHeight: theme.touchTarget,
  },
  marker: {
    width: 4,
    backgroundColor: theme.text.primary,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  left: {
    flex: 1,
  },
  participant: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
    marginBottom: theme.spacing.xs,
  },
  protocol: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
  },
  chipReady: {
    backgroundColor: theme.text.primary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.button.radius,
  },
  chipReadyText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.label,
    color: theme.text.inverse,
  },
  chipReviewed: {
    borderWidth: 1,
    borderColor: theme.text.muted,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.button.radius,
  },
  chipReviewedText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.label,
    color: theme.text.muted,
  },
  statusText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.label,
    color: theme.text.muted,
  },
  chevron: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.heading,
    color: theme.text.disabled,
    marginLeft: theme.spacing.sm,
  },
})

// ABOUTME: Review screen — photo + extracted items + correction workflow + approve.
// ABOUTME: Core review workflow: view extraction, correct flagged items, approve.

import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet, Dimensions } from 'react-native'
import { Image } from 'expo-image'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { ExtractionItem } from '../../../../../../src/components/ExtractionItem'
import { ErrorMessage } from '../../../../../../src/components/ErrorMessage'
import { Separator } from '../../../../../../src/components/Separator'
import { ParticipantPicker } from '../../../../../../src/components/ParticipantPicker'
import { useListParticipantsQuery, useReassignParticipantMutation } from '../../../../../../src/core/api'
import { useReview } from '../../../../../../src/hooks/useReview'
import { theme } from '../../../../../../src/theme'

const SCREEN_WIDTH = Dimensions.get('window').width
const IMAGE_HEIGHT = SCREEN_WIDTH * 0.75

function formatDate(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return ''
  }
}

export default function ReviewScreen() {
  const { studyId, sessionId, captureId } = useLocalSearchParams<{
    studyId: string
    sessionId: string
    captureId: string
  }>()
  const router = useRouter()
  const {
    capture,
    items,
    loading,
    submitting,
    error,
    hasFlaggedItems,
    isReviewed,
    imageUrl,
    participantId,
    participantCode,
    protocolName,
    resolveFlag,
    approve,
  } = useReview(captureId!)
  const { data: participants = [] } = useListParticipantsQuery(studyId!)
  const [reassignParticipant] = useReassignParticipantMutation()

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.text.muted} />
      </View>
    )
  }

  if (error) {
    return <ErrorMessage message={error} />
  }

  if (!capture?.result) {
    return (
      <View style={styles.centered}>
        <Text style={styles.statusText}>
          {capture?.status === 'processing' ? 'Processing...' : 'Waiting for extraction...'}
        </Text>
      </View>
    )
  }

  const extraction = capture.result.original_extraction
  const canApprove = !hasFlaggedItems && !isReviewed && !submitting

  return (
    <>
      <Stack.Screen options={{ title: 'Review' }} />
      <ScrollView style={styles.container}>
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          contentFit="contain"
        />

        <View style={styles.header}>
          <View style={styles.headerTop}>
            <ParticipantPicker
              participants={participants}
              selectedId={participantId}
              onSelect={(pid) => {
                reassignParticipant({ captureId: captureId!, participantId: pid })
              }}
              variant="review"
            />
            <Text style={styles.headerMeta}>
              {protocolName}
              {capture?.created_at && ` · ${formatDate(capture.created_at)}`}
            </Text>
          </View>
          <Text style={styles.summaryText}>
            {extraction.total_extracted} extracted
            {extraction.total_matched !== undefined && ` · ${extraction.total_matched} matched`}
            {extraction.total_flagged ? ` · ${extraction.total_flagged} flagged` : ''}
          </Text>
          {isReviewed && (
            <Text style={styles.approvedBadge}>Approved</Text>
          )}
        </View>

        <Separator />

        {items.map((item, index) => (
          <View key={index}>
            {index > 0 && <Separator />}
            <ExtractionItem
              text={item.text}
              referenceText={item.reference_text}
              confidence={item.confidence}
              flagged={item.flagged}
              category={item.category}
              rank={item.rank}
              onResolve={(corrected) => resolveFlag(index, corrected)}
              disabled={isReviewed}
            />
          </View>
        ))}

        {extraction.unmatched && extraction.unmatched.length > 0 && (
          <>
            <Separator />
            <View style={styles.unmatchedSection}>
              <Text style={styles.unmatchedTitle}>Unmatched</Text>
              {extraction.unmatched.map((u, i) => (
                <Text key={i} style={styles.unmatchedItem}>
                  {u.text} (detected: {u.detected_row})
                </Text>
              ))}
            </View>
          </>
        )}

        <View style={styles.actions}>
          {!isReviewed && (
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.retakeButton,
                  pressed && { opacity: theme.button.pressedOpacity },
                ]}
                onPress={() => {
                  router.push({
                    pathname: `/study/${studyId}/session/${sessionId}/capture` as never,
                    params: { retakeCaptureId: captureId!, participantId: participantId ?? '' },
                  })
                }}
              >
                <Text style={styles.retakeButtonText}>Retake</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.approveButton,
                  !canApprove && styles.approveButtonDisabled,
                  pressed && canApprove && { opacity: theme.button.pressedOpacity },
                ]}
                onPress={approve}
                disabled={!canApprove}
              >
                <Text style={[styles.approveButtonText, !canApprove && styles.approveButtonTextDisabled]}>
                  {submitting ? 'Approving...' : hasFlaggedItems ? 'Resolve flagged items first' : 'Approve'}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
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
  statusText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.body,
    color: theme.text.muted,
  },
  image: {
    width: SCREEN_WIDTH,
    height: IMAGE_HEIGHT,
    backgroundColor: theme.bg.surface,
  },
  header: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerMeta: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
    flexShrink: 1,
    marginLeft: theme.spacing.sm,
  },
  summaryText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.label,
    color: theme.text.muted,
  },
  approvedBadge: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.label,
    color: theme.text.primary,
  },
  unmatchedSection: {
    padding: theme.spacing.md,
  },
  unmatchedTitle: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.label,
    color: theme.text.muted,
    marginBottom: theme.spacing.sm,
  },
  unmatchedItem: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
    marginBottom: theme.spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xxxl,
    gap: theme.spacing.sm,
  },
  retakeButton: {
    flex: 1,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    borderWidth: 1,
    borderColor: theme.text.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retakeButtonText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
  },
  approveButton: {
    flex: 2,
    backgroundColor: theme.button.primary.bg,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveButtonDisabled: {
    backgroundColor: theme.bg.input,
  },
  approveButtonText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.button.primary.text,
  },
  approveButtonTextDisabled: {
    color: theme.text.disabled,
  },
})

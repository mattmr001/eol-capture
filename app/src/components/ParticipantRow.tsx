// ABOUTME: Participant list row — code + demographics summary.
// ABOUTME: Dumb presentational, tappable for future detail view.

import { Text, Pressable, StyleSheet } from 'react-native'
import { theme } from '../theme'

interface ParticipantRowProps {
  code: string
  demographics: Record<string, unknown> | null
  onPress?: () => void
}

export function ParticipantRow({ code, demographics, onPress }: ParticipantRowProps) {
  const summary = demographics
    ? Object.values(demographics).filter(Boolean).slice(0, 3).join(' · ')
    : ''

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        pressed && onPress && { backgroundColor: theme.bg.pressed },
      ]}
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={code}
    >
      <Text style={styles.code}>{code}</Text>
      {summary ? <Text style={styles.demographics}>{summary}</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  code: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
    marginBottom: theme.spacing.xs,
  },
  demographics: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
  },
})

// ABOUTME: Session list row — date + notes.
// ABOUTME: Dumb presentational, tappable to navigate to capture inbox.

import { Text, Pressable, StyleSheet } from 'react-native'
import { theme } from '../theme'

interface SessionRowProps {
  date: string
  notes: string | null
  onPress: () => void
}

export function SessionRow({ date, notes, onPress }: SessionRowProps) {
  const dateStr = new Date(date + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        pressed && { backgroundColor: theme.bg.pressed },
      ]}
      onPress={onPress}
    >
      <Text style={styles.date}>{dateStr}</Text>
      {notes ? <Text style={styles.notes}>{notes}</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  date: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
    marginBottom: theme.spacing.xs,
  },
  notes: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
  },
})

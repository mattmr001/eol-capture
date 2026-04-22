// ABOUTME: Study list row — name, date, participant count.
// ABOUTME: Dumb presentational component, Pressable for navigation.

import { Text, View, Pressable, StyleSheet } from 'react-native'
import { theme } from '../theme'

interface StudyRowProps {
  name: string
  createdAt: string
  onPress: () => void
}

export function StudyRow({ name, createdAt, onPress }: StudyRowProps) {
  const dateStr = new Date(createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        pressed && { backgroundColor: theme.bg.pressed },
      ]}
      onPress={onPress}
      accessibilityLabel={name}
    >
      <View style={styles.content}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.date}>{dateStr}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  content: {
    flex: 1,
  },
  chevron: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.heading,
    color: theme.text.disabled,
    marginLeft: theme.spacing.sm,
  },
  name: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.subtitle,
    color: theme.text.primary,
    marginBottom: theme.spacing.xs,
  },
  date: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
  },
})

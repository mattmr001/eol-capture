// ABOUTME: Reusable empty state — message + primary CTA button.
// ABOUTME: Used when a list has no data (no studies, no captures, etc.).

import { View, Text, Pressable, StyleSheet } from 'react-native'
import { theme } from '../theme'

interface EmptyStateProps {
  message: string
  actionLabel: string
  onAction: () => void
}

export function EmptyState({ message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.message}>{message}</Text>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          pressed && { opacity: theme.button.pressedOpacity },
        ]}
        onPress={onAction}
      >
        <Text style={styles.buttonText}>{actionLabel}</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  message: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.body,
    color: theme.text.muted,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  button: {
    backgroundColor: theme.button.primary.bg,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  buttonText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.button.primary.text,
  },
})

// ABOUTME: Inline error display with retry button.
// ABOUTME: Used in screens when an RTK Query request fails.

import { View, Text, Pressable, StyleSheet } from 'react-native'
import { theme } from '../theme'

interface ErrorMessageProps {
  message: string
  onRetry?: () => void
}

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && { opacity: theme.button.pressedOpacity },
          ]}
          onPress={onRetry}
        >
          <Text style={styles.buttonText}>Retry</Text>
        </Pressable>
      )}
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
    backgroundColor: theme.button.secondary.bg,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  buttonText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.button.secondary.text,
  },
})

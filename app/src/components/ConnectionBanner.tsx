// ABOUTME: Thin banner showing server connection status.
// ABOUTME: Hidden when connected, visible with "Server unreachable" when disconnected.

import { View, Text, StyleSheet } from 'react-native'
import { theme } from '../theme'

export function ConnectionBanner({ isReachable }: { isReachable: boolean }) {
  if (isReachable) return null

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>Server unreachable</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: theme.bg.input,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  text: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
  },
})

// ABOUTME: Hairline separator for FlatList items.
// ABOUTME: 1px grey-10 line matching A17 design system.

import { View, StyleSheet } from 'react-native'
import { theme } from '../theme'

export function Separator() {
  return <View style={styles.line} />
}

const styles = StyleSheet.create({
  line: {
    height: theme.separator.height,
    backgroundColor: theme.separator.color,
    marginHorizontal: theme.spacing.md,
  },
})

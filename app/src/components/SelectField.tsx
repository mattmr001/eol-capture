// ABOUTME: Labeled select field — shows options as tappable rows.
// ABOUTME: Grey-05 fill, selected option highlighted with pressed background.

import { View, Text, Pressable, StyleSheet } from 'react-native'
import { theme } from '../theme'

interface SelectFieldProps {
  label: string
  options: string[]
  value: string | null
  onSelect: (value: string) => void
}

export function SelectField({ label, options, value, onSelect }: SelectFieldProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.options}>
        {options.map((option) => (
          <Pressable
            key={option}
            style={({ pressed }) => [
              styles.option,
              value === option && styles.optionSelected,
              pressed && { opacity: theme.button.pressedOpacity },
            ]}
            onPress={() => onSelect(option)}
          >
            <Text
              style={[
                styles.optionText,
                value === option && styles.optionTextSelected,
              ]}
            >
              {option}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.label,
    color: theme.text.muted,
    marginBottom: theme.spacing.sm,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  option: {
    backgroundColor: theme.bg.input,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.button.radius,
  },
  optionSelected: {
    backgroundColor: theme.bg.inverse,
  },
  optionText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.label,
    color: theme.text.primary,
  },
  optionTextSelected: {
    color: theme.text.inverse,
    fontFamily: theme.font.familyBold,
  },
})

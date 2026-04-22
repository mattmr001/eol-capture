// ABOUTME: Labeled text input with grey-05 fill, no border.
// ABOUTME: A17-inspired — label above input, validation on blur.

import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native'
import { theme } from '../theme'

interface TextInputFieldProps extends Omit<TextInputProps, 'style'> {
  label: string
  error?: string
}

export function TextInputField({ label, error, ...inputProps }: TextInputFieldProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error && styles.inputError]}
        placeholderTextColor={theme.input.placeholder}
        {...inputProps}
      />
      {error && <Text style={styles.error}>{error}</Text>}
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
  input: {
    backgroundColor: theme.input.bg,
    height: theme.input.height,
    paddingHorizontal: theme.input.paddingHorizontal,
    fontFamily: theme.font.family,
    fontSize: theme.input.fontSize,
    color: theme.input.text,
    borderRadius: theme.button.radius,
  },
  inputError: {
    borderWidth: 1,
    borderColor: theme.text.muted,
  },
  error: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
    marginTop: theme.spacing.xs,
  },
})

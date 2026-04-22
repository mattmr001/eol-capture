// ABOUTME: Extraction result row — matched text with confidence indicator.
// ABOUTME: Tappable to edit/correct. Flagged items shown bold with warning.

import { useState } from 'react'
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native'
import { theme } from '../theme'

interface ExtractionItemProps {
  text: string
  referenceText?: string
  confidence?: number
  flagged?: boolean
  category?: string
  rank: number
  onResolve: (correctedText: string) => void
  disabled?: boolean
}

export function ExtractionItem({
  text,
  referenceText,
  confidence,
  flagged,
  category,
  rank,
  onResolve,
  disabled,
}: ExtractionItemProps) {
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(text)

  const handleSave = () => {
    if (editText.trim()) {
      onResolve(editText.trim())
    }
    setEditing(false)
  }

  if (editing) {
    return (
      <View style={styles.container}>
        <View style={styles.editRow}>
          <TextInput
            style={styles.editInput}
            value={editText}
            onChangeText={setEditText}
            autoFocus
            onSubmitEditing={handleSave}
            returnKeyType="done"
          />
          <Pressable
            style={({ pressed }) => [
              styles.saveBtn,
              pressed && { opacity: theme.button.pressedOpacity },
            ]}
            onPress={handleSave}
          >
            <Text style={styles.saveBtnText}>Save</Text>
          </Pressable>
        </View>
        {referenceText && (
          <Text style={styles.reference}>Ref: {referenceText}</Text>
        )}
      </View>
    )
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        flagged && styles.flaggedContainer,
        pressed && !disabled && { backgroundColor: theme.bg.pressed },
      ]}
      onPress={() => !disabled && setEditing(true)}
      disabled={disabled}
      accessibilityLabel={text}
    >
      <View style={styles.row}>
        <Text style={styles.rank}>{rank}</Text>
        <View style={styles.content}>
          <Text style={[styles.text, flagged && styles.flaggedText]}>{text}</Text>
          {referenceText && referenceText !== text && (
            <Text style={styles.reference}>Matched: {referenceText}</Text>
          )}
          {category && (
            <Text style={styles.category}>{category}</Text>
          )}
        </View>
        <Text style={styles.indicator}>{flagged ? '!' : ''}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  flaggedContainer: {
    backgroundColor: theme.bg.input,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rank: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.disabled,
    width: 24,
    paddingTop: 2,
  },
  content: {
    flex: 1,
  },
  text: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
  },
  flaggedText: {
    fontFamily: theme.font.familyBold,
  },
  reference: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
    marginTop: theme.spacing.xs,
  },
  category: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.caption,
    color: theme.text.muted,
    marginTop: theme.spacing.xs,
  },
  indicator: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
    width: 24,
    textAlign: 'center',
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  editInput: {
    flex: 1,
    backgroundColor: theme.bg.primary,
    height: theme.input.height,
    paddingHorizontal: theme.input.paddingHorizontal,
    fontFamily: theme.font.family,
    fontSize: theme.input.fontSize,
    color: theme.input.text,
    borderRadius: theme.button.radius,
    borderWidth: 1,
    borderColor: theme.separator.color,
  },
  saveBtn: {
    backgroundColor: theme.button.primary.bg,
    paddingHorizontal: theme.spacing.md,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.label,
    color: theme.button.primary.text,
  },
})

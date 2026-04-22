// ABOUTME: Tappable participant label with anchored dropdown for switching.
// ABOUTME: Used in camera overlay and review header — monochrome theme.

import { useState } from 'react'
import { View, Text, Pressable, Modal, StyleSheet, Dimensions } from 'react-native'
import { Participant } from '../core/api'
import { theme } from '../theme'

interface ParticipantPickerProps {
  participants: Participant[]
  selectedId: string | null
  onSelect: (id: string) => void
  /** Visual variant — 'camera' uses light-on-dark; 'review' uses dark-on-light */
  variant?: 'camera' | 'review'
}

export function ParticipantPicker({
  participants,
  selectedId,
  onSelect,
  variant = 'review',
}: ParticipantPickerProps) {
  const [open, setOpen] = useState(false)
  const selected = participants.find((p) => p.id === selectedId)
  const labelText = selected?.code ?? 'Select'

  const isCamera = variant === 'camera'

  return (
    <>
      <Pressable
        testID="ParticipantPickerTrigger"
        style={({ pressed }) => [
          styles.label,
          pressed && { opacity: theme.button.pressedOpacity },
        ]}
        onPress={() => setOpen(true)}
        accessibilityLabel={`Participant: ${labelText}. Tap to change.`}
      >
        <Text style={[styles.labelText, isCamera && styles.labelTextCamera]}>
          {labelText} ▾
        </Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <View style={styles.dropdown}>
            {participants.map((p) => (
              <Pressable
                key={p.id}
                testID={`ParticipantOption-${p.code}`}
                accessible
                accessibilityRole="button"
                accessibilityLabel={p.code}
                style={({ pressed }) => [
                  styles.item,
                  pressed && { backgroundColor: theme.bg.pressed },
                ]}
                onPress={() => {
                  onSelect(p.id)
                  setOpen(false)
                }}
              >
                <Text
                  style={[
                    styles.itemText,
                    p.id === selectedId && styles.itemTextSelected,
                  ]}
                >
                  {p.code}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  label: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  labelText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.heading,
    color: theme.text.primary,
  },
  labelTextCamera: {
    color: theme.text.inverse,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdown: {
    backgroundColor: theme.bg.surface,
    borderRadius: theme.button.radius,
    minWidth: Dimensions.get('window').width * 0.6,
    paddingVertical: theme.spacing.xs,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  item: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  itemText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
  },
  itemTextSelected: {
    fontFamily: theme.font.familyBold,
  },
})

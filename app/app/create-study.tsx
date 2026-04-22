// ABOUTME: Create study form — name only.
// ABOUTME: Protocol is selected per-session, not per-study.

import { useState } from 'react'
import { View, ScrollView, Pressable, Text, Alert, StyleSheet } from 'react-native'
import { useRouter, Stack } from 'expo-router'
import { TextInputField } from '../src/components/TextInputField'
import { useCreateStudyMutation } from '../src/core/api'
import { theme } from '../src/theme'

export default function CreateStudyScreen() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [createStudy, { isLoading: saving }] = useCreateStudyMutation()

  const canSave = name.trim().length > 0

  const handleSave = async () => {
    if (!canSave || saving) return
    try {
      await createStudy({ name: name.trim() }).unwrap()
      router.back()
    } catch (e) {
      Alert.alert('Failed to create study', e instanceof Error ? e.message : 'Unknown error')
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'New Study' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <TextInputField
          label="Study Name"
          placeholder="e.g. EOL Care — Waterloo April 2026"
          value={name}
          onChangeText={setName}
          autoFocus
        />

        <View style={styles.spacer} />

        <Pressable
          style={({ pressed }) => [
            styles.saveButton,
            !canSave && styles.saveButtonDisabled,
            pressed && canSave && { opacity: theme.button.pressedOpacity },
          ]}
          onPress={handleSave}
          disabled={!canSave || saving}
        >
          <Text style={[styles.saveButtonText, !canSave && styles.saveButtonTextDisabled]}>
            {saving ? 'Creating...' : 'Create Study'}
          </Text>
        </Pressable>
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.bg.primary,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xxxl,
  },
  spacer: {
    height: theme.spacing.xl,
  },
  saveButton: {
    backgroundColor: theme.button.primary.bg,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: theme.bg.input,
  },
  saveButtonText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.button.primary.text,
  },
  saveButtonTextDisabled: {
    color: theme.text.disabled,
  },
})

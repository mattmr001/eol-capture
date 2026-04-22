// ABOUTME: Add participant form — coded identifier + Sanders demographics.
// ABOUTME: Saves to server and navigates back to study detail.

import { useState } from 'react'
import { ScrollView, View, Text, Pressable, Alert, StyleSheet } from 'react-native'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { TextInputField } from '../../../src/components/TextInputField'
import { SelectField } from '../../../src/components/SelectField'
import { useAddParticipantMutation } from '../../../src/core/api'
import { theme } from '../../../src/theme'

const DEMOGRAPHICS_SCHEMA = [
  {
    name: 'genderIdentity',
    label: 'Gender Identity',
    options: ['Man', 'Woman', 'Non-binary', 'Two-Spirit', 'Prefer not to say', 'Self-describe'],
  },
  {
    name: 'populationGroup',
    label: 'Population Group',
    options: [
      'White', 'South Asian', 'Chinese', 'Black', 'Filipino', 'Latin American',
      'Arab', 'Southeast Asian', 'West Asian', 'Korean', 'Japanese', 'Other',
      'Prefer not to say',
    ],
  },
  {
    name: 'indigenousIdentity',
    label: 'Indigenous Identity',
    options: ['First Nations', 'Métis', 'Inuit', 'Not Indigenous', 'Prefer not to say'],
  },
  {
    name: 'education',
    label: 'Education',
    options: [
      'Less than high school', 'High school diploma', 'College/CÉGEP',
      'Trades certificate', "Bachelor's degree", 'Graduate degree',
    ],
  },
  {
    name: 'householdIncome',
    label: 'Household Income',
    options: ['Under $25,000', '$25,000–$49,999', '$50,000–$74,999', '$75,000–$99,999', '$100,000+'],
  },
  {
    name: 'selfAssessedHealth',
    label: 'Self-Assessed Health',
    options: ['Excellent', 'Very Good', 'Good', 'Fair', 'Poor'],
  },
]

export default function AddParticipantScreen() {
  const { studyId } = useLocalSearchParams<{ studyId: string }>()
  const router = useRouter()
  const [code, setCode] = useState('')
  const [age, setAge] = useState('')
  const [demographics, setDemographics] = useState<Record<string, string>>({})
  const [addParticipant, { isLoading: saving }] = useAddParticipantMutation()

  const canSave = code.trim().length > 0

  const handleSelect = (field: string, value: string) => {
    setDemographics((prev) => ({ ...prev, [field]: value }))
  }

  const handleSave = async () => {
    if (!canSave || saving) return
    try {
      const demo = { ...demographics, ...(age ? { age: parseInt(age, 10) } : {}) }
      await addParticipant({ studyId: studyId!, code: code.trim(), demographics: demo }).unwrap()
      router.back()
    } catch (e) {
      Alert.alert('Failed to save participant', e instanceof Error ? e.message : 'Unknown error')
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Add Participant' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <TextInputField
          label="Participant Code"
          placeholder="e.g. P001"
          value={code}
          onChangeText={setCode}
          autoFocus
          autoCapitalize="characters"
        />

        <TextInputField
          label="Age"
          placeholder="e.g. 65"
          value={age}
          onChangeText={setAge}
          keyboardType="number-pad"
        />

        {DEMOGRAPHICS_SCHEMA.map((field) => (
          <SelectField
            key={field.name}
            label={field.label}
            options={field.options}
            value={demographics[field.name] || null}
            onSelect={(v) => handleSelect(field.name, v)}
          />
        ))}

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
            {saving ? 'Saving...' : 'Save Participant'}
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

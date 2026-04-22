// ABOUTME: Camera capture screen — select participant then photograph.
// ABOUTME: Protocol comes from the session. Full-screen camera with minimal overlay.

import { useRef, useState, useEffect } from 'react'
import { View, Text, Pressable, StyleSheet, Alert, Image, ImageBackground } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { useListParticipantsQuery, useUploadCaptureMutation, useRetakeCaptureMutation } from '../../../../../src/core/api'
import { theme } from '../../../../../src/theme'
import { ParticipantPicker } from '../../../../../src/components/ParticipantPicker'

type Stage = 'select' | 'camera'

// Simulator demo mode: show a bundled test image in place of the camera
// viewfinder and upload that image on shutter tap. Toggle with
// EXPO_PUBLIC_DEMO_MODE=true when starting Expo.
const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === 'true'
const demoImage = require('../../../../../assets/eol-test-image.jpg')

export default function CaptureScreen() {
  const { studyId, sessionId, retakeCaptureId, participantId: preselectId } = useLocalSearchParams<{
    studyId: string
    sessionId: string
    retakeCaptureId?: string
    participantId?: string
  }>()
  const router = useRouter()
  const cameraRef = useRef<CameraView>(null)
  const [permission, requestPermission] = useCameraPermissions()

  const { data: participants = [] } = useListParticipantsQuery(studyId!)
  const [uploadCapture] = useUploadCaptureMutation()
  const [retakeCapture] = useRetakeCaptureMutation()

  const [stage, setStage] = useState<Stage>('select')
  const [selectedParticipant, setSelectedParticipant] = useState<string | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [demoImageUri, setDemoImageUri] = useState<string | null>(null)

  const isRetake = !!retakeCaptureId

  useEffect(() => {
    if (preselectId) {
      setSelectedParticipant(preselectId)
      setStage('camera')
    }
  }, [preselectId])

  useEffect(() => {
    if (!DEMO_MODE) return
    const resolved = Image.resolveAssetSource(demoImage)
    if (resolved?.uri) setDemoImageUri(resolved.uri)
  }, [])

  const preselectCode = participants.find((p) => p.id === preselectId)?.code ?? ''

  const handleProceedToCamera = async () => {
    if (!selectedParticipant) return
    if (!DEMO_MODE && !permission?.granted) {
      const result = await requestPermission()
      if (!result.granted) {
        Alert.alert('Camera permission required')
        return
      }
    }
    setStage('camera')
  }

  const handleCapture = async () => {
    if (capturing) return
    setCapturing(true)
    try {
      let imageUri: string | null = null
      if (DEMO_MODE) {
        imageUri = demoImageUri
      } else {
        if (!cameraRef.current) {
          setCapturing(false)
          return
        }
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 })
        imageUri = photo?.uri ?? null
      }
      if (!imageUri) {
        setCapturing(false)
        return
      }
      if (isRetake && retakeCaptureId) {
        // Retake mode: await, replace the capture, then auto-close.
        await retakeCapture({ captureId: retakeCaptureId, imageUri }).unwrap()
        router.back()
      } else {
        // Normal burst mode: fire-and-forget, camera stays open.
        uploadCapture({
          sessionId: sessionId!,
          participantId: selectedParticipant!,
          imageUri,
        })
      }
      setCapturing(false)
    } catch (e) {
      Alert.alert('Capture failed', e instanceof Error ? e.message : 'Unknown error')
      setCapturing(false)
    }
  }

  if (stage === 'select') {
    return (
      <>
        <Stack.Screen options={{ title: 'Capture' }} />
        <View style={styles.selectContainer}>
          <Text style={styles.sectionLabel}>Participant</Text>
          <View style={styles.optionList}>
            {participants.map((p) => (
              <Pressable
                key={p.id}
                style={[
                  styles.optionPill,
                  selectedParticipant === p.id && styles.optionPillSelected,
                ]}
                onPress={() => setSelectedParticipant(p.id)}
                accessibilityLabel={p.code}
              >
                <Text
                  style={[
                    styles.optionPillText,
                    selectedParticipant === p.id && styles.optionPillTextSelected,
                  ]}
                >
                  {p.code}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.spacer} />

          <Pressable
            style={({ pressed }) => [
              styles.proceedButton,
              !selectedParticipant && styles.proceedButtonDisabled,
              pressed && selectedParticipant && { opacity: theme.button.pressedOpacity },
            ]}
            onPress={handleProceedToCamera}
            disabled={!selectedParticipant}
          >
            <Text style={[styles.proceedButtonText, !selectedParticipant && styles.proceedButtonTextDisabled]}>
              Open Camera
            </Text>
          </Pressable>
        </View>
      </>
    )
  }

  const overlay = (
    <>
      <View style={styles.overlay}>
        <View style={styles.topBar}>
          {isRetake ? (
            <Text style={styles.overlayText}>Retaking {preselectCode}</Text>
          ) : (
            <ParticipantPicker
              participants={participants}
              selectedId={selectedParticipant}
              onSelect={setSelectedParticipant}
              variant="camera"
            />
          )}
        </View>
      </View>

      <View style={styles.bottomBar}>
        <Pressable style={styles.cancelButton} onPress={() => router.back()}>
          <Text style={styles.cancelText}>{isRetake ? 'Cancel' : 'Done'}</Text>
        </Pressable>
        <Pressable
          testID="Shutter"
          accessibilityLabel="Shutter"
          style={({ pressed }) => [
            styles.captureButton,
            pressed && { opacity: theme.button.pressedOpacity },
            capturing && { opacity: 0.5 },
          ]}
          onPress={handleCapture}
          disabled={capturing || (DEMO_MODE && !demoImageUri)}
        >
          <View style={styles.captureButtonInner} />
        </Pressable>
        <View style={styles.cancelButton} />
      </View>
    </>
  )

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.cameraContainer}>
        {DEMO_MODE ? (
          <ImageBackground
            source={demoImageUri ? { uri: demoImageUri } : demoImage}
            style={styles.camera}
            resizeMode="cover"
          >
            {overlay}
          </ImageBackground>
        ) : (
          <CameraView ref={cameraRef} style={styles.camera} facing="back">
            {overlay}
          </CameraView>
        )}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  selectContainer: {
    flex: 1,
    backgroundColor: theme.bg.primary,
    padding: theme.spacing.md,
  },
  sectionLabel: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.label,
    color: theme.text.muted,
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  optionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  optionPill: {
    backgroundColor: theme.bg.input,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.button.radius,
    minHeight: theme.touchTarget,
    justifyContent: 'center',
  },
  optionPillSelected: {
    backgroundColor: theme.bg.inverse,
  },
  optionPillText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.body,
    color: theme.text.primary,
  },
  optionPillTextSelected: {
    color: theme.text.inverse,
    fontFamily: theme.font.familyBold,
  },
  spacer: {
    flex: 1,
  },
  proceedButton: {
    backgroundColor: theme.button.primary.bg,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  proceedButtonDisabled: {
    backgroundColor: theme.bg.input,
  },
  proceedButtonText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.button.primary.text,
  },
  proceedButtonTextDisabled: {
    color: theme.text.disabled,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: theme.palette.black,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
  },
  topBar: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingTop: 60,
    paddingBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  overlayText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.heading,
    color: theme.text.inverse,
  },
  bottomBar: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingBottom: 40,
    paddingTop: theme.spacing.lg,
  },
  cancelButton: {
    width: 60,
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.body,
    color: theme.text.inverse,
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.palette.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.palette.white,
    borderWidth: 3,
    borderColor: theme.palette.black,
  },
})

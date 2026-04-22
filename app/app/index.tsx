// ABOUTME: Home screen — lists all studies with navigation to detail.
// ABOUTME: Empty state prompts study creation. Pull-to-refresh.

import { FlatList, View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native'
import { useRouter, Stack } from 'expo-router'
import { EmptyState } from '../src/components/EmptyState'
import { ErrorMessage } from '../src/components/ErrorMessage'
import { StudyRow } from '../src/components/StudyRow'
import { Separator } from '../src/components/Separator'
import { useStudies } from '../src/hooks/useStudies'
import { theme } from '../src/theme'

export default function HomeScreen() {
  const router = useRouter()
  const { studies, loading, fetching, error, refetch } = useStudies()

  const handleCreate = () => {
    router.push('/create-study')
  }

  if (loading && studies.length === 0) {
    return (
      <>
        <Stack.Screen options={{ title: 'Studies' }} />
        <View style={styles.centered}>
          <ActivityIndicator color={theme.text.muted} />
        </View>
      </>
    )
  }

  if (error) {
    return (
      <>
        <Stack.Screen options={{ title: 'Studies' }} />
        <ErrorMessage message={error} onRetry={refetch} />
      </>
    )
  }

  if (studies.length === 0) {
    return (
      <>
        <Stack.Screen options={{ title: 'Studies' }} />
        <EmptyState
          message="No studies yet. Create one to get started."
          actionLabel="Create Study"
          onAction={handleCreate}
        />
      </>
    )
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Studies' }} />
      <FlatList
        data={studies}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <StudyRow
            name={item.name}
            createdAt={item.created_at}
            onPress={() => router.push(`/study/${item.id}`)}
          />
        )}
        ItemSeparatorComponent={Separator}
        onRefresh={refetch}
        refreshing={fetching}
        contentContainerStyle={styles.list}
      />
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [
            styles.createButton,
            pressed && { opacity: theme.button.pressedOpacity },
          ]}
          onPress={handleCreate}
        >
          <Text style={styles.createButtonText}>Create Study</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.bg.primary,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.bg.primary,
  },
  list: {
    flexGrow: 1,
  },
  footer: {
    padding: theme.spacing.md,
    borderTopWidth: theme.separator.height,
    borderTopColor: theme.separator.color,
  },
  createButton: {
    backgroundColor: theme.button.primary.bg,
    height: theme.button.height,
    borderRadius: theme.button.radius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createButtonText: {
    fontFamily: theme.font.familyBold,
    fontSize: theme.font.sizes.body,
    color: theme.button.primary.text,
  },
})

// ABOUTME: Root layout — loads fonts, provides Redux store, renders router.
// ABOUTME: All screens inherit Comic Neue font and app-wide providers.

import { useFonts, ComicNeue_400Regular, ComicNeue_700Bold } from '@expo-google-fonts/comic-neue'
import { Stack } from 'expo-router'
import { ActivityIndicator, View, StyleSheet } from 'react-native'
import { Provider } from 'react-redux'
import { store } from '../src/store/store'
import { ConnectionBanner } from '../src/components/ConnectionBanner'
import { useServerStatus } from '../src/hooks/useServerStatus'
import { theme } from '../src/theme'

function AppShell() {
  const { isReachable } = useServerStatus()

  return (
    <View style={styles.root}>
      <ConnectionBanner isReachable={isReachable} />
      <Stack
        screenOptions={{
          headerTitleStyle: {
            fontFamily: theme.font.familyBold,
          },
          contentStyle: {
            backgroundColor: theme.bg.primary,
          },
        }}
      />
    </View>
  )
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    ComicNeue_400Regular,
    ComicNeue_700Bold,
  })

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={theme.palette.black} />
      </View>
    )
  }

  return (
    <Provider store={store}>
      <AppShell />
    </Provider>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
})

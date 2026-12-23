import { Stack } from 'expo-router'
import { Database } from '../lib/persistence'
import { useFonts, Inter_400Regular, Inter_700Bold } from '@expo-google-fonts/inter'
import Ionicons from '@expo/vector-icons/Ionicons'
import { View } from 'react-native'
import { Brand } from '../lib/ui'
import { c } from '../lib/theme'
export default function Layout() {
  const [loaded, error] = useFonts({
    Inter: Inter_400Regular,
    Bold: Inter_700Bold,
    BlackItalic: require('@expo-google-fonts/inter/900Black_Italic/Inter_900Black_Italic.ttf'),
    ...Ionicons.font,
  })
  if (!loaded && !error)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <Brand big />
      </View>
    )
  return (
    <Database>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
    </Database>
  )
}

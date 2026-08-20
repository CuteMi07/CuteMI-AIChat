import '@/global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { I18nProvider } from '@/lib/i18n';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <I18nProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: '#EED6F2' },
          }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="chat" />
          <Stack.Screen
            name="menu"
            options={{ animation: 'slide_from_left', presentation: 'card' }}
          />
        </Stack>
      </I18nProvider>
    </GestureHandlerRootView>
  );
}

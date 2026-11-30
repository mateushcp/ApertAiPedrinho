import 'react-native-gesture-handler';
import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './src/contexts/AuthContext';
import { FavoritesProvider } from './src/contexts/FavoritesContext';
import RootNavigator from './src/navigation';
import SplashScreen from './src/screens/Splash/SplashScreen';
import { useOtaUpdates } from './src/hooks/useOtaUpdates';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  useOtaUpdates(!splashDone);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <FavoritesProvider>
            <StatusBar style="light" />
            <RootNavigator />
            {!splashDone && <SplashScreen onFinish={() => setSplashDone(true)} />}
          </FavoritesProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

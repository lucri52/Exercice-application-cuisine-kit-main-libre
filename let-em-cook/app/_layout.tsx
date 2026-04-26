import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        // On définit la couleur de fond par défaut pour tous les écrans du Stack
        contentStyle: { backgroundColor: '#F4EBDD' },
        headerShown: false, // On utilise nos propres headers
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}
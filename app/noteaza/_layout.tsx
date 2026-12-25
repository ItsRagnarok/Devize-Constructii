import { Stack } from 'expo-router';
import { useState } from 'react';
import { Inchide } from '@/componente/Inchide';
import { ZiNotare } from '@/componente/ZiNotare';

export default function Noteaza() {
  const zi = useState('');
  return (
    <ZiNotare.Provider value={zi}>
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerRight: () => <Inchide /> }}>
      <Stack.Screen name="index" options={{ title: 'Unde ai lucrat?' }} />
      <Stack.Screen name="ce" options={{ title: 'Ce ai făcut?' }} />
      <Stack.Screen name="cat" options={{ title: 'Cât ai făcut?' }} />
    </Stack>
    </ZiNotare.Provider>
  );
}

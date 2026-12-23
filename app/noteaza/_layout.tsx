import { Stack } from 'expo-router';
import { Inchide } from '@/componente/Inchide';

export default function Noteaza() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerRight: () => <Inchide /> }}>
      <Stack.Screen name="index" options={{ title: 'Unde ai lucrat?' }} />
      <Stack.Screen name="ce" options={{ title: 'Ce ai făcut?' }} />
      <Stack.Screen name="cat" options={{ title: 'Cât ai făcut?' }} />
    </Stack>
  );
}

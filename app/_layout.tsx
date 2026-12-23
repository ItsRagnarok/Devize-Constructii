import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LogBox, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useCulori } from '@/componente/culori';
import { Inchide } from '@/componente/Inchide';
import { useDate } from '@/lib/date';

// Mesaj de dezvoltare fără urmări: meniul apare abia după „Începem”.
LogBox.ignoreLogs(["The action 'PRELOAD'"]);

export default function Radacina() {
  const d = useDate(), areSantier = d.id > 0, aInceput = areSantier && !!d.pornire.zi;
  const c = useCulori(), noapte = useColorScheme() === 'dark', baza = noapte ? DarkTheme : DefaultTheme;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={{ ...baza, colors: { ...baza.colors, primary: c.plan, background: c.fundal, card: c.fundal, text: c.text, border: c.linie } }}>
        <Stack screenOptions={{ headerShown: false }}>
          {/* Ce ecrane există depinde de cât s-a completat: întâi șantierul, apoi ce e gata, apoi aplicația. */}
          <Stack.Protected guard={aInceput}>
            <Stack.Screen name="(tabs)" />
          </Stack.Protected>
          <Stack.Protected guard={areSantier && !aInceput}>
            <Stack.Screen name="gata" options={{ headerShown: true, title: 'Ce e gata acum?', headerLargeTitleEnabled: true, headerBackButtonDisplayMode: 'minimal' }} />
          </Stack.Protected>
          <Stack.Protected guard={!areSantier}>
            <Stack.Screen name="inceput" />
          </Stack.Protected>
          <Stack.Protected guard={areSantier}>
            <Stack.Screen name="noteaza" options={{ presentation: 'modal' }} />
            <Stack.Screen name="santiere" options={{ presentation: 'modal', headerShown: true, title: 'Șantierele mele', headerRight: () => <Inchide /> }} />
            <Stack.Screen name="termen" options={{ presentation: 'modal', headerShown: true, title: 'Din ce lucrare face parte?', headerRight: () => <Inchide /> }} />
          </Stack.Protected>
          <Stack.Screen name="santier" options={{ presentation: 'modal', headerShown: true, title: 'Șantier nou', headerRight: () => <Inchide /> }} />
        </Stack>
      </ThemeProvider>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
  );
}

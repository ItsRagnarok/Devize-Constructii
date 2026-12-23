import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LogBox, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useCulori } from '@/componente/culori';
import { useDate } from '@/lib/date';

// Mesaj de dezvoltare fără urmări: meniul apare abia după „Începem”.
LogBox.ignoreLogs(["The action 'PRELOAD'"]);

export default function Radacina() {
  const d = useDate(), areGrafic = d.lucrari.length > 0, aInceput = areGrafic && !!d.pornire.zi;
  const c = useCulori(), noapte = useColorScheme() === 'dark', baza = noapte ? DarkTheme : DefaultTheme;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={{ ...baza, colors: { ...baza.colors, primary: c.plan, background: c.fundal, card: c.fundal, text: c.text, border: c.linie } }}>
        <Stack screenOptions={{ headerShown: false }}>
          {/* Ce ecrane există depinde de cât s-a completat: întâi graficul, apoi ce e gata, apoi aplicația. */}
          <Stack.Protected guard={aInceput}>
            <Stack.Screen name="(tabs)" />
          </Stack.Protected>
          <Stack.Protected guard={!aInceput}>
            <Stack.Screen name="inceput" />
          </Stack.Protected>
          <Stack.Protected guard={areGrafic && !aInceput}>
            <Stack.Screen name="gata" options={{ headerShown: true, title: 'Ce e gata acum?', headerLargeTitleEnabled: true, headerBackButtonDisplayMode: 'minimal' }} />
          </Stack.Protected>
          <Stack.Protected guard={areGrafic}>
            <Stack.Screen name="noteaza" options={{ presentation: 'modal' }} />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
  );
}

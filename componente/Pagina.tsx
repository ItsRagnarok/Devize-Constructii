import { Stack } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { Keyboard, Platform, ScrollView, View } from 'react-native';
import { T } from './baza';
import { useCulori } from './culori';

/** Stiva unei file, cu titlu mare nativ. */
export function StivaFila({ titlu, children }: { titlu: string; children?: ReactNode }) {
  return (
    <Stack screenOptions={{ headerLargeTitleEnabled: true, headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: titlu, headerShown: Platform.OS !== 'web' }} />
      {children}
    </Stack>
  );
}

/** Cât acoperă tastatura. Pagina primește loc jos cât ea, ca să poți ajunge la tot, dar nu se mișcă singură. */
function useTastatura(scriu: boolean) {
  const [h, setH] = useState(0);
  useEffect(() => {
    if (!scriu || Platform.OS !== 'ios') return;
    const a = Keyboard.addListener('keyboardWillShow', (e) => setH(e.endCoordinates.height)), b = Keyboard.addListener('keyboardWillHide', () => setH(0));
    return () => { a.remove(); b.remove(); };
  }, [scriu]);
  return h;
}

/** Titlul mare e al sistemului pe iPhone. În browser îl desenăm noi, din `titlu` și `actiune`. `scriu`: pagina are un câmp de scris. */
export function Pagina({ children, titlu, actiune, scriu = false }: { children: ReactNode; titlu?: string; actiune?: ReactNode; scriu?: boolean }) {
  const c = useCulori(), tastatura = useTastatura(scriu);
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" keyboardDismissMode={scriu ? 'interactive' : 'none'}
      style={{ backgroundColor: c.fundal }} contentContainerStyle={{ paddingBottom: 32 + tastatura, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
      {Platform.OS === 'web' ? (titlu ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 4 }}>
          <T accessibilityRole="header" style={{ fontSize: 34, fontWeight: '700', letterSpacing: -0.4 }}>{titlu}</T>{actiune}
        </View>
      ) : <View style={{ height: 12 }} />) : null}
      {children}
    </ScrollView>
  );
}

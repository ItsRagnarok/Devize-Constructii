import { Stack } from 'expo-router';
import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, ScrollView, TextInput, View } from 'react-native';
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

/** Cât acoperă tastatura. Pagina primește loc jos cât ea și urcă doar dacă altfel câmpul în care scrii ar rămâne sub tastatură. */
function useTastatura(scriu: boolean) {
  const [h, setH] = useState(0), pagina = useRef<ComponentRef<typeof ScrollView>>(null), sus = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!scriu || Platform.OS !== 'ios') return;
    const a = Keyboard.addListener('keyboardWillShow', (e) => setH(e.endCoordinates.height)), b = Keyboard.addListener('keyboardWillHide', () => setH(0));
    const d = Keyboard.addListener('keyboardDidShow', (e) => {
      TextInput.State.currentlyFocusedInput()?.measureInWindow((_x, y, _w, inalt) => {
        const acoperit = y + inalt + 90 - e.endCoordinates.screenY; // 90: să se vadă și butonul de sub câmp
        if (acoperit > 0) pagina.current?.getNativeScrollRef()?.measureInWindow((_a, y0) => sus.current?.measureInWindow((_b, y1) => pagina.current?.scrollTo({ y: y0 - y1 + acoperit })));
      });
    });
    return () => { a.remove(); b.remove(); d.remove(); };
  }, [scriu]);
  return { h, pagina, sus };
}

/** Titlul mare e al sistemului pe iPhone. În browser îl desenăm noi, din `titlu` și `actiune`. `scriu`: pagina are un câmp de scris. */
export function Pagina({ children, titlu, actiune, scriu = false }: { children: ReactNode; titlu?: string; actiune?: ReactNode; scriu?: boolean }) {
  const c = useCulori(), { h, pagina, sus } = useTastatura(scriu);
  return (
    <ScrollView ref={pagina} contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" keyboardDismissMode={scriu ? 'interactive' : 'none'}
      style={{ backgroundColor: c.fundal }} contentContainerStyle={{ paddingBottom: 32 + h, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
      <View ref={sus} collapsable={false} />
      {Platform.OS === 'web' ? (titlu ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 4 }}>
          <T accessibilityRole="header" style={{ fontSize: 34, fontWeight: '700', letterSpacing: -0.4 }}>{titlu}</T>{actiune}
        </View>
      ) : <View style={{ height: 12 }} />) : null}
      {children}
    </ScrollView>
  );
}

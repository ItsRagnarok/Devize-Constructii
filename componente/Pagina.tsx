import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';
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

/** Titlul mare e al sistemului pe iPhone. În browser îl desenăm noi, din `titlu` și `actiune`. */
export function Pagina({ children, titlu, actiune }: { children: ReactNode; titlu?: string; actiune?: ReactNode }) {
  const c = useCulori();
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      style={{ backgroundColor: c.fundal }} contentContainerStyle={{ paddingBottom: 32, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
      {Platform.OS === 'web' ? (titlu ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 4 }}>
          <T accessibilityRole="header" style={{ fontSize: 34, fontWeight: '700', letterSpacing: -0.4 }}>{titlu}</T>{actiune}
        </View>
      ) : <View style={{ height: 12 }} />) : null}
      {children}
    </ScrollView>
  );
}

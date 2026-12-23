import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type TextProps, View } from 'react-native';
import { Pressable as PressableGlisare } from 'react-native-gesture-handler';
import { type Culori, useCulori } from './culori';

const MARIMI = {
  urias: { fontSize: 40, fontWeight: '800', letterSpacing: -0.8 },
  titlu: { fontSize: 22, fontWeight: '700', letterSpacing: -0.2 },
  tare: { fontSize: 17, fontWeight: '600' },
  normal: { fontSize: 17, fontWeight: '400' },
  mic: { fontSize: 15, fontWeight: '400' },
} as const;

export function T({ fel = 'normal', culoare = 'text', style, ...p }: TextProps & { fel?: keyof typeof MARIMI; culoare?: keyof Culori }) {
  const c = useCulori();
  return <Text {...p} style={[MARIMI[fel], { color: c[culoare] }, style]} />;
}

export function Icoana({ nume, web, culoare = 'slab', marime = 22 }: { nume: Extract<SymbolViewProps['name'], string>; web: NonNullable<Exclude<SymbolViewProps['name'], string>['web']>; culoare?: keyof Culori; marime?: number }) {
  const c = useCulori();
  return <SymbolView name={{ ios: nume, web, android: web }} size={marime} tintColor={c[culoare]} style={{ width: marime, height: marime }} />;
}

export function Buton({ text, onPress, inactiv, secundar }: { text: string; onPress: () => void; inactiv?: boolean; secundar?: boolean }) {
  const c = useCulori();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!inactiv }} disabled={inactiv} onPress={onPress}
      style={({ pressed }) => [s.buton, { backgroundColor: secundar || inactiv ? c.camp : c.galben, opacity: pressed ? 0.7 : 1 }]}>
      <T fel="tare" culoare={inactiv ? 'slab' : secundar ? 'text' : 'peGalben'} style={{ textAlign: 'center' }}>{text}</T>
    </Pressable>
  );
}

/** Bară simplă: cât din întreg. */
export function Bara({ parte, culoare, inalt = 10 }: { parte: number; culoare: keyof Culori; inalt?: number }) {
  const c = useCulori();
  return (
    <View style={{ height: inalt, borderRadius: 3, backgroundColor: c.pista, overflow: 'hidden' }}>
      <View style={{ height: inalt, width: `${Math.min(1, Math.max(0, parte)) * 100}%`, backgroundColor: c[culoare] }} />
    </View>
  );
}

/** O bară cu nume și valoare: ce cere graficul sau ce s-a făcut. */
export const Masura = ({ text, valoare, parte, culoare }: { text: string; valoare: string; parte: number; culoare: 'plan' | 'bine' | 'tarziu' }) => (
  <View style={{ gap: 6 }} accessible accessibilityLabel={`${text} ${valoare}`}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <T>{text}</T><T fel="tare" culoare={culoare}>{valoare}</T>
    </View>
    <Bara parte={parte} culoare={culoare} />
  </View>
);

export function Rand({ titlu, sub, dreapta, stanga, actiune, onPress, eticheta, ultim, glisare }: { titlu: string; sub?: string; dreapta?: ReactNode; stanga?: ReactNode; actiune?: ReactNode; onPress?: () => void; eticheta?: string; ultim?: boolean; glisare?: boolean }) {
  const c = useCulori();
  // În rândurile care se trag lateral, apăsarea trebuie să se anuleze când începe trasul.
  const Apasare = glisare ? PressableGlisare : Pressable;
  const rand = (
    <Apasare accessible accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={eticheta} disabled={!onPress} onPress={onPress}
      style={({ pressed }) => [s.rand, { backgroundColor: pressed ? c.camp : c.fundal }]}>
      {stanga}
      <View style={[s.miez, { borderBottomColor: c.linie, borderBottomWidth: ultim ? 0 : StyleSheet.hairlineWidth }, actiune ? { paddingRight: 104 } : null]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T fel="tare" numberOfLines={3}>{titlu}</T>
          {sub ? <T fel="mic" culoare="slab">{sub}</T> : null}
        </View>
        {dreapta}
      </View>
    </Apasare>
  );
  // Al doilea buton stă lângă rând, nu în el, ca să fie găsit și de cititorul de ecran.
  return actiune ? <View>{rand}<View pointerEvents="box-none" style={s.actiune}>{actiune}</View></View> : rand;
}

export const Sectiune = ({ children }: { children: ReactNode }) => <T fel="titlu" accessibilityRole="header" style={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 6 }}>{children}</T>;

const s = StyleSheet.create({
  buton: { minHeight: 56, borderRadius: 10, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  rand: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, gap: 14 },
  actiune: { position: 'absolute', right: 20, top: 0, bottom: 0, justifyContent: 'center' },
  miez: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 10, paddingRight: 20 },
});

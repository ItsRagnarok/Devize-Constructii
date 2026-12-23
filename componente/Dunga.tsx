import { View } from 'react-native';
import { lunaScurt, type Lucrare, nrZi, parte, type Santier, stare, textZi } from '@/lib/calcule';
import { T } from './baza';
import { useCulori } from './culori';

const pozitie = (x: number, a: number, b: number) => `${(Math.min(Math.max((x - a) / (b - a + 1), 0), 1) * 100).toFixed(3)}%` as const;

/** O lucrare pe axa timpului: dunga e termenul din grafic, partea colorată e cât s-a făcut, linia verticală e azi. */
export function Dunga({ l, a, b, n, s }: { l: Lucrare; a: number; b: number; n: number; s: Santier }) {
  const c = useCulori(), i = nrZi(l.inceput), f = nrZi(l.sfarsit), p = parte(l, n, s);
  return (
    <View style={{ height: 34 }}>
      <View style={{ position: 'absolute', top: 8, height: 12, left: pozitie(i, a, b), width: pozitie(a + f - i + 1, a, b), minWidth: 4, borderRadius: 2, backgroundColor: c.pista, overflow: 'hidden' }}>
        <View style={{ height: 12, width: `${p * 100}%`, backgroundColor: stare(l, n, s).fel === 'tarziu' ? c.tarziu : c.bine }} />
      </View>
      <View style={{ position: 'absolute', top: 2, height: 24, left: pozitie(n + 0.5, a, b), width: 2, marginLeft: -1, backgroundColor: c.plan }} />
    </View>
  );
}

/** Lunile de deasupra dungilor. Pe lucrări lungi se scriu mai rar, ca să nu se calce. */
export function Luni({ a, b, n }: { a: number; b: number; n: number }) {
  const L: number[] = [];
  for (let z = a; z <= b; z++) if (textZi(z).endsWith('-01')) L.push(z);
  const pas = Math.ceil(L.length / 7);
  return (
    <View style={{ height: 40 }}>
      {L.filter((z, i) => i % pas === 0 && b - z > (b - a) * 0.06).map((z) => (
        <T key={z} fel="mic" culoare="slab" maxFontSizeMultiplier={1.3} style={{ position: 'absolute', top: 0, left: pozitie(z, a, b), fontSize: 13 }}>{lunaScurt(z)}</T>
      ))}
      <View style={{ position: 'absolute', top: 20, left: pozitie(n + 0.5, a, b), width: 60, marginLeft: -30, alignItems: 'center' }}>
        <T fel="mic" culoare="plan" maxFontSizeMultiplier={1.3} style={{ fontSize: 13, fontWeight: '700' }}>azi</T>
      </View>
    </View>
  );
}

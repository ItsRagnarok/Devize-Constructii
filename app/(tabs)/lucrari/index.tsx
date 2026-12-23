import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Sectiune, T } from '@/componente/baza';
import { Dunga, Luni } from '@/componente/Dunga';
import { useCulori } from '@/componente/culori';
import { Pagina } from '@/componente/Pagina';
import { nrZi, stare } from '@/lib/calcule';
import { cuvinteStare } from '@/lib/cuvinte';
import { useAzi, useDate } from '@/lib/date';

/** Toate lucrările din grafic, pe locuri, cu dunga lor de timp. */
export default function Lucrari() {
  const d = useDate(), { n } = useAzi(), c = useCulori();
  const a = Math.min(...d.lucrari.map((l) => nrZi(l.inceput))), b = Math.max(...d.lucrari.map((l) => nrZi(l.sfarsit)));
  return (
    <Pagina titlu="Lucrări">
      <View style={{ paddingHorizontal: 20 }}><Luni a={a} b={b} n={n} /></View>
      {[...new Set(d.lucrari.map((l) => l.loc))].map((loc) => (
        <View key={loc}>
          <Sectiune>{loc}</Sectiune>
          {d.lucrari.filter((l) => l.loc === loc).map((l) => {
            const s = cuvinteStare(stare(l, n, d));
            return (
              <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={`${l.nume}, ${loc}, ${s.text}`} onPress={() => router.push({ pathname: '/lucrari/[id]', params: { id: l.id } })}
                style={({ pressed }) => ({ paddingHorizontal: 20, paddingTop: 10, backgroundColor: pressed ? c.camp : c.fundal })}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <T style={{ flex: 1 }}>{l.nume}</T><T fel="mic" culoare={s.culoare}>{s.text}</T>
                </View>
                <Dunga l={l} a={a} b={b} n={n} s={d} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </Pagina>
  );
}

import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Buton, Icoana, Masura, Rand, Sectiune, T } from '@/componente/baza';
import { Pagina } from '@/componente/Pagina';
import { cat, cuCantitate, dataLunga, facut, numar, nrZi, numeZi, parte, parteCeruta, procent, stare, total } from '@/lib/calcule';
import { cuvinteStare } from '@/lib/cuvinte';
import { useAzi, useDate } from '@/lib/date';

export default function DetaliuLucrare() {
  const d = useDate(), { n } = useAzi(), { id } = useLocalSearchParams<{ id: string }>(), l = d.lucrari.find((x) => x.id === id);
  if (!l) return <Redirect href="/lucrari" />;
  const s = cuvinteStare(stare(l, n, d)), q = facut(l, n, d), start = d.pornire.stari[l.id] ?? 0;
  const N = d.notari.filter((x) => x.lucrare === l.id).sort((a, b) => (a.zi === b.zi ? b.id - a.id : a.zi < b.zi ? 1 : -1));
  return (
    <Pagina>
      <Stack.Screen options={{ title: l.loc }} />
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 18 }}>
        <View style={{ gap: 4 }}>
          <T fel="titlu" accessibilityRole="header">{l.nume}</T>
          <T fel="tare" culoare={s.culoare}>{s.text}</T>
        </View>
        <Masura text="Graficul cere" valoare={procent(parteCeruta(l, n))} parte={parteCeruta(l, n)} culoare="plan" />
        <Masura text="Ai făcut" valoare={cuCantitate(l) ? `${numar(q)} din ${numar(total(l))} ${l.um}` : `${q} din 10`} parte={parte(l, n, d)} culoare={s.culoare === 'tarziu' ? 'tarziu' : 'bine'} />
        <View style={{ gap: 2 }}>
          <T culoare="slab">Început: {dataLunga(nrZi(l.inceput))}</T>
          <T culoare="slab">Termen: {dataLunga(nrZi(l.sfarsit))}</T>
        </View>
        <Buton text="Notează" onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id } })} />
      </View>
      <Sectiune>Ce ai notat</Sectiune>
      {N.map((x) => (
        <Rand key={x.id} titlu={cat(l, x.valoare)} sub={numeZi(nrZi(x.zi), n)} onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id, notare: String(x.id) } })}
          dreapta={<Icoana nume="chevron.right" web="chevron_right" marime={16} />} />
      ))}
      <Rand ultim titlu={start ? cat(l, start) : 'Nimic'} sub="Gata la început" onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id, pornire: '1' } })}
        dreapta={<Icoana nume="chevron.right" web="chevron_right" marime={16} />} />
    </Pagina>
  );
}

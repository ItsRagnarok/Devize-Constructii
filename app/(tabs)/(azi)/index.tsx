import { router, Stack } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';
import { Buton, Icoana, Masura, Rand, Sectiune, T } from '@/componente/baza';
import { Pagina } from '@/componente/Pagina';
import { articolePe, cat, cuCantitate, dataLunga, dataScurta, deNotat, facut, inLucru, type Lucrare, numar, nrZi, parte, peZi, procent, stareTotala, tinta, total, verdict } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';

export default function Azi() {
  const d = useDate(), { zi, n } = useAzi(), t = stareTotala(d, n), bine = t.zile <= 0;
  const azi = new Map(peZi(d, zi).map((x) => [x.lucrare.id, x.valoare]));

  const deFacut = (l: Lucrare, multe: boolean) => {
    const o = tinta(l, n, d), termen = `termen ${dataScurta(nrZi(l.sfarsit))}`;
    if (multe) return `${procent(parte(l, n, d))} gata, ${termen}`;
    if (!cuCantitate(l)) return termen;
    return o.peZi ? `trebuie cam ${numar(o.peZi)} ${l.um} pe zi` : `mai sunt ${numar(Math.max(0, total(l) - facut(l, n, d)))} ${l.um}, ${termen}`;
  };
  const santiere = (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push('/santiere')} style={{ padding: 6 }}>
      <T culoare="plan">Șantiere</T>
    </Pressable>
  );

  return (
    <Pagina titlu="Azi" actiune={santiere}>
      <Stack.Screen options={{ headerRight: () => santiere }} />
      <View style={{ paddingHorizontal: 20, gap: 18 }}>
        <View>
          <T culoare="slab">{dataLunga(n)}</T>
          <T fel="mic" culoare="slab" numberOfLines={1}>{d.nume}</T>
          <T fel="urias" culoare={bine ? 'bine' : 'tarziu'} adjustsFontSizeToFit numberOfLines={Platform.OS === 'web' ? 2 : 1} style={{ paddingTop: 10 }}>{verdict(t.zile)}</T>
        </View>
        <Masura text="Graficul cere" valoare={procent(t.plan)} parte={t.plan} culoare="plan" />
        <Masura text="Ai făcut" valoare={procent(t.real)} parte={t.real} culoare={bine ? 'bine' : 'tarziu'} />
        <Buton text="Notează ce ai făcut" onPress={() => router.push('/noteaza')} />
      </View>
      <Sectiune>În lucru azi</Sectiune>
      {inLucru(d, n).map((x, i, L) => {
        const A = articolePe(d, x.id), multe = A.length > 1, l = deNotat(d, x), notate = A.filter((a) => azi.has(a.id)).length;
        const v = multe ? (notate ? `${notate} azi` : undefined) : azi.has(l.id) ? cat(l, azi.get(l.id)!) : undefined;
        return (
          <Rand key={x.id} titlu={l.nume} sub={`${l.loc} · ${parte(x, n, d) >= 1 - 1e-9 ? 'gata' : deFacut(l, multe)}`} ultim={i === L.length - 1}
            onPress={() => router.push(multe ? { pathname: '/noteaza/ce', params: { lucrare: x.id } } : { pathname: '/noteaza/cat', params: { id: l.id } })}
            eticheta={`${l.nume}, ${l.loc}, ${v === undefined ? 'nimic notat azi' : multe ? `${notate} notate azi` : `azi ${v}`}`}
            dreapta={v === undefined ? <Icoana nume="plus.circle" web="add_circle" culoare="plan" marime={26} /> : <T fel="tare" culoare="bine">{v}</T>} />
        );
      })}
      {inLucru(d, n).length ? null : <T culoare="slab" style={{ paddingHorizontal: 20 }}>Nimic în lucru după grafic.</T>}
    </Pagina>
  );
}

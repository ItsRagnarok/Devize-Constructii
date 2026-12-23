import { router, Stack } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';
import { Buton, Icoana, Masura, Rand, Sectiune, T } from '@/componente/baza';
import { Pagina } from '@/componente/Pagina';
import { cat, cuCantitate, dataLunga, dataScurta, facut, inLucru, type Lucrare, numar, nrZi, parte, peZi, procent, stareTotala, tinta, total, verdict } from '@/lib/calcule';
import { areGraficInauntru, goleste, useAzi, useDate } from '@/lib/date';
import { intreaba } from '@/lib/sistem';

export default function Azi() {
  const d = useDate(), { zi, n } = useAzi(), t = stareTotala(d, n), bine = t.zile <= 0;
  const azi = new Map(peZi(d, zi).map((x) => [x.lucrare.id, x.valoare]));

  const deFacut = (l: Lucrare) => {
    const o = tinta(l, n, d);
    if (!cuCantitate(l)) return `termen ${dataScurta(nrZi(l.sfarsit))}`;
    return o.peZi ? `trebuie cam ${numar(o.peZi)} ${l.um} pe zi` : `mai sunt ${numar(Math.max(0, total(l) - facut(l, n, d)))} ${l.um}, termen ${dataScurta(nrZi(l.sfarsit))}`;
  };
  const altGrafic = () => intreaba('Începi cu alt grafic?', 'Se șterge tot ce ai notat în telefon.', 'Șterge și începe', goleste);
  const schimba = areGraficInauntru ? null : (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={altGrafic} style={{ padding: 6 }}>
      <T culoare="plan">Alt grafic</T>
    </Pressable>
  );

  return (
    <Pagina titlu="Azi" actiune={schimba}>
      {schimba ? <Stack.Screen options={{ headerRight: () => schimba }} /> : null}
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
      {inLucru(d, n).map((l, i, L) => {
        const v = azi.get(l.id), gata = parte(l, n, d) >= 1;
        return (
          <Rand key={l.id} titlu={l.nume} sub={`${l.loc} · ${gata ? 'gata' : deFacut(l)}`} ultim={i === L.length - 1}
            onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id } })}
            eticheta={`${l.nume}, ${l.loc}, ${v === undefined ? 'nimic notat azi' : `azi ${cat(l, v)}`}`}
            dreapta={v === undefined ? <Icoana nume="plus.circle" web="add_circle" culoare="plan" marime={26} /> : <T fel="tare" culoare="bine">{cat(l, v)}</T>} />
        );
      })}
      {inLucru(d, n).length ? null : <T culoare="slab" style={{ paddingHorizontal: 20 }}>Nimic în lucru după grafic.</T>}
    </Pagina>
  );
}

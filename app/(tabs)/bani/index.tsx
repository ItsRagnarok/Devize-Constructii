import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bara, Buton, Icoana, Sectiune, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { Pagina } from '@/componente/Pagina';
import { bani, inLei, leiPerioada, luna, nrZi, numar, textZi } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';

/** Câți lei s-au făcut: luna aleasă, tot până azi și pe fiecare listă. */
export default function Bani() {
  const d = useDate(), { n, zi } = useAzi(), c = useCulori(), [inapoi, setInapoi] = useState(0);
  if (!d.articole.length) {
    return (
      <Pagina titlu="Bani">
        <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 20 }}>
          <T>Aici vezi câți lei ai făcut, din ce notezi în fiecare zi.</T>
          <Buton text="Adaugă lista cu banii" onPress={() => router.push({ pathname: '/santier', params: { id: String(d.id) } })} />
        </View>
      </Pagina>
    );
  }
  const [an, l] = zi.split('-').map(Number), a = Math.round(Date.UTC(an, l - 1 - inapoi, 1) / 864e5), b = Math.round(Date.UTC(an, l - inapoi, 0) / 864e5);
  const p0 = nrZi(d.pornire.zi), t = bani(d.articole, n, d), arePret = t.total > 0 || t.facut > 0;
  const maiVechi = p0 < a, buton = (nume: 'chevron.left' | 'chevron.right', activ: boolean, pas: number, text: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={text} disabled={!activ} hitSlop={12} onPress={() => setInapoi(inapoi + pas)} style={{ padding: 6, opacity: activ ? 1 : 0.25 }}>
      <Icoana nume={nume} web={nume === 'chevron.left' ? 'chevron_left' : 'chevron_right'} culoare="plan" marime={22} />
    </Pressable>
  );
  return (
    <Pagina titlu="Bani">
      <View style={{ paddingHorizontal: 20, gap: 20 }}>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            {buton('chevron.left', maiVechi, 1, 'Luna dinainte')}
            <T fel="tare">{luna(a)[0].toUpperCase() + luna(a).slice(1)} {textZi(a).slice(0, 4)}</T>
            {buton('chevron.right', inapoi > 0, -1, 'Luna următoare')}
          </View>
          <T fel="urias" culoare="bine" adjustsFontSizeToFit numberOfLines={1} style={{ paddingTop: 10, textAlign: 'center' }}>{inLei(leiPerioada(d, Math.max(a, p0), Math.min(b, n)))}</T>
          <T fel="mic" culoare="slab" style={{ textAlign: 'center' }}>{p0 > a ? `făcuți de când notezi, ${Number(d.pornire.zi.slice(8))} ${luna(p0)}` : 'făcuți în luna asta'}</T>
        </View>
        <View style={{ gap: 8 }}>
          <Bara parte={t.total ? t.facut / t.total : 0} culoare="bine" />
          <Suma text="Făcut până azi" valoare={inLei(t.facut)} />
          <Suma text="Mai e de făcut" valoare={inLei(t.ramas)} />
          <Suma text="Toată lucrarea" valoare={inLei(t.total)} />
          <T fel="mic" culoare="slab">{t.facut + t.ramas - t.total > 1 ? `Din ce e făcut, ${inLei(t.facut + t.ramas - t.total)} sunt peste cantitățile din listă. Fără TVA.` : 'Fără TVA.'}</T>
        </View>
        {arePret ? null : <T culoare="tarziu">Lista ta nu are prețuri, doar cantități. Când primești una cu prețuri, o pui din Azi, Șantiere.</T>}
      </View>
      <Sectiune>Pe liste</Sectiune>
      {[...new Set(d.articole.map((x) => x.lista))].map((lista) => {
        const x = bani(d.articole.filter((y) => y.lista === lista), n, d);
        return (
          <Pressable key={lista} accessibilityRole="button" accessibilityLabel={`${lista}, ${inLei(x.facut)} din ${inLei(x.total)}`} onPress={() => router.push({ pathname: '/bani/lista', params: { lista } })}
            style={({ pressed }) => ({ paddingHorizontal: 20, paddingVertical: 12, gap: 8, backgroundColor: pressed ? c.camp : c.fundal })}>
            <T fel="tare">{lista}</T>
            <Bara parte={x.total ? x.facut / x.total : 0} culoare="bine" inalt={6} />
            <T fel="mic" culoare="slab">{x.total ? `${inLei(x.facut)} din ${numar(x.total, 0)}` : 'fără prețuri'}</T>
          </Pressable>
        );
      })}
    </Pagina>
  );
}

const Suma = ({ text, valoare }: { text: string; valoare: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T>{text}</T><T fel="tare">{valoare}</T></View>
);

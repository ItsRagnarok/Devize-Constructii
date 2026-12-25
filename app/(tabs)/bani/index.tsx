import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bara, Buton, Icoana, Sectiune, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { Pagina } from '@/componente/Pagina';
import { bani, cate, inLei, leiPerioada, lista as numeLista, luna, nrZi, numar, textZi } from '@/lib/calcule';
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
  // Un articol fără preț nu aduce lei. Trebuie spus aici, altfel o zi de lucru pare că n-a făcut nimic.
  const fara = new Set(d.articole.filter((x) => !x.valoare && !x.executat).map((x) => x.id)), de = Math.max(a, p0), pana = Math.min(b, n), suma = leiPerioada(d, de, pana);
  const notatFara = arePret && d.notari.some((x) => fara.has(x.lucrare) && nrZi(x.zi) >= de && nrZi(x.zi) <= pana);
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
          <T fel="urias" culoare={suma > 0 ? 'bine' : 'text'} adjustsFontSizeToFit numberOfLines={1} style={{ paddingTop: 10, textAlign: 'center' }}>{inLei(suma)}</T>
          <T fel="mic" culoare="slab" style={{ textAlign: 'center' }}>{p0 > a ? `făcuți de când notezi, ${Number(d.pornire.zi.slice(8))} ${luna(p0)}` : 'făcuți în luna asta'}</T>
          {notatFara ? <T fel="mic" culoare="tarziu" style={{ textAlign: 'center', paddingTop: 6 }}>{suma > 0 ? 'O parte din ce ai notat nu are preț în listă.' : 'Ce ai notat nu are preț în listă.'}</T> : null}
        </View>
        <View style={{ gap: 8 }}>
          <Bara parte={t.total ? t.facut / t.total : 0} culoare="bine" />
          <Suma text="Făcut până azi" valoare={inLei(t.facut)} />
          <Suma text="Mai e de făcut" valoare={inLei(t.ramas)} />
          <Suma text={arePret && fara.size ? 'Tot ce are preț' : 'Toată lucrarea'} valoare={inLei(t.total)} />
          <T fel="mic" culoare="slab">{t.facut + t.ramas - t.total > 1 ? `Din ce e făcut, ${inLei(t.facut + t.ramas - t.total)} sunt peste cantitățile din listă. Fără TVA.` : 'Fără TVA.'}</T>
        </View>
        {arePret && fara.size ? <T culoare="tarziu">{`${fara.size} din ${cate(d.articole.length, 'un articol', 'articole')} nu au preț în lista ta, deci nu intră în sumele astea.`}</T> : null}
        {arePret ? null : <T culoare="tarziu">Lista ta nu are prețuri, doar cantități. Când primești una cu prețuri, o pui din Azi, Șantiere.</T>}
      </View>
      <Sectiune>Pe liste</Sectiune>
      {[...new Set(d.articole.map((x) => x.lista))].map((lista) => {
        const A = d.articole.filter((y) => y.lista === lista), x = bani(A, n, d), f = A.filter((y) => fara.has(y.id)).length, nume = numeLista(d, lista);
        return (
          <Pressable key={lista} accessibilityRole="button" accessibilityLabel={`${nume}, ${x.total ? `${inLei(x.facut)} din ${inLei(x.total)}` : 'fără prețuri'}`} onPress={() => router.push({ pathname: '/bani/lista', params: { lista } })}
            style={({ pressed }) => ({ paddingHorizontal: 20, paddingVertical: 12, gap: 8, backgroundColor: pressed ? c.camp : c.fundal })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><T fel="tare" style={{ flex: 1 }}>{nume}</T><Icoana nume="chevron.right" web="chevron_right" marime={16} /></View>
            {x.total ? <Bara parte={x.facut / x.total} culoare="bine" inalt={6} /> : null}
            <T fel="mic" culoare="slab">{x.total ? `${inLei(x.facut)} din ${numar(x.total, 0)}${f ? ` · ${f} fără preț` : ''}` : 'fără prețuri'}</T>
          </Pressable>
        );
      })}
    </Pagina>
  );
}

const Suma = ({ text, valoare }: { text: string; valoare: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T>{text}</T><T fel="tare">{valoare}</T></View>
);

import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Buton, Icoana, Rand, Sectiune, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { Pagina } from '@/componente/Pagina';
import { articolePe, bani, cat, cate, cuCantitate, deNotat, inLei, type Lucrare, numar, nrZi, parte, procent, total } from '@/lib/calcule';
import { eNivel } from '@/lib/contopeste';
import { puneStari, puneZiPornire, stergeSantier, useAzi, useDate } from '@/lib/date';
import { intreaba } from '@/lib/sistem';

/** O singură dată, la început: ce era deja făcut. Fără asta, totul ar părea întârziat. */
export default function Gata() {
  return <Lista key={useDate().id} />;
}

function Lista() {
  const d = useDate(), azi = useAzi(), c = useCulori();
  // Împărțirea pe secțiuni nu se schimbă în timp ce bifezi, ca rândurile să nu sară.
  const [{ trecute, acum }] = useState(() => ({
    trecute: d.lucrari.filter((l) => nrZi(l.sfarsit) < azi.n),
    acum: d.lucrari.filter((l) => nrZi(l.inceput) <= azi.n && nrZi(l.sfarsit) >= azi.n),
  }));

  const stari = d.pornire.stari, facuta = (l: Lucrare) => parte(l, azi.n, d), eGata = (l: Lucrare) => facuta(l) >= 1 - 1e-9;
  const lipsa = [...trecute, ...acum].filter((l) => !facuta(l)).length;
  /** Ce era scris înainte de bifă, ca o apăsare greșită să se poată lua înapoi. */
  const inainte = useRef<Record<string, number | null>>({});
  /** Ce se scrie la bifat: lucrarea sau toate articolele ei. La debifat revine ce era, altfel ce scrie în lista cu banii. */
  const toata = (l: Lucrare, da: boolean): Record<string, number | null> => {
    const A = articolePe(d, l.id), r: Record<string, number | null> = {};
    for (const x of A.length ? A : [l]) {
      if (da) { inainte.current[x.id] = stari[x.id] ?? null; r[x.id] = Math.max(total(x), stari[x.id] ?? 0); }
      else r[x.id] = inainte.current[x.id] ?? ('valoare' in x && x.valoare > 0 ? (x.executat / x.valoare) * total(x) : null);
      if (!da && (r[x.id] ?? 0) >= total(x) && !(x.id in inainte.current)) r[x.id] = null;
    }
    return r;
  };
  // Debifarea apare doar după ce a apăsat el „Bifează tot”, ca să nu șteargă ce a venit din documente.
  const toateGata = trecute.every(eGata), [amBifat, setAmBifat] = useState(false);
  const bifeazaTot = () => {
    const x: Record<string, number | null> = Object.assign({}, ...trecute.filter((l) => eGata(l) === toateGata).map((l) => toata(l, !toateGata)));
    const nou = { ...d, pornire: { ...d.pornire, stari: Object.fromEntries(Object.entries({ ...stari, ...x }).map(([k, v]) => [k, v ?? 0])) } };
    const plus = bani(d.articole, azi.n, nou).facut - bani(d.articole, azi.n, d).facut;
    if (plus > 1) intreaba('Bifezi tot?', `Articolele acestor lucrări trec ca făcute și în bani: încă ${inLei(plus)} față de lista ta.`, 'Bifează tot', () => { puneStari(x); setAmBifat(true); }); else { puneStari(x); setAmBifat(!toateGata); }
  };
  const partial = (l: Lucrare) => {
    if (eGata(l) || !facuta(l)) return '';
    const x = deNotat(d, l), v = stari[x.id];
    return ` · ${x === l && articolePe(d, l.id).length ? `${procent(facuta(l))} gata` : cuCantitate(x) ? `${cat(x, v)} din ${numar(total(x))}` : `${cat(x, v)} gata`}`;
  };
  // Dacă a scris deja cantități pe articole, merge direct la ele. Un nivel pe toată lucrarea le-ar înlocui.
  const cat1 = (l: Lucrare) => router.push(!eNivel(articolePe(d, l.id), stari) && articolePe(d, l.id).length > 1 ? { pathname: '/noteaza/ce', params: { lucrare: l.id, pornire: '1' } } : { pathname: '/noteaza/cat', params: { id: deNotat(d, l).id, pornire: '1' } });
  const rand = (l: Lucrare, i: number, L: Lucrare[]) => (
    <Rand key={l.id} titlu={l.nume} ultim={i === L.length - 1} sub={l.loc + partial(l)}
      onPress={() => puneStari(toata(l, !eGata(l)))} eticheta={`${l.nume}, ${l.loc}, ${eGata(l) ? 'gata' : partial(l).replace(' · ', '') || 'neînceput'}`}
      stanga={<Icoana nume={eGata(l) ? 'checkmark.circle.fill' : 'circle'} web={eGata(l) ? 'check_circle' : 'radio_button_unchecked'} culoare={eGata(l) ? 'bine' : 'slab'} marime={28} />}
      actiune={eGata(l) ? undefined : (
        <Pressable accessibilityRole="button" accessibilityLabel={`Cât e făcut la ${l.nume}, ${l.loc}`} hitSlop={8} onPress={() => cat1(l)}
          style={{ backgroundColor: c.camp, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 }}>
          <T fel="tare" culoare="plan" maxFontSizeMultiplier={1.4}>Cât?</T>
        </Pressable>
      )} />
  );

  return (
    <Pagina>
      <Stack.Screen options={{ headerLeft: () => (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => intreaba('Renunți la șantierul ăsta?', `Se șterge din telefon: ${d.nume}. Documentele tale rămân.`, 'Renunț la el', () => stergeSantier(d.id))} style={{ paddingHorizontal: 12, paddingVertical: 6 }}><T culoare="plan">Renunță</T></Pressable>
      ) }} />
      <T culoare="slab" style={{ paddingHorizontal: 20, paddingTop: 4 }}>Bifează ce e terminat. Asta faci o singură dată.</T>
      {trecute.length ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingRight: 20 }}>
            <Sectiune>Trebuiau terminate</Sectiune>
            {toateGata && !amBifat ? null : (
              <Pressable accessibilityRole="button" hitSlop={10} onPress={bifeazaTot} style={{ paddingBottom: 8 }}>
                <T culoare="plan">{toateGata ? 'Debifează tot' : 'Bifează tot'}</T>
              </Pressable>
            )}
          </View>
          {trecute.map(rand)}
        </>
      ) : null}
      {acum.length ? <><Sectiune>În lucru</Sectiune>{acum.map(rand)}</> : null}
      {!trecute.length && !acum.length ? <T style={{ padding: 20 }}>După grafic, nicio lucrare nu trebuia începută până azi.</T> : null}
      <View style={{ padding: 20, gap: 12 }}>
        {lipsa ? <T fel="mic" culoare="slab">{lipsa === 1 ? 'O lucrare e nebifată. O socotim neîncepută.' : `${cate(lipsa, '', 'lucrări')} sunt nebifate. Le socotim neîncepute.`}</T> : null}
        <Buton text="Începem" onPress={() => puneZiPornire(azi.zi)} />
      </View>
    </Pagina>
  );
}

import { router, Stack, useCanGoBack } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Buton, Icoana, Rand, Sectiune, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { Pagina } from '@/componente/Pagina';
import { cat, cuCantitate, type Lucrare, numar, nrZi, total } from '@/lib/calcule';
import { areGraficInauntru, puneStare, puneZiPornire, useAzi, useDate } from '@/lib/date';

/** O singură dată, la început: ce era deja făcut. Fără asta, totul ar părea întârziat. */
export default function Gata() {
  const d = useDate(), azi = useAzi(), c = useCulori(), areInapoi = useCanGoBack();
  // Împărțirea pe secțiuni nu se schimbă în timp ce bifezi, ca rândurile să nu sară.
  const [{ trecute, acum }] = useState(() => ({
    trecute: d.lucrari.filter((l) => nrZi(l.sfarsit) < azi.n),
    acum: d.lucrari.filter((l) => nrZi(l.inceput) <= azi.n && nrZi(l.sfarsit) >= azi.n),
  }));

  const stari = d.pornire.stari, eGata = (l: Lucrare) => (stari[l.id] ?? 0) >= total(l);
  const lipsa = [...trecute, ...acum].filter((l) => !stari[l.id]).length;
  const rand = (l: Lucrare, i: number, L: Lucrare[]) => (
    <Rand key={l.id} titlu={l.nume} ultim={i === L.length - 1}
      sub={`${l.loc}${stari[l.id] && !eGata(l) ? ` · ${cuCantitate(l) ? `${cat(l, stari[l.id])} din ${numar(total(l))}` : `${cat(l, stari[l.id])} gata`}` : ''}`}
      onPress={() => puneStare(l.id, eGata(l) ? null : total(l))} eticheta={`${l.nume}, ${l.loc}, ${eGata(l) ? 'gata' : 'nu e gata'}`}
      stanga={<Icoana nume={eGata(l) ? 'checkmark.circle.fill' : 'circle'} web={eGata(l) ? 'check_circle' : 'radio_button_unchecked'} culoare={eGata(l) ? 'bine' : 'slab'} marime={28} />}
      actiune={eGata(l) ? undefined : (
        <Pressable accessibilityRole="button" accessibilityLabel={`Cât e făcut la ${l.nume}, ${l.loc}`} hitSlop={8}
          onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id, pornire: '1' } })}
          style={{ backgroundColor: c.camp, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 }}>
          <T fel="tare" culoare="plan" maxFontSizeMultiplier={1.4}>Cât?</T>
        </Pressable>
      )} />
  );

  return (
    <Pagina>
      {areInapoi || areGraficInauntru ? null : (
        <Stack.Screen options={{ headerLeft: () => (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.replace('/inceput')} style={{ paddingHorizontal: 12, paddingVertical: 6 }}><T culoare="plan">Alt grafic</T></Pressable>
        ) }} />
      )}
      <T culoare="slab" style={{ paddingHorizontal: 20, paddingTop: 4 }}>Bifează ce e terminat. Asta faci o singură dată.</T>
      {trecute.length ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingRight: 20 }}>
            <Sectiune>Trebuiau terminate</Sectiune>
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => trecute.forEach((l) => puneStare(l.id, total(l)))} style={{ paddingBottom: 8 }}>
              <T culoare="plan">Bifează tot</T>
            </Pressable>
          </View>
          {trecute.map(rand)}
        </>
      ) : null}
      {acum.length ? <><Sectiune>În lucru</Sectiune>{acum.map(rand)}</> : null}
      {!trecute.length && !acum.length ? <T style={{ padding: 20 }}>După grafic, nicio lucrare nu trebuia începută până azi.</T> : null}
      <View style={{ padding: 20, gap: 12 }}>
        {lipsa ? <T fel="mic" culoare="slab">{lipsa === 1 ? 'O lucrare e nebifată. O socotim neîncepută.' : `${lipsa}${lipsa % 100 > 19 || lipsa % 100 === 0 ? ' de' : ''} lucrări sunt nebifate. Le socotim neîncepute.`}</T> : null}
        <Buton text="Începem" onPress={() => puneZiPornire(azi.zi)} />
      </View>
    </Pagina>
  );
}

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Buton, Icoana, Masura, Rand, Sectiune, T } from '@/componente/baza';
import { Inapoi } from '@/componente/Inapoi';
import { Pagina } from '@/componente/Pagina';
import { articolePe, bani, caLucrare, cat, cuCantitate, cuUm, dataLunga, deNotat, facut, gaseste, inLei, numar, nrZi, numeZi, parte, parteCeruta, procent, stare, total } from '@/lib/calcule';
import { cuvinteStare } from '@/lib/cuvinte';
import { useAzi, useDate } from '@/lib/date';

const sageata = <Icoana nume="chevron.right" web="chevron_right" marime={16} />;

/** O lucrare din grafic sau un articol din lista cu banii: unde a ajuns, câți lei și ce s-a notat. */
export function Detaliu({ inapoi }: { inapoi: '/lucrari' | '/bani' }) {
  const d = useDate(), { n } = useAzi(), { id } = useLocalSearchParams<{ id: string }>(), x = gaseste(d, id), [santier] = useState(d.id);
  if (!x || santier !== d.id) return <Inapoi la={inapoi} />;
  const articol = d.articole.find((a) => a.id === id), A = articol ? [articol] : articolePe(d, x.id), multe = A.length > 1;
  const l = articol ? x : deNotat(d, x), dinGrafic = !!l.inceput, s = dinGrafic ? cuvinteStare(stare(l, n, d)) : null;
  const q = facut(l, n, d), start = d.pornire.stari[l.id] ?? 0, b = bani(A, n, d);
  const N = d.notari.filter((y) => y.lucrare === l.id).sort((a, c) => (a.zi === c.zi ? c.id - a.id : a.zi < c.zi ? 1 : -1));
  return (
    <Pagina>
      <Stack.Screen options={{ title: l.loc }} />
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 18 }}>
        <View style={{ gap: 4 }}>
          <T fel="titlu" accessibilityRole="header">{l.nume}</T>
          {l.intreg ? <T fel="mic" culoare="slab">{l.intreg}</T> : null}
          {s ? <T fel="tare" culoare={s.culoare}>{s.text}</T> : null}
        </View>
        {dinGrafic ? <Masura text="Graficul cere" valoare={procent(parteCeruta(l, n))} parte={parteCeruta(l, n)} culoare="plan" /> : null}
        <Masura text="Ai făcut" valoare={multe ? procent(parte(l, n, d)) : cuCantitate(l) ? `${numar(q)} din ${cuUm(total(l), l)}` : `${numar(q)} din 10`} parte={parte(l, n, d)} culoare={s?.culoare === 'tarziu' ? 'tarziu' : 'bine'} />
        {b.total ? <Masura text="Bani" valoare={`${inLei(b.facut)} din ${numar(b.total, 0)}`} parte={b.facut / b.total} culoare="bine" /> : null}
        {dinGrafic ? (
          <View style={{ gap: 2 }}>
            <T culoare="slab">Început: {dataLunga(nrZi(l.inceput))}</T>
            <T culoare="slab">Termen: {dataLunga(nrZi(l.sfarsit))}</T>
          </View>
        ) : null}
        <Buton text="Notează" onPress={() => router.push(multe ? { pathname: '/noteaza/ce', params: { lucrare: l.id } } : { pathname: '/noteaza/cat', params: { id: l.id } })} />
      </View>
      {A.length && (articol || multe) ? <Sectiune>{articol ? 'Face parte din' : 'Din lista cu banii'}</Sectiune> : null}
      {articol ? (
        <Rand titlu={articol.lucrare ? d.lucrari.find((y) => y.id === articol.lucrare)?.nume ?? '' : 'Nicio lucrare din grafic'} sub={articol.lucrare ? l.loc : 'Alege, ca să aibă termen'}
          onPress={() => router.push({ pathname: '/termen', params: { id: articol.id } })} dreapta={sageata} />
      ) : multe ? A.map((a) => ({ a, x: caLucrare(d, a) })).map(({ a, x }) => (
        <Rand key={a.id} titlu={x.nume} sub={`${x.loc === l.loc ? '' : `${x.loc} · `}${numar(facut(a, n, d))} din ${cuCantitate(a) ? cuUm(total(a), a) : '10'}`} onPress={() => router.push({ pathname: `${inapoi}/[id]`, params: { id: a.id } })} dreapta={sageata} />
      )) : null}
      {multe ? null : (
        <>
          <Sectiune>Ce ai notat</Sectiune>
          {N.map((y) => (
            <Rand key={y.id} titlu={cat(l, y.valoare)} sub={numeZi(nrZi(y.zi), n)} onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id, notare: String(y.id) } })} dreapta={sageata} />
          ))}
          <Rand ultim titlu={start ? cat(l, start) : 'Nimic'} sub="Gata la început" onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id, pornire: '1' } })} dreapta={sageata} />
        </>
      )}
    </Pagina>
  );
}

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Icoana, Rand, Sectiune, T } from '@/componente/baza';
import { Cauta, seamana } from '@/componente/Cauta';
import { Pagina } from '@/componente/Pagina';
import { articolePe, caLucrare, cate, cuCantitate, deNotat, facut, inLucru, type Lucrare, numar, parte, procent, total } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';

const MULTE = 60;

/** Pasul 2: ce. Întâi ce e în lucru, apoi ce urmează, la final ce e gata. Lucrările cu mai multe articole le arată pe toate. */
export default function Ce() {
  const d = useDate(), { n } = useAzi(), { loc, lucrare, lista, pornire } = useLocalSearchParams<{ loc?: string; lucrare?: string; lista?: string; pornire?: string }>();
  const [caut, setCaut] = useState('');
  const lucru = new Set(inLucru(d, n).map((l) => l.id));
  const rang = (l: Lucrare) => (parte(l, n, d) >= 1 - 1e-9 ? 2 : lucru.has(l.id) ? 0 : 1);
  const sorteaza = (L: Lucrare[]) => L.map((l) => ({ l, r: rang(l) })).sort((a, b) => a.r - b.r).map((x) => x.l);
  const grupe: { titlu: string; L: Lucrare[] }[] = [];
  if (lista) grupe.push({ titlu: '', L: sorteaza(d.articole.filter((a) => a.lucrare === null && a.lista === lista).map((a) => caLucrare(d, a))) });
  else for (const l of sorteaza(d.lucrari.filter((x) => (lucrare ? x.id === lucrare : x.loc === loc)))) {
    const A = articolePe(d, l.id);
    if (A.length > 1) grupe.push({ titlu: l.nume, L: sorteaza(A.map((a) => caLucrare(d, a))) });
    else if (grupe.length && !grupe[grupe.length - 1].titlu) grupe[grupe.length - 1].L.push(deNotat(d, l));
    else grupe.push({ titlu: '', L: [deNotat(d, l)] });
  }
  const toate = grupe.reduce((t, g) => t + g.L.length, 0);
  // Într-un loc cu foarte multe articole, fiecare lucrare e un singur rând, ca să se vadă toate.
  const strans = !!loc && !caut && toate > 40;
  if (strans) grupe.splice(0, grupe.length, { titlu: '', L: sorteaza(d.lucrari.filter((x) => x.loc === loc)).map((l) => (articolePe(d, l.id).length > 1 ? l : deNotat(d, l))) });
  const gasite = caut ? grupe.map((g) => ({ ...g, L: g.L.filter((l) => seamana(`${g.titlu} ${l.nume}`, caut)) })) : grupe;
  let incap = MULTE;
  const aratate = gasite.map((g) => { const L = g.L.slice(0, incap); incap -= L.length; return { ...g, L }; }).filter((g) => g.L.length);
  const cateSunt = gasite.reduce((t, g) => t + g.L.length, 0);
  const sub = (l: Lucrare) => {
    if (rang(l) === 2) return 'gata';
    const q = facut(l, n, d), A = articolePe(d, l.id).length;
    if (A) return `${cate(A, 'un articol', 'articole')}, ${procent(parte(l, n, d))} gata`;
    return cuCantitate(l) ? `mai sunt ${numar(total(l) - q)} ${l.um}` : q ? `${numar(q)} din 10 gata` : 'neînceput';
  };
  return (
    <Pagina>
      <T culoare="slab" style={{ paddingHorizontal: 20, paddingVertical: 8 }}>{lista ?? (lucrare ? d.lucrari.find((x) => x.id === lucrare)?.loc : loc)}</T>
      {toate > 12 ? <Cauta text={caut} onText={setCaut} /> : null}
      {aratate.map((g, k) => (
        <View key={k}>
          {g.titlu ? <Sectiune>{g.titlu}</Sectiune> : null}
          {g.L.map((l, i) => (
            <Rand key={l.id} titlu={l.nume} sub={sub(l)} ultim={i === g.L.length - 1}
              onPress={() => router.push(articolePe(d, l.id).length ? { pathname: '/noteaza/ce', params: { lucrare: l.id } } : { pathname: '/noteaza/cat', params: { id: l.id, ...(pornire ? { pornire } : null) } })}
              dreapta={<Icoana nume={rang(l) === 2 ? 'checkmark' : 'chevron.right'} web={rang(l) === 2 ? 'check' : 'chevron_right'} culoare={rang(l) === 2 ? 'bine' : 'slab'} marime={16} />} />
          ))}
        </View>
      ))}
      {cateSunt > MULTE ? <T culoare="slab" style={{ padding: 20 }}>{`Mai sunt ${cateSunt - MULTE}. Caută ca să le găsești.`}</T> : null}
      {caut && !cateSunt ? <T culoare="slab" style={{ padding: 20 }}>Nu am găsit.</T> : null}
    </Pagina>
  );
}

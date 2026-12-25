import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useContext, useState } from 'react';
import { View } from 'react-native';
import { Icoana, Rand, Sectiune, T } from '@/componente/baza';
import { Cauta, seamana } from '@/componente/Cauta';
import { Pagina } from '@/componente/Pagina';
import { ZiNotare } from '@/componente/ZiNotare';
import { type Articol, articolePe, caLucrare, cat, cate, cuCantitate, cuUm, dataLunga, dataScurta, deNotat, facut, inLucru, type Lucrare, lista as numeLista, nrZi, numar, parte, peZi, procent, total } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';
import { locLista } from '@/lib/nume';

const MULTE = 60;
type Grupa = { titlu: string; L: Lucrare[]; articole?: boolean };

/** Pasul 2: ce. Întâi ce ai notat ultima dată, apoi ce e în lucru, apoi ce urmează, la final ce e gata. Lucrările cu mai multe articole le arată pe toate, pe clădiri. */
export default function Ce() {
  const d = useDate(), { n, zi } = useAzi(), { loc, lucrare, lista, pornire } = useLocalSearchParams<{ loc?: string; lucrare?: string; lista?: string; pornire?: string }>();
  const [caut, setCaut] = useState('');
  const [aleasa] = useContext(ZiNotare), ziua = !pornire && aleasa ? aleasa : zi, cand = ziua === zi ? 'azi' : dataScurta(nrZi(ziua));
  const lucru = new Set(inLucru(d, n).map((l) => l.id)), azi = new Map(pornire ? [] : peZi(d, ziua).map((x) => [x.lucrare.id, x.valoare] as const));
  const recent = new Map<string, string>();
  for (const x of d.notari) { const k = x.zi + String(x.id).padStart(9, '0'); if (k > (recent.get(x.lucrare) ?? '')) recent.set(x.lucrare, k); }
  const gata = (l: Lucrare) => parte(l, n, d) >= 1 - 1e-9;
  const rang = (l: Lucrare) => (gata(l) ? 3 : recent.has(l.id) ? 0 : lucru.has(l.id) || facut(l, n, d) > 0 ? 1 : 2);
  const sorteaza = (L: Lucrare[]) => L.map((l) => ({ l, r: rang(l), k: recent.get(l.id) ?? '' })).sort((a, b) => a.r - b.r || (a.k < b.k ? 1 : a.k > b.k ? -1 : 0)).map((x) => x.l);
  /** Articolele, câte o grupă pe clădire, dacă lucrarea are mai multe. */
  const pe = (A: Articol[], titlu: string): Grupa[] => {
    const liste = [...new Set(A.map((a) => a.lista))];
    return liste.map((x) => ({ titlu: liste.length > 1 ? [titlu, numeLista(d, x)].filter(Boolean).join(', ') : titlu, articole: true, L: sorteaza(A.filter((a) => a.lista === x).map((a) => caLucrare(d, a))) }));
  };
  const libere = d.articole.filter((a) => a.lucrare === null), una = d.lucrari.find((x) => x.id === lucrare);
  // Articolele fără termen stau la clădirea lor, nu separat.
  const locuri = [...new Set(d.lucrari.map((l) => l.loc))], aici = loc ? libere.filter((a) => locLista(locuri, numeLista(d, a.lista)) === loc) : [];
  let grupe: Grupa[] = [];
  if (lista) grupe = pe(libere.filter((a) => a.lista === lista), '');
  else if (una) grupe = pe(articolePe(d, una.id), '');
  else {
    for (const l of sorteaza(d.lucrari.filter((x) => x.loc === loc))) {
      const A = articolePe(d, l.id);
      if (A.length > 1) grupe.push(...pe(A, l.nume));
      else if (grupe.length && !grupe[grupe.length - 1].titlu) grupe[grupe.length - 1].L.push(deNotat(d, l));
      else grupe.push({ titlu: '', L: [deNotat(d, l)] });
    }
    grupe.push(...pe(aici, 'Fără termen în grafic'));
  }
  const toate = grupe.reduce((t, g) => t + g.L.length, 0);
  // Într-un loc cu foarte multe articole, fiecare lucrare e un singur rând, ca să se vadă toate.
  const strans = !!loc && !caut && toate > 40;
  if (strans) grupe = [{ titlu: '', L: sorteaza(d.lucrari.filter((x) => x.loc === loc)).map((l) => (articolePe(d, l.id).length > 1 ? l : deNotat(d, l))) }];
  const gasite = caut ? grupe.map((g) => ({ ...g, L: g.L.filter((l) => seamana(`${g.titlu} ${l.nume} ${l.intreg ?? ''}`, caut)) })) : grupe;
  let incap = MULTE;
  const aratate = gasite.map((g) => { const L = g.L.slice(0, incap); incap -= L.length; return { ...g, L }; }).filter((g) => g.L.length);
  const cateSunt = gasite.reduce((t, g) => t + g.L.length, 0);
  const sub = (l: Lucrare) => {
    const q = facut(l, n, d), A = articolePe(d, l.id).length;
    if (gata(l)) return 'gata';
    if (A) return `${cate(A, 'un articol', 'articole')}, ${procent(parte(l, n, d))} gata`;
    return cuCantitate(l) ? `mai sunt ${cuUm(total(l) - q, l)}` : q ? `${numar(q)} din 10 gata` : 'neînceput';
  };
  const dreapta = (l: Lucrare) => (azi.has(l.id) ? <T fel="tare" culoare="bine">{`${cand} ${cat(l, azi.get(l.id)!)}`}</T>
    : <Icoana nume={gata(l) ? 'checkmark' : 'chevron.right'} web={gata(l) ? 'check' : 'chevron_right'} culoare={gata(l) ? 'bine' : 'slab'} marime={16} />);
  return (
    <Pagina scriu>
      {pornire ? <Stack.Screen options={{ title: 'Ce era gata?' }} /> : null}
      <T culoare="slab" style={{ paddingHorizontal: 20, paddingVertical: 8 }}>{lista ? numeLista(d, lista) : una ? `${una.nume} · ${una.loc}` : loc}</T>
      {ziua !== zi ? <T culoare="tarziu" style={{ paddingHorizontal: 20, paddingBottom: 8 }}>{`Notezi pentru ${dataLunga(nrZi(ziua))}`}</T> : null}
      {toate > 12 ? <Cauta text={caut} onText={setCaut} /> : null}
      {aratate.map((g, k) => (
        <View key={k}>
          {g.titlu ? <Sectiune>{g.titlu}</Sectiune> : null}
          {g.L.map((l, i) => (
            <Rand key={l.id} titlu={l.nume} sub={sub(l)} ultim={i === g.L.length - 1} dreapta={dreapta(l)}
              onPress={() => router.push(articolePe(d, l.id).length ? { pathname: '/noteaza/ce', params: { lucrare: l.id } }
                : { pathname: '/noteaza/cat', params: { id: l.id, ...(pornire ? { pornire } : null), ...(g.articole ? { inapoi: '1' } : null) } })} />
          ))}
        </View>
      ))}
      {strans && aici.length ? <Sectiune>Fără termen în grafic</Sectiune> : null}
      {strans ? [...new Set(aici.map((a) => a.lista))].map((x, i, L) => (
        <Rand key={x} titlu={numeLista(d, x)} sub={cate(aici.filter((a) => a.lista === x).length, 'un articol', 'articole')} ultim={i === L.length - 1}
          onPress={() => router.push({ pathname: '/noteaza/ce', params: { lista: x } })} dreapta={<Icoana nume="chevron.right" web="chevron_right" marime={16} />} />
      )) : null}
      {cateSunt > MULTE ? <T culoare="slab" style={{ padding: 20 }}>{`Mai sunt ${cateSunt - MULTE}. Caută ca să le găsești.`}</T> : null}
      {caut && !cateSunt ? <T culoare="slab" style={{ padding: 20 }}>Nu am găsit.</T> : null}
    </Pagina>
  );
}

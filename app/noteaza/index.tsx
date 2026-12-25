import { router } from 'expo-router';
import { useState } from 'react';
import { Icoana, Rand, Sectiune, T } from '@/componente/baza';
import { Cauta, seamana } from '@/componente/Cauta';
import { Pagina } from '@/componente/Pagina';
import { articolePe, caLucrare, cat, cate, deNotat, gaseste, inLucru, lista as numeLista, type Lucrare, nrZi, numeZi } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';
import { locLista } from '@/lib/nume';

const MULTE = 40;

const sageata = <Icoana nume="chevron.right" web="chevron_right" marime={16} />;

/** Pasul 1: unde. Sus, ce ai notat ultima dată, ca să continui dintr-o apăsare. Pe șantierele mari, căutarea sare peste pasul 2. */
export default function Unde() {
  const d = useDate(), { n } = useAzi(), lucru = inLucru(d, n), [caut, setCaut] = useState('');
  const inLoc = (loc: string) => lucru.filter((l) => l.loc === loc).length;
  const locuri = [...new Set(d.lucrari.map((l) => l.loc))];
  const L = [...locuri.filter(inLoc), ...locuri.filter((x) => !inLoc(x))];
  // Articolele fără termen se găsesc la clădirea lor. Aici rămân doar listele care nu țin de niciun loc din grafic.
  const libere = d.articole.filter((a) => a.lucrare === null && !locLista(locuri, numeLista(d, a.lista))), liste = [...new Set(libere.map((a) => a.lista))];
  const ultime = new Map<string, { l: Lucrare; zi: string; valoare: number }>();
  for (const x of [...d.notari].sort((a, b) => (a.zi === b.zi ? b.id - a.id : a.zi < b.zi ? 1 : -1))) {
    const l = ultime.has(x.lucrare) ? undefined : gaseste(d, x.lucrare);
    if (l && !articolePe(d, l.id).length) ultime.set(x.lucrare, { l, zi: x.zi, valoare: x.valoare });
    if (ultime.size === 3) break;
  }
  const lucrari = caut.trim() ? d.lucrari.filter((l) => seamana(`${l.nume} ${l.loc}`, caut)).map((l) => deNotat(d, l)) : [], dejaIn = new Set(lucrari.map((l) => l.id));
  const gasite = caut.trim() ? [...lucrari,
    ...d.articole.filter((a) => !dejaIn.has(a.id) && seamana(`${a.nume} ${numeLista(d, a.lista)} ${d.lucrari.find((l) => l.id === a.lucrare)?.loc ?? ''}`, caut)).map((a) => caLucrare(d, a))] : null;
  const cautare = d.lucrari.length + d.articole.length > 40 ? <Cauta text={caut} onText={setCaut} /> : null;
  if (gasite) return (
    <Pagina scriu>
      {cautare}
      {gasite.slice(0, MULTE).map((l, i, G) => <Rand key={l.id} titlu={l.nume} sub={articolePe(d, l.id).length ? `${l.loc} · ${cate(articolePe(d, l.id).length, 'un articol', 'articole')}` : l.loc} ultim={i === G.length - 1}
        onPress={() => router.push(articolePe(d, l.id).length ? { pathname: '/noteaza/ce', params: { lucrare: l.id } } : { pathname: '/noteaza/cat', params: { id: l.id } })} dreapta={sageata} />)}
      {gasite.length > MULTE ? <T culoare="slab" style={{ padding: 20 }}>{`Mai sunt ${gasite.length - MULTE}. Scrie încă un cuvânt.`}</T> : null}
      {gasite.length ? null : <T culoare="slab" style={{ padding: 20 }}>Nu am găsit.</T>}
    </Pagina>
  );
  return (
    <Pagina scriu>
      {cautare}
      {ultime.size ? <Sectiune>Continui</Sectiune> : null}
      {[...ultime.values()].map(({ l, zi, valoare }, i) => (
        <Rand key={l.id} titlu={l.nume} sub={`${l.loc} · ${numeZi(nrZi(zi), n).toLowerCase()} ${cat(l, valoare)}`} ultim={i === ultime.size - 1}
          onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id } })} dreapta={sageata} />
      ))}
      {ultime.size ? <Sectiune>Unde</Sectiune> : null}
      {L.map((loc, i) => (
        <Rand key={loc} titlu={loc} sub={inLoc(loc) ? `${cate(inLoc(loc), 'o lucrare', 'lucrări')} în lucru` : 'nimic în lucru'} ultim={i === L.length - 1}
          onPress={() => router.push({ pathname: '/noteaza/ce', params: { loc } })} dreapta={sageata} />
      ))}
      {liste.length ? <Sectiune>Doar în lista cu banii</Sectiune> : null}
      {liste.map((lista, i) => (
        <Rand key={lista} titlu={numeLista(d, lista)} sub={cate(libere.filter((a) => a.lista === lista).length, 'un articol', 'articole')} ultim={i === liste.length - 1} onPress={() => router.push({ pathname: '/noteaza/ce', params: { lista } })} dreapta={sageata} />
      ))}
    </Pagina>
  );
}

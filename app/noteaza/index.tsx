import { router } from 'expo-router';
import { Icoana, Rand, Sectiune } from '@/componente/baza';
import { Pagina } from '@/componente/Pagina';
import { articolePe, cat, cate, gaseste, inLucru, type Lucrare, nrZi, numeZi } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';

const sageata = <Icoana nume="chevron.right" web="chevron_right" marime={16} />;

/** Pasul 1: unde. Sus, ce ai notat ultima dată, ca să continui dintr-o apăsare. */
export default function Unde() {
  const d = useDate(), { n } = useAzi(), lucru = inLucru(d, n);
  const inLoc = (loc: string) => lucru.filter((l) => l.loc === loc).length;
  const locuri = [...new Set(d.lucrari.map((l) => l.loc))];
  const L = [...locuri.filter(inLoc), ...locuri.filter((x) => !inLoc(x))];
  const libere = d.articole.filter((a) => a.lucrare === null), liste = [...new Set(libere.map((a) => a.lista))];
  const ultime = new Map<string, { l: Lucrare; zi: string; valoare: number }>();
  for (const x of [...d.notari].sort((a, b) => (a.zi === b.zi ? b.id - a.id : a.zi < b.zi ? 1 : -1))) {
    const l = ultime.has(x.lucrare) ? undefined : gaseste(d, x.lucrare);
    if (l && !articolePe(d, l.id).length) ultime.set(x.lucrare, { l, zi: x.zi, valoare: x.valoare });
    if (ultime.size === 3) break;
  }
  return (
    <Pagina>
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
        <Rand key={lista} titlu={lista} ultim={i === liste.length - 1} onPress={() => router.push({ pathname: '/noteaza/ce', params: { lista } })} dreapta={sageata} />
      ))}
    </Pagina>
  );
}

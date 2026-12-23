import { router, useLocalSearchParams } from 'expo-router';
import { Icoana, Rand, T } from '@/componente/baza';
import { Pagina } from '@/componente/Pagina';
import { cuCantitate, facut, inLucru, type Lucrare, numar, parte, total } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';

/** Pasul 2: ce. Întâi ce e în lucru, apoi ce urmează, la final ce e gata. */
export default function Ce() {
  const d = useDate(), { n } = useAzi(), { loc } = useLocalSearchParams<{ loc: string }>();
  const lucru = new Set(inLucru(d, n).map((l) => l.id));
  const rang = (l: Lucrare) => (parte(l, n, d) >= 1 ? 2 : lucru.has(l.id) ? 0 : 1);
  const L = d.lucrari.filter((l) => l.loc === loc).sort((a, b) => rang(a) - rang(b));
  const sub = (l: Lucrare) => {
    if (rang(l) === 2) return 'gata';
    const q = facut(l, n, d);
    return cuCantitate(l) ? `mai sunt ${numar(total(l) - q)} ${l.um}` : q ? `${q} din 10 gata` : 'neînceput';
  };
  return (
    <Pagina>
      <T culoare="slab" style={{ paddingHorizontal: 20, paddingVertical: 8 }}>{loc}</T>
      {L.map((l, i) => (
        <Rand key={l.id} titlu={l.nume} sub={sub(l)} ultim={i === L.length - 1}
          onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id } })}
          dreapta={<Icoana nume={rang(l) === 2 ? 'checkmark' : 'chevron.right'} web={rang(l) === 2 ? 'check' : 'chevron_right'} culoare={rang(l) === 2 ? 'bine' : 'slab'} marime={16} />} />
      ))}
    </Pagina>
  );
}

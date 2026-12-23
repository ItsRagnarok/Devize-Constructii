import { router } from 'expo-router';
import { Icoana, Rand } from '@/componente/baza';
import { Pagina } from '@/componente/Pagina';
import { inLucru } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';

/** Pasul 1: unde. Întâi locurile unde se lucrează acum. */
export default function Unde() {
  const d = useDate(), { n } = useAzi(), lucru = inLucru(d, n);
  const cate = (loc: string) => lucru.filter((l) => l.loc === loc).length;
  const locuri = [...new Set(d.lucrari.map((l) => l.loc))];
  const L = [...locuri.filter(cate), ...locuri.filter((x) => !cate(x))];
  return (
    <Pagina>
      {L.map((loc, i) => (
        <Rand key={loc} titlu={loc} sub={cate(loc) === 1 ? 'o lucrare în lucru' : cate(loc) ? `${cate(loc)} lucrări în lucru` : 'nimic în lucru'} ultim={i === L.length - 1}
          onPress={() => router.push({ pathname: '/noteaza/ce', params: { loc } })}
          dreapta={<Icoana nume="chevron.right" web="chevron_right" marime={16} />} />
      ))}
    </Pagina>
  );
}

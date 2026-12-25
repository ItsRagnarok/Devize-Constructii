import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Icoana, Rand, T } from '@/componente/baza';
import { Cauta, seamana } from '@/componente/Cauta';
import { Inapoi } from '@/componente/Inapoi';
import { Pagina } from '@/componente/Pagina';
import { caLucrare, cuUm, facut, inLei, lei, lista as numeLista, numar, total } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';

const MULTE = 80;

/** Articolele unei liste, cu cât e făcut și câți lei. */
export default function Lista() {
  const d = useDate(), { n } = useAzi(), { lista } = useLocalSearchParams<{ lista: string }>(), [caut, setCaut] = useState(''), [santier] = useState(d.id);
  const toate = d.articole.filter((a) => a.lista === lista), L = caut ? toate.filter((a) => seamana(a.nume, caut)) : toate;
  if (!toate.length || santier !== d.id) return <Inapoi la="/bani" />;
  return (
    <Pagina scriu>
      <Stack.Screen options={{ title: numeLista(d, lista) }} />
      <T fel="titlu" accessibilityRole="header" style={{ paddingHorizontal: 20, paddingVertical: 12 }}>{numeLista(d, lista)}</T>
      {toate.length > 12 ? <Cauta text={caut} onText={setCaut} /> : null}
      {L.slice(0, MULTE).map((a, i) => (
        <Rand key={a.id} titlu={caLucrare(d, a).nume} ultim={i === Math.min(L.length, MULTE) - 1} onPress={() => router.push({ pathname: '/bani/[id]', params: { id: a.id } })}
          sub={`${numar(facut(a, n, d))} din ${a.cantitate ? cuUm(total(a), a) : '10'}${a.valoare ? ` · ${inLei(lei(a, n, d))} din ${numar(a.valoare, 0)}` : ', fără preț'}`}
          dreapta={<Icoana nume="chevron.right" web="chevron_right" marime={16} />} />
      ))}
      {L.length > MULTE ? <T culoare="slab" style={{ padding: 20 }}>{`Mai sunt ${L.length - MULTE}. Caută ca să le găsești.`}</T> : null}
      {caut && !L.length ? <T culoare="slab" style={{ padding: 20 }}>Nu am găsit.</T> : null}
    </Pagina>
  );
}

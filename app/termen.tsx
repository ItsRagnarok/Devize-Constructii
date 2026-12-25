import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Icoana, Rand, Sectiune, T } from '@/componente/baza';
import { Cauta, seamana } from '@/componente/Cauta';
import { useInchide } from '@/componente/Inchide';
import { Pagina } from '@/componente/Pagina';
import { leaga, useDate } from '@/lib/date';

/** Alege lucrarea din grafic de la care un articol își ia termenul. */
export default function Termen() {
  const d = useDate(), { id } = useLocalSearchParams<{ id: string }>(), [caut, setCaut] = useState(''), inchide = useInchide();
  const a = d.articole.find((x) => x.id === id);
  if (!a) return null;
  const pune = (lucrare: string | null) => { leaga(a.id, lucrare); inchide(); };
  const bifa = <Icoana nume="checkmark" web="check" culoare="plan" marime={18} />;
  const L = caut ? d.lucrari.filter((l) => seamana(`${l.nume} ${l.loc}`, caut)) : d.lucrari;
  return (
    <Pagina scriu>
      <T culoare="slab" style={{ paddingHorizontal: 20, paddingVertical: 12 }}>{a.nume}</T>
      <Cauta text={caut} onText={setCaut} />
      <Rand titlu="Nicio lucrare din grafic" sub="Intră doar la bani" onPress={() => pune(null)} dreapta={a.lucrare === null ? bifa : null} ultim />
      {[...new Set(L.map((l) => l.loc))].map((loc) => (
        <View key={loc}>
          <Sectiune>{loc}</Sectiune>
          {L.filter((l) => l.loc === loc).map((l) => <Rand key={l.id} titlu={l.nume} onPress={() => pune(l.id)} dreapta={a.lucrare === l.id ? bifa : null} />)}
        </View>
      ))}
    </Pagina>
  );
}

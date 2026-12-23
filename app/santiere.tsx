import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Buton, Icoana, Rand, T } from '@/componente/baza';
import { useInchide } from '@/componente/Inchide';
import { Pagina } from '@/componente/Pagina';
import { alegeSantier, stergeSantier, useDate } from '@/lib/date';
import { dupaInchidere, intreaba } from '@/lib/sistem';

/** Toate șantierele din telefon. Apăsare: treci pe el. */
export default function Santiere() {
  const d = useDate(), inchide = useInchide();
  return (
    <Pagina>
      {d.santiere.map((s, i) => (
        <Rand key={s.id} titlu={s.nume} ultim={i === d.santiere.length - 1} eticheta={`${s.nume}${s.id === d.id ? ', deschis acum' : ''}`}
          onPress={() => { inchide(); if (s.id !== d.id) dupaInchidere(() => alegeSantier(s.id)); }} dreapta={s.id === d.id ? <Icoana nume="checkmark" web="check" culoare="plan" marime={20} /> : null} />
      ))}
      <View style={{ padding: 20, gap: 12 }}>
        <Buton text="Șantier nou" onPress={() => router.replace('/santier')} />
        <Buton secundar text="Pune documente mai noi" onPress={() => router.replace({ pathname: '/santier', params: { id: String(d.id) } })} />
        <Pressable accessibilityRole="button" style={{ alignItems: 'center', padding: 12 }}
          onPress={() => intreaba('Ștergi șantierul?', `Se șterge din telefon tot ce ai notat la ${d.nume}.`, 'Șterge', () => { inchide(); dupaInchidere(() => stergeSantier(d.id)); })}>
          <T culoare="rosu" style={{ textAlign: 'center' }}>Șterge {d.nume}</T>
        </Pressable>
      </View>
    </Pagina>
  );
}

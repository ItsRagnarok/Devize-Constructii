import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Buton, Icoana, Rand, Sectiune, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { Pagina } from '@/componente/Pagina';
import { articolePe, cat, gaseste, nrZi, numeZi, raport } from '@/lib/calcule';
import { sterge, useAzi, useDate } from '@/lib/date';
import { trimite } from '@/lib/sistem';

const ZILE = 14;

/** Ce s-a notat, zi cu zi, și raportul de trimis. Zilele vechi apar la cerere, ca pagina să rămână ușoară. */
export default function Jurnal() {
  const d = useDate(), { zi, n } = useAzi(), c = useCulori(), [cate, setCate] = useState(ZILE);
  const zile = [...new Set([zi, ...d.notari.map((x) => x.zi)])].sort().reverse();
  return (
    <Pagina titlu="Jurnal">
      {zile.slice(0, cate).map((z) => {
        const N = d.notari.filter((x) => x.zi === z).sort((a, b) => b.id - a.id);
        return (
          <View key={z}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingRight: 20 }}>
              <Sectiune>{numeZi(nrZi(z), n)}</Sectiune>
              {z !== zi ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Trimite raportul zilei" hitSlop={10} onPress={() => trimite(raport(d.nume, d, z))} style={{ paddingBottom: 8 }}>
                  <Icoana nume="square.and.arrow.up" web="ios_share" culoare="plan" />
                </Pressable>
              ) : null}
            </View>
            {N.map((x, i) => {
              const l = gaseste(d, x.lucrare);
              // O lucrare ieșită din grafic sau trecută pe articole: notarea se vede, dar nu mai contează.
              if (!l || articolePe(d, l.id).length) return <Rand key={x.id} titlu={l?.nume ?? 'Lucrare scoasă din grafic'} sub={l ? `${l.loc} · trecut pe articole` : 'nu se mai socotește'} ultim={i === N.length - 1} />;
              return (
                <Swipeable key={x.id} friction={1.5} rightThreshold={40} overshootRight={false} renderRightActions={() => (
                  <Pressable accessibilityRole="button" onPress={() => sterge(x.id)} style={{ backgroundColor: c.rosu, justifyContent: 'center', paddingHorizontal: 24 }}>
                    <T fel="tare" style={{ color: '#FFFFFF' }}>Șterge</T>
                  </Pressable>
                )}>
                  <Rand glisare eticheta={`${l.nume}, ${l.loc}, ${cat(l, x.valoare)}`} titlu={l.nume} sub={l.loc} ultim={i === N.length - 1} dreapta={<T fel="tare">{cat(l, x.valoare)}</T>}
                    onPress={() => router.push({ pathname: '/noteaza/cat', params: { id: l.id, notare: String(x.id) } })} />
                </Swipeable>
              );
            })}
            {N.length ? null : <T culoare="slab" style={{ paddingHorizontal: 20, paddingVertical: 8 }}>Încă nimic notat azi.</T>}
            {z === zi && N.length ? <View style={{ paddingHorizontal: 20, paddingTop: 12 }}><Buton text="Trimite raportul de azi" onPress={() => trimite(raport(d.nume, d, zi))} /></View> : null}
          </View>
        );
      })}
      {zile.length > cate ? <View style={{ padding: 20 }}><Buton secundar text="Arată zilele mai vechi" onPress={() => setCate(cate + 30)} /></View> : null}
    </Pagina>
  );
}

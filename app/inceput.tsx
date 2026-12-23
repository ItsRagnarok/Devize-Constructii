import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Icoana, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { alegeGrafic } from '@/lib/alegeGrafic';
import { puneGrafic, useAzi, useDate } from '@/lib/date';
import { graficExemplu } from '@/lib/grafic';
import { anunta } from '@/lib/sistem';

/** Prima deschidere: de unde ia aplicația informațiile. */
export default function Inceput() {
  const c = useCulori(), i = useSafeAreaInsets(), { zi } = useAzi(), d = useDate(), [ales, setAles] = useState(false), [asteapta, setAsteapta] = useState(false);

  // Ecranul următor există abia după ce graficul e salvat, deci mergem mai departe la următoarea desenare.
  useEffect(() => { if (ales && d.lucrari.length) { setAles(false); router.push('/gata'); } }, [ales, d.lucrari.length]);

  const alege = async () => {
    setAsteapta(true);
    try {
      const g = await alegeGrafic();
      if (g) { puneGrafic(g.nume, g.lucrari, {}); setAles(true); }
    } catch (e) {
      anunta('Nu pot citi fișierul', e instanceof Error ? e.message : 'Încearcă alt fișier.');
    } finally { setAsteapta(false); }
  };
  const exemplu = () => { const g = graficExemplu(zi); puneGrafic(g.nume, g.lucrari, g.stari); setAles(true); };

  return (
    <ScrollView style={{ backgroundColor: c.fundal }} contentContainerStyle={{ flexGrow: 1, paddingTop: i.top + 28, paddingBottom: i.bottom + 24, paddingHorizontal: 24, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 28 }}>
        <Image source={require('@/assets/icon.png')} style={{ width: 48, height: 48, borderRadius: 10 }} accessible={false} />
        <T fel="titlu">PolyX</T>
      </View>
      <T fel="urias" accessibilityRole="header">Ești la timp cu lucrarea?</T>
      <View style={{ gap: 28, paddingTop: 40, paddingBottom: 40, flex: 1 }}>
        <Sursa icoana={<Icoana nume="calendar" web="calendar_month" culoare="plan" marime={32} />} titlu="Graficul spune ce trebuie făcut" sub="E un fișier pe care îl primești și îl alegi din telefon, o singură dată." />
        <Sursa icoana={<Icoana nume="square.and.pencil" web="edit_square" culoare="tarziu" marime={32} />} titlu="Tu spui ce s-a făcut" sub="Scrii în fiecare zi cât ai lucrat." />
        <Sursa icoana={<Icoana nume="equal.circle" web="equal" culoare="bine" marime={32} />} titlu="Aplicația le compară" sub="Și îți spune câte zile ai întârziere." />
      </View>
      <View style={{ gap: 12 }}>
        <Buton text={asteapta ? 'Se deschide…' : 'Alege graficul'} onPress={alege} inactiv={asteapta} />
        <Buton secundar text="Încearcă un exemplu" onPress={exemplu} />
      </View>
    </ScrollView>
  );
}

const Sursa = ({ icoana, titlu, sub }: { icoana: React.ReactNode; titlu: string; sub: string }) => (
  <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
    {icoana}
    <View style={{ flex: 1, gap: 2 }}><T fel="tare">{titlu}</T><T culoare="slab" fel="mic">{sub}</T></View>
  </View>
);

import { router } from 'expo-router';
import { Image, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Buton, Icoana, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { puneSantier, useAzi } from '@/lib/date';
import { graficExemplu } from '@/lib/grafic';

/** Prima deschidere: de unde ia aplicația informațiile. */
export default function Inceput() {
  const c = useCulori(), i = useSafeAreaInsets(), { zi } = useAzi();
  return (
    <ScrollView style={{ backgroundColor: c.fundal }} contentContainerStyle={{ flexGrow: 1, paddingTop: i.top + 28, paddingBottom: i.bottom + 24, paddingHorizontal: 24, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 28 }}>
        <Image source={require('@/assets/icon.png')} style={{ width: 48, height: 48, borderRadius: 10 }} accessible={false} />
        <T fel="titlu">PolyX</T>
      </View>
      <T fel="urias" accessibilityRole="header">Ești la timp cu lucrarea?</T>
      <View style={{ gap: 28, paddingTop: 40, paddingBottom: 40, flex: 1 }}>
        <Sursa icoana={<Icoana nume="calendar" web="calendar_month" culoare="plan" marime={32} />} titlu="Graficul de execuție" sub="Fișierul tău din Microsoft Project spune ce și până când." />
        <Sursa icoana={<Icoana nume="banknote" web="payments" culoare="bine" marime={32} />} titlu="Lista cu banii" sub="Fișierul tău din Numbers sau Excel spune cât și câți lei." />
        <Sursa icoana={<Icoana nume="square.and.pencil" web="edit_square" culoare="tarziu" marime={32} />} titlu="Notezi o dată pe zi" sub="Întârzierea și banii se calculează singure." />
      </View>
      <View style={{ gap: 12 }}>
        <Buton text="Adaugă șantierul" onPress={() => router.push('/santier')} />
        <Buton secundar text="Încearcă un exemplu" onPress={() => puneSantier(graficExemplu(zi))} />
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

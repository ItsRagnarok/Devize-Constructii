import { router, useNavigation } from 'expo-router';
import { Pressable } from 'react-native';
import { useDate } from '@/lib/date';
import { T } from './baza';

/** Închide toată fereastra de notare, de la orice pas, și rămâi pe fila de unde ai deschis-o. */
export function useInchide() {
  const nav = useNavigation(), d = useDate();
  return () => {
    // Notarea are pași, deci fereastra e părintele ei. Celelalte ferestre stau direct în rădăcină.
    const parinte = nav.getParent(), fereastra = parinte?.getParent() ? parinte : nav;
    if (fereastra.canGoBack()) fereastra.goBack(); else router.replace(d.pornire.zi ? '/' : d.id ? '/gata' : '/inceput');
  };
}

export function Inchide() {
  const inchide = useInchide();
  return (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={inchide} style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
      <T culoare="plan">Închide</T>
    </Pressable>
  );
}

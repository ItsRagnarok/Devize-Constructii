import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

/** Pagina nu mai are ce arăta, de exemplu după trecerea pe alt șantier: fila se întoarce la prima ei pagină. */
export function Inapoi({ la }: { la: Href }) {
  useFocusEffect(useCallback(() => { router.dismissTo(la); }, [la]));
  return null;
}

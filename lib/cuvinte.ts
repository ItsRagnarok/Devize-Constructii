import { nrZile, type StareLucrare } from './calcule';

/** Starea unei lucrări, în cuvinte și cu culoarea ei. */
export function cuvinteStare({ fel, zile }: StareLucrare): { text: string; culoare: 'bine' | 'tarziu' | 'slab' } {
  if (fel === 'gata') return { text: 'Gata', culoare: 'bine' };
  if (fel === 'urmeaza') return { text: 'Urmează', culoare: 'slab' };
  if (fel === 'tarziu') return { text: `${nrZile(zile)} întârziere`, culoare: 'tarziu' };
  return { text: zile < 0 ? `${nrZile(-zile)} în avans` : 'La timp', culoare: 'bine' };
}

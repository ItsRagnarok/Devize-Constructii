import { type Lucrare, nrZi, textZi, ziSaptamana } from './calcule.ts';

export type Grafic = { nume: string; lucrari: Lucrare[] };

const eZi = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && textZi(nrZi(x)) === x;

/** Citește fișierul PolyX cu graficul. Aruncă un mesaj pe înțelesul inginerului. */
export function citesteGrafic(text: string): Grafic {
  let d: any;
  try { d = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('Acesta nu e un grafic PolyX. Alege fișierul PolyX pe care l-ai primit.'); }
  if (d?.format !== 'polyx' || !Array.isArray(d.lucrari) || !d.lucrari.length) throw new Error('Acesta nu e un grafic PolyX. Alege fișierul PolyX pe care l-ai primit.');
  const vazute = new Set<string>();
  const lucrari = d.lucrari.map((x: any, i: number): Lucrare => {
    const id = String(x?.id ?? ''), nume = String(x?.nume ?? '').trim();
    if (!id || !nume || vazute.has(id) || !eZi(x.inceput) || !eZi(x.sfarsit) || x.sfarsit < x.inceput)
      throw new Error(`Lucrarea ${i + 1} din fișier nu e completă.`);
    vazute.add(id);
    // Două zecimale, ca la notare, altfel lucrarea n-ar ajunge niciodată la 100%.
    const q = typeof x.cantitate === 'number' ? Math.round(x.cantitate * 100) / 100 : 0, areCantitate = typeof x.um === 'string' && x.um && q > 0;
    return {
      id, nume, loc: String(x.loc ?? '').trim() || 'Lucrare', inceput: x.inceput, sfarsit: x.sfarsit,
      um: areCantitate ? x.um : null, cantitate: areCantitate ? q : null,
    };
  });
  return { nume: String(d.nume ?? '').trim() || 'Lucrarea mea', lucrari };
}

/** Ce facem cu graficul din aplicație: „pune” de la zero, „schimba” cu notările păstrate sau null dacă e același. */
export function ceFacem(vechi: Lucrare[], nou: Lucrare[]): 'pune' | 'schimba' | null {
  const semn = (L: Lucrare[]) => JSON.stringify(L.map((l) => [l.id, l.loc, l.nume, l.inceput, l.sfarsit, l.um, l.cantitate]));
  if (semn(vechi) === semn(nou)) return null;
  const id = new Set(nou.map((l) => l.id));
  return vechi.some((l) => id.has(l.id)) ? 'schimba' : 'pune';
}

// Exemplu inventat. Săptămâni față de cea de acum: început (luni), sfârșit (vineri), unitate, cantitate, cât e gata.
const EXEMPLU: [string, string, number, number, string | null, number | null, number][] = [
  ['Corp 1', 'Structură și acoperiș', -22, -12, null, null, 10],
  ['Corp 1', 'Pereți de compartimentare', -3, 2, 'm²', 980, 470],
  ['Corp 1', 'Finisaje interioare', 1, 14, 'm²', 4200, 0],
  ['Corp 2', 'Structură și acoperiș', -18, -6, null, null, 10],
  ['Corp 2', 'Pereți de compartimentare', -1, 5, 'm²', 1150, 60],
  ['Corp 2', 'Finisaje interioare', 4, 18, 'm²', 2600, 0],
  ['Fațade', 'Termoizolație', -4, 7, 'm²', 2400, 640],
  ['Fațade', 'Ferestre', 2, 10, 'buc', 86, 0],
  ['Instalații', 'Coloane de apă', -10, -4, null, null, 10],
  ['Instalații', 'Țevi de încălzire', -5, 5, null, null, 4],
  ['Instalații', 'Cabluri electrice', -5, 7, null, null, 4],
  ['Exterior', 'Drumuri de acces', -20, -16, null, null, 10],
  ['Exterior', 'Săpături platforme', -14, -9, null, null, 10],
  ['Exterior', 'Pavaj platforme', 8, 14, 'm²', 3100, 0],
];

/** Datele se așază în jurul zilei de azi, ca exemplul să arate la fel oricând îl deschizi. */
export function graficExemplu(azi: string): Grafic & { stari: Record<string, number> } {
  const luni = nrZi(azi) - ziSaptamana(nrZi(azi)), stari: Record<string, number> = {};
  const lucrari = EXEMPLU.map(([loc, nume, a, b, um, cantitate, gata], i): Lucrare => {
    const id = `e${i + 1}`;
    if (a <= 0) stari[id] = gata;
    return { id, loc, nume, inceput: textZi(luni + a * 7), sfarsit: textZi(luni + b * 7 + 4), um, cantitate };
  });
  return { nume: 'Hala nouă (exemplu)', lucrari, stari };
}

import { type Articol, type Lucrare, nrZi, textZi, ziSaptamana } from './calcule.ts';
import type { SantierNou } from './tipuri.ts';

// Exemplu inventat. Săptămâni față de cea de acum: început (luni), sfârșit (vineri), unitate, cantitate, cât e gata, preț pe unitate.
const EXEMPLU: [string, string, number, number, string | null, number | null, number, number?][] = [
  ['Corp 1', 'Structură și acoperiș', -22, -12, null, null, 10],
  ['Corp 1', 'Pereți de compartimentare', -3, 2, 'm²', 980, 470, 148],
  ['Corp 1', 'Finisaje interioare', 1, 14, 'm²', 4200, 0, 96],
  ['Corp 2', 'Structură și acoperiș', -18, -6, null, null, 10],
  ['Corp 2', 'Pereți de compartimentare', -1, 5, 'm²', 1150, 60, 148],
  ['Corp 2', 'Finisaje interioare', 4, 18, 'm²', 2600, 0, 96],
  ['Fațade', 'Termoizolație', -4, 7, 'm²', 2400, 640, 185],
  ['Fațade', 'Ferestre', 2, 10, 'buc', 86, 0, 2100],
  ['Instalații', 'Coloane de apă', -10, -4, null, null, 10],
  ['Instalații', 'Țevi de încălzire', -5, 5, null, null, 4],
  ['Instalații', 'Cabluri electrice', -5, 7, null, null, 4],
  ['Exterior', 'Drumuri de acces', -20, -16, null, null, 10],
  ['Exterior', 'Săpături platforme', -14, -9, null, null, 10],
  ['Exterior', 'Pavaj platforme', 8, 14, 'm²', 3100, 0, 130],
];

/** Datele se așază în jurul zilei de azi, ca exemplul să arate la fel oricând îl deschizi. */
export function graficExemplu(azi: string): SantierNou {
  const luni = nrZi(azi) - ziSaptamana(nrZi(azi)), stari: Record<string, number> = {}, articole: Articol[] = [];
  const lucrari = EXEMPLU.map(([loc, nume, a, b, um, cantitate, gata, pret], i): Lucrare => {
    const id = `e${i + 1}`, articol = `b:${id}`;
    if (gata) stari[pret ? articol : id] = gata;
    if (pret) articole.push({ id: articol, lucrare: id, lista: loc, nume, um, cantitate, valoare: cantitate! * pret, executat: gata * pret });
    return { id, loc, nume, inceput: textZi(luni + a * 7), sfarsit: textZi(luni + b * 7 + 4), um: null, cantitate: null };
  });
  return { nume: 'Hala nouă (exemplu)', lucrari, articole, acte: { randuri: [], liste: [] }, stari };
}

/** Citește șantierul pus în aplicație la pregătirea ei. */
export function citesteSantier(text: string): SantierNou {
  const d = JSON.parse(text);
  if (d?.format !== 'polyx-santier' || !d.lucrari?.length) throw new Error('Nu e un șantier PolyX.');
  return { nume: d.nume, lucrari: d.lucrari, articole: d.articole ?? [], acte: d.acte ?? { randuri: [], liste: [] }, stari: d.stari ?? {} };
}

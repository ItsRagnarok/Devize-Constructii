import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import * as baza from './baza';
import { nrZi, ziLocala } from './calcule';
import { ceFacem } from './grafic';
import { incorporat } from './incorporat';

let acum = baza.citeste();
if (incorporat) {
  const ce = ceFacem(acum.lucrari, incorporat.lucrari);
  if (ce === 'pune') baza.puneGrafic(incorporat.nume, incorporat.lucrari, {});
  if (ce === 'schimba') baza.schimbaGrafic(incorporat.nume, incorporat.lucrari);
  if (ce) acum = baza.citeste();
}
/** Graficul e deja în aplicație, deci nu se alege și nu se schimbă din telefon. */
export const areGraficInauntru = !!incorporat;
const ascultatori = new Set<() => void>();
const abonare = (f: () => void) => { ascultatori.add(f); return () => { ascultatori.delete(f); }; };

/** Scrie în telefon, recitește și anunță ecranele. */
const apoi = <A extends unknown[]>(f: (...a: A) => void) => (...a: A) => {
  f(...a);
  acum = baza.citeste();
  ascultatori.forEach((g) => g());
};

export const useDate = () => useSyncExternalStore(abonare, () => acum, () => acum);
export const puneGrafic = apoi(baza.puneGrafic);
export const goleste = apoi(baza.goleste);
export const puneZiPornire = apoi(baza.puneZiPornire);
export const puneStare = apoi(baza.puneStare);
export const adauga = apoi(baza.adauga);
export const modifica = apoi(baza.modifica);
export const sterge = apoi(baza.sterge);

/** Ziua de azi, ca text și ca număr. Se schimbă singură după miezul nopții sau la revenirea în aplicație. */
export function useAzi() {
  const [zi, setZi] = useState(() => ziLocala(new Date()));
  useEffect(() => {
    const vezi = () => setZi(ziLocala(new Date()));
    const s = AppState.addEventListener('change', vezi), t = setInterval(vezi, 60_000);
    return () => { s.remove(); clearInterval(t); };
  }, []);
  return { zi, n: nrZi(zi) };
}

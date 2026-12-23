import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import * as baza from './baza';
import { nrZi, ziLocala } from './calcule';
import { contopeste, laLegare } from './contopeste';
import { incorporat } from './incorporat';

// Aplicația poate veni cu primul șantier al inginerului deja înăuntru. Se pune o singură dată;
// dacă o versiune nouă aduce documente mai noi, notările rămân.
if (incorporat) {
  const semn = JSON.stringify(incorporat), id = Number(baza.cheie('incorporat'));
  if (!id) baza.puneCheie('incorporat', String(baza.puneSantier(incorporat)));
  else if (baza.cheie('incorporat-semn') !== semn && baza.citeste().santiere.some((x) => x.id === id)) baza.schimbaSantier(id, contopeste(baza.citeste(id), { ...incorporat, areLista: incorporat.articole.length > 0 }, nrZi(ziLocala(new Date()))).nou);
  baza.puneCheie('incorporat-semn', semn);
}

let acum = baza.citeste();
const ascultatori = new Set<() => void>();
const abonare = (f: () => void) => { ascultatori.add(f); return () => { ascultatori.delete(f); }; };

/** Scrie în telefon, recitește și anunță ecranele. */
const apoi = <A extends unknown[]>(f: (...a: A) => unknown) => (...a: A) => {
  f(...a);
  acum = baza.citeste();
  ascultatori.forEach((g) => g());
};

export const useDate = () => useSyncExternalStore(abonare, () => acum, () => acum);
export const puneSantier = apoi(baza.puneSantier);
export const schimbaSantier = apoi(baza.schimbaSantier);
export const stergeSantier = apoi(baza.stergeSantier);
export const alegeSantier = apoi(baza.alege);
export const puneZiPornire = apoi(baza.puneZiPornire);
export const puneStari = apoi(baza.puneStari);
export const leaga = apoi((articol: string, lucrare: string | null) => {
  baza.puneStari(laLegare(acum, articol, lucrare, nrZi(ziLocala(new Date()))));
  baza.leaga(articol, lucrare);
});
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

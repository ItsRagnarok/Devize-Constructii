import { File, Paths } from 'expo-file-system';
import { citesteGrafic, type Grafic } from './grafic';

/** Graficul pus în aplicație la pregătirea ei pentru un inginer anume. Fără el, graficul se alege din telefon. */
export const incorporat: Grafic | null = (() => {
  try {
    const f = new File(Paths.bundle, 'grafic.polyx.json');
    return f.exists ? citesteGrafic(f.textSync()) : null;
  } catch { return null; }
})();

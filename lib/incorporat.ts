import { File, Paths } from 'expo-file-system';
import { citesteSantier } from './grafic';
import type { SantierNou } from './tipuri';

/** Șantierul pus în aplicație la pregătirea ei pentru un inginer anume. Fără el, aplicația pornește goală. */
export const incorporat: SantierNou | null = (() => {
  try {
    const f = new File(Paths.bundle, 'santier.polyx.json');
    return f.exists ? citesteSantier(f.textSync()) : null;
  } catch { return null; }
})();

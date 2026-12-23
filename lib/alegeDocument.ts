import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { citesteBani } from './citire/bani';
import { citesteProject } from './citire/project';
import type { DocBani, DocGrafic } from './citire/tipuri';

export type Document = { fisier: string } & ({ fel: 'grafic'; doc: DocGrafic } | { fel: 'bani'; doc: DocBani });

/** Deschide selectorul de fișiere al telefonului și citește documentul. Întoarce null dacă s-a renunțat. */
export async function alegeDocument(fel: Document['fel'], citesc: () => void): Promise<Document | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (r.canceled) return null;
  citesc();
  // Lasă ecranul să arate că se citește, înainte de calculul care îl ține ocupat.
  await new Promise((g) => setTimeout(g, 60));
  const a = r.assets[0], octeti = a.file ? new Uint8Array(await a.file.arrayBuffer()) : await deschide(a.uri);
  const grafic = (): Document => ({ fisier: a.name, fel: 'grafic', doc: citesteProject(octeti) });
  const bani = (): Document => ({ fisier: a.name, fel: 'bani', doc: citesteBani(octeti) });
  const [intai, apoi] = fel === 'grafic' ? [grafic, bani] : [bani, grafic];
  // Dacă a ales celălalt document, îl recunoaștem și îl punem la locul lui.
  try { return intai(); } catch (e) { try { return apoi(); } catch { throw e; } }
}

/** Un document Numbers poate fi un fișier sau un dosar cu datele în Index.zip. */
async function deschide(uri: string): Promise<Uint8Array> {
  try {
    const f = new File(uri);
    if (f.exists) return await f.bytes();
    return await new File(uri, 'Index.zip').bytes();
  } catch { throw new Error('Nu pot deschide fișierul. Dacă e în iCloud, descarcă-l întâi în telefon și încearcă din nou.'); }
}

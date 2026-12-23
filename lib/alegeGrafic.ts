import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { citesteGrafic, type Grafic } from './grafic';

/** Deschide selectorul de fișiere al telefonului. Întoarce null dacă s-a renunțat. */
export async function alegeGrafic(): Promise<Grafic | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (r.canceled) return null;
  const a = r.assets[0];
  return citesteGrafic(a.file ? await a.file.text() : await new File(a.uri).text());
}

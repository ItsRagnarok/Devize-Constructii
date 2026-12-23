// Datele stau în telefon, în SQLite. Pe web, același contract e în baza.web.ts.
import { openDatabaseSync } from 'expo-sqlite';
import type { Articol, Lucrare, Notare } from './calcule';
import type { Acte, Date_, SantierNou } from './tipuri';

const db = openDatabaseSync('santiere.db');
db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS santier (id INTEGER PRIMARY KEY AUTOINCREMENT, nume TEXT NOT NULL, pornire TEXT NOT NULL DEFAULT '', acte TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS lucrare (santier INTEGER NOT NULL, id TEXT NOT NULL, ordine INTEGER NOT NULL, loc TEXT NOT NULL, nume TEXT NOT NULL,
    inceput TEXT NOT NULL, sfarsit TEXT NOT NULL, um TEXT, cantitate REAL, PRIMARY KEY (santier, id));
  CREATE TABLE IF NOT EXISTS articol (santier INTEGER NOT NULL, id TEXT NOT NULL, ordine INTEGER NOT NULL, lucrare TEXT, lista TEXT NOT NULL, nume TEXT NOT NULL,
    um TEXT, cantitate REAL, valoare REAL NOT NULL, executat REAL NOT NULL, manual INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (santier, id));
  CREATE TABLE IF NOT EXISTS pornire (santier INTEGER NOT NULL, id TEXT NOT NULL, valoare REAL NOT NULL, PRIMARY KEY (santier, id));
  CREATE TABLE IF NOT EXISTS notare (id INTEGER PRIMARY KEY AUTOINCREMENT, santier INTEGER NOT NULL, lucrare TEXT NOT NULL, zi TEXT NOT NULL, valoare REAL NOT NULL, creat TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS notare_santier ON notare (santier);
  CREATE TABLE IF NOT EXISTS stare (cheie TEXT PRIMARY KEY NOT NULL, valoare TEXT NOT NULL);
`);

export const cheie = (k: string) => db.getFirstSync<{ valoare: string }>('SELECT valoare FROM stare WHERE cheie = ?', k)?.valoare ?? '';
export const puneCheie = (k: string, v: string) => { db.runSync('INSERT OR REPLACE INTO stare (cheie, valoare) VALUES (?, ?)', k, v); };

type RandSantier = { id: number; nume: string; pornire: string; acte: string };
const alesul = () => db.getFirstSync<RandSantier>('SELECT id, nume, pornire, acte FROM santier ORDER BY id = ? DESC, id DESC', Number(cheie('ales')) || 0);
const ales = () => alesul()?.id ?? 0;

const FARA_ACTE: Acte = { randuri: [], liste: [] };
/** Șantierul deschis sau unul anume. */
export function citeste(care?: number): Date_ {
  const s = care ? db.getFirstSync<RandSantier>('SELECT id, nume, pornire, acte FROM santier WHERE id = ?', care) : alesul(), id = s?.id ?? 0, stari: Record<string, number> = {};
  for (const x of db.getAllSync<{ id: string; valoare: number }>('SELECT id, valoare FROM pornire WHERE santier = ?', id)) stari[x.id] = x.valoare;
  return {
    id, nume: s?.nume ?? '', santiere: db.getAllSync('SELECT id, nume FROM santier ORDER BY id DESC'), pornire: { zi: s?.pornire ?? '', stari }, acte: s?.acte ? JSON.parse(s.acte) : FARA_ACTE,
    lucrari: db.getAllSync<Lucrare>('SELECT id, loc, nume, inceput, sfarsit, um, cantitate FROM lucrare WHERE santier = ? ORDER BY ordine', id),
    articole: db.getAllSync<Omit<Articol, 'manual'> & { manual: number }>('SELECT id, lucrare, lista, nume, um, cantitate, valoare, executat, manual FROM articol WHERE santier = ? ORDER BY ordine', id).map((a) => ({ ...a, manual: !!a.manual })),
    notari: db.getAllSync<Notare>('SELECT id, lucrare, zi, valoare FROM notare WHERE santier = ? ORDER BY id', id),
  };
}

/** Aceeași comandă pentru multe rânduri. */
const multe = (sql: string, randuri: (string | number | null)[][]) => {
  const c = db.prepareSync(sql);
  try { randuri.forEach((r) => c.executeSync(r)); } finally { c.finalizeSync(); }
};
const scrieLucrari = (id: number, L: Lucrare[]) => {
  db.runSync('DELETE FROM lucrare WHERE santier = ?', id);
  multe('INSERT INTO lucrare (santier, id, ordine, loc, nume, inceput, sfarsit, um, cantitate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', L.map((l, i) => [id, l.id, i, l.loc, l.nume, l.inceput, l.sfarsit, l.um, l.cantitate]));
};
const scrieArticole = (id: number, A: Articol[]) => {
  db.runSync('DELETE FROM articol WHERE santier = ?', id);
  multe('INSERT INTO articol (santier, id, ordine, lucrare, lista, nume, um, cantitate, valoare, executat, manual) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', A.map((a, i) => [id, a.id, i, a.lucrare, a.lista, a.nume, a.um, a.cantitate, a.valoare, a.executat, a.manual ? 1 : 0]));
};
const scrieStari = (id: number, stari: Record<string, number>) => multe('INSERT OR REPLACE INTO pornire (santier, id, valoare) VALUES (?, ?, ?)', Object.entries(stari).map(([k, v]) => [id, k, v]));

export const alege = (id: number) => puneCheie('ales', String(id));
const scrieTot = (id: number, s: Omit<SantierNou, 'nume'>) => {
  scrieLucrari(id, s.lucrari); scrieArticole(id, s.articole);
  db.runSync('DELETE FROM pornire WHERE santier = ?', id); scrieStari(id, s.stari);
  db.runSync('UPDATE santier SET acte = ? WHERE id = ?', JSON.stringify(s.acte), id);
};
export function puneSantier(s: SantierNou): number {
  let id = 0;
  db.withTransactionSync(() => {
    puneCheie('inainte', String(ales()));
    id = db.runSync('INSERT INTO santier (nume) VALUES (?)', s.nume).lastInsertRowId;
    scrieTot(id, s); alege(id);
  });
  return id;
}
/** Documente noi pentru același șantier, deja contopite cu ce era (vezi contopeste.ts). Notările nu se ating. */
export const schimbaSantier = (id: number, s: Omit<SantierNou, 'nume'>) => db.withTransactionSync(() => scrieTot(id, s));
export const stergeSantier = (id: number) => db.withTransactionSync(() => {
  // Dacă renunți la cel abia adăugat, te întorci pe cel de dinainte.
  if (id === ales()) puneCheie('ales', cheie('inainte'));
  for (const t of ['lucrare', 'articol', 'pornire', 'notare']) db.runSync(`DELETE FROM ${t} WHERE santier = ?`, id);
  db.runSync('DELETE FROM santier WHERE id = ?', id);
});
export const puneZiPornire = (zi: string) => { db.runSync('UPDATE santier SET pornire = ? WHERE id = ?', zi, ales()); };
/** Ce era gata la început, pentru mai multe deodată. Fără valoare: neînceput. */
export const puneStari = (x: Record<string, number | null>) => db.withTransactionSync(() => {
  const id = ales(), E = Object.entries(x);
  multe('DELETE FROM pornire WHERE santier = ? AND id = ?', E.map(([k]) => [id, k]));
  scrieStari(id, Object.fromEntries(E.filter((e): e is [string, number] => !!e[1])));
});
/** Leagă un articol de altă lucrare din grafic. */
export const leaga = (articol: string, lucrare: string | null) => { db.runSync('UPDATE articol SET lucrare = ?, manual = 1 WHERE santier = ? AND id = ?', lucrare, ales(), articol); };
export const adauga = (n: Omit<Notare, 'id'>) => { db.runSync('INSERT INTO notare (santier, lucrare, zi, valoare, creat) VALUES (?, ?, ?, ?, ?)', ales(), n.lucrare, n.zi, n.valoare, new Date().toISOString()); };
export const modifica = (n: Notare) => { db.runSync('UPDATE notare SET zi = ?, valoare = ? WHERE id = ?', n.zi, n.valoare, n.id); };
export const sterge = (id: number) => { db.runSync('DELETE FROM notare WHERE id = ?', id); };

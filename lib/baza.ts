// Datele stau în telefon, în SQLite. Pe web, același contract e în baza.web.ts.
import { openDatabaseSync } from 'expo-sqlite';
import type { Lucrare, Notare } from './calcule';
import type { Date_ } from './tipuri';

const db = openDatabaseSync('polyx.db');
db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS lucrare (id TEXT PRIMARY KEY NOT NULL, ordine INTEGER NOT NULL, loc TEXT NOT NULL, nume TEXT NOT NULL,
    inceput TEXT NOT NULL, sfarsit TEXT NOT NULL, um TEXT, cantitate REAL, pornire REAL);
  CREATE TABLE IF NOT EXISTS notare (id INTEGER PRIMARY KEY AUTOINCREMENT, lucrare TEXT NOT NULL, zi TEXT NOT NULL, valoare REAL NOT NULL, creat TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS stare (cheie TEXT PRIMARY KEY NOT NULL, valoare TEXT NOT NULL);
`);

const cheie = (k: string) => db.getFirstSync<{ valoare: string }>('SELECT valoare FROM stare WHERE cheie = ?', k)?.valoare ?? '';
const pune = (k: string, v: string) => db.runSync('INSERT OR REPLACE INTO stare (cheie, valoare) VALUES (?, ?)', k, v);

export function citeste(): Date_ {
  const randuri = db.getAllSync<Lucrare & { pornire: number | null }>('SELECT id, loc, nume, inceput, sfarsit, um, cantitate, pornire FROM lucrare ORDER BY ordine');
  const stari: Record<string, number> = {};
  const lucrari = randuri.map(({ pornire, ...l }) => { if (pornire !== null) stari[l.id] = pornire; return l; });
  return {
    nume: cheie('nume'), lucrari, pornire: { zi: cheie('pornire'), stari },
    notari: db.getAllSync<Notare>('SELECT id, lucrare, zi, valoare FROM notare WHERE lucrare IN (SELECT id FROM lucrare) ORDER BY id'),
  };
}

const scrieLucrari = (nume: string, lucrari: Lucrare[], stari: Record<string, number>) => {
  pune('nume', nume);
  lucrari.forEach((l, i) =>
    db.runSync('INSERT INTO lucrare (id, ordine, loc, nume, inceput, sfarsit, um, cantitate, pornire) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      l.id, i, l.loc, l.nume, l.inceput, l.sfarsit, l.um, l.cantitate, stari[l.id] ?? null));
};
export const puneGrafic = (nume: string, lucrari: Lucrare[], stari: Record<string, number>) =>
  db.withTransactionSync(() => { golesteTot(); scrieLucrari(nume, lucrari, stari); });
/** Grafic nou pentru aceeași lucrare: termenele se schimbă, notările și ce era gata rămân. */
export const schimbaGrafic = (nume: string, lucrari: Lucrare[]) => {
  const { stari } = citeste().pornire;
  db.withTransactionSync(() => { db.execSync('DELETE FROM lucrare;'); scrieLucrari(nume, lucrari, stari); });
};
const golesteTot = () => db.execSync('DELETE FROM lucrare; DELETE FROM notare; DELETE FROM stare;');
export const goleste = () => db.withTransactionSync(golesteTot);
export const puneZiPornire = (zi: string) => { pune('pornire', zi); };
export const puneStare = (id: string, v: number | null) => { db.runSync('UPDATE lucrare SET pornire = ? WHERE id = ?', v, id); };
export const adauga = (n: Omit<Notare, 'id'>) => { db.runSync('INSERT INTO notare (lucrare, zi, valoare, creat) VALUES (?, ?, ?, ?)', n.lucrare, n.zi, n.valoare, new Date().toISOString()); };
export const modifica = (n: Notare) => { db.runSync('UPDATE notare SET zi = ?, valoare = ? WHERE id = ?', n.zi, n.valoare, n.id); };
export const sterge = (id: number) => { db.runSync('DELETE FROM notare WHERE id = ?', id); };

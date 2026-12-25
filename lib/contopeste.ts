// Documente mai noi peste un șantier la care s-a notat deja. Nimic din ce a scris inginerul nu se pierde și nimic nu se numără de două ori.
import { type Articol, articolePe, cuCantitate, facut, gaseste, parte, type Santier, total } from './calcule.ts';
import type { SantierNou } from './tipuri.ts';

type Nou = Omit<SantierNou, 'nume'>;
const loc = (l: { loc: string; nume: string }) => `${l.loc}\n${l.nume}`.toLowerCase();

/** Ce era făcut pe lucrare, cu niveluri, trece pe articolele care apar acum sub ea. */
export function peArticole(stari: Record<string, number>, A: Articol[], p: number) {
  if (p > 0) for (const a of A) stari[a.id] = Math.max(stari[a.id] ?? 0, p * total(a));
}

/** „E cam 4 din 10 gata” pentru o lucrare cu mai multe articole: fiecare primește atât, dar niciodată sub cât scrie executat în listă. */
export const laNivel = (A: Articol[], nivel: number): Record<string, number | null> => Object.fromEntries(A.map((a) =>
  [a.id, Math.max((nivel / 10) * total(a), a.valoare > 0 ? (a.executat / a.valoare) * total(a) : 0) || null]));

/** Ce e scris pe articole vine doar din listă sau dintr-un nivel pus pe toată lucrarea, deci un nivel nou nu șterge nicio cantitate scrisă de mână. */
export function eNivel(A: Articol[], stari: Record<string, number>): boolean {
  const aproape = (N: Record<string, number | null>) => A.every((a) => Math.abs((N[a.id] ?? 0) - (stari[a.id] ?? 0)) < 0.01);
  for (let k = 0; k <= 10; k++) if (aproape(laNivel(A, k))) return true;
  return false;
}

/**
 * `nou` vine din documentele alese: cu `areLista`, articolele sunt din lista nouă, altfel sunt cele vechi, legate de graficul nou.
 * `pierdute` e câte notări rămân fără lucrare, ca să fie întrebat înainte.
 */
export function contopeste(vechi: Santier & { articole: Articol[] }, nou: Nou & { areLista: boolean }, n: number): { nou: Nou; pierdute: number } {
  // Un grafic refăcut poate da alte numere acelorași lucrări: le recunoaștem după loc și nume, dacă sunt unice.
  const areId = new Set(nou.lucrari.map((l) => l.id)), avea = new Set(vechi.lucrari.map((l) => l.id)), dupaNume = new Map<string, string | null>();
  for (const l of vechi.lucrari) dupaNume.set(loc(l), dupaNume.has(loc(l)) ? null : l.id);
  const deDouaOri = new Set(nou.lucrari.map(loc).filter((x, i, L) => L.indexOf(x) !== i)), idVechi = new Map<string, string>();
  for (const l of nou.lucrari) {
    const v = dupaNume.get(loc(l));
    if (v && !avea.has(l.id) && !areId.has(v) && !deDouaOri.has(loc(l))) idVechi.set(l.id, v);
  }
  const id = (x: string) => idVechi.get(x) ?? x;
  const lucrari = nou.lucrari.map((l) => ({ ...l, id: id(l.id) })), exista = new Set(lucrari.map((l) => l.id));
  const acte = { ...nou.acte, randuri: nou.acte.randuri.map((r) => ({ ...r, id: id(r.id) })) };

  const erau = new Map(vechi.articole.map((a) => [a.id, a]));
  const articole = nou.articole.map((a): Articol => {
    const v = erau.get(a.id), pastrat = v && (v.manual || v.lucrare !== null) && (v.lucrare === null || exista.has(v.lucrare));
    return pastrat ? { ...a, lucrare: v.lucrare, manual: v.manual } : { ...a, lucrare: a.lucrare === null ? null : id(a.lucrare), manual: false };
  });

  const stari = { ...vechi.pornire.stari };
  for (const [k, x] of Object.entries(nou.stari)) if (!k.startsWith('b:') && !avea.has(id(k))) stari[id(k)] = x;
  if (nou.areLista) for (const a of articole) {
    const v = erau.get(a.id), notari = vechi.notari.filter((x) => x.lucrare === a.id), scris = nou.stari[a.id] ?? 0;
    // Altă măsură pentru același articol: rămâne partea făcută, nu numărul. „buc” și gol e aceeași listă, citită înainte cu o unitate pusă de noi.
    const altaMasura = v && (cuCantitate(v) !== cuCantitate(a) || (v.um !== a.um && ((v.um && a.um) || v.um === 'ans' || a.um === 'ans')));
    if (v && altaMasura && stari[a.id]) stari[a.id] *= total(a) / total(v);
    // Același executat ca data trecută: rămâne ce știe telefonul, poate l-a corectat el.
    if (v && v.valoare > 0 && v.executat === a.executat) continue;
    if (!cuCantitate(a) && notari.length) continue;
    // Documentul cuprinde și ce s-a notat între timp în telefon, deci la început intră doar diferența.
    const minim = scris - notari.reduce((t, x) => t + x.valoare, 0);
    if (minim > (stari[a.id] ?? 0)) stari[a.id] = minim;
  }

  const dupa = { lucrari, articole, pornire: { zi: vechi.pornire.zi, stari }, notari: vechi.notari };
  for (const l of vechi.lucrari) if (!articolePe(vechi, l.id).length) peArticole(stari, articolePe(dupa, l.id), parte(l, n, vechi));
  return { nou: { lucrari, articole, acte, stari }, pierdute: vechi.notari.filter((x) => gaseste(vechi, x.lucrare) && !gaseste(dupa, x.lucrare)).length };
}

/** La legarea primului articol de o lucrare notată cu niveluri, articolul preia cât era făcut. */
export function laLegare(s: Santier, articol: string, lucrare: string | null, n: number): Record<string, number> {
  const a = s.articole?.find((x) => x.id === articol), l = s.lucrari.find((x) => x.id === lucrare), stari: Record<string, number> = {};
  if (!a || !l || articolePe(s, l.id).length) return stari;
  const lipsa = parte(l, n, s) * total(a) - facut(a, n, s);
  if (lipsa > 0) stari[a.id] = (s.pornire.stari[a.id] ?? 0) + lipsa;
  return stari;
}

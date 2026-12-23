// Varianta de probă din browser. Același contract ca baza.ts, datele rămân în browserul celui care o deschide.
import type { Lucrare, Notare } from './calcule';
import type { Date_ } from './tipuri';

const CHEIE = 'polyx';
const gol = (): Date_ => ({ nume: '', lucrari: [], pornire: { zi: '', stari: {} }, notari: [] });
let d: Date_ = gol();
try { d = { ...gol(), ...JSON.parse(localStorage.getItem(CHEIE) ?? '{}') }; } catch { /* date stricate: pornim de la zero */ }
const scrie = (x: Date_) => { d = x; try { localStorage.setItem(CHEIE, JSON.stringify(x)); } catch { /* navigare privată */ } };

export const citeste = (): Date_ => d;
export const puneGrafic = (nume: string, lucrari: Lucrare[], stari: Record<string, number>) => scrie({ ...gol(), nume, lucrari, pornire: { zi: '', stari } });
export const schimbaGrafic = (nume: string, lucrari: Lucrare[]) => scrie({ ...d, nume, lucrari });
export const goleste = () => scrie(gol());
export const puneZiPornire = (zi: string) => scrie({ ...d, pornire: { ...d.pornire, zi } });
export const puneStare = (id: string, v: number | null) => {
  const stari = { ...d.pornire.stari };
  if (v === null) delete stari[id]; else stari[id] = v;
  scrie({ ...d, pornire: { ...d.pornire, stari } });
};
export const adauga = (n: Omit<Notare, 'id'>) => scrie({ ...d, notari: [...d.notari, { ...n, id: Math.max(0, ...d.notari.map((x) => x.id)) + 1 }] });
export const modifica = (n: Notare) => scrie({ ...d, notari: d.notari.map((x) => (x.id === n.id ? n : x)) });
export const sterge = (id: number) => scrie({ ...d, notari: d.notari.filter((x) => x.id !== id) });

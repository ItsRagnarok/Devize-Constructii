// Varianta de probă din browser. Același contract ca baza.ts, datele rămân în browserul celui care o deschide.
import type { Notare } from './calcule';
import type { Date_, SantierNou } from './tipuri';

type Unul = Omit<Date_, 'santiere'>;
type Tot = { ales: number; urmator: number; santiere: Unul[]; chei: Record<string, string> };
const CHEIE = 'polyx-santiere';
const GOL: Unul = { id: 0, nume: '', lucrari: [], articole: [], acte: { randuri: [], liste: [] }, pornire: { zi: '', stari: {} }, notari: [] };
let t: Tot = { ales: 0, urmator: 1, santiere: [], chei: {} };
try { t = { ...t, ...JSON.parse(localStorage.getItem(CHEIE) ?? '{}') }; } catch { /* date stricate: pornim de la zero */ }
const scrie = (x: Partial<Tot>) => { t = { ...t, ...x }; try { localStorage.setItem(CHEIE, JSON.stringify(t)); } catch { /* navigare privată */ } };
const alesul = () => t.santiere.find((x) => x.id === t.ales) ?? t.santiere[t.santiere.length - 1] ?? GOL;
const pe = (id: number, f: (d: Unul) => Partial<Unul>) => scrie({ santiere: t.santiere.map((x) => (x.id === id ? { ...x, ...f(x) } : x)) });
const schimba = (f: (d: Unul) => Partial<Unul>) => pe(alesul().id, f);

export const cheie = (k: string) => t.chei[k] ?? '';
export const puneCheie = (k: string, v: string) => scrie({ chei: { ...t.chei, [k]: v } });
export const citeste = (care?: number): Date_ => ({ ...(care ? t.santiere.find((x) => x.id === care) ?? GOL : alesul()), santiere: t.santiere.map(({ id, nume }) => ({ id, nume })).reverse() });
export const alege = (id: number) => scrie({ ales: id });
export function puneSantier({ stari, ...s }: SantierNou): number {
  const id = t.urmator;
  puneCheie('inainte', String(alesul().id));
  scrie({ ales: id, urmator: id + 1, santiere: [...t.santiere, { ...GOL, ...s, id, pornire: { zi: '', stari } }] });
  return id;
}
export const schimbaSantier = (id: number, { stari, ...s }: Omit<SantierNou, 'nume'>) => pe(id, (d) => ({ ...s, pornire: { ...d.pornire, stari } }));
export const stergeSantier = (id: number) => scrie({ ales: id === alesul().id ? Number(cheie('inainte')) : t.ales, santiere: t.santiere.filter((x) => x.id !== id) });
export const puneZiPornire = (zi: string) => schimba((d) => ({ pornire: { ...d.pornire, zi } }));
export const puneStari = (x: Record<string, number | null>) => schimba((d) => ({
  pornire: { ...d.pornire, stari: Object.fromEntries(Object.entries({ ...d.pornire.stari, ...x }).filter((e): e is [string, number] => !!e[1])) },
}));
export const leaga = (articol: string, lucrare: string | null) => schimba((d) => ({ articole: d.articole.map((a) => (a.id === articol ? { ...a, lucrare, manual: true } : a)) }));
export const adauga = (n: Omit<Notare, 'id'>) => schimba((d) => ({ notari: [...d.notari, { ...n, id: Math.max(0, ...d.notari.map((x) => x.id)) + 1 }] }));
export const modifica = (n: Notare) => schimba((d) => ({ notari: d.notari.map((x) => (x.id === n.id ? n : x)) }));
export const sterge = (id: number) => schimba((d) => ({ notari: d.notari.filter((x) => x.id !== id) }));

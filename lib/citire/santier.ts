// Din cele două documente ale inginerului iese un șantier: lucrările cu termene, articolele cu bani și ce era deja gata.
import type { Articol, Lucrare } from '../calcule.ts';
import type { SantierNou } from '../tipuri.ts';
import { gataDinGrafic, leagaBani, lucrariDinGrafic } from './leaga.ts';
import type { DocBani, DocGrafic } from './tipuri.ts';

/** Articolele nu se pot confunda cu lucrările din grafic, chiar dacă au același număr. */
const cod = (id: string) => `b:${id}`;

/** Rândurile goale din Project sunt doar spațiu între lucrări. */
const faraGoale = (g: DocGrafic): DocGrafic => ({ ...g, randuri: g.randuri.filter((r) => r.grup || (r.nume.trim() && r.nume !== 'Fără nume')) });
export const cateLucrari = (g: DocGrafic) => lucrariDinGrafic(faraGoale(g)).length;

/** Numele șantierului: titlul mare din grafic, dacă titlul fișierului spune doar că e un grafic. */
export function numeSantier(g: DocGrafic): string {
  const sus = g.randuri.filter((r) => r.nivel === 1 && r.grup);
  return (!g.titlu || /grafic|masterplan|program|project|proiect\d/i.test(g.titlu)) && sus.length === 1 ? sus[0].nume : g.titlu;
}

export function facSantier(nume: string, document: DocGrafic, bani: DocBani | null): SantierNou {
  const grafic = faraGoale(document);
  const lucrari = lucrariDinGrafic(grafic), stari = gataDinGrafic(grafic), exista = new Set(lucrari.map((l) => l.id));
  return { nume, lucrari, stari: { ...Object.fromEntries(Object.entries(stari).filter(([k]) => exista.has(k))), ...stariBani(bani) }, articole: articoleDin(bani, bani ? leagaBani(grafic.randuri, bani.articole, bani.liste) : {}, exista) };
}

/** Lucrările deja din telefon, văzute ca rânduri de grafic, ca banii să se poată adăuga și mai târziu. */
export const caGrafic = (nume: string, L: Lucrare[]): DocGrafic => ({
  titlu: nume,
  randuri: L.flatMap((l, i) => [
    ...(i && L[i - 1].loc === l.loc ? [] : [{ id: `loc:${i}`, nume: l.loc, nivel: 1, inceput: l.inceput, sfarsit: l.sfarsit, grup: true, gata: 0 }]),
    { id: l.id, nume: l.nume, nivel: 2, inceput: l.inceput, sfarsit: l.sfarsit, grup: false, gata: 0 },
  ]),
});
export function adaugBani(nume: string, lucrari: Lucrare[], bani: DocBani): Omit<SantierNou, 'nume'> {
  return { lucrari, stari: stariBani(bani), articole: articoleDin(bani, leagaBani(caGrafic(nume, lucrari).randuri, bani.articole, bani.liste), new Set(lucrari.map((l) => l.id))) };
}

const intreg = (a: DocBani['articole'][number]) => (a.cantitate > 0 ? a.cantitate : 10);
const stariBani = (b: DocBani | null) => Object.fromEntries((b?.articole ?? []).filter((a) => a.executat > 0 && a.valoare > 0).map((a) => [cod(a.id), (a.executat / a.valoare) * intreg(a)]));
const articoleDin = (b: DocBani | null, legat: Record<string, string>, exista: Set<string>): Articol[] => (b?.articole ?? []).map((a) => ({
  id: cod(a.id), lucrare: exista.has(legat[a.id]) ? legat[a.id] : null, lista: a.lista, nume: a.nume,
  um: a.cantitate > 0 ? a.um || 'buc' : null, cantitate: a.cantitate > 0 ? a.cantitate : null, valoare: a.valoare, executat: a.executat,
}));

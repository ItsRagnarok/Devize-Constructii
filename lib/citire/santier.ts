// Din cele două documente ale inginerului iese un șantier: lucrările cu termene, articolele cu bani și ce era deja gata.
import type { Articol } from '../calcule.ts';
import { peArticole } from '../contopeste.ts';
import type { Acte, SantierNou } from '../tipuri.ts';
import { gataDinGrafic, leagaBani, lucrariDinGrafic } from './leaga.ts';
import type { ArticolBani, DocBani, DocGrafic } from './tipuri.ts';

/** Articolele nu se pot confunda cu lucrările din grafic, chiar dacă au același număr. */
const cod = (id: string) => `b:${id}`;

export const cateLucrari = (g: DocGrafic) => lucrariDinGrafic(g).length;

/** Numele șantierului: titlul mare din grafic, dacă titlul fișierului spune doar că e un grafic. */
export function numeSantier(g: DocGrafic): string {
  const sus = g.randuri.filter((r) => r.nivel === 1 && r.grup);
  return (!g.titlu || /grafic|masterplan|program|project|proiect\d/i.test(g.titlu)) && sus.length === 1 ? sus[0].nume : g.titlu;
}

/** Ce lipsește din documentele alese acum se ia din cele de data trecută. */
export function facSantier(nume: string, grafic: DocGrafic | null, bani: DocBani | null, vechi?: { acte: Acte; articole: Articol[]; lucrari: SantierNou['lucrari'] }): SantierNou {
  const acte: Acte = { randuri: grafic?.randuri ?? vechi?.acte.randuri ?? [], liste: bani?.liste ?? vechi?.acte.liste ?? [] };
  const lucrari = grafic ? lucrariDinGrafic(grafic) : vechi?.lucrari ?? [], exista = new Set(lucrari.map((l) => l.id));
  const obiect = new Map(acte.liste.map((l) => [l.cod, l.obiect]));
  const deLegat: ArticolBani[] = bani?.articole ?? (vechi?.articole ?? []).map((a) => ({ id: a.id, lista: a.lista, obiect: obiect.get(a.lista) ?? '', nume: a.nume, um: a.um ?? '', cantitate: a.cantitate ?? 0, valoare: a.valoare, dinContract: true, executat: a.executat }));
  const legat = leagaBani(acte.randuri, deLegat, acte.liste), lucrare = (id: string) => (exista.has(legat[id]) ? legat[id] : null);
  const articole: Articol[] = bani ? bani.articole.map((a) => ({
    id: cod(a.id), lucrare: lucrare(a.id), lista: a.lista, nume: a.nume,
    um: a.cantitate > 0 ? a.um || 'buc' : null, cantitate: a.cantitate > 0 ? a.cantitate : null, valoare: a.valoare, executat: a.executat,
  })) : (vechi?.articole ?? []).map((a) => ({ ...a, lucrare: lucrare(a.id) }));

  const stari: Record<string, number> = {};
  for (const a of articole) if (bani && a.executat > 0 && a.valoare > 0) stari[a.id] = (a.executat / a.valoare) * (a.cantitate ?? 10);
  for (const [id, x] of Object.entries(grafic ? gataDinGrafic(grafic) : {})) if (exista.has(id)) {
    stari[id] = x;
    // Procentul din Project contează doar unde lista nu spune nimic despre ce s-a executat.
    const A = articole.filter((a) => a.lucrare === id);
    if (bani && !A.some((a) => a.executat > 0)) peArticole(stari, A, x / 10);
  }
  return { nume, lucrari, articole, acte, stari };
}

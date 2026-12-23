// Cele două documente sunt de la același șantier? Se compară clădirile și numele, nu felul lucrărilor: săpături și zugrăveli sunt peste tot.
import { CLADIRE, coduri, cuvinte, simplu, temaNume } from './leaga.ts';
import { numeSantier } from './santier.ts';
import type { DocBani, DocGrafic, RandGrafic } from './tipuri.ts';

export type Potrivire = {
  /** da: au clădiri sau nume în comun. nu: vorbesc despre clădiri diferite. nesigur: documentele nu spun destul. */
  raspuns: 'da' | 'nu' | 'nesigur';
  /** De ce, pe înțelesul inginerului. */
  motiv: string;
};

/** Cuvinte care apar în titlul oricărui șantier, deci nu dovedesc nimic. */
const OBISNUIT = /^(construi|constructi|extinder|amenaj|desfiint|demol|reabilit|moderniz|consolid|supraetaj|schimb|destinati|cladir|imobil|obiectiv|investi|proiect|grafic|executi|lucrar|masterplan|program|plan|general|centraliz|lista|cantitat|deviz|oferta|contract|etapa|faza|partial|total|santier|organiz|functiun|dotari|aferent|circulati|auto|pietonal|parcaj|parcar|zone|verzi|spatii|racord|bransam|utilitat|urban|platform|retele|exterioar|interioar|imprejmuir|accese|porti|alte|anexe|sistem|instalati|arhitect|structur|rezisten|finisaj|drum|capacit|producti|produs|finite|materi|romania|judet|strada|comuna|orasul?$|municip|numar|regim|inaltime|parter|etaj|subsol|demisol|corp|bloc|obiect|scara|tronson|noua?$|noi$|existent|propus|centru|comercial|industrial|public|social|privat|beneficiar|ofertant|antrepren|proiectant|srl$|pentru|prin|dupa|sau|cele|care|versiun|revizi|final|actualiz|document|fisier|model|sheet|copie|ianuarie|februarie|martie|aprilie|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie|family|center|park|business|residence)/;
const numeProprii = (t: string) => new Set(cuvinte(t).filter((c) => /^[a-z]{4,}$/.test(c) && !OBISNUIT.test(c) && !CLADIRE.test(c)));

type Cladiri = { corpuri: Map<string, string>; feluri: Map<string, string> };
const mare = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** „Corp 1”, „Hală”, „Depozit” dintr-un text, cu numele lor de arătat. */
function cladiri(texte: string[]): Cladiri {
  const c: Cladiri = { corpuri: new Map(), feluri: new Map() };
  for (const t of texte) {
    for (const x of coduri(t)) if (x.fel !== 'ob' && x.fel !== 'ap') c.corpuri.set(`${x.fel} ${x.nr}`, x.fel === 'corp' ? `Corp ${x.nr.toUpperCase()}` : mare(x.text.trim()));
    // „C14” e tot un corp, dar „C25/30” e beton.
    for (const m of t.matchAll(/\bC\s?(\d{1,2})\b(?![/.,]\d)/g)) if (!/beton|vopsi|zinc/i.test(t)) c.corpuri.set(`corp ${m[1]}`, `Corp ${m[1]}`);
    for (const x of cuvinte(t)) if (CLADIRE.test(x) && !/^cladir/.test(x)) { const k = temaNume(x); if (!c.feluri.has(k)) c.feluri.set(k, mare(x)); }
  }
  return c;
}

const insir = (v: string[]) => (v.length > 4 ? `${v.slice(0, 4).join(', ')} și altele` : v.length > 1 ? `${v.slice(0, -1).join(', ')} și ${v[v.length - 1]}` : v[0] ?? '');
const scurt = (t: string) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length > 70 ? `${x.slice(0, 67).trimEnd()}…` : x; };
const comune = <T>(a: Iterable<T>, b: { has(x: T): boolean }) => [...a].filter((x) => b.has(x));

/** Graficul față de lista cu banii. */
export function sePotrivesc(g: DocGrafic, b: Pick<DocBani, 'titlu' | 'liste'> & { articole: { lista: string }[] }): Potrivire {
  const sus = g.randuri.filter((r) => r.grup && r.nivel <= 2).map((r) => r.nume);
  const G = cladiri([g.titlu, ...g.randuri.map((r) => r.nume)]);
  // Listele aceleiași clădiri cântăresc împreună, după câte articole au.
  const cate = new Map<string, number>();
  for (const a of b.articole) cate.set(a.lista, (cate.get(a.lista) ?? 0) + 1);
  let da = 0, nu = 0;
  const gasite = new Set<string>(), straine = new Set<string>();
  for (const l of b.liste) {
    const c = cladiri([l.nume, l.cod.replace(/^[\d_.\s]+/, '')]), n = cate.get(l.cod) ?? 1;
    if (/demol|organizare de santier/.test(simplu(`${l.nume} ${l.cod}`))) continue;
    const corp = comune(c.corpuri.keys(), G.corpuri), fel = comune(c.feluri.keys(), G.feluri);
    if (corp.length || (fel.length && !(c.corpuri.size && G.corpuri.size))) {
      da += n; corp.forEach((x) => gasite.add(c.corpuri.get(x)!)); if (!corp.length) fel.forEach((x) => gasite.add(c.feluri.get(x)!));
    } else if ((c.corpuri.size && G.corpuri.size) || (c.feluri.size && (G.feluri.size || G.corpuri.size))) {
      nu += n; [...(c.corpuri.size ? c.corpuri : c.feluri).values()].forEach((x) => straine.add(x));
    }
  }
  const nume = comune(numeProprii(`${g.titlu} ${sus.join(' ')}`), numeProprii(b.titlu));
  const inGrafic = insir([...(G.corpuri.size ? G.corpuri : G.feluri).values()].sort((x, y) => x.localeCompare(y, 'ro', { numeric: true })));
  const titluG = numeSantier(g), nume2 = `${titluG ? `Graficul e pentru „${scurt(titluG)}”${inGrafic ? `, cu ${inGrafic}` : ''}.` : ''}${b.titlu ? ` Lista e pentru „${scurt(b.titlu)}”${straine.size ? `, cu ${insir([...straine])}` : ''}.` : ''}`.trim();
  if (da > nu) return { raspuns: 'da', motiv: `${insir([...gasite].sort((x, y) => x.localeCompare(y, 'ro', { numeric: true })))} ${gasite.size > 1 ? 'apar' : 'apare'} în amândouă.` };
  if (nume.length > 1) return { raspuns: 'da', motiv: `Au același nume: ${insir(nume.map(mare))}.` };
  if (nu > 0 && !da) return { raspuns: 'nu', motiv: nume2 };
  return { raspuns: 'nesigur', motiv: nume2 };
}

/** Un document mai nou față de cel vechi, de același fel: numele rândurilor trebuie să fie în mare aceleași. */
export function eAcelasi(vechi: string[], nou: string[]): Potrivire['raspuns'] {
  const curat = (v: string[]) => new Set(v.map((x) => cuvinte(x).join(' ')).filter(Boolean)), A = curat(vechi), B = curat(nou);
  if (!A.size || !B.size) return 'nesigur';
  const p = comune(A, B).length / Math.min(A.size, B.size);
  return p >= 0.5 ? 'da' : p < 0.2 ? 'nu' : 'nesigur';
}

type Vechi = { nume: string; acte: { randuri: RandGrafic[]; liste: DocBani['liste'] }; articole: { nume: string; lista: string }[]; lucrari: { nume: string }[] };
/** Ce i se spune inginerului după ce a ales documentele. Fără cele două părți nu e nimic de comparat. */
export function verifica(grafic: DocGrafic | null, lista: DocBani | null, vechi: Vechi | null): Potrivire | null {
  if (vechi) {
    const nume = (r: RandGrafic[]) => r.map((x) => x.nume), g = grafic && eAcelasi(vechi.acte.randuri.length ? nume(vechi.acte.randuri) : vechi.lucrari.map((l) => l.nume), nume(grafic.randuri));
    const l = lista && vechi.articole.length ? eAcelasi(vechi.articole.map((a) => a.nume), lista.articole.map((a) => a.nume)) : null;
    if (g === 'nu' || l === 'nu') return { raspuns: 'nu', motiv: `${g === 'nu' && l === 'nu' ? 'Documentele nu seamănă' : g === 'nu' ? 'Graficul nu seamănă' : 'Lista nu seamănă'} cu ce ai deja la „${scurt(vechi.nume)}”.` };
    if ((g ?? 'da') === 'da' && (l ?? 'da') === 'da' && (g || l) && !(lista && !l)) return { raspuns: 'da', motiv: `Seamănă cu ce ai deja la „${scurt(vechi.nume)}”.` };
  }
  const G = grafic ?? (vechi?.acte.randuri.length ? { titlu: '', randuri: vechi.acte.randuri } : null), B = lista ?? (vechi?.articole.length ? { titlu: '', liste: vechi.acte.liste, articole: vechi.articole } : null);
  return G && B ? sePotrivesc(G, B) : null;
}

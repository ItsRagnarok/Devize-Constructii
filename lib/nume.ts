// Numele din lista cu banii, așa cum se citesc ușor pe telefon. Textul din document nu se schimbă, se poate vedea oricând întreg.
import type { Articol } from './calcule.ts';

/** De aici încolo, denumirea spune cum se livrează, nu ce se face. */
const COADA = /[\s,;:(–-]*\b(?:culoare |culori |caracteristici |specificatii |accesorii si specificatii )?(?:inclusiv|inlcusiv|procurare|procurat|transport|conform|conf\.|confec[tț]ionare|materiale? (?:si|și) manoper|montaj(?:ul)? conform)/i;

/** „Glet din ipsos aplicat la tencuieli interioare - material si manopera” devine „Glet din ipsos aplicat la tencuieli interioare”. */
export function scurt(nume: string): string {
  const i = nume.search(COADA), s = i < 0 ? nume : nume.slice(0, i).replace(/(?:[\s,;:(–-]+(?:si|și|culoare|dimensiuni|cod nuanta))*[\s,;:(–-]*$/i, '');
  return s.length >= 10 ? s : nume;
}

const memoNume = new WeakMap<Articol[], Map<string, string>>();
/** Numele scurt al fiecărui articol. Unde două articole din aceeași listă ar arăta la fel, rămâne textul întreg. */
export function numeScurte(A: Articol[]): Map<string, string> {
  let m = memoNume.get(A);
  if (!m) {
    const texte = new Map<string, Set<string>>(), k = (a: Articol) => `${a.lista}\n${scurt(a.nume).toLowerCase()}`;
    for (const a of A) { const t = texte.get(k(a)); if (t) t.add(a.nume); else texte.set(k(a), new Set([a.nume])); }
    m = new Map(A.map((a) => [a.id, texte.get(k(a))!.size > 1 ? a.nume : scurt(a.nume)]));
    memoNume.set(A, m);
  }
  return m;
}

export type ListaDoc = { cod: string; nume: string; obiect: string };

/** „CORP C1 - MAGAZIN” devine „Corp C1 - Magazin”. Ce nu e scris tot cu majuscule rămâne cum e. */
const asezat = (s: string) => (s !== s.toUpperCase() || !/[A-ZĂÂÎȘȚ]{3}/.test(s) ? s
  : s.toLowerCase().replace(/(^|[-–] ?)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()).replace(/\S*\d\S*/g, (x) => x.toUpperCase()));

const memoListe = new WeakMap<ListaDoc[], Map<string, string>>();
/** Cum se cheamă o listă pe ecran: numele clădirii din document, dacă toate sunt scurte și diferite, altfel numele foii. */
export function numeLista(L: ListaDoc[] | undefined, cod: string): string {
  if (!L) return cod;
  let m = memoListe.get(L);
  if (!m) {
    const bune = L.every((l) => l.nume && l.nume.length <= 45) && new Set(L.map((l) => l.nume.toLowerCase())).size === L.length;
    m = new Map(L.map((l) => [l.cod, bune ? asezat(l.nume) : l.cod]));
    memoListe.set(L, m);
  }
  return m.get(cod) ?? cod;
}

const corp = (s: string, tot: boolean) => (tot ? /^corp(?:ul)? *c?(\d+)$/i : /^corp(?:ul)? *c?(\d+)\b/i).exec(s.trim())?.[1];
/** Locul din grafic care e aceeași clădire cu lista: „Corp C4” e „Corp 4”. Doar când nu e nicio îndoială. */
export function locLista(locuri: string[], nume: string): string | null {
  const nr = corp(nume, false), L = nr ? locuri.filter((x) => corp(x, true) === nr) : [];
  return L.length === 1 ? L[0] : null;
}

/** Cuvintele de pe șantier și cele din documente, aduse la același text. */
const simplu = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/rigips|gips[ -]carton|gispcarton/g, 'gipscarton').replace(/\beps\b/g, 'polistiren expandat').replace(/\bxps\b/g, 'polistiren extrudat');
/** Toate cuvintele căutate sunt în text, fără să conteze diacriticele. */
export const seamana = (text: string, caut: string) => { const t = simplu(text); return simplu(caut).split(/\s+/).every((x) => t.includes(x)); };

// Citește documentul cu banii (Numbers sau Excel) în telefon. Coloanele se găsesc după cuvinte și după calcule, nu după poziție.
import * as X from 'xlsx';
import type { ArticolBani, DocBani } from './tipuri.ts';

type Cel = string | number | null;
type Rand = Cel[];
type Foaie = { nume: string; ascunsa: boolean; r: Rand[] };
type Suma = { val: number; ctr: number; exe: number };
type Art = ArticolBani & { grup: string; ctr: number; oferta: number; cheie: string };

const MAX_RAND = 20000, MAX_COL = 500;
const NU_POT = 'Nu pot citi fișierul acesta. Alege documentul cu banii, făcut în Excel sau Numbers.';
const GOL = 'Nu am găsit articole cu cantități în fișierul acesta. Alege documentul cu lucrări, cantități și prețuri.';
const NECALCULAT = 'Documentul are formule necalculate. Deschide-l în Excel, salvează-l și alege-l din nou.';
const PAROLA = 'Documentul are parolă. Scoate parola și alege-l din nou.';

// ---------- text și numere

/** Litere mici, fără diacritice, fără semne: „U.M.” devine „u m”. */
const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const rot = (x: number, z = 2) => { const p = 10 ** z; return Math.round((x + Number.EPSILON) * p) / p || 0; };
const lei = (x: number) => `${x < 0 ? '-' : ''}${String(Math.round(Math.abs(x))).replace(/\B(?=(\d{3})+$)/g, '.')} lei`;
const cate = (n: number, unu: string, multe: string) => n === 1 ? unu : `${n} ${n % 100 >= 20 || (n && n % 100 === 0) ? 'de ' : ''}${multe}`;
const text = (c: Cel | undefined) => (typeof c === 'string' ? c : '');

/** Numărul din celulă, chiar dacă a fost scris ca text: „1.234,5” sau „1234.5 lei”. */
function numar(c: Cel | undefined): number | null {
  if (typeof c === 'number') return c;
  if (!c || !/^-?\d[\d.,\s]*(lei|ron)?$/i.test(c)) return null;
  let s = c.replace(/lei|ron|\s/gi, '');
  const p = s.lastIndexOf('.'), v = s.lastIndexOf(',');
  if (p >= 0 && v >= 0) s = v > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (v >= 0) s = s.indexOf(',') === v ? s.replace(',', '.') : s.replace(/,/g, '');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Amprentă scurtă a unui text, pentru identificatori. */
function amprenta(s: string): string {
  let a = 0x811c9dc5, b = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; }
  return (a >>> 0).toString(36) + ((b >>> 0) % 1296).toString(36);
}

const UM = /^(ml?|m ?[pc23]|mq|km|buc(ati|ata)?|bc|kg|g|to?|tone?|ans(amblu)?|set|l|litri|h|ore?|zi(le)?|lun[ai]|pct|puncte?|per(eche)?|cpl|complet|pachet|rola|kw|kwh|%|100 ?m.?|km echiv|ha|mii? buc)$/;
function unitate(s: string): string {
  const n = norm(s);
  if (/^(m ?p|m ?2|mq)$/.test(n) || s === 'm²') return 'm²';
  if (/^(m ?c|m ?3)$/.test(n) || s === 'm³') return 'm³';
  if (/^(to|tona|tone)$/.test(n)) return 't';
  return !n && s !== '%' ? '' : UM.test(n) ? n : s.replace(/\.+$/, '').trim();
}
const eUnitate = (s: string) => UM.test(norm(s)) || s === 'm²' || s === 'm³';

// ---------- deschiderea fișierului

const OPT = { type: 'array', dense: true, cellFormula: false, cellHTML: false, cellText: false, cellStyles: false } as const;

/** Scoate celulele goale (<c .../>), care pot fi sute de mii pe un rând colorat până la capăt. */
function faraGoale(c: ArrayLike<number>): Uint8Array {
  const n = c.length, o = new Uint8Array(n);
  let j = 0, i = 0;
  while (i < n) {
    if (c[i] === 60 && c[i + 1] === 99 && c[i + 2] === 32) {
      let e = i + 3;
      while (e < n && c[e] !== 62) e++;
      if (c[e - 1] === 47) { i = e + 1; continue; }
    }
    o[j++] = c[i++];
  }
  return o.subarray(0, j);
}

/** Câte formule au rezultatul salvat și câte nu. Fișierele scrise de alte programe pot avea doar formula. */
function formule(c: ArrayLike<number>): [number, number] {
  let cu = 0, fara = 0;
  for (let i = 0; i + 8 < c.length; i++) {
    if (c[i] !== 60 || c[i + 1] !== 47 || c[i + 2] !== 102 || c[i + 3] !== 62) continue; // </f>
    let s = '', k = i;
    for (let j = i + 4; j < i + 20 && j < c.length; j++) s += String.fromCharCode(c[j]);
    if (!/^(<v ?\/>|<v><\/v>)?<\/c>/.test(s)) { cu++; continue; }
    while (k > 0 && !(c[k] === 60 && c[k + 1] === 99 && c[k + 2] === 32)) k--;
    let cap = '';
    for (; k < i && c[k] !== 62; k++) cap += String.fromCharCode(c[k]);
    if (/ t="str"/.test(cap)) cu++; else fara++; // un text gol e tot un rezultat
  }
  return [cu, fara];
}

/** Un xlsx cu foi mari se împachetează la loc fără celule goale, poze și legături. Restul rămâne neatins. */
function usureaza(b: Uint8Array, stare: { necalculat: boolean }): Uint8Array {
  if (b[0] !== 0x50 || b[1] !== 0x4b) return b;
  const z = X.CFB.read(b, { type: 'array' });
  const eFoaie = (p: string) => /xl\/worksheets\/[^/]+\.xml$/i.test(p);
  let cu = 0, fara = 0;
  z.FileIndex.forEach((e: any, i: number) => { if (eFoaie(z.FullPaths[i]) && e.content) { const [a, b] = formule(e.content); cu += a; fara += b; } });
  stare.necalculat = fara > 0 && !cu;
  if (!z.FileIndex.some((e: any, i: number) => eFoaie(z.FullPaths[i]) && (e.content?.length ?? 0) > 3e5)) return b;
  const n = X.CFB.utils.cfb_new();
  z.FileIndex.forEach((e: any, i: number) => {
    const p = z.FullPaths[i].replace(/^[^/]*\//, '');
    if (e.type !== 2 || !e.content?.length || /\.(jpe?g|png|gif|emf|wmf|bin|vml)$|externalLink\d+\.xml$|calcChain/i.test(p)) return;
    X.CFB.utils.cfb_add(n, `/${p}`, eFoaie(p) ? faraGoale(e.content as ArrayLike<number>) : e.content, { unsafe: true } as any);
  });
  return new Uint8Array(X.CFB.write(n, { fileType: 'zip', type: 'array', compression: false } as any) as any);
}

function deschide(octeti: Uint8Array, stare: { necalculat: boolean }): Foaie[] {
  const zip = octeti[0] === 0x50 && octeti[1] === 0x4b, ole = octeti[0] === 0xd0 && octeti[1] === 0xcf;
  if (!zip && !ole) throw new Error(NU_POT); // altfel SheetJS ia orice text drept tabel
  let w: X.WorkBook;
  try {
    try { w = X.read(usureaza(octeti, stare), OPT); } catch { w = X.read(octeti, OPT); }
  } catch (e) { throw new Error(/password|encrypt/i.test(String(e)) ? PAROLA : NU_POT); }
  return w.SheetNames.map((nume, i) => {
    const d: any[][] = (w.Sheets[nume] as any)?.['!data'] ?? [], r: Rand[] = [];
    for (let y = 0; y < Math.min(d.length, MAX_RAND); y++) {
      const R = d[y], o: Rand = [];
      if (R) for (let x = 0; x < Math.min(R.length, MAX_COL); x++) {
        const c = R[x];
        if (!c || c.v == null) continue;
        if (c.t === 'n') { if (Number.isFinite(c.v)) o[x] = c.v; }
        else if (c.t === 's') { const s = String(c.v).replace(/\s+/g, ' ').trim(); if (s) o[x] = s; }
      }
      r.push(o);
    }
    return { nume: nume.trim(), ascunsa: !!w.Workbook?.Sheets?.[i]?.Hidden, r };
  });
}

// ---------- capul de tabel

const LUNA = /(^|[ \d])(ianuarie|februarie|martie|aprilie|mai|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie|luna)( |$)/;
const FIRMA = /\b(s ?r ?l|s ?a|p ?f ?a|i ?i)$/;
const eNume = (n: string) => (/^(denumire|descriere|explicati|element de investi|specificati|(item )?description|capitol\w* de lucrari)/.test(n) && !/proiect|obiectiv|beneficiar/.test(n)) || /^(lucrar[ei]|articol|operati[ei]|activitate|articol de deviz)$/.test(n);
const eCod = (n: string) => /^(cod|simbol|indicativ)\b/.test(n);
const eNr = (n: string) => /^(nr|nrc|poz|pozitie|crt|nr crt|nr art|nr pozitie)$/.test(n);
const eUm = (n: string) => /^(u ?m|unit\w*( de)?( m(as\w*)?)?)$/.test(n);
const eCant = (n: string) => /^(cant(itat\w*)?|qty|quantity)\b/.test(n);
const ePret = (n: string) => /^(pret(ul)?( unitar)?|p ?u|tarif|(unit )?(price|rate))\b/.test(n) && !/total/.test(n);
const eTotal = (n: string) => /^(total|valoare|pret(ul)? total|suma|amount)\b/.test(n) || /^lei\b.*tva/.test(n);
const eCtr = (n: string) => /^(valoare |total )?contract(ual\w*|at\w*)?$/.test(n);
const eExe = (n: string) => /\b(executat\w*|realizat\w*)\b/.test(n);
const eSub = (n: string) => /^(mat|material|materiale|man|manopera|utilaj|utilaje|transport)$/.test(n);
const eRest = (n: string) => /\brest\b|\bramas/.test(n);
const eGrup = (n: string) => n.length < 60 && (ePret(n) || eTotal(n) || eCtr(n) || (eExe(n) && n.length < 30) || eSub(n) || eRest(n) || eCant(n) || eUm(n) || LUNA.test(n));

const felCap = (R: Rand) => {
  const f = new Set<string>();
  let nr = 0;
  R.forEach((c) => {
    if (typeof c === 'number') { if (c) nr++; return; }
    const n = c ? norm(c) : '';
    if (!n || n.length > 90) return;
    if (eNume(n)) f.add('nume');
    else if (eUm(n)) f.add('um');
    else if (eCant(n)) f.add('cant');
    else if (ePret(n)) f.add('pret');
    else if (eTotal(n)) f.add('total');
    else if (eCtr(n) || eExe(n)) f.add('ctr');
  });
  return nr > 1 ? new Set<string>() : f;
};

type Cap = {
  /** Rândul principal, primul și ultimul rând al capului. */
  r0: number; r1: number; r2: number;
  nume: number; cod: number; nr: number; um: number; cant: number; total: number; ctr: number; exe: number;
  /** Coloana „% executat”, când nu e alta, și 100 dacă e scris 50, nu 0,5. */
  exePct: number; pctDin: number;
  exeCant: boolean; luni: number[]; pret: number[]; descrieri: number[];
  titluri: string[]; ignorata: boolean; utilaje: boolean; euro: boolean;
};

/** Înțelege coloanele dintr-un cap de tabel. `pana` e rândul la care se termină tabelul. */
function citesteCap(r: Rand[], r0: number, pana: number): Cap {
  const areGrup = (R: Rand) => R.some((c) => typeof c === 'string' && eGrup(norm(c)));
  const areNr = (R: Rand) => R.some((c) => typeof c === 'number' && c !== 0);
  let r1 = r0, r2 = r0;
  while (r1 > 0 && r0 - r1 < 2 && areGrup(r[r1 - 1]) && !areNr(r[r1 - 1])) r1--;
  while (r2 + 1 < pana && r2 - r0 < 3 && areGrup(r[r2 + 1]) && !areNr(r[r2 + 1]) && !r[r2 + 1].some((c) => typeof c === 'string' && /^(sub)?total\b.*[a-z]/.test(norm(c)) && !eGrup(norm(c)))) r2++;

  // Eticheta fiecărei coloane: ce scrie în ea plus grupul de deasupra, întins spre dreapta.
  const lat = r.slice(r1, pana).reduce((m, R) => Math.max(m, R.length), 0);
  const sub: string[] = [], plin: string[] = [];
  for (let x = 0; x < lat; x++) {
    let jos = -1;
    for (let y = r1; y <= r2; y++) if (text(r[y][x])) { const n = norm(text(r[y][x])); if (n && (y <= r0 || eGrup(n))) jos = y; }
    if (jos < 0) continue;
    const b: string[] = [];
    for (let y = r1; y < jos; y++) { let k = x; while (k >= 0 && !text(r[y][k])) k--; if (k >= 0) b.push(norm(text(r[y][k]))); }
    sub[x] = norm(text(r[jos][x]));
    plin[x] = [...b, sub[x]].join(' | ');
  }
  const col = (f: (n: string, p: string, x: number) => boolean) => { const o: number[] = []; for (let x = 0; x < lat; x++) if (sub[x] !== undefined && f(sub[x], plin[x], x)) o.push(x); return o; };
  const strain = (p: string) => LUNA.test(p) || p.split(' | ').some((g) => FIRMA.test(g));

  const date = r.slice(r2 + 1, pana);
  const cateTexte = (x: number, f: (s: string) => boolean) => date.reduce((s, R) => s + (text(R[x]) && f(text(R[x])) ? 1 : 0), 0);
  const cateNumere = (x: number) => date.reduce((s, R) => s + (numar(R[x]) ? 1 : 0), 0);

  // Banii: întâi contract și executat, apoi totalul din ofertă.
  const exeToate = col((n, p) => eExe(p) && !eRest(p) && !/procent|%|anterior|precedent/.test(p) && !eUm(n) && !ePret(n));
  const exeMari = exeToate.filter((x) => !strain(plin[x]));
  const nota = (x: number) => (/cantit|\bcant\b/.test(sub[x]) ? 0 : 4) + (/cumul|la zi|total/.test(plin[x]) ? 2 : 0) + (col((n) => eCtr(n)).some((c) => c < x && x - c < 4) ? 1 : 0);
  const exe = exeMari.length ? exeMari.reduce((a, b) => (nota(b) > nota(a) ? b : a)) : -1;
  const luni = exeToate.filter((x) => LUNA.test(plin[x]) && !/cumul/.test(plin[x]) && !/cantit/.test(sub[x]));
  const exePct = exe < 0 && !luni.length ? col((n, p) => eExe(p) && /procent|%/.test(p) && !eRest(p) && !strain(p) && !/anterior|precedent/.test(p))[0] ?? -1 : -1;
  const eContract = (n: string, p: string) => !strain(p) && !eRest(p) && (eCtr(n) || (/\bcontract(ual\w*|at\w*)?\b/.test(p) && eTotal(n)));
  const ctrs = col((n, p) => eContract(n, p));
  const ctr = !ctrs.length ? -1 : exe < 0 ? ctrs[0] : ctrs.reduce((a, b) => (b < exe && b > a ? b : a));
  const totaluri = col((n, p, x) => x !== ctr && x !== exe && (eTotal(n) || (/(^| )total\b/.test(p) && /^lei/.test(n))) && !strain(p) && !eExe(p) && !eRest(p) && !eContract(n, p) && !/pret unitar/.test(p) && !eCant(n));
  const limita = Math.min(...[ctr, exe, ...luni, lat].filter((x) => x >= 0));
  // Ce e după Contract / Executat ține de urmărire, nu de ofertă.
  const oferta = totaluri.filter((x) => x < limita).length ? totaluri.filter((x) => x < limita) : totaluri;
  const pTot = (x: number) => (/total/.test(plin[x]) ? 2 : 0) + (/(cu|inclusiv) tva/.test(plin[x]) ? -3 : 0);
  let total = oferta.length ? oferta.reduce((a, b) => (pTot(b) >= pTot(a) ? b : a)) : -1;
  // „Total” gol lângă „Valoare” plină: dacă și prețurile pe material și manoperă sunt goale, e o ofertă necompletată; altfel sumele sunt în „Valoare”.
  const plina = total >= 0 && !cateNumere(total) ? oferta.find((x) => x !== total && cateNumere(x)) ?? -1 : -1;
  const sablon = col((n, p) => eSub(n) && !strain(p)), ignorata = plina >= 0 && sablon.length > 0 && !sablon.some(cateNumere);
  if (plina >= 0 && !ignorata) total = plina;

  let pret = col((n, p, x) => (eSub(n) || ePret(n)) && !strain(p) && !eExe(p) && !eRest(p) && !eTotal(n) && (total < 0 || x < total));
  if (pret.some((x) => eSub(sub[x]))) pret = pret.filter((x) => eSub(sub[x]));

  // Textul: nume, unitate, cod. Fără cap de tabel, după ce scrie în coloane.
  const primul = Math.min(...[...pret, total, ctr, exe].filter((x) => x >= 0), lat);
  let um = col((n) => eUm(n))[0] ?? -1;
  if (um < 0) {
    let max = 0;
    for (let x = 0; x < primul; x++) if (sub[x] === undefined) { const k = cateTexte(x, eUnitate); if (k > max && k > cateTexte(x, () => true) / 2) { max = k; um = x; } }
  }
  let nume = col((n) => eNume(n))[0] ?? -1;
  if (nume < 0) {
    let max = 0;
    for (let x = 0; x < primul; x++) if (x !== um) { const k = date.reduce((s, R) => s + ((um < 0 || text(R[um])) ? Math.min(text(R[x]).length, 80) : 0), 0); if (k > max) { max = k; nume = x; } }
  }
  const cod = col((n, _p, x) => eCod(n) && x !== nume)[0] ?? -1;
  let nr = col((n, _p, x) => eNr(n) && x !== nume)[0] ?? -1;
  if (nr < 0 && cod < 0 && nume > 0) nr = nume - 1;

  // Cantitatea: dacă sunt mai multe coloane, e cea care înmulțită cu prețul dă totalul.
  let cands = col((n, p) => eCant(n) && !strain(p) && !eExe(p) && !eRest(p));
  if (!cands.length) for (let x = nume + 1; x < primul; x++) if (x !== um && sub[x] === undefined && cateNumere(x)) cands.push(x);
  const potriviri = (x: number) => date.reduce((s, R) => {
    const q = numar(R[x]), t = total < 0 ? null : numar(R[total]), p = pret.reduce((a, c) => a + (numar(R[c]) ?? 0), 0);
    return s + (q && t && p && Math.abs(q * p - t) <= Math.max(0.05, Math.abs(t) * 0.005) ? 1 : 0);
  }, 0);
  let cant = -1, bun = -1;
  for (const x of cands) { const s = potriviri(x) * 10 + (/total/.test(sub[x] ?? '') ? 5 : 0) + (cateNumere(x) ? 1 : 0); if (s >= bun) { bun = s; cant = x; } }

  const sf = Math.min(...[um, cant, primul].filter((x) => x > nume));
  const descrieri: number[] = [];
  for (let x = nume + 1; x < sf; x++) if (x !== cod && x !== nr && cateTexte(x, () => true)) descrieri.push(x);

  const titluri: string[] = [];
  for (let y = r0; y <= r2; y++) for (let x = 0; x <= Math.max(nume, nr, cod); x++) {
    const s = text(r[y][x]), n = norm(s);
    if (n && obiectDin(s) && n.length < 12) titluri.push(s);
    else if (n && !(y === r0 && x === nume) && !eNume(n) && !eCod(n) && !eNr(n) && !eUm(n) && !eGrup(n)) titluri.push(s);
  }
  return {
    r0, r1, r2, nume, cod, nr, um, cant, total, ctr, exe, exeCant: exe >= 0 && /cantit|\bcant\b/.test(sub[exe]),
    exePct, pctDin: exePct >= 0 && date.some((R) => (numar(R[exePct]) ?? 0) > 1.5) ? 100 : 1,
    luni, pret, descrieri, titluri, ignorata, utilaje: nume >= 0 && /investi/.test(sub[nume] ?? ''),
    euro: r.slice(r1, r2 + 1).some((R) => [total, ctr].some((x) => /€|\beuro?\b/i.test(text(R[x])))),
  };
}

function capete(r: Rand[]): number[] {
  const o: number[] = [];
  let rezerva = -1;
  r.forEach((R, y) => {
    const f = felCap(R);
    if ((f.has('nume') && f.size > 1) || (f.has('cant') && f.has('um'))) o.push(y);
    else if (rezerva < 0 && f.has('pret') && (f.has('total') || f.has('cant'))) rezerva = y;
  });
  return o.length ? o : rezerva >= 0 ? [rezerva] : [];
}

// ---------- o foaie

const COD_LISTA = /^\s*(\d{1,2})[_.](\d+(?:\.\d+)*)/;
const codLista = (s: string) => { const m = COD_LISTA.exec(s); return m ? `${m[1]}_${m[2]}` : ''; };
const obiectDin = (s: string) => /(?:^|\b)(?:ob(?:iect(?:iv)?(?:ul)?)?)[ ._]*(\d{1,2})/i.exec(s)?.[1] ?? /^\W*(?:cod\W+)?(?:corp\s*c?(\d{1,2})|c(\d))(?=$|[\s_\-–:,])/i.exec(s)?.slice(1).find(Boolean) ?? '';
const frumos = (s: string) => { const t = s.replace(/[\s\-–:,;]+$/, '').trim(); return t && t === t.toUpperCase() && /[A-Z]{3}/.test(t) ? t[0] + t.slice(1).toLowerCase() : t; };
const eCodArt = (s: string) => /\d/.test(s) && s.length <= 24 && !/\s\S+\s/.test(s);
/** Cod de catalog (012.34.56, AB123), nu număr curent (7 sau 1.2), care se mută când apare un rând nou. */
const codTare = (s: string) => /[a-z]/i.test(s) || /^\d{2,}(\.\d+){2,}/.test(s);

type Citita = {
  foaie: string; cod: string; numeObiect: string; obiect: string; titlu: string; art: Art[];
  /** Totalul scris în foaie, dacă nu e suma articolelor. */
  scris: Suma | null; suma: Suma;
  aditional: { n: number; val: number }; minus: { n: number; val: number }; titluri: Suma;
  ignorata: boolean; utilaje: boolean; euro: boolean; areCtr: boolean;
  /** Lei executați luați din luni, fiindcă totalul era gol, și câte articole au totalul diferit de luni. */
  dinLuni: number; altLuni: number; faraCant: number;
  /** Articole cu bani, dar fără cantitate, trecute ca o singură bucată. */
  unaBuc: number;
};
const zero = (): Suma => ({ val: 0, ctr: 0, exe: 0 });
const areBani = (x: Citita) => x.suma.val > 0 || x.suma.ctr > 0;
const aproape = (a: number, b: number) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * 0.0005);

/** „12” după „11” sau „12”, „4.11” după „4.10”: același șir de articole, nu un titlu de capitol. */
const urmeaza = (a: string, b: string) => {
  const x = a.split('.'), y = b.split('.'), d = Number(x.pop()) - Number(y.pop());
  return (d === 0 || d === 1) && x.join('.') === y.join('.');
};

/** `doarSume`: documentul nu are cantități nicăieri, așa că orice rând cu nume și sumă e o lucrare. */
function citesteFoaie(f: Foaie, doarSume = false): Citita {
  let cap = capete(f.r);
  const cod = codLista(f.nume);
  // Foaie fără cap de tabel, dar cu rânduri „cod | denumire | cantitate”.
  if (!cap.length && f.r.filter((R) => R.some((c, x) => typeof c === 'string' && eCodArt(c) && codTare(c) && text(R[x + 1]).length > 10 && R.some((n, k) => k > x + 1 && numar(n)))).length > 1) {
    f = { ...f, r: [[], ...f.r] };
    cap = [0];
  }
  const o: Citita = {
    foaie: f.nume, cod, numeObiect: '', obiect: cod ? cod.split('_')[0] : obiectDin(f.nume), titlu: '', art: [], scris: null, suma: zero(),
    aditional: { n: 0, val: 0 }, minus: { n: 0, val: 0 }, titluri: zero(), ignorata: false, utilaje: false, euro: false, areCtr: false, dinLuni: 0, altLuni: 0, faraCant: 0, unaBuc: 0,
  };
  if (!cap.length) return o;
  const antet: string[] = [];
  for (let y = 0; y <= cap[0] + 1 && y < f.r.length; y++) f.r[y].forEach((c) => { if (typeof c === 'string') antet.push(c); });
  if (!o.obiect) o.obiect = antet.map((s) => /^\s*obiect/i.test(s) ? obiectDin(s) : '').find(Boolean) ?? '';
  const io = antet.findIndex((s) => /^\s*obiect\w*\s*[\d.]+\s*$/i.test(s));
  if (io >= 0 && antet[io + 1] && !eGrup(norm(antet[io + 1]))) o.numeObiect = antet[io + 1];
  for (const s of antet) {
    const m = /^\s*(\d{1,2}(?:[._]\d+)+)\.?\s*[-–: ]\s*(.{3,})$/.exec(s);
    if (m && (!cod || m[1].replace(/_/g, '.') === cod.replace(/_/g, '.'))) { o.titlu = m[2]; break; }
  }
  o.utilaje = [f.nume, ...antet].some((s) => /\bf4\b|(lista|tabel)\w* (de |cu )?(utilaje|echipamente|dotari)|masini si echipament|active necorporale/.test(norm(s)));

  let aditional = /\bact\w* ad/.test(norm(f.nume)), deLaTotal = zero();
  let totaluri: { t: Suma; ultim: Suma }[] = [];
  const vazute = new Map<string, number>();
  // Grupa și obiectul trec și peste un cap de tabel repetat.
  let grup: string[] = [], liber = true, ultimNume = '', obiect = o.obiect;
  const titlu = (s: string) => {
    if (s.length > 140 || /^nota\b/i.test(s)) return;
    const k = obiectDin(s);
    if (k && norm(s).length < 40) obiect = k;
    grup = liber ? [...grup, s] : [s]; liber = true; ultimNume = '';
  };
  cap.forEach((r0, i) => {
    const pana = cap[i + 1] ?? f.r.length, c = citesteCap(f.r, r0, pana);
    if (c.nume < 0) return;
    o.ignorata ||= c.ignorata; o.utilaje ||= c.utilaje; o.euro ||= c.euro; o.areCtr ||= c.ctr >= 0;
    c.titluri.forEach(titlu);
    let ultimNr = '', cuBani = true; // numărul ultimului articol și dacă are sumă pe rândul lui
    const stanga = Math.max(c.nume, c.nr, c.cod), final = Math.max(c.total, c.cant, c.um, stanga);
    for (let y = c.r2 + 1; y < pana; y++) {
      const R = f.r[y];
      if (!R.length) continue;
      const q = c.cant < 0 ? null : numar(R[c.cant]), pu = c.pret.reduce((s, x) => s + (numar(R[x]) ?? 0), 0);
      const um = c.um < 0 ? '' : text(R[c.um]);
      let val = c.total < 0 ? null : numar(R[c.total]);
      if (val === null && q && pu && !(c.total >= 0 && text(R[c.total]))) val = q * pu;
      const oferta = val ?? 0, ctr = c.ctr < 0 ? 0 : numar(R[c.ctr]) ?? 0;
      // Căsuța goală la „Executat” nu înseamnă zero dacă lunile sunt completate.
      const total = c.exe < 0 ? null : numar(R[c.exe]), luni = c.luni.reduce((s, x) => s + (numar(R[x]) ?? 0), 0);
      let exe = total ?? luni;
      if (c.exePct >= 0) exe = ((ctr || oferta) * (numar(R[c.exePct]) ?? 0)) / c.pctDin;
      if (c.exeCant && total !== null) exe = q ? (exe * (ctr || oferta)) / q : 0;

      const texte = R.slice(0, final + 1).filter((x): x is string => typeof x === 'string');
      if (texte.some((s) => /^act\w* ad/.test(norm(s)) && s.length < 60)) { aditional = true; continue; }
      if (!q && texte.some((s) => /^(sub ?|grand )?total\b/.test(norm(s)) || (doarSume && /\b(total|tva)\b/.test(norm(s))))) {
        if (!aditional && !texte.some((s) => /\btva\b/.test(norm(s)) && !/fara tva/.test(norm(s))) && (oferta || ctr || exe)) { totaluri.push({ t: { val: oferta, ctr, exe }, ultim: deLaTotal }); deLaTotal = zero(); }
        continue;
      }

      const nume = text(R[c.nume]), desc = c.descrieri.map((x) => text(R[x])).filter((s) => norm(s));
      let nr = [c.cod, c.nr].map((x) => (x < 0 ? '' : typeof R[x] === 'number' ? String(R[x]) : text(R[x]))).find(Boolean) ?? '';
      const alaturi = nr && !eCodArt(nr) ? nr : '';
      if (alaturi) nr = '';
      // Devizul F3 scrie banii sub articol, pe rânduri „material”, „manoperă”, „utilaj”, „transport”.
      const ultim = o.art[o.art.length - 1];
      if (ultimNr !== '' && !q && !um && eSub(norm(nume))) {
        if (!cuBani && !aditional) { ultim.oferta += oferta; ultim.valoare = rot(ultim.oferta); o.suma.val += oferta; deLaTotal.val += oferta; }
        continue;
      }
      const dedesubt = f.r.slice(y + 1, pana).find((Q) => Q.length), copii = nr && dedesubt?.slice(0, stanga + 1).some((x) => String(x ?? '').startsWith(`${nr}.`));
      const farQ = nume && !q && !copii && ((doarSume && c.cant < 0 && (oferta > 0 || ctr > 0)) || (!um && c.total >= 0 && ctr > 0 && !oferta && nr && urmeaza(nr, ultimNr)));
      const eArticol = farQ || ((nume || (desc.length && ultimNume)) && (q || (um && (oferta || ctr || exe))));
      if (!eArticol) {
        const s = nume || alaturi || (obiectDin(nr) && nr);
        if (s && !um && !q && !eGrup(norm(s))) {
          titlu(s);
          if (!aditional) { o.titluri.val += oferta; o.titluri.ctr += ctr; o.titluri.exe += exe; }
        } else if (nume || desc.length) {
          if (nume) ultimNume = nume;
          if (!aditional && (um || q === 0)) o.faraCant++;
        }
        continue;
      }
      if (alaturi) titlu(alaturi); // titlul grupei stă pe același rând cu primul articol
      if (nume) ultimNume = nume;
      liber = false; ultimNr = nr || '?'; cuBani = oferta > 0 || ctr > 0;
      if (aditional) { o.aditional.n++; o.aditional.val += oferta; continue; }
      if ((q ?? 0) < 0 || oferta < 0 || ctr < 0) { o.minus.n++; o.minus.val += ctr || oferta; continue; }

      const intreg = [nume || ultimNume, ...desc].join(', '), g = norm(grup.join(' ')), h = amprenta(norm(intreg) + desc.join());
      const baza = [o.cod || norm(f.nume).replace(/ /g, '-'), g && amprenta(g), nr && codTare(nr) ? nr : h].filter(Boolean).join('/');
      const k = (vazute.get(baza) ?? 0) + 1;
      vazute.set(baza, k);
      o.art.push({
        id: k > 1 ? `${baza}#${k}` : baza, lista: '', obiect, nume: intreg, um: unitate(um) || (q ? '' : 'ans'), cantitate: rot(q || 1, 3),
        valoare: rot(ctr || oferta), dinContract: ctr !== 0, executat: rot(exe), grup: grup[grup.length - 1] ?? '', ctr, oferta, cheie: `${norm(intreg)}|${rot(q ?? 0, 2)}`,
      });
      if (!q) o.unaBuc++;
      if (total === null && c.exe >= 0 && luni) o.dinLuni += luni;
      else if (c.luni.length > 1 && !c.exeCant && !aproape(exe, luni)) o.altLuni++;
      for (const s of [o.suma, deLaTotal]) { s.val += oferta; s.ctr += ctr; s.exe += exe; }
    }
  });

  // Totalul din foaie contează doar dacă nu e nici suma toată, nici suma grupei de deasupra lui.
  const T = totaluri[totaluri.length - 1];
  if (T) {
    const bun = (k: keyof Suma) => aproape(T.t[k], o.suma[k]) || aproape(T.t[k], T.ultim[k]) || !T.t[k];
    if (!bun('val') || !bun('ctr') || !bun('exe')) o.scris = { val: bun('val') ? o.suma.val : T.t.val, ctr: bun('ctr') ? o.suma.ctr : T.t.ctr, exe: bun('exe') ? o.suma.exe : T.t.exe };
  }

  // Același nume de mai multe ori („Cofraj”) nu spune nimic fără grupa lui.
  const deCate = new Map<string, Set<string>>();
  o.art.forEach((a) => { const n = norm(a.nume); if (!deCate.has(n)) deCate.set(n, new Set()); deCate.get(n)!.add(a.grup); });
  o.art.forEach((a) => { if (a.grup && deCate.get(norm(a.nume))!.size > 1) a.nume += ` (${frumos(a.grup)})`; });
  return o;
}

// ---------- centralizatorul

type Central = { liste: Map<string, { titlu: string; val: number; ctr: number }>; obiecte: Map<string, { nume: string; val: number }> };

function citesteCentral(F: Foaie[]): { c: Central; foi: Set<string> } {
  const c: Central = { liste: new Map(), obiecte: new Map() }, foi = new Set<string>();
  for (const f of F) {
    const coduri = f.r.filter((R) => R.some((x) => typeof x === 'string' && COD_LISTA.test(x))).length;
    const zice = /centraliz|recapitul/.test(norm(f.nume)) || f.r.slice(0, 12).some((R) => R.some((x) => /^centralizator/.test(norm(text(x)))));
    if (!zice || (!coduri && capete(f.r).length > 0 && citesteFoaie(f).art.length)) continue;
    foi.add(f.nume);
    // Coloana cu valoarea listei e cea în care apare cel mai des primul număr din rând.
    const prime: number[] = [];
    f.r.forEach((R) => { const x = R.some((c) => typeof c === 'string' && COD_LISTA.test(c)) ? R.findIndex((c) => typeof c === 'number') : -1; if (x > 0) prime[x] = (prime[x] ?? 0) + 1; });
    const cv = prime.reduce((b, k, x) => (k > (prime[b] ?? 0) ? x : b), -1);
    let ctr = -1;
    for (const R of f.r) {
      const t = R.findIndex((x) => typeof x === 'string'), s = text(R[t]);
      if (/^act\w* ad/.test(norm(s))) break;
      if (ctr < 0) { const x = R.findIndex((v, k) => k > 1 && eCtr(norm(text(v)))); if (x > 1) ctr = x; }
      const val = cv < 0 || cv === ctr ? 0 : numar(R[cv]) ?? 0, cod = codLista(s);
      if (cod) { if (!c.liste.has(cod)) c.liste.set(cod, { titlu: s.replace(COD_LISTA, '').replace(/^[\s.\-–:]+/, ''), val, ctr: ctr < 0 ? 0 : numar(R[ctr]) ?? 0 }); }
      else if (/^obiect/i.test(s)) {
        const k = obiectDin(s), n = R.find((x, i) => i > t && typeof x === 'string' && !eGrup(norm(x)));
        if (k && !c.obiecte.has(k)) c.obiecte.set(k, { nume: text(n), val });
      }
    }
  }
  return { c, foi };
}

// ---------- tot documentul

function titluDocument(F: Foaie[], centrale: Set<string>): string {
  const sus = F.flatMap((f) => f.r.slice(0, Math.min(10, capete(f.r)[0] ?? (centrale.has(f.nume) ? 8 : 0))).flatMap((R) => R.filter((c): c is string => typeof c === 'string')));
  const curat = (s: string) => s.replace(/^[\s„"”“']+|[\s„"”“'.]+$/g, '').slice(0, 160);
  for (const s of sus) { const m = /^(?:denumire\w*\s+)?(?:proiect|obiectiv|investi|lucrare)[a-zăâîșț]*\s*:\s*(.{4,})$/i.exec(s); if (m) return curat(m[1]); }
  const numar = new Map<string, number>();
  for (const s of sus) if (s.length > 12 && !/^(list|proiect|benefic|str\b|adres|obiect|nr|total|centraliz|ofertant|anexa|pr\b|rev|cod|descri|denum|cantit|pret)|\bs ?r ?l$|\bs ?a$/.test(norm(s))) numar.set(s, (numar.get(s) ?? 0) + 1);
  const des = [...numar].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0];
  if (des) return curat(des[0]);
  return curat(sus.find((s) => /^list\w* (de|cu)/.test(norm(s)) && s.length > 12) ?? '');
}

/** Numele foii fără „(2)”, „copie”, „rev. 3”: așa arată o copie făcută în Excel. */
const faraCopie = (s: string) => norm(s.replace(/\(\d+\)\s*$/, '')).replace(/\b(copi[ea]|copy|old|vech\w*|nou\w*|final\w*|rev\w*|v)( ?\d+)?\b/g, '').trim();

/** Aceeași listă pusă de două ori s-ar aduna de două ori. `sigur` e fals când doar seamănă, ca două blocuri la fel. */
function copie(a: Citita, inainte: Citita[]): { b: Citita; sigur: boolean } | null {
  let seamana: Citita | null = null;
  for (const b of inainte) {
    const cheiB = new Set(b.art.map((x) => x.cheie)), la = a.art.filter((x) => cheiB.has(x.cheie)).length / a.art.length;
    if (la >= 0.6 && (a.cod ? a.cod === b.cod : !b.cod && faraCopie(a.foaie) === faraCopie(b.foaie))) return { b, sigur: true };
    if (a.art.length < 5 || la < 0.95 || a.art.length !== b.art.length) continue;
    if (!areBani(a) !== !areBani(b)) return { b, sigur: true }; // cantitățile într-o foaie, oferta în alta
    if (areBani(a) && aproape(a.suma.val, b.suma.val)) seamana ??= b;
  }
  return seamana && { b: seamana, sigur: false };
}

/** Citește documentul cu banii. `titlu` e gol dacă documentul nu are. Aruncă un mesaj pe înțelesul inginerului. */
export function citesteBani(octeti: Uint8Array): DocBani {
  const stare = { necalculat: false }, F = deschide(octeti, stare), obs: string[] = [];
  const vizibile = F.filter((f) => !f.ascunsa), ascunse = F.filter((f) => f.ascunsa && f.r.some((R) => R.length));
  const { c: central, foi } = citesteCentral(vizibile);
  const goale: string[] = [], utilaje: Citita[] = [], L: Citita[] = [];
  let bune = 0;
  const pline = vizibile.filter((f) => !foi.has(f.nume) && f.r.some((R) => R.length));
  let citite = pline.map((f) => citesteFoaie(f));
  const doarSume = !stare.necalculat && !citite.some((x) => x.art.length);
  if (doarSume) {
    citite = pline.map((f) => citesteFoaie(f, true));
    if (citite.some((x) => x.art.length)) obs.push('Documentul nu are cantități, doar sume. Fiecare lucrare intră ca un singur ansamblu.');
  }
  for (const x of citite) if (x.art.length && !x.utilaje) bune++;
  for (const x of citite) {
    if (!x.art.length) { goale.push(x.foaie); continue; }
    if (x.utilaje && bune) { utilaje.push(x); continue; }
    const c = copie(x, L);
    if (!c?.sigur) {
      L.push(x);
      if (c) obs.push(`Foile „${c.b.foaie}” și „${x.foaie}” au aceleași articole și aceleași sume. Le-am adunat pe amândouă. Dacă una e copie, șterge-o din document.`);
      continue;
    }
    const iau = areBani(x) && !areBani(c.b) ? x : c.b, las = iau === x ? c.b : x;
    if (iau === x) L[L.indexOf(c.b)] = x;
    obs.push(`Foaia „${las.foaie}” e aproape la fel cu „${iau.foaie}”. Am luat doar „${iau.foaie}”, ca să nu se adune de două ori.`);
  }
  if (!L.length) throw new Error(stare.necalculat ? NECALCULAT : GOL);
  if (stare.necalculat) obs.push(NECALCULAT);

  // Numele listelor
  const liste: DocBani['liste'] = [], articole: ArticolBani[] = [], nume = new Map<Citita, string>(), ids = new Set<string>();
  for (const x of L) {
    const t = central.liste.get(x.cod)?.titlu || x.titlu, titlu = frumos(t.replace(/^(OBIECT\w*\s*\d*\s*[:\-–]\s*)/i, ''));
    let s = x.foaie;
    if (x.cod) { s = `${x.cod} ${titlu}`.trim(); if (s.length > 60) s = `${s.slice(0, 60).replace(/\s+\S*$/, '').replace(/[\s\-–,]+$/, '')}…`; }
    nume.set(x, s);
    const obiecte = new Set(x.art.map((a) => a.obiect)), obiect = obiecte.size === 1 ? [...obiecte][0] : '';
    const deOb = (x.cod && central.obiecte.get(obiect)?.nume) || x.numeObiect || central.obiecte.get(obiect)?.nume;
    if (!liste.some((l) => l.cod === s)) liste.push({ cod: s, nume: [deOb, titlu].filter(Boolean).join(' – ') || x.foaie, obiect });
    for (const a of x.art) {
      let id = a.id, k = 2;
      while (ids.has(id)) id = `${a.id}~${k++}`;
      ids.add(id);
      articole.push({ id, lista: s, obiect: a.obiect, nume: a.nume, um: a.um, cantitate: a.cantitate, valoare: a.valoare, dinContract: a.dinContract, executat: a.executat });
    }
  }

  // Ce trebuie să știe inginerul
  const scurt = (v: string[]) => (v.length > 6 ? `${v.slice(0, 6).join(', ')} și încă ${v.length - 6}` : v.join(', '));
  const cod = (x: Citita) => x.cod || x.foaie;
  const T = L.flatMap((x) => x.art), pretuite = T.filter((a) => a.valoare > 0).length, fara = T.length - pretuite;
  const faraUm = L.map((x) => [cod(x), x.art.filter((z) => !z.um).length] as const).filter((x) => x[1]), cateUm = faraUm.reduce((t, x) => t + x[1], 0);
  if (cateUm) obs.push(`${cate(cateUm, 'Un articol nu are', 'articole nu au')} unitate (m², ml, buc). Arătăm doar cantitatea: ${scurt(faraUm.map(([k, v]) => `${k} (${v})`))}.`);
  if (!pretuite) obs.push('Documentul nu are prețuri, doar cantități. Banii rămân 0 până pui un document cu prețuri.');
  else if (fara) obs.push(`${cate(fara, 'Un articol are', 'articole au')} cantitate, dar nu ${fara === 1 ? 'are' : 'au'} preț și intră cu 0 lei: ${scurt(L.map((x) => [cod(x), x.art.filter((a) => !a.valoare).length] as const).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} (${n})`))}.`);
  const nec = L.filter((x) => x.faraCant), cateNec = nec.reduce((s, x) => s + x.faraCant, 0);
  if (cateNec) obs.push(`${cate(cateNec, 'Un rând nu are', 'rânduri nu au')} cantitate și nu ${cateNec === 1 ? 'l-am' : 'le-am'} luat: ${scurt(nec.map((x) => `${cod(x)} (${x.faraCant})`))}.`);
  const una = doarSume ? [] : L.filter((x) => x.unaBuc), cateUna = una.reduce((s, x) => s + x.unaBuc, 0);
  if (cateUna) obs.push(`${cate(cateUna, 'Un articol are', 'articole au')} bani, dar nu ${cateUna === 1 ? 'are' : 'au'} cantitate. Am pus 1: ${scurt(una.map((x) => `${cod(x)} (${x.unaBuc})`))}.`);
  const euro = L.filter((x) => x.euro);
  if (euro.length) obs.push(`Sumele par în euro la ${scurt(euro.map(cod))}. Aplicația le ia drept lei. Alege documentul cu prețurile în lei.`);
  const ign = L.filter((x) => x.ignorata);
  if (ign.length) obs.push(`Coloana „Total” e goală la ${scurt(ign.map(cod))}. Sumele din coloana „Valoare” par orientative și nu le-am luat.`);

  const global = L.map((x) => ({ x, c: x.suma.ctr ? 0 : x.scris?.ctr || central.liste.get(x.cod)?.ctr || 0 })).filter((y) => y.c > 0);
  if (global.length) obs.push(`Contractul nu e împărțit pe articole la ${scurt(global.map((y) => `${cod(y.x)} (${lei(y.c)})`))}. Acolo am luat prețurile din ofertă.`);
  const faraCtr = L.filter((x) => x.areCtr).flatMap((x) => x.art).filter((a) => !a.ctr && a.executat > 0);
  if (faraCtr.length) obs.push(`${cate(faraCtr.length, 'Un articol are', 'articole au')} bani executați, dar nu ${faraCtr.length === 1 ? 'are' : 'au'} valoare în contract (${lei(faraCtr.reduce((s, a) => s + a.executat, 0))} executați). Am luat prețul din ofertă.`);
  const peste = T.filter((a) => a.valoare > 0 && a.executat > a.valoare * 1.01 + 1);
  if (peste.length) obs.push(`La ${cate(peste.length, 'un articol', 'articole')} s-a executat mai mult decât valoarea, cu ${lei(peste.reduce((s, a) => s + a.executat - a.valoare, 0))} în plus.`);

  const dl = L.filter((x) => x.dinLuni), al = L.filter((x) => x.altLuni);
  if (dl.length) obs.push(`Totalul executat lipsește la unele articole. Am adunat lunile: ${scurt(dl.map((x) => `${cod(x)} (${lei(x.dinLuni)})`))}.`);
  if (al.length) obs.push(`Executatul total nu e suma lunilor la ${scurt(al.map((x) => `${cod(x)} (${x.altLuni})`))}. Am luat totalul.`);

  const dif = (ce: keyof Suma, cuv: string) => {
    const v = L.filter((x) => x.scris && !aproape(x.scris[ce], x.suma[ce]) && !(ce === 'ctr' && !x.suma.ctr));
    if (v.length) obs.push(`Totalul ${cuv} scris în foaie nu e suma articolelor: ${scurt(v.map((x) => `${cod(x)} (scris ${lei(x.scris![ce])}, adunat ${lei(x.suma[ce])})`))}.`);
  };
  dif('val', 'din ofertă'); dif('ctr', 'de contract'); dif('exe', 'executat');
  const tit = L.filter((x) => Math.abs(x.titluri.ctr) + Math.abs(x.titluri.exe) > 1);
  if (tit.length) obs.push(`Sunt sume scrise pe rânduri-titlu, fără articol, pe care nu le-am adunat: ${scurt(tit.map((x) => `${cod(x)} (${lei(Math.max(x.titluri.ctr, x.titluri.exe))})`))}.`);

  // Centralizatorul: pe liste cu cod sau, fără cod, pe tot obiectul
  const nVal: string[] = [], nCtr: string[] = [];
  const coduri = new Map<string, Suma>();
  L.forEach((x) => { if (x.cod) { const s = coduri.get(x.cod) ?? zero(); s.val += x.suma.val; s.ctr += x.suma.ctr; coduri.set(x.cod, s); } });
  coduri.forEach((s, k) => {
    const c = central.liste.get(k);
    if (!c) return;
    if (c.val && !aproape(c.val, s.val)) nVal.push(`${k} (foaia cu totaluri ${lei(c.val)}, articole ${lei(s.val)})`);
    if (c.ctr && s.ctr && !aproape(c.ctr, s.ctr)) nCtr.push(`${k} (foaia cu totaluri ${lei(c.ctr)}, articole ${lei(s.ctr)})`);
  });
  central.obiecte.forEach((o, k) => {
    const v = L.filter((x) => x.art[0].obiect === k), s = v.reduce((a, x) => a + x.suma.val, 0);
    if (o.val && v.length && !v.some((x) => x.cod) && !aproape(o.val, s)) nVal.push(`obiectul ${k} (foaia cu totaluri ${lei(o.val)}, articole ${lei(s)})`);
  });
  if (nVal.length) obs.push(`Nu se leagă cu foaia cu totaluri: ${scurt(nVal)}.`);
  if (nCtr.length) obs.push(`Contractul din foaia cu totaluri diferă de suma articolelor la ${scurt(nCtr)}.`);
  if (coduri.size) { const v = [...central.liste].filter(([k, c]) => c.val > 0 && !coduri.has(k) && ![...coduri.keys(), ...central.liste.keys()].some((z) => z.startsWith(`${k}.`))).map(([k]) => k); if (v.length) obs.push(`Sunt în foaia cu totaluri, dar nu au foaie cu articole: ${scurt(v)}.`); }

  const ad = L.filter((x) => x.aditional.n);
  if (ad.length) { const n = ad.reduce((s, x) => s + x.aditional.n, 0); obs.push(`Actul adițional nu e adunat: ${cate(n, 'un rând', 'rânduri')}, ${lei(ad.reduce((s, x) => s + x.aditional.val, 0))} în total, la ${scurt(ad.map(cod))}.`); }
  const mi = L.filter((x) => x.minus.n);
  if (mi.length) obs.push(`${cate(mi.reduce((s, x) => s + x.minus.n, 0), 'Un rând are', 'rânduri au')} cantitate sau valoare cu minus și nu ${mi.length === 1 ? 'e adunat' : 'sunt adunate'}: ${scurt(mi.map((x) => `${cod(x)} (${lei(x.minus.val)})`))}.`);
  for (const x of utilaje) obs.push(`Foaia „${x.foaie}” e o listă de utilaje și echipamente (${lei(x.suma.val)}). Nu am adunat-o la lucrări.`);
  if (goale.length) obs.push(`${goale.length === 1 ? 'Foaie fără articole, sărită' : 'Foi fără articole, sărite'}: ${scurt(goale.map((s) => `„${s}”`))}.`);
  if (ascunse.length) obs.push(`${ascunse.length === 1 ? 'Foaie ascunsă, necitită' : 'Foi ascunse, necitite'}: ${scurt(ascunse.map((f) => `„${f.nume}”`))}.`);

  return { titlu: titluDocument(vizibile, foi), articole, liste, observatii: obs };
}

// Toate formulele aplicației, ca funcții pure. Procentele și întârzierile nu se salvează, se calculează de aici.
// Zilele sunt text AAAA-LL-ZZ (ziua locală). Înăuntru lucrăm cu numărul zilei, fără ore și fără fus orar.

/** O lucrare din grafic. Fără unitate și cantitate, se notează cu niveluri de la 0 la 10. */
export type Lucrare = {
  id: string;
  loc: string;
  nume: string;
  inceput: string;
  sfarsit: string;
  um: string | null;
  cantitate: number | null;
};

/** Cu unitate: valoarea se adună. Fără unitate: valoarea e nivelul la zi, ultimul contează. */
export type Notare = { id: number; lucrare: string; zi: string; valoare: number };

/** Ce era deja făcut înainte de prima zi notată. */
export type Pornire = { zi: string; stari: Record<string, number> };

export type Santier = { lucrari: Lucrare[]; pornire: Pornire; notari: Notare[] };

const EPS = 1e-9;
const rotund = (x: number) => Math.round(x * 100) / 100;

// ---------- zile

export const nrZi = (s: string) => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);
export const textZi = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
/** 0 = luni, 6 = duminică */
export const ziSaptamana = (n: number) => (((n + 3) % 7) + 7) % 7;
/** Ziua de pe ceasul telefonului. */
export const ziLocala = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Sărbătorile legale din România, cu Paștele ortodox. */
export function sarbatori(an: number): number[] {
  const a = an % 4, b = an % 7, c = an % 19;
  const d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const paste = Math.round(Date.UTC(an, Math.floor((d + e + 114) / 31) - 1, ((d + e + 114) % 31) + 1) / 864e5) + 13;
  const fixe = ['01-01', '01-02', '01-06', '01-07', '01-24', '05-01', '06-01', '08-15', '11-30', '12-01', '12-25', '12-26'];
  return [...fixe.map((x) => nrZi(`${an}-${x}`)), paste - 2, paste, paste + 1, paste + 49, paste + 50];
}

const AN0 = 2015, AN1 = 2045;
const ZI0 = nrZi(`${AN0}-01-01`), ZI1 = nrZi(`${AN1}-12-31`);
const cumul: number[] = (() => {
  const libere = new Set<number>();
  for (let an = AN0; an <= AN1; an++) sarbatori(an).forEach((z) => libere.add(z));
  const v = [0];
  for (let n = ZI0; n <= ZI1; n++) v.push(v[v.length - 1] + (ziSaptamana(n) < 5 && !libere.has(n) ? 1 : 0));
  return v;
})();
/** Câte zile lucrătoare s-au terminat până la ziua n, inclusiv. */
const index = (n: number) => cumul[Math.min(Math.max(n - ZI0 + 1, 0), cumul.length - 1)];
export const eLucratoare = (n: number) => index(n) > index(n - 1);
/** Zile lucrătoare între două zile, cu ambele capete. */
export const zileLucratoare = (a: number, b: number) => (b < a ? 0 : index(b) - index(a - 1));

// ---------- o lucrare

export const total = (l: Lucrare) => (l.um && l.cantitate ? l.cantitate : 10);
export const cuCantitate = (l: Lucrare) => !!(l.um && l.cantitate);

/** Cât e făcut la sfârșitul zilei n: în unitatea lucrării sau ca nivel din 10. */
export function facut(l: Lucrare, n: number, s: Pick<Santier, 'pornire' | 'notari'>, fara?: number): number {
  let q = s.pornire.stari[l.id] ?? 0;
  if (cuCantitate(l)) {
    for (const x of s.notari) if (x.lucrare === l.id && x.id !== fara && nrZi(x.zi) <= n) q += x.valoare;
    return rotund(q);
  }
  let ultima: Notare | null = null;
  for (const x of s.notari) {
    if (x.lucrare !== l.id || x.id === fara || nrZi(x.zi) > n) continue;
    if (!ultima || x.zi > ultima.zi || (x.zi === ultima.zi && x.id > ultima.id)) ultima = x;
  }
  return ultima ? ultima.valoare : q;
}

/** Partea făcută, între 0 și 1. Ce trece peste cantitate nu ridică procentul. */
export const parte = (l: Lucrare, n: number, s: Pick<Santier, 'pornire' | 'notari'>) =>
  Math.min(1, Math.max(0, facut(l, n, s) / total(l)));

/** Cât cere graficul la sfârșitul zilei n, între 0 și 1. Zilele libere nu cer nimic, termenul nu se mută. */
export function parteCeruta(l: Lucrare, n: number): number {
  const a = nrZi(l.inceput), b = nrZi(l.sfarsit);
  if (n < a) return 0;
  if (n >= b) return 1;
  const d = zileLucratoare(a, b);
  return d ? zileLucratoare(a, n) / d : 0;
}

/** Cât cântărește o lucrare în total: zilele ei lucrătoare. */
export const greutate = (l: Lucrare) => Math.max(1, zileLucratoare(nrZi(l.inceput), nrZi(l.sfarsit)));

// ---------- toată lucrarea

const medie = (L: Lucrare[], f: (l: Lucrare) => number) => {
  let s = 0, g = 0;
  for (const l of L) { const w = greutate(l); s += w * f(l); g += w; }
  return g ? s / g : 0;
};
export const cerut = (L: Lucrare[], n: number) => medie(L, (l) => parteCeruta(l, n));
export const realizat = (s: Santier, n: number) => medie(s.lucrari, (l) => parte(l, n, s));

/**
 * Zile lucrătoare față de grafic: plus = întârziere, minus = avans.
 * Caută ziua în care graficul cerea exact cât e făcut acum și numără zilele până azi.
 */
export function intarziere(L: Lucrare[], real: number, n: number): number {
  if (!L.length) return 0;
  const acum = cerut(L, n);
  if (Math.abs(real - acum) < 1e-7) return 0;
  const a = Math.min(...L.map((l) => nrZi(l.inceput))), b = Math.max(...L.map((l) => nrZi(l.sfarsit)));
  if (real < acum) {
    let z = Math.min(n, b);
    while (z >= a && cerut(L, z) > real + EPS) z--;
    const p0 = cerut(L, z), p1 = cerut(L, z + 1);
    const loc = index(z) + (p1 - p0 > EPS ? ((real - p0) / (p1 - p0)) * (index(z + 1) - index(z)) : 0);
    return Math.max(0, index(n) - loc);
  }
  let z = Math.max(n, a - 1);
  while (z < b && cerut(L, z) < real - EPS) z++;
  const p0 = cerut(L, z - 1), p1 = cerut(L, z);
  const loc = index(z) - (p1 - p0 > EPS ? ((p1 - real) / (p1 - p0)) * (index(z) - index(z - 1)) : 0);
  return Math.min(0, index(n) - loc);
}

const zileIntregi = (z: number) => Math.sign(z) * Math.round(Math.abs(z));

export type Fel = 'gata' | 'tarziu' | 'bine' | 'urmeaza';
export type StareLucrare = { fel: Fel; zile: number };

/** Sub două zile nu e întârziere. La lucrările cu niveluri, un nivel întreg e marja. */
export function stare(l: Lucrare, n: number, s: Pick<Santier, 'pornire' | 'notari'>): StareLucrare {
  const p = parte(l, n, s);
  if (p >= 1 - EPS) return { fel: 'gata', zile: 0 };
  const z = intarziere([l], p, n);
  const prag = cuCantitate(l) ? 1.5 : Math.max(1.5, greutate(l) / 10);
  if (z >= prag - EPS) return { fel: 'tarziu', zile: zileIntregi(z) };
  if (p === 0 && n < nrZi(l.inceput)) return { fel: 'urmeaza', zile: 0 };
  return { fel: 'bine', zile: z <= -prag ? zileIntregi(z) : 0 };
}

export function stareTotala(s: Santier, n: number) {
  const real = realizat(s, n), plan = cerut(s.lucrari, n), z = intarziere(s.lucrari, real, n);
  return { real, plan, zile: Math.abs(z) < 1.5 ? 0 : zileIntregi(z) };
}

/** Lucrările la care se lucrează acum: începute în grafic sau pe teren și neterminate la începutul zilei. */
export const inLucru = (s: Santier, n: number) =>
  s.lucrari
    .filter((l) => parte(l, n - 1, s) < 1 - EPS && (nrZi(l.inceput) <= n || facut(l, n, s) > 0))
    .sort((a, b) => (a.sfarsit < b.sfarsit ? -1 : a.sfarsit > b.sfarsit ? 1 : 0));

/** Cât trebuie făcut pe zi, de azi până la termen. Se socotește de dimineață, ca să nu fugă ținta când notezi. */
export function tinta(l: Lucrare, n: number, s: Pick<Santier, 'pornire' | 'notari'>) {
  const ramas = Math.max(0, rotund(total(l) - facut(l, n - 1, s)));
  const zile = zileLucratoare(n, nrZi(l.sfarsit)), x = ramas / zile, pas = x < 10 && l.um !== 'buc' ? 10 : 1;
  return { ramas, zile, peZi: cuCantitate(l) && ramas > 0 && zile >= 5 ? Math.ceil(x * pas - EPS) / pas : null };
}

/** Cât a cerut graficul și cât s-a făcut între două zile, inclusiv. */
export const perioada = (s: Santier, a: number, b: number) => ({
  plan: cerut(s.lucrari, b) - cerut(s.lucrari, a - 1),
  real: realizat(s, b) - realizat(s, a - 1),
});

/** Notările unei zile, câte un rând pe lucrare. Cantitățile se adună, la niveluri rămâne ultimul. */
export function peZi(s: Santier, zi: string): { lucrare: Lucrare; valoare: number }[] {
  const m = new Map<string, number>();
  for (const x of [...s.notari].sort((a, b) => a.id - b.id)) {
    if (x.zi !== zi) continue;
    const l = s.lucrari.find((y) => y.id === x.lucrare);
    if (l) m.set(l.id, cuCantitate(l) ? rotund((m.get(l.id) ?? 0) + x.valoare) : x.valoare);
  }
  return [...m].map(([id, valoare]) => ({ lucrare: s.lucrari.find((y) => y.id === id)!, valoare }));
}

// ---------- scris și citit numere

/** 1200.5 devine 1.200,5 */
export function numar(x: number, zecimale?: number): string {
  const v = Math.abs(x), t = zecimale === undefined ? String(rotund(v)) : v.toFixed(zecimale);
  const [i, z] = t.split('.');
  return (x < 0 && Number(t) !== 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+$)/g, '.') + (z ? ',' + z : '');
}
export const procent = (x: number) => numar(Math.min(x < 1 - EPS ? 0.999 : 1, x) * 100, 1) + '%';

/** „36,5”, „36.5”, „1.200,5” și „1.200”. Întoarce null dacă nu e un număr. */
export function citesteNumar(t: string): number | null {
  let s = t.replace(/\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d*\.?\d*$/.test(s) || !/\d/.test(s)) return null;
  const x = rotund(Number(s));
  return Number.isFinite(x) ? x : null;
}

// ---------- cuvinte

const LUNI = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const SCURT = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const ZILE = ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'];
export const luna = (n: number) => LUNI[new Date(n * 864e5).getUTCMonth()];
export const lunaScurt = (n: number) => SCURT[new Date(n * 864e5).getUTCMonth()];
export const dataScurta = (n: number) => `${new Date(n * 864e5).getUTCDate()} ${lunaScurt(n)}`;
export const dataLunga = (n: number) => `${ZILE[ziSaptamana(n)]}, ${new Date(n * 864e5).getUTCDate()} ${luna(n)}`;
export const numeZi = (n: number, azi: number) => (n === azi ? 'Azi' : n === azi - 1 ? 'Ieri' : dataLunga(n)[0].toUpperCase() + dataLunga(n).slice(1));
export const nrZile = (n: number) => (n === 1 ? '1 zi' : n % 100 > 0 && n % 100 < 20 ? `${n} zile` : `${n} de zile`);
export const verdict = (zile: number) => (zile > 0 ? `${nrZile(zile)} întârziere` : zile < 0 ? `${nrZile(-zile)} în avans` : 'La timp');
export const cat = (l: Lucrare, v: number) => (cuCantitate(l) ? `${numar(v)} ${l.um}` : `${v} din 10`);

/** Mesajul de seară, gata de trimis. */
export function raport(nume: string, s: Santier, zi: string): string {
  const n = nrZi(zi), t = stareTotala(s, n), randuri = peZi(s, zi);
  return [
    `${nume}, ${dataLunga(n)}`,
    '',
    ...(randuri.length
      ? randuri.map(({ lucrare: l, valoare }) => `• ${l.nume}, ${l.loc}: ${cat(l, valoare)}${cuCantitate(l) ? '' : ' gata'}`)
      : ['Nimic notat.']),
    '',
    `Gata din toată lucrarea: ${procent(t.real)}. Graficul cere ${procent(t.plan)}.`,
    `${verdict(t.zile)}.`,
  ].join('\n');
}

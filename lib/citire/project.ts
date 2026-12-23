import { nrZi, textZi } from '../calcule.ts';
import type { DocGrafic, RandGrafic } from './tipuri.ts';

// Graficul din Microsoft Project, citit direct din fișier: .mpp (Project 2007 și mai nou) sau XML („Salvare ca” > XML).
// Formatul .mpp nu e publicat de Microsoft. Așezarea câmpurilor e luată din proiectul liber MPXJ și verificată cu el.

const XML = 'În Project alege „Salvare ca”, tipul „Format XML”, și încarcă fișierul nou.';
const STRAIN = 'Acesta nu e un grafic Microsoft Project. Alege fișierul .mpp sau .xml salvat din Project.';
const VECHI = `Graficul e făcut cu o versiune de Project pe care nu o pot citi. ${XML}`;
const PAROLA = 'Graficul are parolă și nu îl pot deschide. Scoate parola în Project și salvează-l din nou.';
const STRICAT = `Graficul nu s-a putut citi, fișierul pare stricat. ${XML}`;
const GOL = 'Graficul nu are nicio lucrare cu date. Verifică fișierul în Project și încarcă-l din nou.';

/** Un moment din Project: ziua și minutele de la miezul nopții. */
type Moment = { zi: number; min: number };
type Sarcina = {
  uid: number; nr: number; nume: string; nivel: number; inceput: Moment | null; sfarsit: Moment | null;
  gata: number; activ: boolean; extern: boolean;
};

/** Citește graficul. Orice nu merge ajunge la om ca o propoziție care spune ce să facă. */
export function citesteProject(octeti: Uint8Array): DocGrafic {
  try { return citeste(octeti); } catch (e) {
    const m = e instanceof Error ? e.message : '';
    throw new Error([STRAIN, VECHI, PAROLA, GOL].includes(m) ? m : STRICAT);
  }
}

function citeste(b: Uint8Array): DocGrafic {
  if (b.length > 512 && b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) return citesteMpp(b);
  if (b[0] === 0x4d && b[1] === 0x50 && b[2] === 0x58) throw new Error(VECHI); // MPX
  const inceput = text(b.subarray(0, 4096));
  if (!/^\s*</.test(inceput)) throw new Error(STRAIN);
  return citesteXml(text(b));
}

/** Partea comună: scoate titlul, sare rândurile care nu sunt lucrări și pune zilele. */
function document(S: Sarcina[], titlu: string): DocGrafic {
  const sumar = S.find((s) => s.uid === 0 && s.nr === 0) ?? null;
  const baza = sumar ? sumar.nivel : 0;
  // Dacă toate ar fi inactive, semnul a fost citit greșit, nu e un grafic fără lucrări.
  const toate = S.every((s) => s === sumar || !s.activ);
  const randuri: RandGrafic[] = [];
  // De la coadă, ca să se știe ce a rămas sub fiecare rând.
  for (let i = S.length - 1, jos = 0; i >= 0; i--) {
    const s = S[i], a = s.inceput ?? s.sfarsit, z = s.sfarsit ?? s.inceput;
    if (s === sumar || s.extern || (!s.activ && !toate) || !a || !z) continue;
    const grup = jos > s.nivel;
    if (!s.nume && !grup) continue; // rând lăsat gol ca spațiu între lucrări: Project îi pune singur date
    jos = s.nivel;
    // Un sfârșit la ora 00:00 înseamnă că ultima zi de lucru a fost cea dinainte.
    const ultima = z.min === 0 && z.zi > a.zi ? z.zi - 1 : z.zi;
    randuri.push({
      id: String(s.uid), nume: s.nume || 'Fără nume', nivel: Math.max(1, s.nivel - baza),
      inceput: textZi(a.zi), sfarsit: textZi(Math.max(a.zi, ultima)),
      grup, gata: Math.min(1, Math.max(0, s.gata / 100)),
    });
  }
  if (!randuri.length) throw new Error(GOL);
  return { titlu: sumar?.nume || titlu, randuri: randuri.reverse() };
}

const curat = (s: string) => s.replace(/[\s\u0000-\u001f]+/g, ' ').trim();

// ---------- .mpp

const u16 = (b: Uint8Array, i: number) => (i + 2 <= b.length ? b[i] | (b[i + 1] << 8) : 0);
const i32 = (b: Uint8Array, i: number) => (i + 4 <= b.length ? b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24) : 0);

function utf16(b: Uint8Array, i: number, mare = false, stop = true): string {
  const buc: string[] = [];
  let v: number[] = [];
  for (; i + 1 < b.length; i += 2) {
    const c = mare ? (b[i] << 8) | b[i + 1] : b[i] | (b[i + 1] << 8);
    if (!c && stop) break;
    v.push(c);
    if (v.length === 4096) { buc.push(String.fromCharCode(...v)); v = []; }
  }
  return buc.join('') + String.fromCharCode(...v);
}

const ZI0 = nrZi('1983-12-31');
/** Zecimi de minut, apoi zile de la 31.12.1983. */
function moment(b: Uint8Array | null, i: number): Moment | null {
  if (!b || i < 0 || i + 4 > b.length) return null;
  const zile = u16(b, i + 2), t = u16(b, i);
  if (zile <= 1 || zile === 65535 || (zile < 100 && t !== 65535 && t % 10)) return null; // „NA” în Project
  return { zi: ZI0 + zile, min: t === 65535 ? 0 : Math.floor(t / 10) };
}
const dupa = (a: Moment, b: Moment) => a.zi - b.zi || a.min - b.min;

/** Proprietățile: numărul lor la octetul 12, apoi mărime, cheie, ceva necunoscut și valoarea, aliniată la doi octeți. */
function proprietati(b: Uint8Array): Map<number, Uint8Array> {
  const m = new Map<number, Uint8Array>();
  let i = 16;
  for (let n = u16(b, 12); n > 0 && i + 12 <= b.length; n--) {
    const marime = i32(b, i), cheie = i32(b, i + 4);
    i += 12;
    if (marime < 1 || i + marime > b.length) break;
    m.set(cheie, b.subarray(i, i + marime));
    i += marime + (marime % 2);
  }
  return m;
}
const P = { parola: 893386752, cod: 893386759, protectie: 893386756, harta: [131092, 50331668], titlu: 37748744 };

/** Unde stă fiecare câmp: în blocul fix 0 sau 1, la o distanță de început, sau în datele de lungime variabilă. */
type Loc = { bloc: number; la: number };
const VAR = -1;
type Harta = { camp: Map<number, Loc>; maxim: number };
const TASK = 0x0b40;
const C = {
  nume: 14, constrangere: 17, nr: 23, gata: 32, inceput: 35, sfarsit: 36, inceputTarziu: 39, sfarsitTarziu: 40, nivelVechi: 85, uid: 86,
  nivel: 249, extern: 255, inceputManual: 1283, sfarsitManual: 1284,
};

function hartaCampurilor(props: Map<number, Uint8Array>, v14: boolean): Harta {
  const b = P.harta.map((k) => props.get(k)).find(Boolean);
  const camp = new Map<number, Loc>();
  if (!b) {
    const fix: [number, number][] = v14
      ? [[C.uid, 0], [C.nr, 4], [C.inceputTarziu, 12], [C.nivel, 40], [C.constrangere, 56], [C.inceput, 64], [C.sfarsit, 68], [C.gata, 90], [C.sfarsitTarziu, 110]]
      : [[C.uid, 0], [C.nr, 4], [C.inceputTarziu, 12], [C.nivel, 40], [C.constrangere, 80], [C.inceput, 88], [C.sfarsit, 92], [C.gata, 122], [C.sfarsitTarziu, 152]];
    for (const [k, la] of fix) camp.set(k, { bloc: 0, la });
    if (v14) { camp.set(C.inceputManual, { bloc: 1, la: 50 }); camp.set(C.sfarsitManual, { bloc: 1, la: 54 }); }
    return { camp, maxim: 0 };
  }
  let bloc = 0, ultim = 0, maxim = 0;
  for (let i = 0; i + 28 <= b.length; i += 28) {
    const la = u16(b, i + 4), cheie = u16(b, i + 12), fel = u16(b, i + 20);
    if (fel === 0x0b || fel === 0x64) continue; // semne pe biți, ținute în altă parte
    const fix = la !== 65535;
    if (fix) {
      if (la < ultim) bloc++; // distanțele o iau de la capăt: începe blocul următor
      ultim = la;
      if (bloc === 0) maxim = Math.max(maxim, la + 2);
    }
    if (u16(b, i + 14) === TASK) camp.set(cheie, { bloc: fix ? bloc : VAR, la });
  }
  return { camp, maxim };
}

const MAGIC = 0xfadfadba | 0;

/** Un bloc fix și tabelul lui: rândul i din tabel spune, la octetul 4, unde începe rândul i din bloc. */
function blocFix(meta: Uint8Array, date: Uint8Array, marime: number) {
  if (i32(meta, 0) !== MAGIC) throw new Error(STRICAT);
  const n = Math.floor((meta.length - 16) / marime);
  const semne = (i: number) => meta.subarray(16 + i * marime, 16 + (i + 1) * marime);
  const la = (i: number) => i32(semne(i), 4);
  const rand = (i: number): Uint8Array | null => {
    const a = la(i);
    if (a < 0 || a >= date.length) return null;
    const m = i + 1 < n ? la(i + 1) - a : date.length - a;
    return m ? date.subarray(a, m < 0 ? date.length : Math.min(date.length, a + m)) : null;
  };
  return { n, semne, la, rand };
}

/** Mărimea unui rând din al doilea tabel diferă de la o versiune la alta. O alegem pe cea care dă tot atâtea rânduri. */
function marimeTabel2(meta: Uint8Array, randuri: number): number {
  const d = meta.length - 16, n = i32(meta, 8), M = [92, 93, 94, 95, 96].filter((m) => d % m === 0);
  return M.find((m) => d / m === randuri) ?? M.filter((m) => n * m <= d).sort((a, b) => b - a)[0] ?? 92;
}

/**
 * Un .mpp e un mic disc: sectoare legate în lanț și un arbore de dosare. Cititorul din xlsx (CFB) se blochează
 * pentru totdeauna când un lanț stricat se închide în cerc, așa că aici fiecare drum are un capăt.
 */
function disc(b: Uint8Array) {
  const S = 1 << u16(b, 30), MINI = 64;
  if (S !== 512 && S !== 4096) throw new Error(STRICAT);
  const la = (s: number) => (s + 1) * S;
  const fat = Array.from({ length: 109 }, (_, i) => i32(b, 76 + i * 4));
  for (let d = i32(b, 68); d >= 0 && la(d) + S <= b.length && fat.length < b.length / S + 109; d = i32(b, la(d) + S - 4))
    for (let i = 0; i < S - 4; i += 4) fat.push(i32(b, la(d) + i));
  const urm = (s: number) => {
    const f = fat[Math.floor((s * 4) / S)] ?? -1, i = la(f) + ((s * 4) % S);
    if (f < 0 || i + 4 > b.length) throw new Error(STRICAT);
    return i32(b, i);
  };
  /** n octeți din lanțul care începe la s. null dacă lanțul se rupe: fișier descărcat pe jumătate. */
  const lant = (s: number, n: number, din = b, unde = la, pas = S, apoi = urm): Uint8Array | null => {
    if (n < 0 || n > din.length) return null;
    const r = new Uint8Array(n);
    for (let i = 0; i < n; i += pas, s = apoi(s)) {
      const a = unde(s), m = Math.min(pas, n - i);
      if (s < 0 || a + m > din.length) return null;
      r.set(din.subarray(a, a + m), i);
    }
    return r;
  };
  const intrari: number[] = [];
  for (let s = i32(b, 48); s >= 0; s = urm(s)) {
    if (la(s) + S > b.length || intrari.length * 128 > b.length) throw new Error(STRICAT);
    for (let i = 0; i < S; i += 128) intrari.push(la(s) + i);
  }
  if (!intrari.length) throw new Error(STRICAT);
  const locuri = new Map<string, number>(), vazut = new Set<number>(), deVazut: [number, string][] = [[i32(b, intrari[0] + 76), '']];
  for (let x; (x = deVazut.pop()); ) {
    const e = intrari[x[0]];
    if (e === undefined || vazut.has(e)) continue;
    vazut.add(e);
    const nume = x[1] + utf16(b.subarray(e, e + 64), 0) + (b[e + 66] === 2 ? '' : '/');
    locuri.set(nume, e);
    deVazut.push([i32(b, e + 68), x[1]], [i32(b, e + 72), x[1]], [i32(b, e + 76), nume]);
  }
  const mic = lant(i32(b, intrari[0] + 116), i32(b, intrari[0] + 120)), micFat = lant(i32(b, 60), i32(b, 64) * S);
  return {
    are: (d: string) => [...locuri.keys()].some((k) => k.startsWith(d)),
    citeste: (cale: string): Uint8Array | null => {
      const e = locuri.get(cale);
      if (e === undefined) return null;
      const s = i32(b, e + 116), n = i32(b, e + 120);
      if (n >= 4096) return lant(s, n);
      return n && mic && micFat ? lant(s, n, mic, (x) => x * MINI, MINI, (x) => (x * 4 + 4 > micFat.length ? -1 : i32(micFat, x * 4))) : n ? null : new Uint8Array(0);
    },
  };
}

function citesteMpp(octeti: Uint8Array): DocGrafic {
  const { are, citeste: fisier } = disc(octeti);
  if (are('EncryptedPackage') || are('\u0006DataSpaces')) throw new Error(PAROLA);
  const v14 = are('   114/'), app = fisier('\u0001CompObj') ?? new Uint8Array(0);
  let aplicatie = '';
  for (let i = 32; i < 32 + i32(app, 28) && app[i]; i++) aplicatie += String.fromCharCode(app[i]);
  if (!v14 && !are('   112/')) throw new Error(/Project/.test(aplicatie) || are('   19/') || are('   1/') || are('Props') ? VECHI : STRAIN);
  const flux = (cale: string) => {
    const x = fisier(cale);
    if (!x) throw new Error(STRICAT);
    return x;
  };

  const sus = proprietati(flux(v14 ? 'Props14' : 'Props12'));
  const parola = sus.get(P.parola)?.[0] ?? 0;
  // La 2010 și mai nou, semnul fără descrierea parolei înseamnă că fișierul se deschide liber.
  if (parola & 1 && (!v14 || sus.has(P.protectie))) throw new Error(PAROLA);
  const dir = v14 ? '   114/' : '   112/';
  let pr = flux(dir + 'Props');
  if (parola) {
    // Parola numai pentru scriere: proprietățile sunt acoperite cu un singur octet.
    const cod = sus.get(P.cod)?.[0] ?? 0, masca = cod ? 0xff - cod : 0;
    pr = pr.map((x) => x ^ masca);
  }
  const props = proprietati(pr), harta = hartaCampurilor(props, v14), t = dir + 'TBkndTask/';
  const versiune = Number(/Project.(\d+)/.exec(aplicatie)?.[1] ?? 0);

  // Datele variabile: din tabel ne trebuie doar numele și legătura cu alt proiect.
  const vm = flux(t + 'VarMeta'), v2 = flux(t + 'Var2Data');
  if (i32(vm, 0) !== MAGIC && i32(vm, 0) !== 0) throw new Error(STRICAT);
  const variabile = new Map<number, Map<number, number>>();
  for (let i = 24, n = i32(vm, 8); n > 0 && i + 12 <= vm.length; i += 12, n--) {
    const uid = i32(vm, i), camp = u16(vm, i + 8);
    let m = variabile.get(uid);
    if (!m) variabile.set(uid, (m = new Map()));
    m.set(camp, i32(vm, i + 4));
  }
  const variabil = (uid: number, camp: number): Uint8Array | null => {
    const la = variabile.get(uid)?.get(camp);
    if (la === undefined || la < 0 || la + 4 > v2.length) return null;
    const m = i32(v2, la);
    return m < 0 || la + 4 + m > v2.length ? null : v2.subarray(la + 4, la + 4 + m);
  };

  const B1 = blocFix(flux(t + 'FixedMeta'), flux(t + 'FixedData'), 47);
  const meta2 = flux(t + 'Fixed2Meta');
  const B2 = blocFix(meta2, flux(t + 'Fixed2Data'), v14 ? marimeTabel2(meta2, B1.n) : 86);

  const la = (k: number) => { const x = harta.camp.get(k); return x && x.bloc === 0 ? x.la : -1; };
  const uidLa = Math.max(0, la(C.uid)), nrLa = la(C.nr) < 0 ? 4 : la(C.nr);
  const nivelLa = la(C.nivel) >= 0 ? la(C.nivel) : la(C.nivelVechi), gataLa = la(C.gata), constrLa = la(C.constrangere);
  if (nivelLa < 0) throw new Error(STRICAT);

  // Același rând apare uneori de mai multe ori, cu resturi din versiuni vechi. Mergem de la coadă, ultimul scris e cel bun.
  // Primele trei rânduri nu sunt lucrări. −1 = șters.
  const loc = new Map<number, number>();
  for (let i = B1.n - 1; i > 2; i--) {
    const d = B1.rand(i);
    if (!d || !B2.rand(i)) continue;
    const semne = i32(B1.semne(i), 0);
    if (semne & 2) {
      const uid = u16(d, 0);
      if (!v14 || !loc.has(uid)) loc.set(uid, -1);
    } else if (d.length === 16) {
      const uid = i32(d, 0);
      if (!loc.has(uid)) loc.set(uid, i);
    } else if (d.length * 100 > harta.maxim * 75) {
      const uid = i32(d, uidLa);
      if (!loc.has(uid) || (variabile.has(uid) && !(semne & 4))) loc.set(uid, i);
    }
  }

  // Rândurile lipite de altele goale iau semnele de la primul dintre ele.
  const dublura = (B: typeof B1, i: number) => !B.rand(i - 1) && B.la(i - 1) === B.la(i);
  type Ordonat = { s: Sarcina | null; nr: number; sus: number; jos: number };
  const cu: Ordonat[] = [], fara: Ordonat[] = [], peNr = new Map<number, Ordonat>();
  const nule = new Set<number>();
  const gol = (nr: number) => { if (!nule.has(nr)) { nule.add(nr); fara.push({ s: null, nr, sus: 0, jos: 0 }); } };

  for (const uid of [...loc.keys()].sort((a, b) => a - b)) {
    const i = loc.get(uid)!;
    if (i < 0) continue;
    const d = B1.rand(i)!, d2 = B2.rand(i);
    if (d.length === 16) { gol(i32(d, 4)); continue; }
    const nr = i32(d, nrLa), alt = peNr.get(nr);
    if (alt && !variabile.has(uid)) continue; // fantomă pe numărul unei lucrări adevărate
    let k = i;
    while (v14 && k > 3 && dublura(B1, k) && dublura(B2, k) && !(i32(B1.semne(k - 1), 0) & 6)) k--;
    const s2 = B2.semne(k), numeB = variabil(uid, C.nume);
    const timp = (camp: number) => { const x = harta.camp.get(camp); return x && x.bloc >= 0 ? moment(x.bloc ? d2 : d, x.la) : null; };

    let inceput = timp(C.inceput), sfarsit = timp(C.sfarsit), activ = true;
    if (v14) {
      const nou = versiune > 14;
      activ = !!(s2[8] & (nou ? 0x40 : 0x04));
      const manual = !!(s2[8] & (nou ? 0x80 : 0x08));
      if (manual) { inceput = timp(C.inceputManual) ?? inceput; sfarsit = timp(C.sfarsitManual) ?? sfarsit; }
      else { inceput ??= timp(C.inceputManual); sfarsit ??= timp(C.sfarsitManual); }
    }
    const constr = constrLa < 0 ? 0 : u16(d, constrLa), t1 = timp(C.inceputTarziu), t2 = timp(C.sfarsitTarziu);
    if (constr === 1) { // cât mai târziu
      if (inceput && t1 && dupa(inceput, t1) < 0) inceput = t1;
      if (sfarsit && t2 && dupa(sfarsit, t2) < 0) sfarsit = t2;
    } else if ((constr === 5 || constr === 7) && inceput && sfarsit && t2 && dupa(sfarsit, inceput) < 0) sfarsit = t2;

    if (!numeB && (!inceput || !sfarsit)) { gol(nr); continue; }
    const e = variabil(uid, C.extern), proc = gataLa < 0 ? 0 : u16(d, gataLa);
    const o: Ordonat = {
      nr, sus: d2 && d2.length >= 24 ? i32(d2, 20) : 0, jos: d2 && d2.length >= 24 ? i32(d2, 16) >>> 0 : 0,
      s: {
        uid, nr, nume: numeB ? curat(utf16(numeB, 0)) : '', nivel: u16(d, nivelLa), inceput, sfarsit,
        gata: proc <= 100 ? proc : 0, activ, extern: !!e && e.length >= 4 && i32(e, 0) !== 0,
      },
    };
    if (alt && !alt.s!.nume) alt.s = null;
    peNr.set(nr, o);
    (d2 && d2.length >= 24 ? cu : fara).push(o);
  }

  // Numărul rândului poate fi greșit în fișier. Ordinea bună e cea din al doilea bloc, iar rândurile goale se pun între ele, la numărul lor.
  cu.sort((a, b) => a.sus - b.sus || a.jos - b.jos || a.nr - b.nr);
  fara.sort((a, b) => a.nr - b.nr);
  const S: Sarcina[] = [];
  let i = 0, j = 0;
  for (let n = loc.has(0) ? 0 : 1; i < cu.length || j < fara.length; n++) {
    const o = j < fara.length && (fara[j].nr <= n || i >= cu.length) ? fara[j++] : cu[i++];
    if (o.s) S.push({ ...o.s, nr: o.s.uid === 0 ? 0 : n });
  }
  const titlu = props.get(P.titlu);
  return document(S, titlu ? curat(utf16(titlu, 0)) : '');
}

// ---------- XML

function text(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xfe) return utf16(b, 2, false, false);
  if (b[0] === 0xfe && b[1] === 0xff) return utf16(b, 2, true, false);
  return new TextDecoder().decode(b).replace(/^\uFEFF/, '');
}

const SEMNE = new Map([['lt', '<'], ['gt', '>'], ['amp', '&'], ['quot', '"'], ['apos', "'"]]);
const descifrat = (s: string) =>
  s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (t, h, z, n) => {
    if (n) return SEMNE.get(n) ?? t;
    const c = h ? parseInt(h, 16) : Number(z);
    return c <= 0x10ffff ? String.fromCodePoint(c) : t;
  });

function momentXml(s: string | undefined): Moment | null {
  const m = /^\s*(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?/.exec(s ?? '');
  return m && textZi(nrZi(m[1])) === m[1] ? { zi: nrZi(m[1]), min: Number(m[2] ?? 12) * 60 + Number(m[3] ?? 0) } : null;
}

function citesteXml(x: string): DocGrafic {
  const S: Sarcina[] = [], doc: Record<string, string> = {}, cale: string[] = [];
  // Ce nu se închide merge până la capăt, altfel un fișier stricat ar fi căutat de la început la fiecare semn.
  const re = /<!--[\s\S]*?(?:-->|$)|<\?[\s\S]*?(?:\?>|$)|<!\[CDATA\[([\s\S]*?)(?:\]\]>|$)|<(\/?)([\w.:-]+)((?:[^<>"']|"[^"<]*"|'[^'<]*')*?)(\/?)>/g;
  let sarcina: Record<string, string> | null = null, continut = '', de = 0, intreg = false, m: RegExpExecArray | null;
  while ((m = re.exec(x))) {
    continut += descifrat(x.slice(de, m.index)) + (m[1] ?? '');
    de = re.lastIndex;
    if (!m[3]) continue;
    const nume = m[3].slice(m[3].indexOf(':') + 1);
    if (!m[2]) {
      if (!cale.length && nume !== 'Project') throw new Error(STRAIN);
      if (m[5]) continue;
      cale.push(nume);
      continut = '';
      if (cale.length === 3 && nume === 'Task' && cale[1] === 'Tasks') sarcina = {};
      continue;
    }
    // Numai copiii direcți: și planurile vechi sau legăturile din interior au Start, Finish și UID.
    if (cale.length === 4 && sarcina) sarcina[nume] = continut;
    else if (cale.length === 2) doc[nume] = continut;
    else if (cale.length === 3 && sarcina) {
      const s = sarcina, uid = Number(s.UID), nr = Number(s.ID ?? s.UID);
      sarcina = null;
      if (Number.isInteger(uid) && !da(s.IsNull)) {
        S.push({
          uid, nr, nume: curat(s.Name ?? ''), nivel: Number(s.OutlineLevel) || 0,
          inceput: momentXml(s.Start) ?? momentXml(s.ManualStart), sfarsit: momentXml(s.Finish) ?? momentXml(s.ManualFinish),
          gata: Number(s.PercentComplete) || 0, activ: s.Active === undefined || da(s.Active), extern: da(s.ExternalTask),
        });
      }
    }
    cale.pop();
    continut = '';
    intreg = cale.length < 2 && (nume === 'Tasks' || nume === 'Project');
    if (intreg) break; // resursele și alocările de după nu ne trebuie
  }
  if (!intreg) throw new Error(cale.length ? STRICAT : STRAIN);
  S.sort((a, b) => a.nr - b.nr);
  return document(S, curat(doc.Title ?? '') || curat(doc.Name ?? '').replace(/\.(xml|mpp)$/i, ''));
}
const da = (s: string | undefined) => /^\s*(1|true)\s*$/i.test(s ?? '');

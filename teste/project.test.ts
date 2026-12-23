// Citirea graficului din Microsoft Project. Toate datele de aici sunt inventate, fișierele .mpp se construiesc în test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CFB } from 'xlsx';
import { citesteProject } from '../lib/citire/project.ts';
import { nrZi } from '../lib/calcule.ts';

// ---------- un .mpp mic, făcut de mână

const oct = (...v: number[]) => Uint8Array.from(v);
const lipite = (...p: Uint8Array[]) => { const r = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { r.set(x, i); i += x.length; } return r; };
const n16 = (n: number) => oct(n & 255, (n >> 8) & 255);
const n32 = (n: number) => oct(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255);
const sir = (s: string) => lipite(...[...s].flatMap((c) => [...Array(c.length).keys()].map((i) => n16(c.charCodeAt(i)))), n16(0));
const data = (s: string) => lipite(n16((+s.slice(11, 13) * 60 + +s.slice(14, 16)) * 10), n16(nrZi(s.slice(0, 10)) - nrZi('1983-12-31')));
const propr = (o: [number, Uint8Array][]) =>
  lipite(new Uint8Array(12), n16(o.length), n16(0), ...o.flatMap(([k, v]) => [n32(v.length), n32(k), n32(0), v, new Uint8Array(v.length % 2)]));

type Rand = {
  uid: number; nr: number; nume?: string; nivel?: number; start?: string; finish?: string; gata?: number;
  gol?: boolean; sters?: boolean; inactiv?: boolean; manual?: [string, string]; extern?: boolean; tarziu?: [string, string]; ordine?: number;
};
type Fel = { versiune?: number; v12?: boolean; faraHarta?: boolean; parola?: number; hash?: boolean; cod?: number };

function mpp(R: Rand[], { versiune = 16, v12 = false, faraHarta = false, parola = 0, hash = false, cod = 0 }: Fel = {}): Uint8Array {
  // Cu hartă, câmpurile stau altundeva decât de obicei, ca să se vadă că harta chiar e folosită.
  const L = faraHarta
    ? (v12 ? { t1: 12, niv: 40, con: 80, s: 88, f: 92, g: 122, t2: 152 } : { t1: 12, niv: 40, con: 56, s: 64, f: 68, g: 90, t2: 110 })
    : { t1: 60, niv: 20, con: 24, s: 28, f: 32, g: 36, t2: 64 };
  const M = { s: faraHarta ? 50 : 30, f: faraHarta ? 54 : 34 };
  const camp = (id: number, la: number) => lipite(n32(0), n16(la), n16(0), n32(0), n16(id), n16(0x0b40), n32(0), n16(0), n16(0), n32(0));
  const harta = lipite(camp(86, 0), camp(23, 4), camp(249, L.niv), camp(17, L.con), camp(35, L.s), camp(36, L.f), camp(32, L.g), camp(39, L.t1), camp(40, L.t2),
    camp(14, 65535), camp(255, 65535), ...(v12 ? [] : [camp(1283, M.s), camp(1284, M.f)]));
  const m1 = 47, m2 = v12 ? 86 : 94, F1: Uint8Array[] = [], F2: Uint8Array[] = [], T1: Uint8Array[] = [], T2: Uint8Array[] = [], V: Uint8Array[] = [], D: Uint8Array[] = [];
  let a1 = 0, a2 = 0, av = 0;
  const pune = (semne: number, d: Uint8Array, d2: Uint8Array, s2 = 0) => {
    T1.push(lipite(n32(semne), n32(a1), new Uint8Array(m1 - 8))); T2.push(lipite(n32(0), n32(a2), oct(s2), new Uint8Array(m2 - 9)));
    F1.push(d); F2.push(d2); a1 += d.length; a2 += d2.length;
  };
  for (let i = 0; i < 3; i++) pune(0, new Uint8Array(8), new Uint8Array(8));
  const variabil = (uid: number, k: number, v: Uint8Array) => { V.push(lipite(n32(uid), n32(av), n16(k), n16(0))); D.push(n32(v.length), v); av += 4 + v.length; };
  for (const r of R) {
    if (r.gol) { pune(0, lipite(n32(r.uid), n32(r.nr), new Uint8Array(8)), new Uint8Array(8)); continue; }
    const d = new Uint8Array(160), d2 = new Uint8Array(64);
    d.set(n32(r.uid), 0); d.set(n32(r.nr), 4); d.set(n16(r.nivel ?? 1), L.niv); d.set(n16(r.gata ?? 0), L.g);
    if (r.start) d.set(data(r.start), L.s);
    if (r.finish) d.set(data(r.finish), L.f);
    if (r.tarziu) { d.set(n16(1), L.con); d.set(data(r.tarziu[0]), L.t1); d.set(data(r.tarziu[1]), L.t2); }
    if (r.manual) { d2.set(data(r.manual[0]), M.s); d2.set(data(r.manual[1]), M.f); }
    d2.set(n32(r.ordine ?? r.nr * 10), 16);
    const nou = versiune > 14;
    pune(r.sters ? 2 : 0, d, d2, (r.inactiv ? 0 : nou ? 0x40 : 0x04) | (r.manual ? (nou ? 0x80 : 0x08) : 0));
    if (r.nume) variabil(r.uid, 14, sir(r.nume));
    if (r.extern) variabil(r.uid, 255, n32(5));
  }
  const cap = (n: number) => lipite(n32(0xfadfadba), n32(0), n32(n), n32(0));
  const app = `Microsoft.Project ${versiune}.0\0`, dir = v12 ? '   112/' : '   114/', c = CFB.utils.cfb_new();
  const masca = cod ? 0xff - cod : 0;
  const pune2 = (cale: string, x: Uint8Array) => CFB.utils.cfb_add(c, '/' + cale, x);
  pune2('\u0001CompObj', lipite(new Uint8Array(28), n32(app.length), oct(...[...app].map((x) => x.charCodeAt(0)))));
  pune2(v12 ? 'Props12' : 'Props14', propr([[893386752, oct(parola)], [893386759, oct(cod)], ...(hash ? [[893386756, oct(1, 2)] as [number, Uint8Array]] : [])]));
  pune2(dir + 'Props', propr([[37748744, sir('Titlul din proprietăți')], ...(faraHarta ? [] : [[131092, harta] as [number, Uint8Array]])]).map((x) => (parola ? x ^ masca : x)));
  const t = dir + 'TBkndTask/';
  pune2(t + 'VarMeta', lipite(cap(V.length), n32(0), n32(av), ...V)); pune2(t + 'Var2Data', lipite(...D, new Uint8Array(4)));
  pune2(t + 'FixedMeta', lipite(cap(T1.length), ...T1)); pune2(t + 'FixedData', lipite(...F1));
  pune2(t + 'Fixed2Meta', lipite(cap(T2.length), ...T2)); pune2(t + 'Fixed2Data', lipite(...F2));
  return new Uint8Array(CFB.write(c, { type: 'array' }));
}

const CASA: Rand[] = [
  { uid: 0, nr: 0, nume: 'Casă de probă', nivel: 0, start: '2030-03-04 08:00', finish: '2030-04-05 17:00' },
  { uid: 7, nr: 1, nume: 'Fundații', start: '2030-03-04 08:00', finish: '2030-03-15 17:00', gata: 40 },
  { uid: 3, nr: 2, nume: 'Săpătură șanț', nivel: 2, start: '2030-03-04 08:00', finish: '2030-03-08 17:00', gata: 100 },
  { uid: 9, nr: 3, nume: 'Beton\r\nîn fundații', nivel: 2, start: '2030-03-11 08:00', finish: '2030-03-15 17:00' },
  { uid: 12, nr: 4, nume: 'Recepție', start: '2030-04-05 17:00', finish: '2030-04-05 17:00' },
];
const ASTEPTAT = [
  { id: '7', nume: 'Fundații', nivel: 1, inceput: '2030-03-04', sfarsit: '2030-03-15', grup: true, gata: 0.4 },
  { id: '3', nume: 'Săpătură șanț', nivel: 2, inceput: '2030-03-04', sfarsit: '2030-03-08', grup: false, gata: 1 },
  { id: '9', nume: 'Beton în fundații', nivel: 2, inceput: '2030-03-11', sfarsit: '2030-03-15', grup: false, gata: 0 },
  { id: '12', nume: 'Recepție', nivel: 1, inceput: '2030-04-05', sfarsit: '2030-04-05', grup: false, gata: 0 },
];
const nume = (b: Uint8Array) => citesteProject(b).randuri.map((r) => r.nume);

test('.mpp: toate câmpurile, la fiecare versiune, cu sau fără harta câmpurilor', () => {
  for (const fel of [{ versiune: 14 }, { versiune: 15 }, { versiune: 16 }, { faraHarta: true }, { v12: true, versiune: 12 }, { v12: true, versiune: 12, faraHarta: true }])
    assert.deepEqual(citesteProject(mpp(CASA, fel)), { titlu: 'Casă de probă', randuri: ASTEPTAT }, JSON.stringify(fel));
});

test('.mpp: sare rândurile goale, șterse, inactive și din alte proiecte', () => {
  const R: Rand[] = [CASA[0], CASA[1], CASA[2], { uid: 20, nr: 3, gol: true }, { ...CASA[3], nr: 4 }, { ...CASA[4], uid: 21, nr: 5, nume: 'Șters', sters: true },
    { ...CASA[4], uid: 22, nr: 5, nume: 'Inactiv', inactiv: true }, { ...CASA[4], uid: 23, nr: 6, nume: 'Străin', extern: true }, { ...CASA[4], nr: 7 }];
  for (const versiune of [14, 16]) assert.deepEqual(citesteProject(mpp(R, { versiune })).randuri, ASTEPTAT);
});

test('rândurile lăsate goale ca spațiu nu sunt lucrări, chiar dacă Project le-a pus date', () => {
  const gol = { nivel: 2, start: '2029-12-03 08:00', finish: '2029-12-03 17:00' };
  const R: Rand[] = [CASA[0], { ...CASA[1], nr: 1 }, { uid: 40, nr: 2, ...gol }, { ...CASA[2], nr: 3 }, { ...CASA[3], nr: 4 }, { uid: 41, nr: 5, ...gol }, { ...CASA[4], nr: 6 }, { uid: 42, nr: 7, ...gol }];
  // Recepția are sub ea doar un rând gol, deci rămâne lucrare, nu titlu.
  assert.deepEqual(citesteProject(mpp(R)).randuri, ASTEPTAT);
  // Fără nume, dar cu lucrări sub el: rămâne, altfel lucrările ar atârna de altcineva.
  const x = citesteProject(mpp([CASA[0], { ...CASA[1], nume: undefined }, CASA[2]])).randuri;
  assert.deepEqual(x.map((r) => [r.nume, r.grup]), [['Fără nume', true], ['Săpătură șanț', false]]);
});

test('un fișier stricat nu blochează telefonul', () => {
  const bun = mpp(CASA), fat = 512 + 512 * (bun[76] | (bun[77] << 8));
  for (let i = 0; i < 128; i++) { // fiecare sector, pe rând, trimite la el însuși
    const b = bun.slice();
    b.set(n32(i), fat + 4 * i);
    try { citesteProject(b); } catch (e) { assert.match((e as Error).message, /^(Graficul|Acesta) /); }
  }
  for (const s of ['<!--', '<a', '<a b="', '<![CDATA[', '<?']) {
    const t = Date.now();
    assert.throws(() => citesteProject(xml('<Project>' + s.repeat(40000))), /pare stricat/);
    assert.ok(Date.now() - t < 1000, s);
  }
});

test('.mpp: ordinea vine din cheia ascunsă, nu din numărul rândului', () => {
  assert.deepEqual(nume(mpp([CASA[0], { ...CASA[4], nr: 1, ordine: 90 }, { ...CASA[2], nr: 2, ordine: 20 }])), ['Săpătură șanț', 'Recepție']);
});

test('.mpp: datele puse manual, „cât mai târziu” și sfârșitul la miezul nopții', () => {
  const z = (r: Partial<Rand>) => { const x = citesteProject(mpp([CASA[0], { ...CASA[2], ...r }])).randuri[0]; return [x.inceput, x.sfarsit]; };
  assert.deepEqual(z({ manual: ['2030-05-06 08:00', '2030-05-10 17:00'] }), ['2030-05-06', '2030-05-10']);
  assert.deepEqual(z({ tarziu: ['2030-06-03 08:00', '2030-06-07 17:00'] }), ['2030-06-03', '2030-06-07']);
  assert.deepEqual(z({ start: '2030-03-04 00:00', finish: '2030-03-06 00:00' }), ['2030-03-04', '2030-03-05']);
});

test('.mpp: parola la deschidere oprește, parola la scriere nu', () => {
  assert.throws(() => citesteProject(mpp(CASA, { parola: 1, hash: true })), /are parolă/);
  assert.deepEqual(citesteProject(mpp(CASA, { parola: 2, hash: true, cod: 0x35 })).randuri, ASTEPTAT);
});

// ---------- XML

const xml = (s: string) => new TextEncoder().encode(s);
const XML = `\uFEFF<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Project xmlns="http://schemas.microsoft.com/project"><Name>proba.xml</Name><Title>Casă de probă</Title>
<Calendars><Calendar><UID>1</UID><Name>Standard</Name></Calendar></Calendars>
<Tasks>
<Task><UID>0</UID><ID>0</ID><Name>Casă de probă</Name><OutlineLevel>0</OutlineLevel><Start>2030-03-04T08:00:00</Start><Finish>2030-04-05T17:00:00</Finish></Task>
<Task><UID>7</UID><ID>1</ID><Active>1</Active><Name>Fundații</Name><IsNull>0</IsNull><OutlineLevel>1</OutlineLevel><Start>2030-03-04T08:00:00</Start><Finish>2030-03-15T17:00:00</Finish><PercentComplete>40</PercentComplete></Task>
<Task><UID>3</UID><ID>2</ID><Name>Săpătură &#537;an&#x21B;</Name><OutlineLevel>2</OutlineLevel><Start>2030-03-04T08:00:00</Start><Finish>2030-03-08T17:00:00</Finish><PercentComplete>100</PercentComplete>
  <PredecessorLink><PredecessorUID>9</PredecessorUID></PredecessorLink><Baseline><Number>0</Number><Start>2029-01-01T08:00:00</Start><Finish>2029-01-02T17:00:00</Finish></Baseline><Notes/></Task>
<Task><UID>30</UID><ID>3</ID><IsNull>1</IsNull></Task>
<!-- <Task><UID>99</UID></Task> -->
<Task><UID>9</UID><ID>4</ID><Name><![CDATA[Beton în fundații]]></Name><OutlineLevel>2</OutlineLevel><Start>2030-03-11T08:00:00</Start><Finish>2030-03-15T17:00:00</Finish></Task>
<Task><UID>31</UID><ID>5</ID><Active>0</Active><Name>Inactiv</Name><OutlineLevel>1</OutlineLevel><Start>2030-03-11T08:00:00</Start><Finish>2030-03-15T17:00:00</Finish></Task>
<Task><UID>32</UID><ID>6</ID><Name>Străin</Name><ExternalTask>1</ExternalTask><OutlineLevel>1</OutlineLevel><Start>2030-03-11T08:00:00</Start><Finish>2030-03-15T17:00:00</Finish></Task>
<Task><UID>12</UID><ID>7</ID><Name>Recepție</Name><OutlineLevel>1</OutlineLevel><Milestone>1</Milestone><Start>2030-04-05T17:00:00</Start><Finish>2030-04-05T17:00:00</Finish></Task>
</Tasks><Resources><Resource><UID>1</UID><Name>Echipa</Name></Resource></Resources></Project>`;

test('XML: aceleași rânduri ca din .mpp, și cu prefix, și în UTF-16', () => {
  const bun = { titlu: 'Casă de probă', randuri: ASTEPTAT };
  assert.deepEqual(citesteProject(xml(XML)), bun);
  assert.deepEqual(citesteProject(xml(XML.replace(/<(\/?)(?=[A-Z])/g, '<$1p:').replace('xmlns=', 'xmlns:p=').replace('<!p:', '<!'))), bun);
  assert.deepEqual(citesteProject(lipite(...[...XML].map((c) => n16(c.charCodeAt(0))))), bun);
});

test('XML: fără rândul 0, titlul vine din proprietăți sau din numele fișierului', () => {
  const fara = XML.replace(/<Task><UID>0<.*\n/, '');
  assert.deepEqual(citesteProject(xml(fara)), { titlu: 'Casă de probă', randuri: ASTEPTAT });
  assert.equal(citesteProject(xml(fara.replace(/<Title>.*<\/Title>/, ''))).titlu, 'proba');
});

test('ce nu e grafic primește un mesaj pe înțeles', () => {
  const zice = (b: Uint8Array, m: RegExp) => assert.throws(() => citesteProject(b), m);
  zice(new Uint8Array(0), /nu e un grafic Microsoft Project/);
  zice(xml('PK\u0003\u0004 altceva'), /nu e un grafic Microsoft Project/);
  zice(xml('<html><body>x</body></html>'), /nu e un grafic Microsoft Project/);
  zice(xml('<?xml version="1.0"?><Project><Tasks></Tasks></Project>'), /nicio lucrare/);
  zice(xml(XML.slice(0, XML.indexOf('<UID>9<'))), /pare stricat/);
  zice(xml('MPX,Microsoft Project,4.0'), /Salvare ca/);
  const bun = mpp(CASA);
  zice(bun.slice(0, 1500), /pare stricat/);
  const vechi = CFB.utils.cfb_new();
  CFB.utils.cfb_add(vechi, '/   19/Props', new Uint8Array(8));
  zice(new Uint8Array(CFB.write(vechi, { type: 'array' })), /Salvare ca/);
  const p95 = CFB.utils.cfb_new(), app = 'Microsoft Project 4.0\0';
  CFB.utils.cfb_add(p95, '/\u0001CompObj', lipite(new Uint8Array(28), n32(app.length), oct(...[...app].map((x) => x.charCodeAt(0)))));
  zice(new Uint8Array(CFB.write(p95, { type: 'array' })), /Salvare ca/);
  const xls = CFB.utils.cfb_new();
  CFB.utils.cfb_add(xls, '/Workbook', new Uint8Array(8));
  zice(new Uint8Array(CFB.write(xls, { type: 'array' })), /nu e un grafic Microsoft Project/);
});

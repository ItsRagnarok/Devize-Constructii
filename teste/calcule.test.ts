import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../lib/calcule.ts';
import { citesteSantier, graficExemplu } from '../lib/grafic.ts';

const ap = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} nu e ${b}`);
const z = c.nrZi;
// Februarie 2027 nu are sărbători. A: 10 zile, B: 5 zile după A, C: 10 zile pe niveluri.
const L: c.Lucrare[] = [
  { id: 'a', loc: 'Corp 1', nume: 'A', inceput: '2027-02-01', sfarsit: '2027-02-12', um: 'm²', cantitate: 420 },
  { id: 'b', loc: 'Corp 1', nume: 'B', inceput: '2027-02-15', sfarsit: '2027-02-19', um: 'm²', cantitate: 50 },
  { id: 'c', loc: 'Corp 2', nume: 'C', inceput: '2027-02-08', sfarsit: '2027-02-19', um: null, cantitate: null },
];
const n = (id: number, lucrare: string, zi: string, valoare: number): c.Notare => ({ id, lucrare, zi, valoare });
const S = (notari: c.Notare[] = [], stari: Record<string, number> = {}): c.Santier => ({ lucrari: L, pornire: { zi: '2027-02-01', stari }, notari });

test('zile, sărbători, Paște', () => {
  assert.equal(c.textZi(z('2026-12-23')), '2026-12-23');
  assert.equal(c.ziSaptamana(z('2026-12-23')), 2);
  assert.equal(c.zileLucratoare(z('2026-12-24'), z('2027-01-08')), 8); // fără 25 dec, 1, 6 și 7 ian
  assert.ok(c.sarbatori(2027).includes(z('2027-05-02')) && c.sarbatori(2026).includes(z('2026-04-12')));
  assert.equal(c.ziLocala(new Date(2026, 11, 23, 23, 59)), '2026-12-23');
  assert.equal(c.ziLocala(new Date(2026, 11, 24, 0, 1)), '2026-12-24');
});

test('exemplul din specificație: 168 din 420 e 40%, plus 30 e 47%', () => {
  ap(c.parte(L[0], z('2027-02-01'), S([], { a: 168 })), 0.4);
  assert.equal(Math.round(c.parte(L[0], z('2027-02-01'), S([n(1, 'a', '2027-02-01', 30)], { a: 168 })) * 100), 47);
});

test('graficul cere liniar, stă în weekend, e plin la termen', () => {
  ap(c.parteCeruta(L[0], z('2027-01-31')), 0);
  ap(c.parteCeruta(L[0], z('2027-02-01')), 0.1);
  ap(c.parteCeruta(L[0], z('2027-02-05')), 0.5);
  ap(c.parteCeruta(L[0], z('2027-02-07')), 0.5);
  ap(c.parteCeruta(L[0], z('2027-02-12')), 1);
});

test('totalul cântărește după zilele de lucru', () => {
  ap(c.cerut(L, z('2027-02-12')), (10 * 1 + 5 * 0 + 10 * 0.5) / 25);
  ap(c.realizat(S([], { a: 210, c: 4 }), z('2027-02-12')), (10 * 0.5 + 10 * 0.4) / 25);
});

test('peste cantitate se păstrează, dar nu trece de 100%', () => {
  const s = S([n(1, 'b', '2027-02-15', 60)]);
  assert.equal(c.facut(L[1], z('2027-02-15'), s), 60);
  ap(c.parte(L[1], z('2027-02-15'), s), 1);
});

test('nivelurile: contează ultima zi, apoi ultima notare', () => {
  const s = S([n(1, 'c', '2027-02-10', 5), n(2, 'c', '2027-02-09', 3), n(3, 'c', '2027-02-10', 4)], { c: 1 });
  assert.equal(c.facut(L[2], z('2027-02-08'), s), 1);
  assert.equal(c.facut(L[2], z('2027-02-09'), s), 3);
  assert.equal(c.facut(L[2], z('2027-02-10'), s), 4);
  assert.equal(c.facut(L[2], z('2027-02-10'), s, 3), 5);
});

test('întârziere, avans și la timp', () => {
  const l = [L[0]];
  ap(c.intarziere(l, 0.5, z('2027-02-05')), 0);
  ap(c.intarziere(l, 0.3, z('2027-02-05')), 2);
  ap(c.intarziere(l, 0.25, z('2027-02-07')), 2.5);
  ap(c.intarziere(l, 0.7, z('2027-02-05')), -2);
  ap(c.intarziere(l, 0, z('2027-02-05')), 5);
  ap(c.intarziere(l, 0.5, z('2027-02-19')), 10); // termen depășit cu 5 zile
  ap(c.intarziere(l, 0.2, z('2027-01-29')), -2); // început înainte de termen
  assert.deepEqual(c.stare(L[0], z('2027-02-05'), S([], { a: 210 })), { fel: 'bine', zile: 0 });
  assert.deepEqual(c.stare(L[0], z('2027-02-05'), S([], { a: 84 })), { fel: 'tarziu', zile: 3 });
  assert.equal(c.stare(L[1], z('2027-02-05'), S()).fel, 'urmeaza');
  assert.equal(c.stare(L[0], z('2027-02-05'), S([], { a: 420 })).fel, 'gata');
});

test('ținta se socotește de dimineață', () => {
  const s = S([n(1, 'a', '2027-02-01', 100)]);
  assert.deepEqual(c.tinta(L[0], z('2027-02-01'), s), { ramas: 420, zile: 10, peZi: 42 });
  assert.deepEqual(c.tinta(L[0], z('2027-02-02'), s), { ramas: 320, zile: 9, peZi: 36 });
  assert.equal(c.tinta(L[0], z('2027-02-10'), s).peZi, null);
});

test('în lucru: lucrarea terminată azi rămâne pe listă până mâine', () => {
  const s = S([n(1, 'a', '2027-02-02', 420)]);
  assert.deepEqual(c.inLucru(s, z('2027-02-02')).map((l) => l.id), ['a']);
  assert.deepEqual(c.inLucru(s, z('2027-02-03')).map((l) => l.id), []);
  assert.deepEqual(c.inLucru(S([n(1, 'b', '2027-02-02', 5)]), z('2027-02-02')).map((l) => l.id), ['a', 'b']);
});

test('perioada și ziua', () => {
  const s = S([n(1, 'a', '2027-02-02', 42), n(2, 'a', '2027-02-02', 0.5), n(3, 'c', '2027-02-02', 2)], { a: 42 });
  const p = c.perioada(s, z('2027-02-01'), z('2027-02-07'));
  ap(p.plan, (10 * 0.5) / 25); ap(p.real, (10 * (42.5 / 420) + 10 * 0.2) / 25);
  assert.deepEqual(c.peZi(s, '2027-02-02').map((x) => [x.lucrare.id, x.valoare]), [['a', 42.5], ['c', 2]]);
});

test('numere scrise și citite românește', () => {
  assert.equal(c.numar(1200.5), '1.200,5'); assert.equal(c.numar(1234567), '1.234.567'); assert.equal(c.numar(0.1 + 0.2), '0,3');
  assert.equal(c.procent(0.99999), '99,9%'); assert.equal(c.procent(1), '100,0%');
  assert.equal(c.citesteNumar('36,5'), 36.5); assert.equal(c.citesteNumar('36.5'), 36.5);
  assert.equal(c.citesteNumar('1.200,5'), 1200.5); assert.equal(c.citesteNumar('1.200'), 1200);
  for (const x of ['', ',', '1,2,3', 'abc', '-4']) assert.equal(c.citesteNumar(x), null, x);
  assert.equal(c.nrZile(1), '1 zi'); assert.equal(c.nrZile(19), '19 zile'); assert.equal(c.nrZile(20), '20 de zile'); assert.equal(c.nrZile(102), '102 zile');
});

test('raportul', () => {
  const t = c.raport('Hala', S([n(1, 'a', '2027-02-02', 30), n(2, 'c', '2027-02-02', 2)], { a: 42 }), '2027-02-02');
  assert.match(t, /^Hala, marți, 2 februarie\n\n• A, Corp 1: 30 m²\n• C, Corp 2: 2 din 10 gata\n/);
  assert.match(c.raport('Hala', S(), '2027-02-02'), /Nimic notat/);
});

test('șantierul pus în aplicație', () => {
  const e = graficExemplu('2026-12-23');
  assert.deepEqual(citesteSantier(JSON.stringify({ format: 'polyx-santier', ...e })), e);
  for (const rau of ['x', '{}', JSON.stringify({ format: 'polyx-santier', nume: 'A', lucrari: [] })]) assert.throws(() => citesteSantier(rau));
});

test('exemplul arată la fel oricând', () => {
  for (const azi of ['2026-12-23', '2027-01-04', '2027-03-15', '2027-07-04']) {
    const e = graficExemplu(azi), s: c.Santier = { ...e, pornire: { zi: azi, stari: e.stari }, notari: [] }, t = c.stareTotala(s, z(azi));
    assert.ok(t.zile >= 2 && t.zile <= 9, `${azi}: ${t.zile} zile, ${t.real} ${t.plan}`);
    assert.equal(c.inLucru(s, z(azi)).length, 5);
  }
});

test('găsite la verificare: punct zecimal, zecimale în fișier, ținte mici, avans de o zi și jumătate', () => {
  assert.equal(c.citesteNumar('0.125'), 0.13);
  assert.equal(c.citesteNumar('1.200'), 1200);
  const t: c.Lucrare = { id: 't', loc: 'A', nume: 'Armătură', inceput: '2027-02-01', sfarsit: '2027-04-30', um: 't', cantitate: 12.34 };
  const s = { pornire: { zi: '2027-02-01', stari: {} }, notari: [] };
  assert.equal(c.tinta(t, z('2027-02-01'), s).peZi, 0.2);
  assert.equal(c.stare(L[0], z('2027-02-01'), { ...s, pornire: { ...s.pornire, stari: { a: 105 } } }).zile, -2); // 25% la 10%: 1,5 zile
  assert.ok(c.greutate({ ...L[0], inceput: '2023-03-01', sfarsit: '2023-12-15' }) > 150);
});

// C are două articole cu preț și unul fără, D e un articol fără termen.
const A: c.Articol[] = [
  { id: 'b:1', lucrare: 'c', lista: 'L1', nume: 'Gresie', um: 'm²', cantitate: 100, valoare: 3000, executat: 300 },
  { id: 'b:2', lucrare: 'c', lista: 'L1', nume: 'Faianță', um: 'm²', cantitate: 50, valoare: 1000, executat: 0 },
  { id: 'b:3', lucrare: 'c', lista: 'L1', nume: 'Prag', um: 'buc', cantitate: 4, valoare: 0, executat: 0 },
  { id: 'b:4', lucrare: null, lista: 'L2', nume: 'Gard', um: 'm', cantitate: 20, valoare: 800, executat: 0 },
];
const SA = (notari: c.Notare[] = []): c.Santier => ({ ...S(notari, { 'b:1': 10 }), articole: A });

test('articolele dau procentul lucrării, după valoare', () => {
  const zi = z('2027-02-10');
  ap(c.parte(L[2], zi, SA()), (3000 * 0.1) / 6000); // fără preț cântărește cât media, 2000
  const s = SA([n(1, 'b:1', '2027-02-10', 40), n(2, 'b:3', '2027-02-09', 4), n(3, 'c', '2027-02-10', 9)]);
  ap(c.parte(L[2], zi, s), (3000 * 0.5 + 2000) / 6000); // nivelul pus direct pe lucrare nu mai contează
  ap(c.parte(L[2], z('2027-02-09'), s), (3000 * 0.1 + 2000) / 6000);
  assert.equal(c.gaseste(s, 'b:1')?.sfarsit, '2027-02-19');
  assert.equal(c.gaseste(s, 'b:4')?.loc, 'L2');
  assert.equal(c.deNotat(s, L[2]), L[2]);
  assert.equal(c.deNotat({ ...s, articole: [A[0]] }, L[2]).id, 'b:1');
  assert.match(c.raport('Hala', s, '2027-02-10'), /• Gresie, Corp 2: 40 m²/);
});

test('banii: pornesc de la ce scrie în document, cresc cu notările, pot trece peste', () => {
  const s = SA([n(1, 'b:1', '2027-02-10', 40), n(2, 'b:4', '2027-03-02', 25)]);
  assert.deepEqual(c.bani(A, z('2027-02-01'), s), { total: 4800, facut: 300, ramas: 4500 });
  const m = c.bani(A, z('2027-03-31'), s);
  ap(m.facut, 1500 + 1000); ap(m.ramas, 1500 + 1000);
  ap(c.leiPerioada(s, z('2027-02-01'), z('2027-02-28')), 1200);
  ap(c.leiPerioada(s, z('2027-03-01'), z('2027-03-31')), 1000);
  assert.equal(c.inLei(1234567.4), '1.234.567\u00a0lei');
  assert.equal(c.lei({ ...A[2], executat: 70 }, 0, s), 70); // executat fără preț: rămâne cât scrie în document
});

test('cantitatea cu multe zecimale ajunge la 100%', () => {
  const a = { id: 'x', um: 'm²', cantitate: 1240.5249 }, s = { pornire: { zi: '2027-02-01', stari: { x: 1000 } }, notari: [n(1, 'x', '2027-02-02', 240.52)] };
  assert.equal(c.parte(a, z('2027-02-02'), s), 1);
  ap(c.parte({ ...a, cantitate: 0.004 }, 0, { ...s, pornire: { zi: '', stari: { x: 0.001 } } }), 0.25);
});

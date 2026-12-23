import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../lib/calcule.ts';
import { ceFacem, citesteGrafic, graficExemplu } from '../lib/grafic.ts';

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

test('fișierul cu graficul', () => {
  const bun = { format: 'polyx', nume: 'Hala', lucrari: [{ id: 5, loc: 'Corp 1', nume: 'A', inceput: '2027-02-01', sfarsit: '2027-02-12', um: 'm²', cantitate: 10 }, { id: 6, nume: 'B', inceput: '2027-02-01', sfarsit: '2027-02-12' }] };
  const g = citesteGrafic(JSON.stringify(bun));
  assert.equal(g.lucrari[0].id, '5'); assert.equal(g.lucrari[1].um, null);
  for (const rau of ['x', '{}', JSON.stringify({ ...bun, lucrari: [] }), JSON.stringify({ ...bun, lucrari: [bun.lucrari[0], bun.lucrari[0]] }), JSON.stringify({ ...bun, lucrari: [{ ...bun.lucrari[0], sfarsit: '2027-02-31' }] })])
    assert.throws(() => citesteGrafic(rau));
});

test('exemplul arată la fel oricând', () => {
  for (const azi of ['2026-12-23', '2027-01-04', '2027-03-15', '2027-07-04']) {
    const e = graficExemplu(azi), s: c.Santier = { lucrari: e.lucrari, pornire: { zi: azi, stari: e.stari }, notari: [] }, t = c.stareTotala(s, z(azi));
    assert.ok(t.zile >= 2 && t.zile <= 9, `${azi}: ${t.zile} zile, ${t.real} ${t.plan}`);
    assert.equal(c.inLucru(s, z(azi)).length, 5);
  }
});

test('găsite la verificare: punct zecimal, zecimale în fișier, ținte mici, avans de o zi și jumătate', () => {
  assert.equal(c.citesteNumar('0.125'), 0.13);
  assert.equal(c.citesteNumar('1.200'), 1200);
  const g = citesteGrafic(JSON.stringify({ format: 'polyx', nume: 'X', lucrari: [{ id: 't', loc: 'A', nume: 'Armătură', inceput: '2027-02-01', sfarsit: '2027-04-30', um: 't', cantitate: 12.344 }] }));
  assert.equal(g.lucrari[0].cantitate, 12.34);
  const s = { pornire: { zi: '2027-02-01', stari: {} }, notari: [] };
  assert.equal(c.tinta(g.lucrari[0], z('2027-02-01'), s).peZi, 0.2);
  assert.equal(c.stare(L[0], z('2027-02-01'), { ...s, pornire: { ...s.pornire, stari: { a: 105 } } }).zile, -2); // 25% la 10%: 1,5 zile
  assert.ok(c.greutate({ ...L[0], inceput: '2023-03-01', sfarsit: '2023-12-15' }) > 150);
});

test('graficul din aplicație: pus prima dată, lăsat dacă e același, schimbat fără să piardă notările', () => {
  assert.equal(ceFacem([], L), 'pune');
  assert.equal(ceFacem(L, L.map((l) => ({ ...l }))), null);
  assert.equal(ceFacem(L, [{ ...L[0], sfarsit: '2027-02-26' }, L[1]]), 'schimba');
  assert.equal(ceFacem(graficExemplu('2026-12-23').lucrari, L), 'pune'); // exemplul inventat se înlocuiește
});

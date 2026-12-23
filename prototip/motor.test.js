const t = require('node:test'), A = require('node:assert'), M = require('./motor.js'), { exemplu } = require('./date.js');
const azi = '2026-12-23', { faze, log } = exemplu(M, azi), T = M.calcul(faze, log, azi), art = Object.values(T.art);
const I = (s, r) => M.intelege(s, art, r).map((x) => [x.a, x.q]);
t('exemplul din specificație: 168 din 420 = 40%, plus 30 = 47%', () => {
  const f = [{ id: 'f', inceput: azi, final: azi, articole: [{ id: 'x', um: 'm²', cantitate: 420, pret: 238 }] }];
  A.equal(M.calcul(f, [{ a: 'x', d: azi, q: 168 }], azi).p, .4);
  A.equal(Math.round(M.calcul(f, [{ a: 'x', d: azi, q: 198 }], azi).p * 100), 47);
  A.equal(M.calcul(f, [{ a: 'x', d: azi, q: 999 }], azi).p, 1);
});
t('ziua peste contract contribuie doar până la contract', () => {
  const f = [{ id: 'f', articole: [{ id: 'x', cantitate: 100, pret: 1 }] }], l = [{ a: 'x', d: '2026-12-22', q: 90 }, { a: 'x', d: azi, q: 30 }];
  A.ok(Math.abs(M.calcul(f, l, azi).zi(azi) - .1) < 1e-9); A.equal(M.calcul(f, l.slice(0, 1), azi).faze[0].stare, 'fara');
});
t('exemplul respectă procentele de pornire', () => { A.equal(T.art.pereti.exec, Math.round(420 * .37) + 12); A.equal(T.art.stalpi.p, 1); A.ok(log.every((e) => e.q > 0 && e.d <= azi)); });
t('zile, treceri de lună și ora de vară', () => { A.equal(M.plus('2026-12-31', 1), '2027-01-01'); A.equal(M.zile('2027-03-27', '2027-03-29'), 2); A.equal(M.lucratoare('2026-12-21', '2026-12-27'), 5); });
t('numere românești', () => { A.equal(M.numar('1.200,5'), 1200.5); A.equal(M.numar('12,5'), 12.5); A.equal(M.numar('1.200'), 1200); A.equal(M.numar('2.5'), 2.5); A.ok(Number.isNaN(M.numar('ab'))); });
t('mai multe lucruri într-o frază', () => A.deepEqual(I('Am făcut 30 mp gips-carton, 12 m țeavă și 2 uși'), [['pereti', 30], ['teava', 12], ['usi', 2]]));
t('numărul la urmă, zecimale, fără diacritice', () => A.deepEqual(I('peretii de rigips 12,5 m2; tavane 20'), [['pereti', 12.5], ['tavane', 20]]));
t('dictare fără virgule', () => A.deepEqual(I('30 metri pătrați panouri fațadă 15 metri canalizare'), [['panfat', 30], ['canalizare', 15]]));
t('numere în cuvinte', () => A.deepEqual(I('am montat trei uși și două tablouri'), [['usi', 3], ['tablouri', 2]]));
t('am terminat = tot ce a rămas', () => A.deepEqual(I('am terminat canalizarea'), [['canalizare', T.art.canalizare.rest]]));
t('mii', () => A.deepEqual(I('1.200 m cabluri'), [['cabluri', 1200]]));
t('fără cantitate rămâne de completat, necunoscut rămâne necunoscut', () => { A.deepEqual(I('vopsitorie'), [['vopsitorie', null]]); A.deepEqual(I('30 mp xyzw'), [[null, 30]]); A.deepEqual(I('  '), []); A.deepEqual(I('am'), []); });
t('unitatea alege între articole asemănătoare', () => { A.equal(I('20 mp beton')[0][0], 'pavaj'); A.equal(I('20 mc beton')[0][0], 'beton'); });
t('lista zilei: din fazele începute, cu ținte care ajung la termen', () => {
  const L = M.deLucru(faze, log, azi), f = (id) => faze.find((x) => x.id === id);
  A.ok(L.length > 2 && L.length <= 6); A.ok(L.every((x) => x.tinta > 0 && f(x.faza).inceput <= azi)); A.ok(!L.some((x) => ['fundatie', 'electrice', 'platforma'].includes(x.faza)));
  const p = L.find((x) => x.a === 'pereti'); A.equal(p.facut, 12); A.ok(p.tinta * T.faze.find((x) => x.id === 'arhitectura').ramase >= 420 - 155);
});
t('ținta nu se mișcă în timpul zilei', () => {
  const a = M.deLucru(faze, log, azi), b = M.deLucru(faze, [...log, { id: 9e3, a: 'pereti', d: azi, q: 200 }], azi);
  A.deepEqual(a.map((x) => [x.a, x.tinta]), b.map((x) => [x.a, x.tinta])); A.equal(b.find((x) => x.a === 'pereti').facut, 212);
});
t('ținta zilnică', () => { A.equal(M.peZi(6, 8, 'buc'), 1); A.equal(M.peZi(265, 18, 'm²'), 15); A.equal(M.peZi(3, 2, 'm'), 1.5); A.equal(M.peZi(40, 0, 'm'), 40); A.equal(M.peZi(0, 5, 'm'), 0); });

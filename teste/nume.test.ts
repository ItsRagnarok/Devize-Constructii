import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../lib/calcule.ts';
import { contopeste, eNivel, laNivel } from '../lib/contopeste.ts';
import { locLista, numeLista, numeScurte, scurt, seamana } from '../lib/nume.ts';

const art = (id: string, lista: string, nume: string, lucrare: string | null = 'f', cantitate: number | null = 100, um: string | null = '', valoare = 0, executat = 0): c.Articol => ({ id, lista, nume, lucrare, um, cantitate, valoare, executat });
const L = (id: string, loc: string, nume = id): c.Lucrare => ({ id, loc, nume, inceput: '2027-02-01', sfarsit: '2027-02-26', um: null, cantitate: null });
const LISTE = [{ cod: 'OB1', nume: 'CORP C1 - MAGAZIN', obiect: '1' }, { cod: 'OB2', nume: 'CORP C2', obiect: '2' }];
const santier = (articole: c.Articol[], notari: c.Notare[] = []): c.Santier => ({ lucrari: [L('f', 'Fațade', 'Tâmplărie'), L('z', 'Corp 1', 'Finisaje')], articole, notari, pornire: { zi: '2027-02-01', stari: {} }, acte: { liste: LISTE } });

test('numele scurt lasă afară cum se livrează', () => {
  assert.equal(scurt('Glet din ipsos aplicat la tencuieli interioare - material si manopera'), 'Glet din ipsos aplicat la tencuieli interioare');
  assert.equal(scurt('Uși interioare EI 45 glisante, conf. tablou tamplarie - procurare, transport si montaj'), 'Uși interioare EI 45 glisante');
  assert.equal(scurt('Balustrada metalica - dimensiuni si culoare conform planse'), 'Balustrada metalica');
  for (const x of ['Transport moloz la 10 km', 'Procurare și montaj pompă', 'Săpătură mecanică', 'Beton (inclusiv pompă)']) assert.ok(scurt(x).length >= 5 && x.startsWith(scurt(x)), x);
  assert.equal(scurt('Transport moloz la 10 km'), 'Transport moloz la 10 km');
});

test('două articole diferite din aceeași listă nu ajung să arate la fel', () => {
  const m = numeScurte([art('a', 'OB1', 'Săpătură manuală, inclusiv transport 5 km'), art('b', 'OB1', 'Săpătură manuală, inclusiv transport 10 km'), art('c', 'OB2', 'Săpătură manuală, inclusiv transport 5 km')]);
  assert.deepEqual([m.get('a'), m.get('b')], ['5 km · Săpătură manuală', '10 km · Săpătură manuală']);
  assert.equal(m.get('c'), 'Săpătură manuală');
});

test('listele iau numele clădirii doar dacă toate sunt scurte și diferite', () => {
  assert.equal(numeLista(LISTE, 'OB1'), 'Corp C1 - Magazin');
  assert.equal(numeLista([{ cod: 'S', nume: 'REȚELE EXTERIOARE DE APĂ', obiect: '' }], 'S'), 'Rețele exterioare de apă');
  assert.equal(numeLista([...LISTE, { cod: 'OB2 Str', nume: 'Corp C2', obiect: '2' }], 'OB1'), 'OB1');
  assert.equal(numeLista(undefined, 'OB1'), 'OB1');
  assert.equal(numeLista([], 'OB1'), 'OB1');
});

test('lista se leagă de un loc din grafic doar când e aceeași clădire', () => {
  const locuri = ['Corp 1', 'Corp 2', 'Corp 12', 'Fațade'];
  assert.equal(locLista(locuri, 'Corp C1 - Magazin'), 'Corp 1');
  assert.equal(locLista(locuri, 'Corp C12'), 'Corp 12');
  assert.equal(locLista(locuri, 'Corp C3'), null);
  assert.equal(locLista(locuri, 'Exterioare'), null);
  assert.equal(locLista(['Corp 1', 'Corp C1'], 'Corp C1'), null);
});

test('aceeași lucrare din clădiri diferite spune clădirea, peste tot', () => {
  const s = santier([art('a', 'OB1', 'Pereți cortină'), art('b', 'OB2', 'Pereți cortină'), art('x', 'OB1', 'Glet', 'z'), art('y', 'OB1', 'Var', 'z'), art('u', 'OB2', 'Gard', null)], [{ id: 1, lucrare: 'b', zi: '2027-02-05', valoare: 30 }]);
  const loc = (id: string) => c.gaseste(s, id)!.loc;
  assert.deepEqual(['a', 'b', 'x', 'u'].map(loc), ['Fațade · Corp C1 - Magazin', 'Fațade · Corp C2', 'Corp 1', 'Corp C2']);
  assert.match(c.raport('X', s, '2027-02-05'), /• Pereți cortină, Fațade · Corp C2: 30\n/);
  const doua = santier([art('x', 'OB1', 'Glet', 'z'), art('y', 'OB2', 'Glet', 'z')]);
  assert.deepEqual(['x', 'y'].map((i) => c.gaseste(doua, i)!.loc), ['Corp C1 - Magazin', 'Corp 1 · Corp C2']);
});

test('fără unitate în listă se arată doar cantitatea și socotelile rămân', () => {
  const a = art('a', 'OB1', 'Glet', 'f', 200, ''), s = santier([a], [{ id: 1, lucrare: 'a', zi: '2027-02-05', valoare: 50 }]), n = c.nrZi('2027-02-05');
  assert.ok(c.cuCantitate(a));
  assert.equal(c.parte(s.lucrari[0], n, s), 0.25);
  assert.equal(c.cat(c.gaseste(s, 'a')!, 36.5), '36,5');
  assert.equal(c.cuUm(36.5, { um: 'm²' }), '36,5 m²');
});

test('„cam 4 din 10” trece pe toate articolele, dar nu sub ce scrie executat', () => {
  const A = [art('a', 'OB1', 'Glet', 'f', 200, '', 1000), art('b', 'OB1', 'Var', 'f', 100, '', 1000, 900), art('c', 'OB1', 'Uși', 'f', null, null)];
  assert.deepEqual(laNivel(A, 4), { a: 80, b: 90, c: 4 });
  assert.deepEqual(laNivel(A, 0), { a: null, b: 90, c: null });
  assert.deepEqual(laNivel(A, 10), { a: 200, b: 100, c: 10 });
});

test('căutarea știe cuvintele de pe șantier', () => {
  assert.ok(seamana('Pereti gipscarton EI 120', 'rigips'));
  assert.ok(seamana('Pereți din gips-carton', 'gipscarton'));
  assert.ok(seamana('Termoizolatii cu polistiren expandat 10 cm', 'eps 10'));
  assert.ok(seamana('Țevi de încălzire', 'tevi incalzire'));
  assert.ok(!seamana('Pereti gipscarton', 'zidarie'));
});

test('clădirea scrisă la coada denumirii stă în față', () => {
  const m = numeScurte(['C1', 'C2', 'C4'].map((x) => art(x, 'M', `Placaje cu caramida aparenta - inclusiv elemente de colt si rostuire - procurare si montaj/manopera (${x})`)));
  assert.deepEqual([...m.values()], ['C1', 'C2', 'C4'].map((x) => `${x} · Placaje cu caramida aparenta`));
});

test('când nu se poate spune scurt ce le deosebește, rămâne textul întreg', () => {
  const x = 'Zid din beton, inclusiv cofraj', y = 'Zid din beton, inclusiv cofraj și armătură', m = numeScurte([art('a', 'M', x), art('b', 'M', y)]);
  assert.deepEqual([...m.values()], [x, y]);
});

test('un nivel pe toată lucrarea nu trece peste cantități scrise de mână', () => {
  const A = [art('a', 'OB1', 'Glet', 'f', 200, '', 1000), art('b', 'OB1', 'Var', 'f', 100, '', 1000, 900)];
  const curat = (N: Record<string, number | null>) => Object.fromEntries(Object.entries(N).filter((e): e is [string, number] => !!e[1]));
  for (const k of [0, 3, 10]) assert.ok(eNivel(A, curat(laNivel(A, k))), String(k));
  assert.ok(!eNivel(A, { a: 87.5, b: 90 }));
});

test('altă unitate la același articol păstrează partea făcută, nu numărul', () => {
  const pune = (um0: string, q0: number, um1: string, q1: number) => {
    const v = { ...art('b:a', 'OB1', 'Glet', null, q0, um0, 10000, 5000) }, a = { ...v, um: um1, cantitate: q1 };
    const vechi = { lucrari: [], articole: [v], notari: [], pornire: { zi: '2027-02-01', stari: { 'b:a': q0 / 2 } } }, acte = { randuri: [], liste: [] };
    return contopeste(vechi, { lucrari: [], articole: [a], acte, stari: { 'b:a': q1 / 2 }, areLista: true }, c.nrZi('2027-02-10')).nou.stari['b:a'];
  };
  assert.equal(pune('m²', 1000, '100 mp', 10), 5);
  assert.equal(pune('m²', 1000, 'ans', 1), 0.5);
  assert.equal(pune('ans', 1, 'm²', 1000), 500);
  assert.equal(pune('buc', 1000, '', 1000), 500);
  assert.equal(pune('buc', 1000, '', 1200), 500);
  assert.equal(pune('m²', 1000, 'm²', 1200), 500);
});

test('același articol scris de două ori își păstrează numele', () => {
  const m = numeScurte([art('a', 'M', 'Clapetă de sens DN50, inclusiv montaj'), art('b', 'M', 'Clapetă de sens DN50, inclusiv montaj'), art('c', 'M', 'Glet')]);
  assert.deepEqual([...m.values()], ['Clapetă de sens DN50', 'Clapetă de sens DN50', 'Glet']);
});

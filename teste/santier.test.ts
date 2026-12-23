import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../lib/calcule.ts';
import { facSantier, numeSantier } from '../lib/citire/santier.ts';
import type { ArticolBani, DocBani, DocGrafic, RandGrafic } from '../lib/citire/tipuri.ts';
import { contopeste, laLegare } from '../lib/contopeste.ts';
import type { SantierNou } from '../lib/tipuri.ts';

const N = c.nrZi('2027-02-10');
const rand = (id: string, nume: string, nivel: number, grup = false, gata = 0): RandGrafic => ({ id, nume, nivel, grup, gata, inceput: '2027-02-01', sfarsit: '2027-02-26' });
const grafic = (p = '', extra: RandGrafic[] = [], gata = 0): DocGrafic => ({ titlu: 'Grafic de execuție', randuri: [
  rand(p + '1', 'Școala veche', 1, true), rand(p + '2', 'Arhitectură Corp A', 2, true), rand(p + '3', 'Pereți gips-carton', 3, false, gata), rand(p + '4', 'Pardoseli gresie', 3), rand(p + '5', 'Organizare depozit', 3), ...extra] });
const art = (id: string, nume: string, cantitate: number, valoare: number, executat = 0): ArticolBani => ({ id, lista: '1_1 Arhitectură', obiect: '1', nume, um: 'm²', cantitate, valoare, dinContract: true, executat });
const lista = (...articole: ArticolBani[]): DocBani => ({ titlu: '', articole, liste: [{ cod: '1_1 Arhitectură', nume: 'Obiect 1 - Corp A - Arhitectură', obiect: '1' }], observatii: [] });
const pereti = art('p', 'Pereți din gips-carton 15 cm', 100, 10000), gresie = art('g', 'Pardoseală gresie', 50, 4000);

const deschis = (s: Omit<SantierNou, 'nume'>, notari: c.Notare[] = []) => ({ ...s, pornire: { zi: '2027-02-01', stari: s.stari }, notari });
const n = (id: number, lucrare: string, valoare: number): c.Notare => ({ id, lucrare, zi: '2027-02-05', valoare });
const lei = (s: ReturnType<typeof deschis>) => Math.round(c.bani(s.articole, N, s).facut);
const pune = (v: ReturnType<typeof deschis>, g: DocGrafic | null, b: DocBani | null) => { const r = contopeste(v, { ...facSantier('X', g, b, v), areLista: !!b }, N); return { ...deschis(r.nou, v.notari), pierdute: r.pierdute }; };
const leg = (s: Pick<SantierNou, 'articole'>, id: string) => s.articole.find((a) => a.id === `b:${id}`)?.lucrare;

test('șantierul din cele două documente', () => {
  const s = facSantier('X', grafic(), lista({ ...pereti, executat: 2500 }, gresie));
  assert.equal(numeSantier(grafic()), 'Școala veche');
  assert.deepEqual([leg(s, 'p'), leg(s, 'g')], ['3', '4']);
  assert.deepEqual(s.stari, { 'b:p': 25 });
  assert.equal(c.parte(s.lucrari[0], N, deschis(s)), 0.25);
  // Procentul din Project trece pe articole doar dacă lista nu spune ce s-a executat.
  assert.equal(lei(deschis(facSantier('X', grafic('', [], 0.5), lista(pereti)))), 5000);
  assert.equal(lei(deschis(facSantier('X', grafic('', [], 0.5), lista({ ...pereti, executat: 2500 })))), 2500);
});

test('aceleași documente puse din nou nu schimbă nimic', () => {
  const b = lista({ ...pereti, executat: 2500 }, gresie), v = deschis(facSantier('X', grafic(), b), [n(1, 'b:p', 10), n(2, '5', 4)]);
  for (const s of [pune(v, null, b), pune(v, grafic(), null), pune(v, grafic(), b)]) {
    assert.deepEqual(s.articole.map((a) => a.lucrare), v.articole.map((a) => a.lucrare));
    assert.equal(lei(s), 3500); assert.equal(s.pierdute, 0);
    assert.equal(c.realizat(s, N), c.realizat(v, N));
  }
});

test('un articol nou nu primește procentul celorlalte', () => {
  const v = deschis(facSantier('X', grafic(), lista(pereti)), [n(1, 'b:p', 80)]);
  const s = pune(v, null, lista(pereti, art('p2', 'Pereți din gips-carton 10 cm', 100, 50000)));
  assert.equal(leg(s, 'p2'), '3'); assert.equal(lei(s), 8000);
});

test('executatul din lista nouă intră fără să dubleze ce s-a notat', () => {
  const faraPret = lista({ ...pereti, valoare: 0 }), v = deschis(facSantier('X', grafic(), faraPret));
  assert.equal(lei(pune(v, null, lista({ ...pereti, executat: 6000 }))), 6000);
  const notat = deschis(facSantier('X', grafic(), lista({ ...pereti, executat: 1000 }, gresie)), [n(1, 'b:p', 40)]);
  assert.equal(lei(notat), 5000);
  assert.equal(lei(pune(notat, null, lista({ ...pereti, executat: 5000 }, { ...gresie, executat: 400 }))), 5400);
  assert.equal(lei(pune(notat, null, lista({ ...pereti, executat: 3000 }, gresie))), 5000);
  // Întâi o listă greșită, apoi cea bună.
  assert.equal(lei(pune(pune(notat, null, lista(gresie)), null, lista({ ...pereti, executat: 5000 }, gresie))), 5000);
});

test('legătura aleasă de mână rămâne', () => {
  const s = facSantier('X', grafic(), lista(pereti, gresie)), v = deschis({ ...s, articole: s.articole.map((a) => ({ ...a, lucrare: a.id === 'b:p' ? '5' : null, manual: true })) });
  for (const x of [pune(v, null, lista(pereti, gresie)), pune(v, grafic(), lista(pereti, gresie)), pune(v, grafic(), null)]) assert.deepEqual([leg(x, 'p'), leg(x, 'g')], ['5', null]);
});

test('lista pusă mai târziu preia nivelurile notate', () => {
  const v = deschis(facSantier('X', grafic(), null), [n(1, '3', 8)]), s = pune(v, null, lista(pereti, gresie));
  assert.equal(leg(s, 'p'), '3'); assert.equal(lei(s), 8000);
  assert.deepEqual(leg(facSantier('X', grafic(), lista(pereti, gresie)), 'g'), leg(s, 'g'));
});

test('grafic refăcut: aceleași lucrări cu alte numere, și lucrări scoase', () => {
  const v = deschis(facSantier('X', grafic(), lista(pereti)), [n(1, 'b:p', 50), n(2, '5', 4)]), s = pune(v, grafic('n'), null);
  assert.equal(s.pierdute, 0); assert.equal(c.realizat(s, N), c.realizat(v, N));
  const scurt = grafic(); scurt.randuri.pop();
  assert.equal(pune(v, scurt, null).pierdute, 1);
});

test('legarea unui articol preia nivelul lucrării', () => {
  const v = deschis(facSantier('X', grafic(), lista(art('x', 'Diverse', 20, 900))), [n(1, '5', 8)]);
  assert.deepEqual(laLegare(v, 'b:x', '5', N), { 'b:x': 16 });
  assert.deepEqual(laLegare(v, 'b:x', null, N), {});
});

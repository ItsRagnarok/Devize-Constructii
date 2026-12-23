import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eAcelasi, sePotrivesc } from '../lib/citire/potrivire.ts';
import type { RandGrafic } from '../lib/citire/tipuri.ts';

const G = (titlu: string, ...n: [string, number][]) => ({ titlu, randuri: n.map(([nume, nivel], i): RandGrafic => ({ id: String(i), nume, nivel, grup: nivel < 3, inceput: '2027-01-04', sfarsit: '2027-03-01', gata: 0 })) });
const B = (titlu: string, ...n: string[]) => ({ titlu, liste: n.map((nume, i) => ({ cod: `L${i}`, nume, obiect: String(i + 1) })), articole: n.map((_, i) => ({ lista: `L${i}` })) });
const grafic = G('Grafic de executie rev 2', ['Parc comercial Cocorilor', 1], ['Structura CORP 1', 2], ['Fundatii CORP 1', 3], ['Structura CORP 2', 2], ['Structura CORP 4', 2], ['Instalatii', 2]);

test('același nume sau aceleași corpuri', () => {
  assert.deepEqual(sePotrivesc(grafic, B('Centru comercial', 'Corp C1 - Arhitectura', 'CORP C2 – Instalatii', 'Exterioare')), { raspuns: 'da', motiv: 'În amândouă apar Corp 1 și Corp 2.' });
  assert.deepEqual(sePotrivesc(grafic, B('CONSTRUIRE PARC „COCORILOR”', 'Arhitectura')), { raspuns: 'da', motiv: 'În amândouă apare Cocorilor.' });
  assert.equal(sePotrivesc(G('termo bl M14', ['Fatada', 1]), B('Reabilitare bloc de locuinte M14', 'Tamplarie')).raspuns, 'da');
});
test('altă lucrare: spune ce e în fiecare', () => {
  const r = sePotrivesc(grafic, B('Extindere fabrica', 'Hala de productie - Arhitectura', 'Depozit - Structura', 'Platforme'));
  assert.equal(r.raspuns, 'nu'); assert.match(r.motiv, /Cocorilor.*Corp 1, Corp 2 și Corp 4\)[^]*Extindere fabrica.*hală și depozit/);
  // „Corp 1” e peste tot, iar același beneficiar poate avea două șantiere.
  assert.equal(sePotrivesc(grafic, B('Scoala Izvoru', 'Corp 1 - sali de clasa', 'Corp 2 - laborator')).raspuns, 'nu');
  assert.equal(sePotrivesc(grafic, B('Hala depozitare Cocorilor', 'Hala - structura')).raspuns, 'nu');
  assert.equal(sePotrivesc(G('Reabilitare Scoala nr. 2', ['Pardoseli', 1]), B('Scoala gimnaziala nr. 5', 'Finisaje')).raspuns, 'nu');
});
test('fără nicio clădire numită, nu ghicește', () => {
  assert.equal(sePotrivesc(G('', ['Structura', 1], ['Arhitectura', 1]), B('', 'Arhitectura', 'Instalatii')).raspuns, 'nesigur');
});
test('document mai nou față de cel vechi', () => {
  const v = ['Săpătură', 'Beton în fundații', 'Zidărie', 'Tencuieli'];
  assert.equal(eAcelasi(v, ['Sapatura', 'Beton in fundatii', 'Zidarie', 'Gresie']), 'da');
  assert.equal(eAcelasi(v, ['Asfalt', 'Borduri', 'Marcaje']), 'nu');
});

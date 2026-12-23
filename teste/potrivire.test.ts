import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eAcelasi, sePotrivesc } from '../lib/citire/potrivire.ts';
import type { RandGrafic } from '../lib/citire/tipuri.ts';

const G = (titlu: string, ...n: [string, number][]) => ({ titlu, randuri: n.map(([nume, nivel], i): RandGrafic => ({ id: String(i), nume, nivel, grup: nivel < 3, inceput: '2027-01-04', sfarsit: '2027-03-01', gata: 0 })) });
const B = (titlu: string, ...n: string[]) => ({ titlu, liste: n.map((nume, i) => ({ cod: `L${i}`, nume, obiect: String(i + 1) })), articole: n.map((_, i) => ({ lista: `L${i}` })) });
const grafic = G('Grafic de executie rev 2', ['Parc Lunca', 1], ['Structura CORP 1', 2], ['Fundatii CORP 1', 3], ['Structura CORP 2', 2], ['Instalatii', 2]);

test('aceleași clădiri în grafic și în listă', () => {
  const r = sePotrivesc(grafic, B('Construire ansamblu', 'Corp C1 - Arhitectura', 'CORP C2 – Instalatii', 'Exterioare'));
  assert.deepEqual(r, { raspuns: 'da', motiv: 'Corp 1 și Corp 2 apar în amândouă.' });
});
test('clădiri diferite: spune ce e în fiecare', () => {
  const r = sePotrivesc(grafic, B('Extindere fabrica', 'Hala de productie - Arhitectura', 'Depozit - Structura', 'Platforme'));
  assert.equal(r.raspuns, 'nu'); assert.match(r.motiv, /Parc Lunca.*Corp 1 și Corp 2.*Extindere fabrica.*Hala și Depozit/);
});
test('fără nicio clădire numită, nu ghicește', () => {
  assert.equal(sePotrivesc(G('', ['Structura', 1], ['Arhitectura', 1]), B('', 'Arhitectura', 'Instalatii')).raspuns, 'nesigur');
});
test('document mai nou față de cel vechi', () => {
  const v = ['Săpătură', 'Beton în fundații', 'Zidărie', 'Tencuieli'];
  assert.equal(eAcelasi(v, ['Sapatura', 'Beton in fundatii', 'Zidarie', 'Gresie']), 'da');
  assert.equal(eAcelasi(v, ['Asfalt', 'Borduri', 'Marcaje']), 'nu');
});

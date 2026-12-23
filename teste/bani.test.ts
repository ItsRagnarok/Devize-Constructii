import test from 'node:test';
import assert from 'node:assert/strict';
import * as X from 'xlsx';
import { citesteBani } from '../lib/citire/bani.ts';

// Toate lucrările, firmele și prețurile de aici sunt inventate.
type R = (string | number | null)[];
const _ = null;
const fisier = (foi: Record<string, R[]>, tip: X.BookType = 'xlsx', ascunse: string[] = []) => {
  const w = X.utils.book_new();
  for (const [n, a] of Object.entries(foi)) X.utils.book_append_sheet(w, X.utils.aoa_to_sheet(a), n);
  if (ascunse.length) w.Workbook = { Sheets: w.SheetNames.map((n) => ({ name: n, Hidden: ascunse.includes(n) ? 1 : 0 })) };
  return new Uint8Array(X.write(w, { type: 'array', bookType: tip }));
};
const pe = (d: ReturnType<typeof citesteBani>, nume: string) => {
  const a = d.articole.filter((x) => x.nume === nume);
  assert.equal(a.length, 1, `„${nume}” apare de ${a.length} ori`);
  return a[0];
};
const are = (d: ReturnType<typeof citesteBani>, r: RegExp) => assert.ok(d.observatii.some((s) => r.test(s)), `lipsește ${r} din:\n${d.observatii.join('\n')}`);

/** Două liste cu așezări diferite, contract și executat pe luni, plus centralizator. */
const mare = (o: { pret?: number; exe?: number } = {}) => {
  const pret = o.pret ?? 100, exe = o.exe ?? 400;
  return fisier({
    Centralizator: [
      ['CENTRALIZATOR LISTE CANTITATI'],
      [_, _, _, 'TOTAL'], [_, _, _, 'CONTRACT', 'Executat', 'Firma Unu SRL'],
      ['OBIECT 1', 'HALA NOUA', 99999],
      ['1_1 - ARHITECTURA', _, 10 * pret + 600, 1900], ['1_2 - STRUCTURA', _, 7777, _, _, 5],
    ],
    '1_1': [
      ['DENUMIRE PROIECT: HALA DE PROBA'], ['OBIECT 1', 'HALA NOUA'], [_, '1.1 - ARHITECTURA'],
      [_, _, _, _, _, _, 'Pret unitar', _, 'Total', _, 'Total', _, _, '01_Ianuarie', _, _, '02_Februarie'],
      [_, 'Descriere lucrari', 'Cantitate', 'UM', 'Pret unitar (lei)', 'Valoare', 'Material', 'Manopera', 'Lei (fara TVA)', _, 'Contract', 'Executat', 'Rest de executat', 'Contract', 'Executat', 'Executat cumulat', 'Contract', 'Executat'],
      // cantitatea bună e a doua coloană, cea care dă totalul; prima e fără pierderi
      ['1', 'Perete usor', 9, 'm2', 1, 9, pret - 40, 40, 10 * pret, _, 1200, exe, 1200 - exe, 1200, 100, 100, 1200, exe - 100],
      ['2', 'Vopsea', 8, 'mp', 1, 8, 20, 10, 300, _, 0, 50, _, 0, 50, 50],
      ['3', 'Glaf', 5, 'ml.', 0, 0, 0, 60, 300, _, 300, _, _, 300, _, _, 300, 120],
      [],
      [_, _, _, _, _, _, _, _, _, _, 'Total'], [_, _, _, _, _, _, _, _, _, _, 'Contract', 'Executat'],
      [_, _, _, _, _, _, _, 'TOTAL CONTRACT', 10 * pret + 600, _, 1500, exe + 50],
      [_, 'Act aditional nr. 1'],
      ['4', 'Vopsea', 5, 'mp', _, _, 20, 10, 150, _, 150, 150],
    ],
    '1_2': [
      ['1.2 - STRUCTURA'],
      [_, 'Nr. Crt.', 'DESCRIERE LUCRARI', 'U.M.', 'Cantitate', 'La semnare', 'Pret unitar', _, 'Total'],
      [_, _, _, _, _, _, 'Material', 'Manopera', 'Lei (fara TVA)'],
      [_, _, _, _, _, _, _, _, _, 'Total', _, _, '01_Ianuarie'],
      [_, 'Fundatii', _, _, _, _, _, _, _, 'Contract', 'Executat', 'Rest de executat', 'Contract', 'Executat'],
      [_, 1, 'Cofraj', 'mp', 10, 77, 30, 20, 500, 450, 450, 0, 450, 450],
      [_, 2, 'Sapatura', 'mc', 0, 5, 0, 40, 0],
      [_, 'Stalpi'],
      [_, 3, 'Cofraj', 'mp', 4, 77, 30, 20, 200, 200, 0, 200, 200],
      [_, 'Subtotal', _, _, _, _, _, _, 700, 650, 450],
      [_, _, _, _, 'TOTAL', _, _, _, 700, 650, 450],
    ],
    Note: [['De sunat la furnizor'], ['Luni', 3]],
  });
};

test('Contract, ofertă și executat, din coloanele principale, fără luni, totaluri și act adițional', () => {
  const d = citesteBani(mare());
  assert.equal(d.titlu, 'HALA DE PROBA');
  assert.equal(d.articole.length, 5);
  const p = pe(d, 'Perete usor');
  assert.deepEqual([p.um, p.valoare, p.dinContract, p.executat, p.obiect, p.lista], ['m²', 1200, true, 400, '1', '1_1 Arhitectura']);
  const v = pe(d, 'Vopsea');
  assert.deepEqual([v.valoare, v.dinContract, v.executat], [300, false, 50]);
  assert.equal(pe(d, 'Glaf').executat, 120, 'totalul gol se ia din luni');
  assert.deepEqual(d.liste, [
    { cod: '1_1 Arhitectura', nume: 'HALA NOUA – Arhitectura', obiect: '1' },
    { cod: '1_2 Structura', nume: 'HALA NOUA – Structura', obiect: '1' },
  ]);
  are(d, /Actul adițional nu e adunat: un rând, 150 lei/);
  are(d, /foaia cu totaluri: 1_2 \(foaia cu totaluri 7\.777 lei, articole 700 lei\)/);
  are(d, /Contractul din foaia cu totaluri diferă.*1_1 \(foaia cu totaluri 1\.900 lei, articole 1\.500 lei\)/);
  are(d, /Un articol are bani executați/);
  are(d, /Un rând nu are cantitate/);
  are(d, /sărită: „Note”/);
});

test('Din două coloane cu cantități o ia pe cea care dă totalul', () => {
  const r: R[] = [['Denumire', 'Cantitate', 'UM', 'Cantitate', 'Pret unitar', 'Total'], ['Tencuiala', 10, 'mp', 11, 5, 55], ['Sapa', 20, 'mp', 22, 5, 110]];
  assert.deepEqual(citesteBani(fisier({ A: r })).articole.map((x) => x.cantitate), [11, 22]);
  const s: R[] = [['Denumire', 'Cantitate', 'UM', 'Cantitate', 'Pret unitar', 'Total'], ['Tencuiala', 10, 'mp', 11, 5, 50], ['Sapa', 20, 'mp', 22, 5, 100]];
  assert.deepEqual(citesteBani(fisier({ A: s })).articole.map((x) => x.cantitate), [10, 20]);
});

test('Același nume în grupe diferite primește grupa', () => {
  const d = citesteBani(mare());
  assert.equal(pe(d, 'Cofraj (Fundatii)').cantitate, 10);
  assert.equal(pe(d, 'Cofraj (Stalpi)').valoare, 200);
});

test('Identificatorii nu se schimbă când se schimbă banii și sunt unici', () => {
  const a = citesteBani(mare()), b = citesteBani(mare({ pret: 170, exe: 1100 }));
  assert.deepEqual(a.articole.map((x) => x.id), b.articole.map((x) => x.id));
  assert.equal(new Set(a.articole.map((x) => x.id)).size, a.articole.length);
  assert.equal(pe(b, 'Perete usor').executat, 1100);
});

test('Un rând nou la mijloc nu mută identificatorii celorlalte', () => {
  const cap: R = ['Nr. crt.', 'Denumire', 'UM', 'Cantitate', 'Valoare'];
  const a = citesteBani(fisier({ L: [cap, [1, 'Gard', 'ml', 5, 50], [2, 'Poarta', 'buc', 1, 90]] }));
  const b = citesteBani(fisier({ L: [cap, [1, 'Gard', 'ml', 5, 50], [2, 'Stalp', 'buc', 3, 30], [3, 'Poarta', 'buc', 1, 90]] }));
  assert.equal(pe(a, 'Poarta').id, pe(b, 'Poarta').id);
});

test('Capul lipsește pe jumătate: numele, unitatea și cantitatea se găsesc după conținut', () => {
  const d = citesteBani(fisier({
    '7_4.2-Abur': [
      ['7.4.2 - INSTALATII ABUR', _, _, _, _, 'Pret unitar', _, 'Total'], [_, _, _, _, _, 'Material', 'Manopera', 'Lei (fara TVA)'],
      ['Teava si fitinguri'],
      [1, 'Teava otel', 'Φ41', 'ml.', 10, 6, 4, 100], [2, _, 'Φ57', 'ml.', 5, 8, 4, 60], [3, 'Robinet', '-', 'buc.', 2, 30, 20, 100],
      [_, _, _, _, _, 'TOTAL', _, 260],
    ],
  }));
  assert.deepEqual(d.articole.map((x) => [x.nume, x.um, x.cantitate, x.valoare]), [['Teava otel, Φ41', 'ml', 10, 100], ['Teava otel, Φ57', 'ml', 5, 60], ['Robinet', 'buc', 2, 100]]);
  assert.equal(d.liste[0].cod, '7_4.2 Instalatii abur');
  assert.deepEqual(d.observatii, []);
});

test('Doar cantități, cu mai multe capete în foaie și cu foi fără cap', () => {
  const d = citesteBani(fisier({
    usi: [['COD, C1', 'Descriere lucrari', 'Cantitate'], ['021.07.31', 'Usa de proba', 1], [' C2', 'Descriere lucrari', 'Cantitate'], ['021.07.31', 'Usa de proba', 3], [' C4'], ['021.07.31', 'Usa de proba', 7]],
    vopsea: [['031.15.22.09B', 'Zugraveala de proba', 12.5], ['031.15.22.09', 'Tapet de proba', 300]],
  }));
  assert.deepEqual(d.articole.map((x) => [x.obiect, x.cantitate, x.valoare]), [['1', 1, 0], ['2', 3, 0], ['4', 7, 0], ['', 12.5, 0], ['', 300, 0]]);
  assert.equal(new Set(d.articole.map((x) => x.id)).size, 5);
  are(d, /nu are prețuri/);
});

test('Grupa stă pe rândul primului articol', () => {
  const d = citesteBani(fisier({
    Ob2_Rez: [['Lista de cantitati - Proba'], [_, 'Denumire', 'U.M.', 'Cantitate', 'Mat', 'Man', 'Total'], ['1. Beton'], ['Fundatii', 'Beton', 'mc', 2], [_, 'Cofrare', 'mp', 50], ['Stalpi', 'Beton', 'mc', 3], [], [_, 'TOTAL', _, _, _, _, 0]],
  }));
  assert.deepEqual(d.articole.map((x) => x.nume), ['Beton (Fundatii)', 'Cofrare', 'Beton (Stalpi)']);
  assert.equal(d.liste[0].obiect, '2');
});

test('Situație de lucrări cu cantitate și valoare la fiecare grup', () => {
  const d = citesteBani(fisier({
    SL: [
      ['Nr.', 'Denumire', 'UM', 'Contract', _, _, 'Executat anterior', _, 'Executat luna curenta', _, 'Executat total', _, 'Rest de executat', _],
      [_, _, _, 'Cantitate', 'P.U.', 'Valoare', 'Cantitate', 'Valoare', 'Cantitate', 'Valoare', 'Cantitate', 'Valoare', 'Cantitate', 'Valoare'],
      [1, 'Sapatura', 'mc', 100, 20, 2000, 30, 600, 10, 200, 40, 800, 60, 1200],
    ],
  }));
  assert.deepEqual([d.articole[0].cantitate, d.articole[0].valoare, d.articole[0].executat, d.articole[0].dinContract], [100, 2000, 800, true]);
});

test('Executatul trecut în cantități se face lei, iar numerele scrise ca text se citesc', () => {
  const d = citesteBani(fisier({ A: [['Denumire lucrare', 'UM', 'Cantitate', 'Pret unitar', 'Valoare', 'Cantitate executata'], ['Gard', 'ml', '1.200,5', '10,00', '12.005,00', '600,25']] }));
  assert.deepEqual([d.articole[0].cantitate, d.articole[0].valoare, d.articole[0].executat], [1200.5, 12005, 6002.5]);
});

test('Fără coloană de total, valoarea e cantitate ori preț. Merge și .xls', () => {
  const d = citesteBani(fisier({ A: [['Articol', 'Cantitate', 'U.M.', 'Pret material', 'Pret manopera'], ['Gard', 20, 'ml', 100, 50]] }, 'biff8'));
  assert.equal(d.articole[0].valoare, 3000);
});

test('Recapitulația unui deviz nu devine articol', () => {
  const d = citesteBani(fisier({ F3: [['Nr. crt.', 'Capitol de lucrari', 'U.M.', 'Cantitatea', 'Pret unitar', 'Pretul total'], [0, 1, 2, 3, 4, 5], [1, 'Zidarie', 'mc', 10, 400, 4000], [_, 'Total cheltuieli directe', _, _, _, 4000], [_, 'Profit 5%', _, _, _, 200], [_, 'TVA', _, _, _, 882]] }));
  assert.deepEqual(d.articole.map((x) => x.nume), ['Zidarie']);
});

test('Nu adună utilajele, foile ascunse și copiile', () => {
  const cap: R = ['Denumire', 'UM', 'Cantitate', 'Valoare'];
  const d = citesteBani(fisier({
    '1_1': [cap, ['Gard', 'ml', 20, 3000], ['Poarta', 'buc', 2, 100]],
    '1_1 (2)': [cap, ['Gard', 'ml', 20, 3000], ['Poarta', 'buc', 2, 150]],
    veche: [cap, ['Scara', 'buc', 1, 700]],
    Lista: [['Nrc.', 'Element de investiție', 'UM', 'Cant.', 'Preț unitar', 'Total valoare fără TVA (lei)'], [1, 'Stivuitor', 'Buc.', 1, 90000, 90000]],
  }, 'xlsx', ['veche']));
  assert.equal(d.articole.reduce((s, x) => s + x.valoare, 0), 3100);
  are(d, /„1_1 \(2\)” e aproape la fel/);
  are(d, /ascunsă, necitită: „veche”/);
  are(d, /utilaje și echipamente \(90\.000 lei\)/);
});

test('Spune când contractul e pus doar pe total și când totalul nu se leagă', () => {
  const d = citesteBani(fisier({ '2_1': [['Denumire', 'UM', 'Cantitate', 'Total', 'Contract', 'Executat'], ['Gard', 'ml', 20, 3000], ['Poarta', 'buc', 1, 500], ['TOTAL', _, _, 3000, 2800, 0]] }));
  are(d, /nu e împărțit pe articole la 2_1 \(2\.800 lei\)/);
  are(d, /2_1 \(scris 3\.000 lei, adunat 3\.500 lei\)/);
});

test('O foaie mare plină de celule goale se citește repede și la fel', () => {
  const r: R[] = [['Denumire', 'UM', 'Cantitate', 'Valoare'], ['Gard', 'ml', 20, 3000]];
  const w = X.utils.book_new(), s = X.utils.aoa_to_sheet(r);
  X.utils.book_append_sheet(w, s, 'A');
  const z = X.CFB.read(new Uint8Array(X.write(w, { type: 'array' })), { type: 'array' });
  const i = z.FullPaths.findIndex((p: string) => p.endsWith('worksheets/sheet1.xml'));
  let gol = '';
  for (let c = 4; c < 16000; c++) gol += `<c r="${X.utils.encode_col(c)}1" s="0"/>`;
  const xml = new TextDecoder().decode(new Uint8Array(z.FileIndex[i].content as any)).replace('</row>', `${gol}</row>`);
  assert.ok(xml.length > 3e5);
  X.CFB.utils.cfb_add(z, '/xl/worksheets/sheet1.xml', new TextEncoder().encode(xml) as any);
  const d = citesteBani(new Uint8Array(X.CFB.write(z, { fileType: 'zip', type: 'array' } as any) as any));
  assert.deepEqual(d.articole.map((x) => [x.nume, x.valoare]), [['Gard', 3000]]);
});

const CAP: R = ['Nr.', 'Denumire', 'UM', 'Cantitate', 'PU', 'Valoare'];
const sase = (q = 3): R[] => [1, 2, 3, 4, 5, 6].map((i) => [i, `Lucrarea ${i}`, 'mp', i * q, 10, i * q * 10]);
const scurt = (d: ReturnType<typeof citesteBani>) => d.articole.map((x) => [x.nume, x.um, x.cantitate, x.valoare]);

test('Alte cuvinte în cap, prescurtate sau în engleză, și total cu TVA', () => {
  const a = citesteBani(fisier({ D: [['Poz.', 'Denumirea lucrărilor', 'Unit. măs.', 'Cant.', 'Preț/UM', 'Valoare totală (lei)'], [1, 'Sapatura', 'mc', 10, 20, 200], [_, 'TOTAL fără TVA', _, _, _, 200], [_, 'TOTAL cu TVA', _, _, _, 242]] }));
  assert.deepEqual([scurt(a), a.observatii], [[['Sapatura', 'm³', 10, 200]], []]);
  for (const cap of [['Item', 'Description', 'Unit', 'Qty', 'Unit price', 'Amount'], ['No.', 'Description of works', 'Unit', 'Quantity', 'Rate', 'Total price']]) {
    const d = citesteBani(fisier({ BoQ: [cap, [1, 'Excavation', 'm3', 10, 20, 200], [_, 'Grand total', _, _, _, 200]] }));
    assert.deepEqual(scurt(d), [['Excavation', 'm³', 10, 200]]);
  }
});

test('Mai multe obiecte în aceeași foaie, cu capul repetat', () => {
  const d = citesteBani(fisier({ T: [['OBIECT 1 - Hala'], CAP, [1, 'Beton', 'mc', 10, 500, 5000], ['TOTAL', _, _, _, _, 5000], ['OBIECT 2 - Birouri'], CAP, [1, 'Beton', 'mc', 4, 500, 2000], CAP, [2, 'Cofraj', 'mp', 8, 50, 400], ['OBIECT 3 - Gard'], [1, 'Beton', 'mc', 1, 500, 500]] }));
  assert.deepEqual(d.articole.map((x) => [x.obiect, x.valoare]), [['1', 5000], ['2', 2000], ['2', 400], ['3', 500]]);
});

test('Doar sume, fără cantități: capitolele cu rânduri sub ele nu se adună de două ori', () => {
  const d = citesteBani(fisier({ D: [['Nr.', 'Denumire', 'Valoare'], ['1', 'Structura', 5000], ['1.1', 'Beton', 3000], ['1.2', 'Cofraj', 2000], ['2', 'Finisaje', 900], [_, 'TOTAL', 5900], [_, 'TVA 21%', 1239]] }));
  assert.deepEqual(scurt(d), [['Beton', 'ans', 1, 3000], ['Cofraj', 'ans', 1, 2000], ['Finisaje', 'ans', 1, 900]]);
  are(d, /doar sume/);
});

test('Devizul F3 cu material, manoperă, utilaj și transport sub articol', () => {
  const d = citesteBani(fisier({ F3: [['Nr.', 'Simbol', 'Capitol de lucrări', 'UM', 'Cantitatea', 'Prețul unitar', 'Prețul total'], [1, 'AA01', 'Sapatura', 'mc', 10], [_, _, 'material:', _, _, 0, 0], [_, _, 'manoperă:', _, _, 20, 200], [_, _, 'utilaj:', _, _, 5, 50], [2, 'AA02', 'Beton', 'mc', 4, 500, 2000], [_, _, 'material:', _, _, 400, 1600], [_, 'TOTAL', _, _, _, _, 2250]] }));
  assert.deepEqual([scurt(d), d.observatii], [[['Sapatura', 'm³', 10, 250], ['Beton', 'm³', 4, 2000]], []]);
});

test('Articol cu bani în contract, dar fără unitate și cantitate, față de titlu cu sumă', () => {
  const d = citesteBani(fisier({ D: [['Nr.', 'Denumire', 'UM', 'Cantitate', 'Total', 'Contract', 'Executat'], ['3', 'Retele', _, _, _, 70, 0], ['3.1', 'Cablu', 'm', 5, 100, 90, 0], ['3.2', 'Detector', _, _, _, 40, 30], ['4', 'Diverse', _, _, _, 7, 0], ['4.1', 'Probe', 'buc', 1, 10, 10, 0]] }));
  assert.deepEqual(scurt(d), [['Cablu', 'm', 5, 90], ['Detector', 'ans', 1, 40], ['Probe', 'buc', 1, 10]]);
  assert.equal(pe(d, 'Detector').executat, 30);
  are(d, /Un articol are bani, dar nu are cantitate/);
});

test('Coloana Total goală lângă Valoare plină nu pierde banii', () => {
  const d = citesteBani(fisier({ D: [['Denumire', 'UM', 'Cantitate', 'Valoare', 'Total'], ['Beton', 'mc', 10, 5000]] }));
  assert.deepEqual([d.articole[0].valoare, d.observatii], [5000, []]);
});

test('Executatul scris în procente se face lei', () => {
  for (const p of [[0.5, 1], [50, 100]]) {
    const d = citesteBani(fisier({ D: [[...CAP, 'Executat %'], [1, 'Beton', 'mc', 10, 500, 5000, p[0]], [2, 'Cofraj', 'mp', 20, 50, 1000, p[1]]] }));
    assert.deepEqual(d.articole.map((x) => x.executat), [2500, 1000]);
  }
});

test('Două blocuri la fel se adună, copia și lista fără prețuri nu', () => {
  const suma = (d: ReturnType<typeof citesteBani>) => d.articole.reduce((s, x) => s + x.valoare, 0);
  const a = citesteBani(fisier({ 'Bloc A': [CAP, ...sase()], 'Bloc B': [CAP, ...sase()], 'Bloc A (2)': [CAP, ...sase()] }));
  assert.deepEqual([suma(a), a.liste.length], [1260, 2]);
  are(a, /„Bloc A” și „Bloc B” au aceleași articole/);
  const b = citesteBani(fisier({ Cantitati: [CAP.slice(0, 4), ...sase().map((x) => x.slice(0, 4))], Oferta: [CAP, ...sase()] }));
  assert.deepEqual([suma(b), b.liste.map((l) => l.cod)], [630, ['Oferta']]);
});

test('Prețurile în euro se semnalează', () => {
  are(citesteBani(fisier({ D: [['Denumire', 'UM', 'Cantitate', 'Valoare (€)'], ['Beton', 'mc', 10, 900]] })), /par în euro/);
});

/** Rescrie formulele din prima foaie fără rezultatul lor, ca programele care nu calculează. */
const faraRezultat = (b: Uint8Array) => {
  const z = X.CFB.read(b, { type: 'array' }), i = z.FullPaths.findIndex((p: string) => p.endsWith('worksheets/sheet1.xml'));
  const xml = new TextDecoder().decode(new Uint8Array(z.FileIndex[i].content as any)).replace(/<\/f><v>[^<]*<\/v>/g, '</f><v></v>');
  X.CFB.utils.cfb_add(z, '/xl/worksheets/sheet1.xml', new TextEncoder().encode(xml) as any);
  return new Uint8Array(X.CFB.write(z, { fileType: 'zip', type: 'array' } as any) as any);
};

test('Formule fără rezultat salvat: calculează ce poate sau spune ce e de făcut', () => {
  const cu = (celule: string[]) => {
    const w = X.utils.book_new(), s = X.utils.aoa_to_sheet([CAP, [1, 'Beton', 'mc', 10, 500, 5000]]);
    for (const c of celule) s[c].f = '1+1';
    X.utils.book_append_sheet(w, s, 'D');
    return faraRezultat(new Uint8Array(X.write(w, { type: 'array' })));
  };
  const d = citesteBani(cu(['F2']));
  assert.equal(d.articole[0].valoare, 5000);
  are(d, /formule necalculate/);
  assert.throws(() => citesteBani(cu(['D2', 'F2'])), /formule necalculate/);
});

test('Respinge pe înțeles ce nu e document cu bani', () => {
  assert.throws(() => citesteBani(new TextEncoder().encode('Denumire,UM,Cantitate\nGard,ml,3')), /Nu pot citi fișierul/);
  assert.throws(() => citesteBani(new Uint8Array()), /Nu pot citi fișierul/);
  assert.throws(() => citesteBani(new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3])), /Nu pot citi fișierul/);
  assert.throws(() => citesteBani(fisier({ A: [['ceva', 1], ['altceva', 2]] })), /Nu am găsit articole/);
});

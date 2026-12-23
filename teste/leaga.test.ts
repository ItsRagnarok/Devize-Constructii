import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gataDinGrafic, leagaBani, lucrariDinGrafic } from '../lib/citire/leaga.ts';
import type { ArticolBani, DocBani, RandGrafic } from '../lib/citire/tipuri.ts';

// Toate datele de aici sunt inventate.

/** Un rând pe linie: două spații pe nivel, id-ul, numele, apoi după „|” procentul. */
function grafic(t: string): RandGrafic[] {
  const L = t.split('\n').filter((x) => x.trim()), niv = (x: string) => x.search(/\S/) / 2 + 1;
  return L.map((x, i) => {
    const [, id, nume, gata] = /^\s*(\S+) (.*?)(?: \| ([\d.]+))?$/.exec(x)!;
    return { id, nume, nivel: niv(x), inceput: '2027-03-01', sfarsit: '2027-03-19', grup: i + 1 < L.length && niv(L[i + 1]) > niv(x), gata: Number(gata ?? 0) };
  });
}
/**
 * „# cod | obiect | numele listei”, apoi „articol => rândul așteptat”. „-” cere să rămână nelegat,
 * „~x” acceptă și nelegat, și legat de x.
 */
function bani(t: string) {
  const articole: ArticolBani[] = [], liste: DocBani['liste'] = [], vrem: Record<string, string> = {};
  for (const x of t.split('\n').map((y) => y.trim()).filter(Boolean)) {
    if (x[0] === '#') {
      const [cod, obiect, nume] = x.slice(1).split('|').map((y) => y.trim());
      liste.push({ cod, nume, obiect });
      continue;
    }
    const l = liste[liste.length - 1], [nume, r] = x.split(' => '), id = `${l.cod}-${articole.length + 1}`;
    articole.push({ id, lista: l.cod, obiect: l.obiect, nume, um: 'm²', cantitate: 10, valoare: 1000, dinContract: true, executat: 0 });
    vrem[id] = r;
  }
  return { articole, liste, vrem };
}
/** Ce s-a legat greșit și câte s-au legat din câte se puteau. */
function proba(g: string, b: string) {
  const { articole, liste, vrem } = bani(b), r = leagaBani(grafic(g), articole, liste);
  const gresite = articole.filter((a) => r[a.id] && r[a.id] !== vrem[a.id].replace('~', '')).map((a) => `${a.lista}: ${a.nume} => ${r[a.id]}, nu ${vrem[a.id]}`);
  const lipsa = articole.filter((a) => !r[a.id] && !/^[-~]/.test(vrem[a.id])).map((a) => `${a.lista}: ${a.nume} => nimic, nu ${vrem[a.id]}`);
  const dePus = articole.filter((a) => !/^[-~]/.test(vrem[a.id])).length;
  return { gresite, lipsa, dePus, legate: Object.keys(r).length, acoperire: 1 - lipsa.length / dePus };
}

const CASA_G = `
1 Casa familie P+1E
  2 Predare amplasament
  3 Fundație
    4 Trasare și săpătură
    5 Armare, cofrare și turnare fundații
    6 Hidroizolație și termoizolație soclu
    7 Umplutură compactată
  8 Parter
    9 Zidărie parter
    10 Stâlpi, grinzi și placă peste parter
  11 Etaj
    12 Zidărie etaj
    13 Stâlpi, grinzi și placă peste etaj
  14 Acoperiș
    15 Șarpantă lemn
    16 Învelitoare țiglă
    17 Jgheaburi și burlane
  18 Instalații
    19 Instalații electrice
    20 Instalații sanitare
    21 Instalații termice
  22 Finisaje interioare
    23 Tencuieli
    24 Șape
    25 Gresie și faianță
    26 Parchet
    27 Zugrăveli
    28 Uși interioare
  29 Finisaje exterioare
    30 Tâmplărie exterioară
    31 Termosistem fațadă
    32 Tencuială decorativă
  33 Amenajări exterioare
    34 Împrejmuire și porți
    35 Pavaje și alei
  36 Recepție la terminarea lucrărilor`;
const CASA_B = `
# Deviz | | Deviz general casă
Săpătură mecanizată fundații => 4
Săpătură manuală în spații limitate => 4
Beton de egalizare C8/10 => 5
Beton C20/25 în fundații continue => 5
Armătură BST500 în fundații => 5
Cofraje fundații => 5
Hidroizolație bituminoasă la soclu => 6
Polistiren extrudat 10 cm la soclu => 6
Umplutură compactată sub placă => 7
Zidărie cărămidă 25 cm parter => 9
Zidărie cărămidă 25 cm etaj => 12
Zidărie compartimentări BCA 10 cm => -
Beton C20/25 în placa peste parter => 10
Planșeu beton armat peste parter => 10
Șarpantă din lemn de rășinoase => 15
Astereală scândură 2,4 cm => 15
Folie anticondens => ~16
Țiglă ceramică cu accesorii => 16
Jgheaburi și burlane tablă => 17
Vată minerală 25 cm între căpriori => -
Tablou electric 24 module => 19
Cabluri și tuburi electrice => 19
Prize și întrerupătoare => 19
Țevi PPR apă rece și caldă => 20
Obiecte sanitare => 20
Încălzire în pardoseală => 21
Centrală termică în condensare => 21
Tencuieli interioare mecanizate => 23
Glet de ipsos => 27
Șapă de egalizare 6 cm => 24
Gresie 60x60 băi și bucătărie => 25
Faianță băi => 25
Parchet laminat 8 mm => 26
Plintă MDF => ~26
Vopsea lavabilă interioară => 27
Uși interioare MDF => 28
Ferestre PVC tripan => 30
Ușă intrare metalică exterioară => 30
Polistiren expandat 15 cm fațadă => 31
Masă de șpaclu armată cu plasă => 31
Tencuială decorativă 1,5 mm => 32
Glafuri exterioare aluminiu => 30
Gard panouri bordurate => 34
Poartă auto culisantă => 34
Pavele autoblocante => 35
Borduri pietonale => ~35
Gazon rulou => -
Balustradă inox scară => -`;

const DRUM_G = `
1 Reabilitare DC 12
  2 Ordin de începere
  3 Tronson 1 km 0+000 - 1+200
    4 Terasamente
    5 Strat de fundație din balast
    6 Strat de bază din piatră spartă
    7 Strat de legătură BAD22,4
    8 Strat de uzură BA16
    9 Șanțuri și rigole
  10 Tronson 2 km 1+200 - 2+500
    11 Terasamente
    12 Strat de fundație din balast
    13 Strat de bază din piatră spartă
    14 Strat de legătură BAD22,4
    15 Strat de uzură BA16
    16 Șanțuri și rigole
  17 Podețe tubulare
  18 Trotuare și borduri
  19 Semnalizare rutieră și marcaje`;
const DRUM_B = `
# T1 | 1 | Tronson 1 - Drum
Săpătură mecanică cu excavatorul => 4
Umpluturi din pământ compactat => 4
Strat de balast 30 cm => 5
Strat piatră spartă 15 cm => 6
Strat de legătură din BAD22,4, 6 cm => 7
Strat de uzură din BA16, 4 cm => 8
Amorsare cu emulsie bituminoasă => ~8
Rigolă carosabilă din beton => 9
# T2 | 2 | Tronson 2 - Drum
Săpătură mecanică cu excavatorul => 11
Strat de balast 30 cm => 12
Strat piatră spartă 15 cm => 13
Mixtură asfaltică BAD22,4 strat de legătură => 14
Mixtură asfaltică BA16 strat de uzură => 15
Șanț pereat cu beton => 16
# C | 3 | Lucrări comune drum
Podeț tubular D800 => 17
Trotuar din pavele => 18
Borduri 20x25 => 18
Marcaje longitudinale => 19
Indicatoare rutiere => 19
Strat de balast 30 cm => -
Organizare de șantier => -`;

const HALA_G = `
1 PARC LOGISTIC
  2 Hală depozitare
    3 Terasamente și fundații
      4 Săpătură generală
      5 Fundații izolate și continue
      6 Umpluturi
    7 Structura de rezistență
      8 Montaj structură metalică
      9 Planșeu mezanin
    10 Închideri
      11 Panouri sandwich pereți
      12 Învelitoare și luminatoare
      13 Uși secționale și tâmplărie
    14 Pardoseală elicopterizată
    15 Instalații hală
      16 Instalații electrice
      17 Sprinklere și hidranți
      18 Încălzire și ventilație
  19 Clădire birouri
    20 Structură
    21 Zidărie și compartimentări
    22 Finisaje
    23 Tâmplărie
    24 Fațadă
    25 Instalații electrice și curenți slabi
    26 Instalații sanitare
    27 Instalații termice
  28 Lucrări exterioare
    29 Platforme betonate
    30 Rețele apă-canal
    31 Rețele electrice exterioare
    32 Împrejmuire`;
const HALA_B = `
# H-S | 1 | Obiect 1 - Hala de depozitare - Rezistență
Săpătură => 4
Beton egalizare C8/10 => 5
Armătură => 5
Cofraj => 5
Beton în cuzineți C25/30 => 5
Umplutură în jurul fundațiilor => 6
Structură metalică S355 => 8
Confecții metalice înglobate => ~8
Planșeu din tablă cutată cu suprabetonare => ~9
Pardoseală beton cu cuarț 20 cm => 14
Folie polietilenă 2 straturi => 14
Rosturi tăiate și sigilate => 14
# H-A | 1 | Obiect 1 - Hala de depozitare - Arhitectură
Pereți din panouri termoizolante PIR 100 mm => 11
Profil flashing de colț din tablă => 11
Membrană TPO 1,5 mm => 12
Tablă trapezoidală suport învelitoare => 12
Luminatoare și trape de fum => 12
Ușă secțională industrială 4x4,5 => 13
Uși metalice exterioare => 13
Pereți gips-carton 10 cm => -
Zugrăveli lavabile => -
# H-E | 1 | Obiect 1 - Hala - Instalații electrice
Jgheab metalic perforat 200x60 => 16
Corp de iluminat LED industrial => 16
# H-I | 1 | Obiect 1 - Hala - Stingere incendiu
Sprinkler ESFR K200 => 17
Țeavă oțel canelată DN100 => 17
# H-T | 1 | Obiect 1 - Hala - Instalații termice
Aerotermă pe gaz 40 kW => 18
Tubulatură ventilație => 18
# H-SAN | 1 | Obiect 1 - Hala - Instalații sanitare
Țeavă PPR D25 => -
# B-S | 2 | Obiect 2 - Birouri - Rezistență
Săpătură => 20
Beton C25/30 în stâlpi => 20
Armătură BST500 => 20
# B-A | 2 | Obiect 2 - Birouri - Arhitectură
Zidărie BCA 25 cm => 21
Pereți gips-carton 12,5 cm => 21
Tavan casetat 60x60 => 22
Mochetă dale 50x50 => 22
Vopsitorii lavabile => 22
Ferestre aluminiu => 23
Uși interioare HPL => 23
Perete cortină => 23
Polistiren expandat 15 cm => 24
Panou compozit bond la fațadă => 24
# B-EL | 2 | Obiect 2 - Birouri - Instalații electrice
Tablou electric TE-B => 25
# B-CS | 2 | Obiect 2 - Birouri - Curenți slabi voce-date
Cablu U/FTP cat. 6 => 25
# B-SAN | 2 | Obiect 2 - Birouri - Instalații sanitare
Lavoar cu baterie => 26
# B-T | 2 | Obiect 2 - Birouri - Climatizare
Ventiloconvector de tavan => 27
# E-P | 3 | Obiect 3 - Drumuri și platforme
Strat de balast 25 cm => 29
Beton rutier BcR 4,0 => 29
Borduri prefabricate => 29
# E-R | 3 | Obiect 3 - Rețele exterioare apă și canalizare
Țeavă PVC KG 200 => 30
Cămin de vizitare => 30
# E-E | 3 | Obiect 3 - Rețele exterioare electrice
Cablu ACYAbY 3x95 => 31
# E-I | 3 | Obiect 3 - Împrejmuire
Panouri gard zincat => 32
# P-A | 4 | Obiect 4 - Cabină poartă - Arhitectură
Zugrăveli lavabile => -
Ferestre PVC => -
Zidărie cărămidă 25 cm => -`;

const BIROU_G = `
1 Demolări
  2 Desfacere pardoseli și tavane existente
  3 Demolare pereți ușori
4 Etaj 3
  5 Compartimentări
  6 Trasee electrice și date
  7 Tubulatură ventilație
  8 Tavane
  9 Placări ceramice grupuri sanitare
  10 Zugrăveli
  11 Mochetă și LVT
  12 Uși
13 Etaj 4
  14 Compartimentări
  15 Trasee electrice și date
  16 Tubulatură ventilație
  17 Tavane
  18 Placări ceramice grupuri sanitare
  19 Zugrăveli
  20 Mochetă și LVT
  21 Uși
22 Obiecte sanitare și probe
23 Curățenie și predare la cheie`;
const BIROU_B = `
# Et3 Finisaje | | Etaj 3 - Finisaje
Pereți rigips dublu placați, vată 75 => 5
Pereți din sticlă demontabili => ~5
Tavan casetat mineral => 8
Plafon rigips monolit => 8
Vopsea lavabilă pereți => 10
Mochetă dale => 11
Pardoseală LVT => 11
Plintă aluminiu => -
Faianță 30x60 => 9
Uși interioare celulare => 12
# Et3 Instalații | | Etaj 3 - Instalații electrice
Cablu CYYF 3x2,5 => 6
Prize duble => ~6
# Et4 Finisaje | | Etaj 4 - Finisaje
Pereti ripgs simplu placati => 14
Tavan casetat mineral => 17
Vopsea lavabilă pereți => 19
Mochetă dale => 20
Gresie antiderapantă => 18
Uși interioare celulare => 21
# Et4 HVAC | | Etaj 4 - Ventilație și climatizare
Tubulatură rectangulară zincată => 16
Anemostat 600x600 => ~16
# Desfaceri | | Demolări
Desfacere mochetă existentă => ~2
Demolare pereți gips-carton => 3
Desfacere tavan casetat => 2
Transport moloz => -
# Comun | | Finisaje spații comune
Vopsea lavabilă pereți => -
Tavan casetat mineral => -`;

const BLOC_G = `
1 ANSAMBLU REZIDENTIAL
  2 Semnare contract executie
  3 BLOC A
    4 Excavatie si sprijiniri
    5 Radier
    6 Structura subsol
    7 Structura parter si etaje
    8 Zidarie exterioara
    9 Zidarie interioara
    10 Hidroizolatie terasa
    11 Tamplarie PVC
    12 Termosistem
    13 Tencuieli si glet
    14 Sape
    15 Placari ceramice
    16 Parchet si usi interioare
    17 Zugraveli finale
    18 Electrice
    19 Sanitare
    20 Termice
    21 Lift
  22 BLOC B
    23 Excavatie si sprijiniri
    24 Radier
    25 Structura subsol
    26 Structura parter si etaje
    27 Zidarie exterioara
    28 Zidarie interioara
    29 Hidroizolatie terasa
    30 Tamplarie PVC
    31 Termosistem
    32 Tencuieli si glet
    33 Sape
    34 Placari ceramice
    35 Parchet si usi interioare
    36 Zugraveli finale
    37 Electrice
    38 Sanitare
    39 Termice
    40 Lift
  41 SISTEMATIZARE
    42 Alei si parcari
    43 Spatii verzi
    44 Bransamente
  45 Deschidere showroom`;
const BLOC_B = `
# A.1 | A | Bloc A - Structură
Săpătură generală mecanizată => 4
Beton C30/37 în radier => 5
Armătură BST500S radier => 5
Beton C30/37 stâlpi și diafragme => -
Cofraje planșee => -
# A.2 | A | Bloc A - Arhitectură
Zidărie BCA 30 cm exterioară => 8
Zidărie BCA 10 cm interioară => 9
Membrană bituminoasă 2 straturi terasă => 10
Vată bazaltică terasă 20 cm => ~10
Ferestre PVC cu 6 camere => 11
Glafuri exterioare => 11
Polistiren expandat fațadă 10 cm => 12
Tencuială decorativă siliconică => 12
Tencuieli interioare pe bază de ipsos => 13
Glet de finisaj => 13
Șapă flotantă 5 cm => 14
Gresie băi => 15
Faianță băi => 15
Parchet triplustratificat => 16
Uși interioare celulare => 16
Uși metalice intrare apartament => -
Vopsea lavabilă albă => 17
Balustradă balcon din sticlă => -
# A.3 | A | Bloc A - Instalații electrice
Tablou apartament => 18
Cablu N2XH 3x2,5 => 18
# A.4 | A | Bloc A - Instalații sanitare
Vas WC suspendat => 19
Coloană canalizare PP => 19
# A.5 | A | Bloc A - Instalații termice
Radiator oțel 22x600x1000 => 20
# B.2 | B | Bloc B - Arhitectură
Zidărie BCA 30 cm exterioară => 27
Șapă flotantă 5 cm => 33
Vopsea lavabilă albă => 36
Ascensor 630 kg => 40
# B.4 | B | Bloc B - Instalații sanitare
Lavoar 60 cm => 38
# E.1 | E | Amenajări exterioare și parcări
Pavele 8 cm => 42
Strat de balast 20 cm => 42
Gazon => 43
Împrejmuire plasă bordurată => -`;

const SCOALA_G = `
1 Școală gimnazială - reabilitare și extindere
  2 Extindere corp B
    3 Săpături și fundații
    4 Structură beton armat
    5 Închideri și compartimentări
    6 Acoperiș
    7 Finisaje interioare și exterioare
    8 Instalații
  9 Reabilitare corp A
    10 Desfacere tencuieli și pardoseli
    11 Consolidare
    12 Înlocuire învelitoare
    13 Înlocuire tâmplărie
    14 Reabilitare termică fațade
    15 Finisaje interioare
    16 Instalații electrice
    17 Instalații termice și sanitare
  18 Sală de sport
    19 Structură metalică
    20 Panouri de închidere
    21 Pardoseală sportivă
    22 Instalații
  23 Teren de sport și împrejmuire`;
const SCOALA_B = `
# 1.1 | 1 | Obiect 1 - Corp A existent - Reabilitare arhitectură
Desfacere pardoseli din mozaic => 10
Desfacere tencuieli degradate => 10
Țiglă metalică => 12
Astereală și folie anticondens => ~12
Ferestre PVC triplu vitraj => 13
Uși exterioare aluminiu => 13
Vată bazaltică 15 cm la pereți exteriori => 14
Tencuială decorativă => 14
Vopsitorii lavabile => 15
Covor PVC trafic intens => 15
# 1.2 | 1 | Obiect 1 - Corp A existent - Consolidare structură
Cămășuire beton armat pereți => ~11
Armătură cămășuieli => ~11
# 1.3 | 1 | Obiect 1 - Corp A existent - Instalații electrice
Corpuri de iluminat LED 60x60 => 16
# 1.4 | 1 | Obiect 1 - Corp A existent - Instalații sanitare
Lavoare => 17
# 1.5 | 1 | Obiect 1 - Corp A existent - Instalații termice
Radiatoare oțel => 17
# 2.1 | 2 | Obiect 2 - Extindere corp B - Structură
Săpătură fundații => 3
Beton în fundații C20/25 => 3
Beton în stâlpi și grinzi C25/30 => 4
Cofraj planșee => 4
Armătură planșee => 4
# 2.2 | 2 | Obiect 2 - Extindere corp B - Arhitectură
Zidărie cărămidă 25 cm => 5
Pereți gips-carton => 5
Învelitoare tablă fălțuită => 6
Jgheaburi și burlane => 6
Gresie antiderapantă => 7
Tencuială decorativă => ~7
Ferestre aluminiu => -
# 2.3 | 2 | Obiect 2 - Extindere corp B - Instalații electrice
Cablu CYY-F => 8
# 3.1 | 3 | Obiect 3 - Sală de sport - Structură
Structură metalică cadre => 19
Beton în fundații => -
# 3.2 | 3 | Obiect 3 - Sală de sport - Arhitectură
Panouri sandwich perete 100 mm => 20
Pardoseală sportivă din lemn => 21
Vopsitorii lavabile => -
# 3.3 | 3 | Obiect 3 - Sală de sport - Ventilație
Unitate de tratare aer => 22
# 4.1 | 4 | Obiect 4 - Amenajări exterioare
Gard panouri bordurate => 23
Covor tartan => ~23`;

const CLINICA_G = `
1 Clinică medicală
  2 Organizare de șantier
  3 Lucrări de rezistență
    4 Săpături
    5 Fundații și elevații
    6 Cadre beton armat P+2E
    7 Scări și casa liftului
  8 Lucrări de arhitectură
    9 Ziduri de închidere
    10 Pereți despărțitori gips-carton
    11 Pardoseli PVC medicale
    12 Pardoseli ceramice
    13 Tencuieli, glet, vopsitorii
    14 Tavane casetate
    15 Uși interioare
    16 Ferestre și fațadă cortină
    17 Fațadă ventilată
    18 Terasă circulabilă și hidroizolații
  19 Instalații
    20 Electrice curenți tari
    21 Curenți slabi și detecție incendiu
    22 Sanitare și canalizare
    23 HVAC
    24 Gaze medicale
    25 Hidranți interiori
  26 Exterior
    27 Parcare
    28 Rampă și scări acces
    29 Peisagistică
  30 Recepție la terminarea lucrărilor`;
const CLINICA_B = `
# R | | Rezistență
Excavații mecanice => 4
Umplutură din balast compactat => -
Beton simplu C8/10 egalizare => 5
Beton C25/30 fundație radier => 5
Armătură Bst500 în fundații => 5
Beton C30/37 în stâlpi => 6
Cofraj grinzi => 6
Beton C30/37 în planșee => 6
Beton rampe scară => 7
# A | | Arhitectură
Zidărie blocuri ceramice 30 cm => 9
Pereți gips-carton 12,5 cm => 10
Pereți gips-carton rezistenți la umezeală => 10
Covor PVC antibacterian => 11
Gresie porțelanată 60x60 => 12
Faianță grupuri sanitare => -
Tencuială interioară => 13
Glet ipsos => 13
Vopsea lavabilă antibacteriană => 13
Tavan casetat 60x60 => 14
Tavan gips-carton => 14
Uși interioare HPL => 15
Uși rezistente la foc EI60 => 15
Ferestre aluminiu => 16
Perete cortină => 16
Fațadă ventilată HPL => 17
Hidroizolație terasă => 18
Termoizolație terasă => 18
Balustradă inox => -
Oglinzi => -
# E | | Instalații electrice
Tablou electric general => 20
Cablu N2XH 5x6 => 20
Corp iluminat LED => 20
Priză de pământ => 20
# CS | | Instalații curenți slabi
Detector de fum => 21
Cablu UTP cat6 => 21
Cameră video => 21
# S | | Instalații sanitare
Lavoar medical => 22
Țeavă PPR 25 => 22
Hidrant interior complet echipat => 25
# T | | Instalații HVAC
Chiller 120 kW => 23
Tubulatură rectangulară => 23
# GM | | Instalații gaze medicale
Țeavă cupru oxigen medical => 24
# X | | Amenajări exterioare
Pavele => 27
Borduri => 27
Gazon rulou => 29`;
const LOGISTIC_G = `
1 PARC LOGISTIC
  2 Hala A
    3 Terasamente
    4 Fundații
    5 Montaj prefabricate
    6 Învelitoare
    7 Pereți sandwich
    8 Pardoseală
    9 Rampe și uși
    10 Electrice
    11 Sprinklere
  12 Hala B
    13 Terasamente
    14 Fundații
    15 Montaj prefabricate
    16 Învelitoare
    17 Pereți sandwich
    18 Pardoseală
    19 Rampe și uși
    20 Electrice
    21 Sprinklere
  22 Clădire tehnică
    23 Construcții
    24 Echipamente pompe
  25 Infrastructură
    26 Drumuri
    27 Canalizare pluvială
    28 Iluminat exterior
    29 Gard perimetral`;
const LOGISTIC_B = `
# HA-S | | Hala A structură
Săpătură fundații => 3
Pahare prefabricate => 4
Beton C16/20 fundații => 4
Stâlpi prefabricați 60x60 => 5
Grinzi principale precomprimate => 5
Pane prefabricate => 5
Pardoseală beton elicopterizat 20 cm => 8
Fibre metalice => 8
# HA-A | | Hala A arhitectură
Tablă cutată 0,88 mm => 6
Membrană TPO => 6
Panouri sandwich PIR 120 mm => 7
Uși secționale 3x3,2 => 9
Egalizator rampă hidraulic => 9
Ferestre PVC => -
Vopsitorii lavabile => -
# HA-E | | Hala A instalații electrice
Jgheab metalic => 10
Corp iluminat industrial => 10
# HA-I | | Hala A stingere incendiu
Cap sprinkler ESFR => 11
# HB-S | | Hala B structură
Săpătură fundații => 13
Stâlpi prefabricați 60x60 => 15
Beton C16/20 fundații => 14
# HB-A | | Hala B arhitectură
Panouri sandwich PIR 120 mm => 17
Uși secționale 3x3,2 => 19
# HB-E | | Hala B instalații electrice
Cablu CYABY 5x16 => 20
# CT | | Clădire tehnică
Zidărie BCA => 23
Tencuieli => ~23
Pompă sprinklere electrică => 24
# EXT-D | | Drumuri și platforme
Mixtură asfaltică BA16 => 26
Balast 30 cm => 26
Borduri 20x25 => 26
# EXT-C | | Rețele exterioare canalizare
Tub PVC KG 315 => 27
Cămin beton => 27
Săpătură șanț => ~27
# EXT-E | | Rețele exterioare electrice
Stâlp iluminat 8 m => 28
# EXT-G | | Împrejmuire
Panou gard zincat => 29`;

const SCENARII: [string, string, string][] = [['casă', CASA_G, CASA_B], ['drum', DRUM_G, DRUM_B], ['hală și birouri', HALA_G, HALA_B], ['amenajare de birouri', BIROU_G, BIROU_B], ['două blocuri', BLOC_G, BLOC_B], ['școală cu trei corpuri', SCOALA_G, SCOALA_B],
  ['clinică', CLINICA_G, CLINICA_B], ['parc logistic', LOGISTIC_G, LOGISTIC_B]];
for (const [nume, g, b] of SCENARII)
  test(`leagă banii de grafic: ${nume}`, () => {
    const p = proba(g, b);
    if (process.env.DETALII) console.log(nume, p);
    assert.deepEqual(p.gresite, []);
    assert.ok(p.acoperire >= 0.8, `acoperire ${p.acoperire}: ${p.lipsa.join('; ')}`);
  });

const lucrari = (t: string) => lucrariDinGrafic({ titlu: 'Lucrare', randuri: grafic(t) });
const peLocuri = (t: string) => {
  const v: Record<string, string[]> = {};
  for (const l of lucrari(t)) (v[l.loc] ??= []).push(l.nume);
  return v;
};

test('locul vine din titlul care spune clădirea, nu din fază', () => {
  assert.deepEqual(peLocuri(`
1 CENTRU DE ZI
  2 Semnare contract prefabricate
  3 Totem la stradă
  4 Structura CORP 2
    5 Infrastructura CORP 2
      6 Execuție fundații
    7 SUPRASTRUCTURA CORP 2
      8 STÂLPI PREFABRICAȚI
  9 Arhitectura
    10 Pereți despărțitori
      11 Corp 2
      12 Corp 3
    13 Finisaje
      14 Finisaje Corp 3
  15 Rețele exterioare și platforme
    16 Instalații sanitare
      17 Trasee principale
    18 Instalații termice
      19 Trasee principale
  20 DESCHIDERE CENTRU DE ZI`), {
    Exterior: ['Totem la stradă', 'Trasee principale, instalații sanitare', 'Trasee principale, instalații termice'],
    'Corp 2': ['Execuție fundații', 'Stâlpi prefabricați', 'Pereți despărțitori'],
    'Corp 3': ['Pereți despărțitori', 'Finisaje Corp 3'],
  });
});

test('fiecare lucrare are loc și nume, iar două la fel nu se confundă', () => {
  for (const [nume, g] of SCENARII) {
    const L = lucrari(g), locuri = new Set(L.map((l) => l.loc));
    assert.ok(L.every((l) => l.loc && l.nume && l.um === null && l.cantitate === null), nume);
    assert.equal(new Set(L.map((l) => `${l.loc}|${l.nume}`)).size, L.length, nume);
    assert.ok(locuri.size >= 3 && locuri.size <= 12, `${nume}: ${[...locuri].join(', ')}`);
  }
  assert.deepEqual(Object.keys(peLocuri(HALA_G)), ['Hală depozitare', 'Clădire birouri', 'Exterior']);
  assert.deepEqual(peLocuri('1 Zidărie\n2 Zidărie\n3 Instalații electrice'), { Arhitectură: ['Zidărie', 'Zidărie (2)'], Instalații: ['Instalații electrice'] });
});

test('prea multe locuri se strâng la titlul de deasupra', () => {
  const g = ['1 Rețele'];
  for (let i = 0; i < 20; i++) g.push(`  ${100 + i} Zona ${'abcdefghijklmnopqrst'[i].repeat(3)}`, `    ${200 + i} Montaj conductă`);
  const L = lucrari(['0 Lucrare', ...g.map((x) => `  ${x}`), '  300 Finisaje', '    301 Zugrăveli'].join('\n'));
  assert.ok(new Set(L.map((l) => l.loc)).size <= 12);
  assert.equal(new Set(L.map((l) => `${l.loc}|${l.nume}`)).size, L.length);
});

test('reperele ies din listă, lucrările care doar seamănă rămân', () => {
  const nume = lucrari('1 Semnare contract\n2 Predare amplasament\n3 Recepție finală\n4 Deschidere magazin\n5 Deschidere șanț conducte\n6 Contractare și montaj lift\n7 Predare la cheie').map((l) => l.nume);
  assert.deepEqual(nume, ['Deschidere șanț conducte', 'Contractare și montaj lift']);
});

test('procentul din Project devine nivel, iar gata se dă doar la sută la sută', () => {
  const randuri = grafic('1 Corp 1 | 0.5\n  2 Săpături | 1\n  3 Fundații | 0.97\n  4 Stâlpi | 0.42\n  5 Grinzi | 0.03\n  6 Planșeu');
  assert.deepEqual(gataDinGrafic({ titlu: '', randuri }), { 2: 10, 3: 9, 4: 4 });
});

test('fără clădire comună sau fără un singur rând potrivit nu se leagă nimic', () => {
  // Trei corpuri în grafic, o listă care nu spune corpul.
  assert.equal(proba('1 Corp 1\n  2 Zidărie\n3 Corp 2\n  4 Zidărie\n5 Corp 3\n  6 Zidărie', '# L | | Arhitectură\nZidărie cărămidă => -').legate, 0);
  // Lista spune Corp 5, care nu e în grafic.
  assert.equal(proba('1 Corp 1\n  2 Finisaje\n3 Corp 2\n  4 Finisaje', '# L | 5 | Corp 5 - Arhitectură\nZugrăveli lavabile => -').legate, 0);
  // Numerele nu se potrivesc, numele da: hotărăsc numele.
  assert.deepEqual(proba('1 Corp 1 - Depozit\n  2 Finisaje\n3 Corp 2 - Birouri\n  4 Finisaje', '# A | 1 | Obiect 1 - Birouri - Arhitectură\nParchet => 4\n# B | 2 | Obiect 2 - Depozit - Arhitectură\nParchet => 2').gresite, []);
  assert.deepEqual(leagaBani([], bani('# L | 1 | Structură\nBeton => -').articole, []), {});
});

test('„Cofraj” fără alt cuvânt merge după articolele dintre care face parte', () => {
  const p = proba('1 Corp 1\n  2 Fundații\n  3 Planșeu\n  4 Pardoseală beton', `
# S | 1 | Corp 1 - Structură
Beton egalizare C8/10 => 2
Cofraj => 2
Armătură => 2
Beton în cuzineți C25/30 => 2
Cofraj => -
Planșeu predale => 3
Beton elicopterizat => 4
Cofraj => 4
Folie polietilenă => 4`);
  assert.deepEqual([p.gresite, p.lipsa], [[], []]);
});

test('2.000 de articole și 200 de rânduri se leagă repede', () => {
  const g: string[] = [], b: string[] = [];
  for (let i = 1; i <= 10; i++) {
    g.push(`${i} Corp ${i}`, ...['Săpături', 'Fundații', 'Stâlpi', 'Grinzi', 'Planșeu', 'Zidărie', 'Învelitoare', 'Tâmplărie', 'Finisaje', 'Pardoseli', 'Termosistem', 'Hidroizolații', 'Instalații electrice', 'Instalații sanitare', 'Instalații termice', 'Tavane', 'Zugrăveli', 'Gresie', 'Uși'].map((x, k) => `  ${i * 100 + k} ${x}`));
    b.push(`# ${i} | ${i} | Obiect ${i} - Arhitectură`, ...Array.from({ length: 200 }, (_, k) => `${['Pereți gips-carton', 'Gresie porțelanată', 'Vopsitorii lavabile', 'Ferestre aluminiu', 'Zidărie BCA'][k % 5]} tip ${k}, inclusiv elemente de fixare, procurare, transport și montaj => -`));
  }
  const { articole, liste } = bani(b.join('\n')), randuri = grafic(g.join('\n'));
  assert.ok(articole.length === 2000 && randuri.length === 200);
  const t = performance.now(), n = Object.keys(leagaBani(randuri, articole, liste)).length, ms = performance.now() - t;
  assert.equal(n, 2000);
  assert.ok(ms < 200, `${ms.toFixed(0)} ms`);
});

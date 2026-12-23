// Cele două documente sunt de la același șantier? Se compară numele, ce se construiește și corpurile. „Corp 1”, săpături și zugrăveli sunt peste tot.
import { CLADIRE, coduri, cuvinte, etichete, simplu } from './leaga.ts';
import { numeSantier } from './santier.ts';
import type { DocBani, DocGrafic, RandGrafic } from './tipuri.ts';

export type Potrivire = {
  /** da: au clădiri sau nume în comun. nu: vorbesc despre clădiri diferite. nesigur: documentele nu spun destul. */
  raspuns: 'da' | 'nu' | 'nesigur';
  /** De ce, pe înțelesul inginerului. */
  motiv: string;
};

/** Ce se construiește. Două documente cu feluri diferite nu sunt ale aceleiași lucrări, chiar dacă au același beneficiar. */
const FELURI: [fel: string, nume: string, r: RegExp][] = [
  ['gradinita', 'grădiniță', /^(gradini?t|gradi$|cresa|cresei)/], ['scoala', 'școală', /^(scoal|scolii|gimn|liceu|colegi|invataman|universit|campus)/],
  ['medical', 'clădire medicală', /^(spital|sanatoriu|clinic|policlinic|dispensar|medical|ambulator|maternitat|stomatolog|chirurg)/],
  ['cult', 'biserică', /^(biseric|lacas|manastir|catedral|capel|ortodox)/], ['parohie', 'casă parohială', /^parohi/], ['comercial', 'spațiu comercial', /^(comercial|magazin|supermarket|hipermarket|market|mall|galeri|showroom|retail|shopping|outlet|center$)/],
  ['cazare', 'cazare', /^(hotel|pensiun|motel|turisti|hostel|cazare)/], ['restaurant', 'restaurant', /^(restaurant|cantin|cafene|bistro|pizzeri)/], ['locuinta', 'casă', /^(casa|casei|case|vila|vilei|vile|caban|duplex|rezidentia)$|^locuint[ae]i?$/],
  ['bloc', 'bloc', /^(bloc|blocul|blocului|blocuri|bl|apartament\w*|colectiv\w*|residence)$/], ['hala', 'hală', /^(hala|halei|hale|fabric|productie|atelier|uzina)/], ['depozit', 'depozit', /^(depozit|logisti|magazie)/],
  ['agricol', 'fermă', /^(siloz|agricol|cereal|ferma|fermei|grajd|zootehni|pui$|sera$|sere$)/], ['drum', 'drum', /^(drum|drumul|drumului|drumuri|strazi|strazilor|asfalt|autostrad|centur[ae]$|dc|dj|dn)/], ['pod', 'pod', /^(pod|podul|podului|viaduct|pasaj)$/],
  ['canal', 'canalizare', /^(canaliz|uzate|canal$)/], ['apa', 'alimentare cu apă', /^(aductiun|apa$|apei$)/], ['gaze', 'rețea de gaze', /^(gaz|gaze|gazelor)$/], ['epurare', 'stație de epurare', /^(epurar)/], ['sport', 'sală de sport', /^(sport|fizica|stadion|teren$|tribun)/],
  ['bazin', 'bazin de înot', /^(bazin|piscin|inot|aquapark)/], ['cultura', 'cămin cultural', /^(cultural|teatr|muzeu|biblioteca|bibliotecii|cinema)/], ['piata', 'piață', /^(piata|pietei|agroaliment)/], ['parcare', 'parcare', /^(parking)/],
  ['birouri', 'birouri', /^(birou|sediu)/], ['energie', 'energie', /^(fotovolt|eolian|hidrocentral)/], ['benzinarie', 'benzinărie', /^(benzin|carburant)/],
];
/** Drumuri, rețele și birouri are aproape orice șantier, deci contează doar din titlu. */
const PE_LANGA = new Set(['drum', 'pod', 'canal', 'apa', 'gaze', 'epurare', 'parcare', 'birouri', 'piata', 'energie', 'restaurant']);
const felul = (c: string) => FELURI.find(([, , r]) => r.test(c));

/** Cuvinte care apar în titlul oricărui șantier, deci nu dovedesc nimic. */
const OBISNUIT = /^(construi|constructi|extind|amenaj|infiint|desfiint|demol|reabilit|moderniz|consolid|restaur|anvelop|renov|repar|refac|recompart|supraetaj|schimb|destinati|cladir|imobil|ansambl|complex|obiectiv|investi|proiect|project|grafic|gantt|executi|lucrar|masterplan|program|plan|general|centraliz|lista|liste|cantitat|deviz|oferta|contract|etapa|etape|faza|partial|total|santier|organiz|functiun|dotar|aferent|circulat|auto|pieton|parcaj|parcar|parc$|zona|zone|verzi|spati|racord|bransam|utilit|urban|platf|retel|retea|exteri|interi|imprejm|acces|porti|alte|anex|sistem|instal|arhit|structur|reziste|finis|capacit|produ|finite|materi|romania|judet|strad|comun|sat|satul|satului|oras|municip|local|numar|regim|inalt|parter|etaj|subsol|demisol|mansard|corp|obiect|scara|scari|tronson|tronsoan|sector|unitat|noua?$|noi$|exist|propus|centru|centrul|industri|public|social|privat|benefici|ofertant|antrepren|proiectant|punct|lucru|pentru|prin|dupa|sau|cele|care|din$|sub$|peste|intre|fost|versiun|varianta|revizi|rev$|final|actualiz|docum|fisier|model|sheet|foaie|copie|ianuarie|februarie|martie|aprilie|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie|family|center|park|business|residenc|menajer|pluvial|grup$|grupe|sala|sali|clase|clasa|vestiar|tehnolog|tehnic|energetic|performant|crester|termic|termo|electr|sanitar|curte|incint|principal|secundar|teras|infrastr|suprastr|inchider|mixt|colectiv|inaltat|turn$|mare$|mici?$|mic$|gospodar|stati|camin|cabina|copertin|locuri|mobil|semnal|utilaj|echip|diverse|rest$|fatad|acoper|fund|strip|fitout|fit$|out$|lemn|metal|beton|prefab|zidar|sectie|sectia|sectii|pavilion|asigur|eficien|incalzi|unei|unui|bucati|buc$|gospodaresc|srl$|orizontal|vertical|constr$|inst$|bransare|mont$|loc$|ape$|apa$|apel|alim|gaze|usoar|greu|inferi|superi|nivel|spre|catre|gradinit|program|prelungit|joaca|self|service|pregatit|premerg|boxe|capete|lapte|adapost|animale)/;
/** Singure nu spun care e localitatea. */
const SLAB = /^(jos|sus|deal|dealul|vale|valea|lunca|noi|nou|noua|veche|vechi|mare|mica|sfant|sfanta|sfintii|poiana|baia|satu|lung|lunga)$/;

const lucrareObisnuita = (c: string) => etichete(c).length > 0 && !/^(cort|rosu)/.test(c);
function nume(t: string): { tari: Set<string>; slabe: Set<string> } {
  const r = { tari: new Set<string>(), slabe: new Set<string>() };
  for (const c of cuvinte(t)) if (/^[a-z]{3,}$/.test(c)) {
    if (SLAB.test(c)) r.slabe.add(c);
    else if (c.length > 3 && !OBISNUIT.test(c) && !CLADIRE.test(c) && !felul(c) && !lucrareObisnuita(c)) r.tari.add(c);
  }
  return r;
}
/** „Malini” și „Malinii”, „Cocorilor” și „Cocori”: aceeași rădăcină. */
const laFel = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 5 && Math.abs(a.length - b.length) <= 3 && a.slice(0, Math.max(5, Math.min(a.length, b.length) - 1)) === b.slice(0, Math.max(5, Math.min(a.length, b.length) - 1)));

/** Numere care spun exact despre ce lucrare e vorba: DC 47, bloc M14, școala nr. 5, unitatea U18. */
function acte(t: string): Map<string, string> {
  const s = simplu(t), v = new Map<string, string>();
  for (const m of s.matchAll(/\b(dc|dj|dn|de)\s?-?(\d{1,4}[a-z]?)\b/g)) if (m[1] !== 'de') v.set(m[1], `${m[1].toUpperCase()} ${m[2].toUpperCase()}`);
  for (const m of s.matchAll(/\b(?:bl\.?|bloc(?:ul|ului)?)(?: de locuinte)?(?: turn)?\s*(?:nr\.?\s*)?([a-z]{1,2}\s?-?\d{1,3}[a-z]?|\d{2,3}[a-z]?)\b/g)) v.set('bloc', `bloc ${m[1].replace(/[\s-]/g, '').toUpperCase()}`);
  for (const m of s.matchAll(/\b(sc(?:oala|\.)?|gimnaziala|liceul?|gradinita|dispensar\w*|spital\w*|camin\w*)\s+(?:[a-z]+\.?\s+){0,2}?nr\.?\s*(\d{1,3})\b/g)) v.set('nr', `nr. ${m[2]}`);
  for (const m of s.matchAll(/\bu\s?-?(\d{1,3})\b/g)) v.set('u', `U${m[1]}`);
  return v;
}

/** „Corp 1”, „Tronson 2” dintr-un text, cu numele de arătat. */
function corpuri(texte: string[]): Map<string, string> {
  const v = new Map<string, string>(), mare = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  for (const t of texte) {
    for (const x of coduri(t)) if (x.fel === 'corp' || x.fel === 'tr' || x.fel === 'lo') v.set(`${x.fel} ${x.nr}`, x.fel === 'corp' ? `Corp ${x.nr.toUpperCase()}` : mare(`${x.fel === 'tr' ? 'tronson' : 'lot'} ${x.nr.toUpperCase()}`));
    // „C14” e tot un corp, dar „C25/30” e beton.
    if (!/beton|vopsi|zinc|\bbl/i.test(t)) for (const m of t.matchAll(/\bC\s?(\d{1,2})\b(?![/.,]\d)/g)) v.set(`corp ${m[1]}`, `Corp ${m[1]}`);
  }
  return v;
}

const insir = (v: string[]) => (v.length > 4 ? `${v.slice(0, 4).join(', ')} și altele` : v.length > 1 ? `${v.slice(0, -1).join(', ')} și ${v[v.length - 1]}` : v[0] ?? '');
const ordine = (v: string[]) => [...v].sort((x, y) => x.localeCompare(y, 'ro', { numeric: true }));
const scurt = (t: string) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length > 70 ? `${x.slice(0, 67).trimEnd()}…` : x; };
const comune = <T>(a: Iterable<T>, b: { has(x: T): boolean }) => [...a].filter((x) => b.has(x));
const mareTot = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Graficul față de lista cu banii. „da” doar cu o dovadă: același nume, același număr sau aceleași corpuri. */
export function sePotrivesc(g: DocGrafic, b: Pick<DocBani, 'titlu' | 'liste'>): Potrivire {
  // Un singur titlu mare e numele șantierului. Mai multe sunt etape sau meserii.
  const mari = g.randuri.filter((r) => r.nivel === 1 && r.grup), deSus = (mari.length === 1 ? mari : []).map((r) => r.nume), grupe = g.randuri.filter((r) => r.grup && r.nivel <= 2).map((r) => r.nume);
  // Demolările și organizarea de șantier vorbesc despre ce era înainte.
  const liste = b.liste.filter((l) => !/demol|desfac|organizare/.test(simplu(`${l.nume} ${l.cod}`))).map((l) => `${l.nume} ; ${l.cod.replace(/^[\d_.\s]+/, '')}`);
  const textG = [g.titlu, ...deSus].join(' ; '), textB = [b.titlu, ...liste].join(' ; ');

  const titluG = numeSantier(g);

  // 1. numele lucrării
  const nG = nume(textG), nB = nume(textB), are = (x: string, v: Set<string>) => [...v].some((y) => laFel(x, y));
  const tari = [...nG.tari].filter((x) => are(x, nB.tari)), slabe = comune(nG.slabe, nB.slabe);
  const inPlusG = [...nume(titluG).tari].filter((x) => !are(x, nB.tari)), inPlusB = [...nume(b.titlu).tari].filter((x) => !are(x, nG.tari));
  const aG = acte(textG), aB = acte(textB), nrLaFel: string[] = [], nrAltul: string[] = [];
  for (const [k, x] of aG) if (aB.has(k)) (aB.get(k) === x ? nrLaFel : nrAltul).push(x);

  // 2. ce se construiește: din titluri, iar dacă ele nu spun, din grupele mari
  const feluri = (...t: string[]) => { for (const [i, x] of t.entries()) { const f = new Map<string, string>(); for (const c of cuvinte(x)) { const y = felul(c); if (y && !(i && PE_LANGA.has(y[0]))) f.set(y[0], y[1]); } if (f.size) return f; } return new Map<string, string>(); };
  const randuri = g.randuri.map((r) => r.nume).join(' ');
  const fG = feluri(textG, grupe.join(' '), randuri), fB = feluri(b.titlu, liste.join(' ')), toateG = feluri([textG, ...grupe].join(' ')), toateB = feluri(textB);
  const sigur = feluri(textG).size > 0 && feluri(textB).size > 0;
  // „Casă” și „bloc” se scriu unul în locul altuia: „imobil de locuințe”.
  for (const [x, y] of [[toateG, toateB], [toateB, toateG]]) if (x.has('locuinta') && y.has('bloc')) x.set('bloc', 'bloc');
  const acelasiFel = comune(fG.keys(), toateB).length > 0 || comune(fB.keys(), toateG).length > 0, altFel = fG.size > 0 && fB.size > 0 && !acelasiFel;

  // 3. corpurile
  const cG = corpuri([g.titlu, ...g.randuri.map((r) => r.nume)]), cB = corpuri(liste), cc = comune(cG.keys(), cB), altCorp = cG.size > 0 && cB.size > 0 && !cc.length;

  const ce = (c: Map<string, string>, f: Map<string, string>) => insir(c.size ? ordine([...c.values()]) : [...f.values()]), corpG = ce(cG, fG), corpB = ce(cB, new Map([...toateB].filter(([k]) => fB.has(k) || !PE_LANGA.has(k))));
  const despre = [titluG && `Graficul: „${scurt(titluG)}”${corpG ? ` (${corpG})` : ''}.`, (b.titlu || b.liste[0]?.nume) && `Lista: „${scurt(b.titlu || b.liste[0].nume)}”${corpB ? ` (${corpB})` : ''}.`].filter(Boolean).join('\n');
  const da = (motiv: string): Potrivire => ({ raspuns: 'da', motiv }), nu: Potrivire = { raspuns: 'nu', motiv: despre }, nesigur: Potrivire = { raspuns: 'nesigur', motiv: despre };

  if (nrAltul.length) return nu;
  const acelasiNume = tari.length > 0 || slabe.length > 1;
  if (acelasiNume || nrLaFel.length) {
    // Același beneficiar sau aceeași localitate, dar altă lucrare.
    if (altFel) return nrLaFel.length || !sigur ? nesigur : nu;
    if (altCorp || (inPlusG.length && inPlusB.length && !nrLaFel.length)) return nesigur;
    const x = [...nrLaFel, ...tari, ...slabe].map(mareTot);
    return da(`În amândouă ${x.length > 1 ? 'apar' : 'apare'} ${insir(x)}.`);
  }
  if (altFel || altCorp) return nu;
  if (nG.tari.size && nume(b.titlu).tari.size) return cc.length > 1 && acelasiFel ? nesigur : nu;
  if (cc.length > 2 || (cc.length > 1 && acelasiFel)) return da(`În amândouă apar ${insir(ordine(cc.map((x) => cB.get(x)!)))}.`);
  return nesigur;
}

/** Un document mai nou față de cel vechi, de același fel: numele rândurilor trebuie să fie în mare aceleași. */
export function eAcelasi(vechi: string[], nou: string[]): Potrivire['raspuns'] {
  const curat = (v: string[]) => new Set(v.map((x) => cuvinte(x).join(' ')).filter(Boolean)), A = curat(vechi), B = curat(nou);
  if (!A.size || !B.size) return 'nesigur';
  const p = comune(A, B).length / Math.min(A.size, B.size);
  return p >= 0.5 ? 'da' : p < 0.2 ? 'nu' : 'nesigur';
}

type Vechi = { nume: string; acte: { randuri: RandGrafic[]; liste: DocBani['liste'] }; articole: { nume: string; lista: string }[]; lucrari: { nume: string }[] };
/** Ce i se spune inginerului după ce a ales documentele. Fără cele două părți nu e nimic de comparat. */
export function verifica(grafic: DocGrafic | null, lista: DocBani | null, vechi: Vechi | null): Potrivire | null {
  if (vechi) {
    const nume = (r: RandGrafic[]) => r.map((x) => x.nume), g = grafic && eAcelasi(vechi.acte.randuri.length ? nume(vechi.acte.randuri) : vechi.lucrari.map((l) => l.nume), nume(grafic.randuri));
    const l = lista && vechi.articole.length ? eAcelasi(vechi.articole.map((a) => a.nume), lista.articole.map((a) => a.nume)) : null;
    if (g === 'nu' || l === 'nu') return { raspuns: 'nu', motiv: `${g === 'nu' && l === 'nu' ? 'Documentele nu seamănă' : g === 'nu' ? 'Graficul nu seamănă' : 'Lista nu seamănă'} cu ce ai deja la „${scurt(vechi.nume)}”.` };
    if ((g ?? 'da') === 'da' && (l ?? 'da') === 'da' && (g || l) && !(lista && !l)) return { raspuns: 'da', motiv: `Seamănă cu ce ai deja la „${scurt(vechi.nume)}”.` };
  }
  const G = grafic ?? (vechi?.acte.randuri.length ? { titlu: '', randuri: vechi.acte.randuri } : null), B = lista ?? (vechi?.articole.length ? { titlu: '', liste: vechi.acte.liste, articole: vechi.articole } : null);
  return G && B ? sePotrivesc(G, B) : null;
}

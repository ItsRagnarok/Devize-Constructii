// Din graficul inginerului ies lucrările aplicației, iar articolele cu bani se leagă de rândul care le dă termenul.
// Legătura greșită e mai rea decât lipsa ei: unde nu e clar, articolul rămâne nelegat și banii se socotesc oricum din el.
import type { Lucrare } from '../calcule.ts';
import type { ArticolBani, DocBani, DocGrafic, RandGrafic } from './tipuri.ts';

// ---------- cuvinte

export const simplu = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/_/g, ' ');
export const cuvinte = (s: string) =>
  simplu(s).replace(/\b(?:gips|ghips)[ -]?carton/g, 'gipscarton').replace(/\bplac[ai](?= (?:peste|din beton|de beton|beton))/g, 'planseu').split(/[^a-z0-9]+/).filter((x) => x.length > 1);

/** Eticheta și începuturile de cuvânt care o dau. „=” cere cuvântul întreg. */
const DICTIONAR: Record<string, string> = {
  // structură
  sap: 'sapatur sapare excavat excavare decopert', umpl: 'umplutur compactat compactare', teras: 'terasament',
  fund: 'fundati fundare cuzinet radier =talpi =pahar =pahare egalizare micropilot =piloti', infra: 'infrastructur',
  soclu: 'soclu', stalp: 'stalpi =stalp stilpi', centura: 'stalpisor sambur centuri =centura buiandrug',
  grinda: 'grinzi grinda =pane riglele', planseu: 'planseu plansee planseel', suprabet: 'suprabeton', diafragma: 'diafragm',
  monolit: 'monolitiz', contrav: 'contravant', beton: 'beton', armare: 'armare armatur =fier', cofraj: 'cofraj cofrar cofrag',
  fibre: '=fibre', metalic: 'metalic =otel =metal', confectii: 'confecti', structura: 'structur rezistenta =cadre', supra: 'suprastructur',
  prefab: 'prefabricat', scara: '=scara =scari =scarii trepte podest gratare', balustrada: 'balustrad parapet', lift: '=lift liftur =liftului ascensor', rosu: '=rosu',
  // închideri și acoperiș
  zid: 'zidari =bca caramid porotherm', perete: '=pereti =perete peretil', compart: 'compartiment despartit',
  gips: 'gipscarton rigips', sandvis: 'sandvi sandwich sandvici flashing lacrimar', panou: 'panou', inchidere: 'inchideri inchidere',
  termo: 'termoizol termosistem termofonoizol polistiren =vata =eps =xps =pir termoprotect', fatada: 'fatad termosistem', extrudat: 'extrudat =xps',
  hidro: 'hidroizol membran', fpo: '=fpo =tpo =epdm', hdpe: '=hdpe amprentat', folie: '=folie =folii', anticondens: 'anticondens',
  invel: 'invelito tigla tigle', acoperis: 'acoperi terasa =terase', sarpanta: 'sarpant astereal caprior', tabla: '=tabla =table',
  trapez: 'trapez =cutata =cutate', jgheab: 'jgheab burlan tinichig', luminator: 'luminato trapa =trape desfumar', panta: '=panta',
  // tâmplărie
  tampl: 'tamplari', fereastra: 'ferestr fereastr geamuri vitrin', cortina: 'cortin vitraj', usa: '=usa =usi =usilor =usile', glaf: 'glaf solbanc =prag =praguri',
  sectional: 'sectional rapida', egaliz: 'egalizator obturator =tampoane andocar', rampa: '=rampa =rampe', vapori: '=vapori', glass: 'glasswand', foc: '=ei ei3 ei6 ei9 ei1 =foc antifoc',
  // finisaje
  tenc: 'tencui', decor: 'decorativ ancadrament', glet: '=glet gletui', spaclu: 'spaclu', zugr: 'zugrav vopsit vopsir vopsea lavabil', spalet: 'spalet',
  gresie: 'gresie gresii faiant ceramic portelanat', faianta: 'faiant', parchet: 'parchet', covor: '=covor linoleum mochet tarkett =lvt', plinta: 'plint',
  pard: 'pardosel pardoseal', sapa: '=sapa =sape autonivelant sclivisit', quartz: 'elicopter helicopter quartz cuart', rost: '=rosturi =rosuri =rost',
  tavan: 'tavan plafon', scafa: '=scafe =scafa', fin: 'finisaj finisar', aparenta: 'aparent meldorf klinker', hpl: '=hpl trespa bond', placare: 'placare placari placaj',
  impact: '=impact =borna =borne protectii', inter: 'interior interioar', exter: 'exterior exterioar', arh: 'arhitectur',
  // exterior
  platf: 'platform parcar parcaj', drum: 'drumuri =drum =drumului carosabil =accese rutier', trotuar: 'trotuar', bordura: 'bordur', pavaj: 'pavaj pavele pavare =dale',
  asfalt: 'asfalt mixtur =uzura =binder =bad22 =ba16 amorsar', strat: '=strat =straturi =balast =sparta =concasat geotextil stabilizat',
  gard: 'imprejmui =gard =garduri =porti barier semibarier =poarta', verde: '=verzi =verde gazon plantar inierb peisag', sistem: 'sistematiz', retele: '=retele =retea bransament',
  amen: 'amenajar', pilon: '=pilon =totem', semn: 'marcaj indicatoare semnaliz =trafic =trafice', scurg: '=santuri =sant =rigole =rigola =podet =podete drenaj =dren', legat: '=legatura',
  // instalații
  inst: 'instalati', san: 'sanitar canaliz menajer pluvial lavoar =wc =apa hidrofor =boiler', canal: 'canaliz pluvial =canal', apa: 'sanitar =apa', ter: 'termice =termica termoventil incalzir ventilat ventilar climatiz conditionat =hvac radiatoar calorifer aeroterm ventiloconv',
  el: 'intrerup =prize =priza cablu electric iluminat paratrasnet trasnet impamant fotovolt', sl: '=slabi =voce =date =video detectie efractie supraveghere =cctv', inc: 'incendi hidrant sprinkler stingere splinker',
  gaz: '=gaz =gaze =gazelor', aer: 'comprimat', trasee: 'traseu trasee conduct =teava =tevi tevilor =tub tuburi coloane coloana fiting circuit cablu cablaj =pod =poduri tubulatur canale ramificat',
  distrib: 'distributi', grila: '=grila =grile anemostat', tablou: '=tablou tablouri cofret', aparat: 'aparat =prize =priza intrerup corpuri =corp senzor detector =sirena =camera =camere', echip: 'echipament utilaj obiecte =pompa =pompe =centrala =baterie lavoar =wc radiatoar aeroterm ventiloconv compresor convector unitate distribuitor',
  pamant: '=pamant platbanda paratrasnet impamant trasnet', pozit: 'pozition', montaj: 'montaj montar punere =pif', etans: 'etansar etansez',
  // altele
  dem: 'demolar desfacer desfiint spargere demont dezafect dezmembr', org: 'organizar',
};
type Radacina = { r: string; tot: boolean; e: string[] };
const RADACINI = new Map<string, Radacina[]>();
for (const e of Object.keys(DICTIONAR))
  for (const x of DICTIONAR[e].split(' ')) {
    const tot = x[0] === '=', r = tot ? x.slice(1) : x, L = RADACINI.get(r[0]) ?? [];
    const v = L.find((y) => y.r === r && y.tot === tot);
    if (v) v.e.push(e);
    else L.push({ r, tot, e: [e] });
    RADACINI.set(r[0], L);
  }
for (const L of RADACINI.values()) L.sort((a, b) => b.r.length - a.r.length);

/** O singură literă greșită, lipsă sau în plus, ori două inversate, dar nu chiar la capătul rădăcinii. */
function aproape(c: string, r: string): boolean {
  let i = 0;
  while (i < r.length && c[i] === r[i]) i++;
  const a = r.slice(i + 1);
  if (!a) return false;
  if (c[i] === r[i + 1] && c[i + 1] === r[i] && c.startsWith(a.slice(1), i + 2)) return true;
  return r.length > 6 && (c.startsWith(a, i + 1) || c.startsWith(a, i) || c.startsWith(r.slice(i), i + 1));
}
const NIMIC: string[] = [];
const memorie = new Map<string, string[]>();
export function etichete(c: string): string[] {
  const m = memorie.get(c);
  if (m) return m;
  const L = RADACINI.get(c[0]) ?? [];
  let g = L.find((x) => (x.tot ? c === x.r : c.startsWith(x.r)));
  if (!g && c.length > 6) g = L.find((x) => !x.tot && x.r.length > 5 && aproape(c, x.r));
  if (memorie.size > 2e4) memorie.clear();
  memorie.set(c, g ? g.e : NIMIC);
  return g ? g.e : NIMIC;
}
type Semne = Set<string>;
/** Cuvinte care numesc o clădire sau o încăpere, nu o lucrare. */
export const CLADIRE = /^(hala|cladir|depozit|birou|administrativ|cabina|anexa|garaj|magazi|showroom|pavilion|restaurant|vestiar|rezervor|statie|foisor|piscina|atelier|hotel|scoala|gradinita|cantina|casa|vila|locuint)/;
const semne = (c: string[]): Semne => {
  const s: Semne = new Set();
  for (const x of c) {
    for (const e of etichete(x)) s.add(e);
    if (CLADIRE.test(x)) s.add('cladire');
  }
  return s;
};
const are = (s: Semne, ...e: string[]) => e.some((x) => s.has(x));

// ---------- obiecte și niveluri

const COD = /\b(obiect(?:ivul|iv|ul)?|ob|corp(?:ul)?|cladirea?|bloc(?:ul)?|hala|casa|vila|imobil(?:ul)?|pavilion(?:ul)?|tronson(?:ul)?|lot(?:ul)?|apartament(?:ul)?|ap|scara)[\s.:-]*(?:nr[.\s]*)?(c?\s?\d{1,2}(?:\.\d{1,2})?|[a-h])(?![a-z0-9/]|[.,]\d)/g;
const COD_C = /\bc\s?(\d)(?![a-z0-9/]|[.,]\d)/;
const INCA = /^\s*(?:,|si|\+|&)\s*(?:corp(?:ul)?\s*)?c?(\d{1,2}|[a-h])(?![a-z0-9/]|[.,]\d)/;
type Cod = { fel: string; nr: string; text: string };

/** „CORP 4”, „Obiect 1”, „Corp C1”, „Tronson 2”. Clasele de beton (C25/30) nu sunt corpuri. */
export function coduri(t: string, scurt = true): Cod[] {
  const s = simplu(t), v: Cod[] = [];
  for (const m of s.matchAll(COD)) {
    // „Obiecte” nu e „obiect E”: litera trebuie să stea singură.
    if (/[a-z]{2}$/.test(m[0])) continue;
    const fel = m[1].startsWith('ob') ? 'ob' : m[1].startsWith('tr') ? 'tr' : m[1].startsWith('lo') ? 'lo' : m[1].startsWith('ap') ? 'ap' : m[1].startsWith('sc') ? 'sc' : 'corp';
    v.push({ fel, nr: m[2].replace(/^c\s?(?=\d)/, ''), text: m[0] });
    let rest = s.slice(m.index + m[0].length), x = INCA.exec(rest);
    while (x) {
      v.push({ fel, nr: x[1], text: `${m[1]} ${x[1]}` });
      rest = rest.slice(x[0].length);
      x = INCA.exec(rest);
    }
  }
  const c = !scurt || v.some((x) => x.fel === 'corp') ? null : COD_C.exec(s);
  if (c && !/vopsi|zinca|beton/.test(s)) v.push({ fel: 'corp', nr: c[1], text: `corp ${c[1]}` });
  return v;
}

const NIVEL = /\b(parter|demisol|subsol|mansarda|etaj(?:ul|e)?\s*(\d{1,2}|i{1,3}v?)?(?![a-z]))/g;
/** „Etaj 3”, „Parter”. „Parter și etaje” ține mai multe niveluri, deci niciunul anume. */
function nivelul(t: string): string {
  const v = new Set<string>();
  for (const m of simplu(t).replace(/peste (?:parter|demisol|subsol|etaj\S*( \d+)?)/g, '').matchAll(NIVEL))
    v.add(m[1].startsWith('etaj') ? `etaj ${({ i: '1', ii: '2', iii: '3', iv: '4' } as Record<string, string>)[m[2]] ?? m[2] ?? ''}`.trim() : m[1]);
  return v.size === 1 ? [...v][0] : '';
}

const DE_PRISOS = /^(obiect|corp|cladir|bloc|lista|cantitat|deviz|lucrar|constructi|construire|general|extindere|existent|nou|noua|aferent|proiect|executi|executie|santier|etapa|faza|parter|etaj|demisol|subsol|mansarda|diverse|pentru|din|la|de|cu|si|al|ale|pe|in|rest|alte|total|categori|foaie|arh$|str$|rezist|curenti|tari|principal|secundar)/;
export const temaNume = (c: string) =>
  /^(birou|admin)/.test(c) ? 'birou' : /^(locui|vila)/.test(c) ? 'cas' : c.slice(0, Math.min(6, c.length - 1));
const numeObiect = (t: string) =>
  cuvinte(t).filter((c) => /^[a-z]{3,}$/.test(c) && !DE_PRISOS.test(c) && !(etichete(c).length && !CLADIRE.test(c))).map(temaNume);

// ---------- rândurile graficului, cu tot ce au deasupra

type Nod = { r: RandGrafic; sus: Nod[]; s: Semne; ctx: Semne; frunze: number; afara?: boolean };

/** Repere care nu sunt lucrări: semnarea contractului, predarea amplasamentului, deschiderea. */
function reper(r: RandGrafic): boolean {
  const s = simplu(r.nume).trim(), oZi = r.inceput === r.sfarsit;
  return (
    !s ||
    /^(semnare|incheiere|atribuire)a? .*(contract|act|conventi)/.test(s) ||
    /^(ordin(ul)? (de )?incep|(predare|primire)a?( ?[-/]? ?primirea?)? (a )?(amplasament|santier|front)|inaugurar|(obtinere|emitere)a? (autorizati|aviz)|autorizati[ea] de construi)/.test(s) ||
    /^(marea )?deschidere(a)?( oficiala)?($| .*(centru|centrul|magazin|comercial|showroom|public|hotel|restaurant|mall|clienti|depozit))/.test(s) ||
    /^recepti[ae] (la terminare|final|lucrari|partial|cu beneficiar)/.test(s) ||
    /^predarea? (final|la cheie|catre|beneficiar|obiectiv|lucrari)/.test(s) ||
    (oZi && /^(receptie|start|incepere|inceput|finalizare|final|termen)( (de )?(lucrari|santier|proiect|executie|final))?$/.test(s))
  );
}

function arbore(randuri: RandGrafic[]): Nod[] {
  const drum: Nod[] = [], toate: Nod[] = [];
  for (const r of randuri) {
    while (drum.length && drum[drum.length - 1].r.nivel >= r.nivel) drum.pop();
    const n: Nod = { r, sus: [...drum].reverse(), s: semne(cuvinte(r.nume)), ctx: new Set(), frunze: 0 };
    toate.push(n);
    if (r.grup) drum.push(n);
    else if (!reper(r)) for (const x of n.sus) x.frunze++;
  }
  const f = toate.filter((n) => !n.r.grup && !reper(n.r));
  // Titlul care ține tot șantierul nu spune unde se lucrează.
  for (const n of f) {
    n.sus = n.sus.filter((x) => x.r.nume.trim() && (x.frunze < f.length || f.length < 2));
    for (const x of n.sus) x.s.forEach((e) => n.ctx.add(e));
  }
  // „Infrastructură” cu drumuri, gard și iluminat exterior e afară, deci și canalizarea de lângă ele.
  for (const g of new Set(f.map((n) => n.sus[0]).filter((x) => x && !x.s.has('cladire') && !coduri(x.r.nume).length))) {
    const ai = f.filter((n) => n.sus[0] === g);
    g.afara = ai.length > 2 && ai.filter((n) => eAfara(n.s)).length * 2 > ai.length;
  }
  return f;
}

const eAfara = (s: Semne) => (s.has('gard') && !s.has('cladire')) || are(s, 'platf', 'drum', 'trotuar', 'verde', 'sistem', 'retele', 'pilon', 'asfalt', 'pavaj', 'bordura') || (are(s, 'amen', 'inst', 'el') && s.has('exter'));
const afara = (n: Nod) => eAfara(n.s) || n.sus.some((x) => x.afara || eAfara(x.s));
/** Rând care spune doar unde („Corp 4”), iar ce se face scrie eventual deasupra. */
const doarLoc = (n: Nod) =>
  ![...n.s].some((e) => e !== 'aparat' && e !== 'cladire' && !(e === 'gard' && n.s.has('cladire'))) && !!(n.s.has('cladire') || coduri(n.r.nume).length || nivelul(n.r.nume));
/** Titlul de deasupra, când el spune ce se lucrează, nu rândul. */
const deSus = (n: Nod) => (doarLoc(n) && n.sus.length && !doarLoc(n.sus[0]) ? n.sus[0] : null);

// ---------- lucrările din grafic

const curat = (t: string) => t.replace(/\s+/g, ' ').trim().replace(/[\s:;,.-]+$/, '');
const propozitie = (t: string) => {
  const s = curat(t), x = /[a-zăâîșțşţ]/.test(s) ? s : s.toLowerCase();
  return x.charAt(0).toUpperCase() + x.slice(1);
};
const MESERII = ['Structură', 'Acoperiș', 'Arhitectură', 'Fațade', 'Instalații'];
function dupaMeserie(s: Semne): string {
  if (are(s, 'strat', 'scurg', 'semn')) return 'Exterior';
  if (are(s, 'san', 'ter', 'el', 'sl', 'gaz', 'inst')) return MESERII[4];
  if (are(s, 'fatada')) return MESERII[3];
  if (are(s, 'invel', 'acoperis', 'sarpanta', 'trapez', 'jgheab')) return MESERII[1];
  if (are(s, 'zid', 'gips', 'compart', 'tampl', 'usa', 'fereastra', 'tenc', 'glet', 'zugr', 'gresie', 'parchet', 'tavan', 'fin', 'sapa', 'termo', 'arh')) return MESERII[2];
  if (are(s, 'sap', 'umpl', 'teras', 'fund', 'infra', 'stalp', 'grinda', 'planseu', 'beton', 'structura', 'supra', 'armare', 'cofraj')) return MESERII[0];
  return 'General';
}

/** Numele scurt al locului dintr-un titlu: „Structura CORP 4” → „Corp 4”, „Zidărie hala nouă” → „Hala nouă”. */
function locDin(n: Pick<Nod, 'r' | 's'>, frunza: boolean): string {
  const c = coduri(n.r.nume);
  if (c.length) {
    const t = c[0].text.replace(/\s*[-:.]\s*/g, ' ').replace(/\s+/g, ' ');
    return propozitie(t.replace(/^ob /, 'obiect ').replace(/ ([a-h]|c\d+)$/, (x) => x.toUpperCase()) + c.slice(1).map((x) => ` și ${x.nr.toUpperCase()}`).join(''));
  }
  const niv = nivelul(n.r.nume);
  if (niv && (!frunza || !n.s.size)) return propozitie(niv);
  const p = n.r.nume.split(/\s+/), i = p.findIndex((x) => CLADIRE.test(simplu(x).replace(/[^a-z]/g, '')));
  if (i < 0 || (frunza && i > 0)) return '';
  if (i > 0 && !are(n.s, 'structura', 'fin', 'arh', 'inst', 'infra', 'supra', 'zid', 'invel', 'acoperis', 'fund')) return '';
  return propozitie(p.slice(i).join(' ').replace(/\s[-–(].*$/, ''));
}

/** Pentru fiecare rând: locurile posibile, de la cel mai exact la cel mai larg. */
function locuri(n: Nod): string[] {
  const v: string[] = [];
  const lant: [Nod, boolean][] = [[n, true], ...n.sus.map((x): [Nod, boolean] => [x, false])];
  const toate = lant.map(([x, f]) => locDin(x, f)).filter((x, i, a) => x && a.indexOf(x) === i);
  // „Instalații hală” sub „Hală depozitare” e tot acolo.
  const gasite = toate.filter((x, i) => !toate.some((y, j) => j > i && y.startsWith(`${x} `)));
  if (gasite.length) {
    const cl = gasite.filter((x) => !nivelul(x)), et = gasite.find((x) => nivelul(x));
    if (cl.length && et) v.push(`${cl[0]}, ${et.toLowerCase()}`);
    v.push(...(cl.length ? cl : gasite));
    return v;
  }
  if (afara(n)) return ['Exterior'];
  if (n.sus.some((x) => x.s.has('fatada'))) return ['Fațade'];
  v.push(...n.sus.map((x) => propozitie(x.r.nume)));
  return v.length ? v : [dupaMeserie(n.s)];
}

/** Rândurile de lucru, gata de notat: fără titluri și fără repere, fiecare cu locul lui. */
export function lucrariDinGrafic(doc: DocGrafic): Lucrare[] {
  const f = arbore(doc.randuri), L = f.map(locuri), k = f.map(() => 0);
  // Prea multe locuri nu se aleg cu o mână: cele mai mici urcă la titlul de deasupra.
  for (;;) {
    const m = new Map<string, number[]>();
    L.forEach((x, i) => m.set(x[k[i]], [...(m.get(x[k[i]]) ?? []), i]));
    if (m.size <= 12) break;
    const urca = [...m.values()].filter((v) => v.some((i) => k[i] < L[i].length - 1)).sort((a, b) => a.length - b.length)[0];
    if (!urca) break;
    for (const i of urca) k[i] = Math.min(k[i] + 1, L[i].length - 1);
  }
  const nume = f.map((n) => propozitie((deSus(n) ?? n).r.nume));
  const loc = L.map((x, i) => x[k[i]]);
  const cheie = (i: number) => simplu(`${loc[i]}|${nume[i]}`);
  // Același nume în același loc: se adaugă titlul de deasupra, apoi următorul, iar la urmă un număr.
  for (let pas = 0; pas < 4; pas++) {
    const m = new Map<string, number[]>();
    f.forEach((_, i) => m.set(cheie(i), [...(m.get(cheie(i)) ?? []), i]));
    for (const v of m.values()) {
      if (v.length < 2) continue;
      v.forEach((i, j) => {
        const sus = f[i].sus[pas], t = pas === 3 ? String(j + 1) : sus ? curat(sus.r.nume) : '';
        const alt = v.some((x) => simplu(f[x].sus[pas]?.r.nume ?? '') !== simplu(sus?.r.nume ?? ''));
        if (pas === 3 ? j > 0 : t && alt && simplu(t) !== simplu(loc[i])) nume[i] += pas === 3 ? ` (${t})` : `, ${propozitie(t).replace(/^./, (x) => x.toLowerCase())}`;
      });
    }
  }
  return f.map(({ r }, i) => ({ id: r.id, loc: loc[i], nume: nume[i], inceput: r.inceput, sfarsit: r.sfarsit, um: null, cantitate: null }));
}

/** Procentul din Project ca nivel din 10. „Gata” se dă doar la 100%. */
export function gataDinGrafic(doc: DocGrafic): Record<string, number> {
  const v: Record<string, number> = {};
  for (const { r } of arbore(doc.randuri)) {
    const n = r.gata >= 1 ? 10 : Math.min(9, Math.round(r.gata * 10));
    if (n > 0) v[r.id] = n;
  }
  return v;
}

// ---------- ce fel de lucrare e un rând din grafic

/** Prima etichetă care spune ceva: „Încălzire în pardoseală” e încălzire, nu pardoseală. */
const primul = (c: string[]) => c.map((x) => etichete(x)[0]).find((x) => x && x !== 'perete') ?? '';

const INSTALATII = ['sl', 'inc', 'gaz', 'aer', 'el', 'ter', 'san'];
const meseriiInst = (s: Semne) => {
  const v = INSTALATII.filter((x) => s.has(x));
  return v.includes('sl') && v.includes('inc') ? v.filter((x) => x !== 'inc') : v;
};
const PARTI: Record<string, string> = { tablou: 'tab', pamant: 'pam', trasee: 'trasee', jgheab: 'trasee', distrib: 'trasee', grila: '', aparat: 'aparate', echip: 'aparate' };
const parti = (s: Semne) => [...new Set(Object.keys(PARTI).filter((e) => s.has(e)).map((e) => PARTI[e]))].filter(Boolean);

function temeRand(n: Nod): Semne {
  const t: Semne = new Set(), s = (deSus(n) ?? n).s, toate: Semne = new Set([...s, ...n.ctx]);
  const da = (c: boolean, ...x: string[]) => { if (c) x.forEach((y) => t.add(y)); };
  if (doarLoc(n) && !deSus(n)) return new Set(['tot']);
  if (s.has('dem')) return new Set(['dem']);
  if (s.has('org')) return new Set(['org']);
  if (!s.size && /^(lucrari (de )?)?constructii$/.test(simplu(n.r.nume).trim())) return new Set(['constr']);
  const afar = afara(n);
  // instalații
  const ale = meseriiInst(s), sus = n.sus.map((x) => meseriiInst(x.s)).find((x) => x.length) ?? [],
    constr = s.has('fatada') || are(s, 'gips', 'zid', 'usa', 'scara', 'pard', 'tavan', 'hidro', 'gresie', 'placare', 'zugr', 'tenc', 'tampl', 'sapa') && !INSTALATII.includes(primul(cuvinte(n.r.nume)));
  if (!constr && (ale.length || sus.length || (s.has('inst') && !n.sus.some((x) => x.s.has('inst'))))) {
    const m = ale.length && !(sus.length && ale.every((x) => x === 'el' || x === 'ter') && are(s, 'trasee', 'tablou', 'aparat')) ? ale : sus.length ? sus : ale;
    const p = parti(s);
    if (!m.length) t.add('inst');
    for (const x of m) {
      if (x === 'san' && s.has('canal')) { t.add('san.canal'); if (!s.has('apa')) continue; }
      if (p.length) for (const y of p) t.add(`${x}.${y}${y === 'aparate' && s.has('pozit') && !s.has('montaj') ? '0' : ''}`);
      else if (ale.includes(x)) t.add(x);
    }
    return t;
  }
  // exterior
  if (afar || (are(s, 'strat', 'asfalt', 'semn', 'scurg') && !are(s, 'pard', 'sapa', 'hidro', 'termo'))) {
    da(s.has('gard'), 'gard'); da(s.has('verde'), 'verde'); da(s.has('trotuar'), 'trotuar'); da(s.has('bordura'), 'bordura'); da(s.has('pavaj'), 'pavaj');
    da(s.has('asfalt'), 'uzura'); da(s.has('sap') || s.has('teras'), 'sap'); da(s.has('umpl') || s.has('teras'), 'umpl'); da(s.has('semn'), 'semn'); da(s.has('scurg'), 'scurg');
    da((s.has('strat') && !s.has('asfalt') && !s.has('fin')) || (s.has('fund') && !are(s, 'pilon', 'gard', 'stalp')), 'strat'); da(s.has('fin') && are(s, 'platf', 'strat', 'drum'), 'uzura');
    da(!t.size && are(s, 'platf', 'drum'), 'platf'); da(!t.size && are(s, 'amen', 'sistem'), 'amen');
    return t;
  }
  // structură
  const inZid = toate.has('zid'), acop = are(toate, 'invel', 'acoperis', 'sarpanta'), fat = toate.has('fatada');
  da(s.has('sap') || s.has('teras'), 'sap'); da(s.has('umpl') || s.has('teras'), 'umpl'); da(s.has('fund') && (!s.has('sap') || /\bsi (\w+ )?fundat|fundat\w+ +si/.test(simplu(n.r.nume).replace(/[,/&-]/g, ' si '))), 'fund'); da(s.has('infra'), 'infra');
  da(s.has('soclu') && !s.has('termo'), 'soclu'); da(s.has('stalp') && !are(s, 'fund', 'sap'), 'stalp'); da(s.has('grinda') && !s.has('fund'), 'grinda'); da(s.has('planseu'), 'planseu');
  da(s.has('suprabet'), 'suprabet'); da(s.has('diafragma'), 'diafragma'); da(s.has('contrav'), 'contrav'); da(s.has('monolit'), 'monolit'); da(s.has('centura'), 'centura'); da(s.has('lift'), 'lift');
  da(s.has('supra'), 'supra'); da(s.has('structura') && s.has('metalic'), 'metal'); da(s.has('confectii'), 'confectii'); da(s.has('balustrada'), 'balustrada', 'confectii');
  da(s.has('scara') && !s.has('fund'), s.has('metalic') ? 'confectii' : 'scara');
  da(are(s, 'structura', 'rosu') && !are(s, 'metalic', 'tavan', 'gips', 'sarpanta') && !t.size, 'struct');
  da(!t.size && s.has('beton') && !are(s, 'pard', 'sapa'), 'beton'); da(!t.size && s.has('armare'), 'armare'); da(!t.size && s.has('cofraj'), 'cofraj');
  da(!t.size && s.has('prefab'), 'prefab');
  // acoperiș
  da(s.has('invel'), 'invel'); da(s.has('acoperis') && !are(s, 'termo', 'hidro', 'structura'), 'acoperis'); da(s.has('sarpanta'), 'sarpanta'); da(s.has('trapez') && !are(s, 'tavan', 'fatada'), 'trapez');
  da(s.has('jgheab'), 'jgheab'); da(s.has('luminator'), 'luminator');
  // pereți
  if (s.has('zid') && s.has('compart')) t.add('zid').add('compart');
  else if (s.has('zid') || (inZid && s.has('perete')) || (inZid && s.has('compart'))) t.add(s.has('exter') ? 'zidExt' : are(s, 'inter', 'compart') ? 'zidInt' : 'zid');
  da(s.has('gips'), 'gips'); da(s.has('compart') && !inZid, 'compart'); da(s.has('sandvis') || (s.has('panou') && are(s, 'termo', 'inchidere')), 'panouri'); da(s.has('inchidere') && !s.has('zid'), 'inchideri');
  // izolații
  if (are(s, 'termo') && !t.has('panouri')) t.add(acop ? 'termoAcop' : s.has('soclu') ? 'termoSoclu' : fat || s.has('exter') ? 'termoFat' : 'termo');
  if (s.has('hidro')) t.add(acop ? 'hidroAcop' : are(toate, 'fund', 'infra', 'soclu') ? 'hidroFund' : 'hidro');
  // tâmplărie
  if (are(s, 'tampl', 'usa', 'fereastra', 'cortina', 'glass')) {
    const e = s.has('exter') || fat, i = s.has('inter') || (!fat && n.sus.some((x) => x.s.has('inter')));
    da(s.has('cortina'), 'cortina'); da(s.has('fereastra'), 'fereastra');
    da(s.has('usa'), e && !i ? 'usiExt' : i && !e ? 'usiInt' : 'usi'); da(s.has('tampl'), e && !i ? 'tamplExt' : i && !e ? 'tamplInt' : 'tampl');
  }
  // finisaje
  da(s.has('tenc') && !s.has('decor'), fat || s.has('exter') ? 'tencExt' : 'tenc'); da(s.has('tenc') && s.has('decor'), 'tencDec'); da(s.has('glet'), 'glet'); da(s.has('zugr') && !s.has('metalic'), fat ? 'tencDec' : 'zugr');
  const pvc = s.has('pard') && /pvc|vinil/.test(simplu(n.r.nume)), doarPard = s.has('pard') && s.has('gresie') && !s.has('faianta');
  da(s.has('gresie'), doarPard ? 'gresiePard' : 'gresie'); da(pvc, 'covor'); da(s.has('parchet'), 'parchet'); da(s.has('covor'), 'covor'); da(s.has('sapa'), 'sapa'); da(s.has('tavan'), 'tavan');
  const ind = s.has('pard') && /industrial/.test(simplu(n.r.nume));
  da(ind || s.has('quartz') || (s.has('pard') && s.has('beton')), 'pardBeton'); da(s.has('pard') && !ind && !pvc && !doarPard && !are(s, 'quartz', 'beton', 'termo', 'umpl', 'hidro'), 'pard');
  da(s.has('aparenta'), 'aparenta'); da(fat && are(s, 'placare', 'hpl') && !s.has('aparenta'), 'placFat'); da(s.has('hpl') && !fat, 'placInt');
  da(fat && /termosistem|anvelop|reabilitare termica/.test(simplu(n.r.nume)), 'termoFat', 'termosistem');
  const doarFin = !t.size && !s.has('fatada');
  da(s.has('fin') && !fat && doarFin, s.has('exter') && !s.has('inter') ? 'fatada' : 'fin'); da(!t.size && s.has('fatada'), 'fatada'); da(!t.size && s.has('arh'), 'arh');
  return t;
}

// ---------- ce fel de lucrare e un articol: de la cea mai exactă la cea mai largă

const STOP = /^(inclusiv|inlcusiv|inclus|procur|conform|conf$|caracteristic|accesorii|culoare|manoper|transport|suport$|referinta|specificati)/;
const STRUCT = ['supra', 'struct'];

function inceputul(c: string[]): string[] {
  const i = c.findIndex((x, j) => j > 0 && STOP.test(x));
  return i < 0 ? c : c.slice(0, i);
}

/** Partea de instalație: trasee, tablouri, aparate. Restul merge doar la un rând care ține toată meseria. */
function temeInst(m: string, c: string[], s: Semne): string[] {
  const v: string[] = [];
  // Primul cuvânt hotărăște: „Ventiloconvector cu 2 țevi” e aparat, nu traseu.
  const prim = c.slice(0, 6).map((x) => etichete(x).find((e) => e in PARTI && e !== 'distrib')).find((x) => x) ?? (s.has('distrib') ? 'distrib' : '');
  const p = s.has('etans') ? '' : PARTI[prim === 'aparat' && s.has('pamant') ? 'pamant' : prim];
  if (m === 'san' && s.has('canal')) v.push('san.canal');
  if (p) v.push(`${m}.${p}`);
  if (p === 'aparate') v.push(`${m}.aparate0`);
  v.push(m);
  if (m === 'sl') v.push('el');
  if (m === 'inc') v.push('san');
  v.push('inst');
  return v;
}

function temeTamplarie(s: Semne): string[] {
  const h = (...e: string[]) => are(s, ...e);
  if (h('glass')) return ['tamplInt', 'fin', 'arh'];
  if (h('cortina') && h('foc')) return ['tamplInt', 'tampl'];
  if (h('cortina')) return ['cortina', 'tamplExt', 'tampl', 'fatada'];
  if (h('usa')) {
    const afaraUsa = h('sectional') || (h('exter') && !h('inter'));
    return afaraUsa ? ['usiExt', 'tamplExt', 'usi', 'tampl'] : h('inter', 'hpl', 'foc') ? ['usiInt', 'tamplInt', 'usi', 'tampl', 'fin', 'arh'] : ['usi', 'tampl'];
  }
  if (h('fereastra')) return h('inter') ? ['fereastra', 'tamplInt', 'tampl', 'fin'] : ['fereastra', 'tamplExt', 'tampl', 'fatada'];
  return h('inter') ? ['tamplInt', 'tampl', 'fin'] : h('exter') ? ['tamplExt', 'tampl', 'fatada'] : ['tampl'];
}

function temeConstructii(c: string[], s: Semne, str: boolean, afar: boolean): string[] {
  const h = (...e: string[]) => are(s, ...e);
  const pvc = c.includes('pvc'), prima = primul(c);
  if (h('vapori')) return [];
  if (h('gard')) return ['gard', 'amen'];
  if (h('verde')) return ['verde', 'amen'];
  if (h('semn') && !h('covor', 'pard')) return ['semn', ...(afar ? ['platf'] : []), 'amen'];
  if (h('trotuar')) return ['trotuar', 'platf', 'amen'];
  if (h('bordura')) return ['bordura', 'trotuar', 'platf', 'amen'];
  if (h('pavaj') && !h('covor', 'gresie', 'tavan')) return ['pavaj', 'uzura', 'trotuar', 'platf', 'amen'];
  if (h('asfalt') || (afar && h('strat') && h('legat'))) return ['uzura', 'platf', 'amen'];
  if (afar && h('scurg')) return ['scurg', 'platf', 'amen'];
  if (afar && h('sap', 'teras')) return ['sap', 'platf', 'amen'];
  if (afar && h('strat')) return ['strat', 'platf', 'amen'];
  if (afar && h('umpl')) return ['umpl', 'platf', 'amen'];
  if (afar && h('platf', 'drum', 'beton')) return ['platf', 'amen'];
  if (!str && (h('egaliz') || (h('rampa') && c.includes('egalizare')))) return ['usiExt', 'tamplExt', 'usi', 'tampl'];
  // tâmplărie, când cu ea începe articolul
  if (['glass', 'cortina', 'usa', 'fereastra', 'tampl'].includes(prima)) return temeTamplarie(s);
  if (prima === 'scara' && h('metalic', 'exter', 'tabla')) return ['confectii'];
  // pardoseala de beton, cu tot ce intră sub ea
  if (h('quartz') || (h('pard') && h('beton')) || (h('pard') && h('umpl')) || (str && (h('pard', 'folie', 'fibre', 'strat', 'rost') && !h('umpl', 'fund', 'zid')))) return ['pardBeton', 'pard', ...(str ? ['struct'] : [])];
  // terasamente
  if (h('sap', 'teras')) return ['sap', 'infra', 'fund', 'struct'];
  if (h('umpl')) return h('fund') ? ['umpl', 'infra', 'fund', 'struct'] : ['umpl', 'infra', 'struct'];
  // izolații și acoperiș, înaintea elementelor pe care stau
  if (h('rost')) return [];
  if (h('spalet')) return h('decor') ? ['tencDec', 'fatada'] : ['fin', 'arh'];
  if (h('glet', 'spaclu') && (h('exter') || c.includes('plasa'))) return ['termoFat', 'termo', 'fatada'];
  if (h('panou') && h('termo') || h('sandvis')) return ['panouri', 'inchideri'];
  if (h('glaf') || (h('etans') && h('fereastra'))) return ['fereastra', 'tamplExt', 'tampl'];
  if (h('tavan', 'scafa')) return ['tavan', ...(h('gips') ? ['gips'] : []), 'fin', 'arh'];
  if (h('gips')) return (h('perete') && !h('tenc', 'placare')) || etichete(c[0])[0] === 'perete' ? ['gips', 'compart', 'fin', 'arh'] : ['gips', 'fin', 'arh'];
  if (h('hidro')) return h('fpo', 'acoperis', 'invel') ? ['hidroAcop', 'invel', 'acoperis'] : h('fund', 'hdpe', 'soclu') ? ['hidroFund', 'hidro'] : ['hidro'];
  if (h('hdpe')) return ['hidroFund', 'hidro'];
  if (h('anticondens')) return ['invel', 'acoperis'];
  if (h('decor') && !h('tenc')) return h('termo') || h('exter') ? ['fatada'] : [];
  if (h('termo')) {
    if (h('sarpanta') && !h('acoperis', 'invel')) return ['termoAcop', 'acoperis'];
    if (h('acoperis', 'invel', 'panta')) return ['termoAcop', 'invel', 'acoperis'];
    if (h('pard', 'sapa')) return ['sapa', 'pard', 'fin'];
    if (h('extrudat', 'soclu', 'fund')) return ['termoSoclu', 'termo'];
    return ['termoFat', 'termo', 'fatada'];
  }
  if (h('jgheab')) return ['jgheab', 'invel', 'acoperis'];
  if (h('luminator')) return ['luminator', 'invel', 'acoperis'];
  if (h('sarpanta')) return ['sarpanta', 'acoperis', 'supra', 'struct'];
  if (h('tabla') && h('placare')) return ['placFat', 'fatada'];
  if (h('trapez') && !h('planseu')) return ['trapez', 'invel', 'acoperis'];
  if (h('invel', 'acoperis') && !h('structura', 'grinda')) return ['invel', 'acoperis'];
  if (h('glass', 'cortina', 'usa', 'fereastra', 'tampl')) return temeTamplarie(s);
  // confecții
  if (h('balustrada')) return ['balustrada', 'confectii'];
  if (h('confectii')) return ['confectii', 'metal', ...(str ? STRUCT : [])];
  if (h('impact')) return ['fin', 'arh'];
  // finisaje
  if (h('aparenta') && h('zid', 'placare', 'aparenta')) return ['aparenta', 'placFat', 'fatada'];
  if (h('gresie') && prima !== 'zid') return h('faianta') || h('perete') ? ['gresie', 'fin', 'arh'] : ['gresiePard', 'gresie', 'pard', 'fin', 'arh'];
  if (h('parchet')) return ['parchet', 'pard', 'fin', 'arh'];
  if (h('covor') || (h('pard') && pvc)) return ['covor', 'pard', 'fin', 'arh'];
  if (h('sapa')) return ['sapa', 'pard', 'fin', 'arh'];
  if (h('hpl')) return h('inter') ? ['placInt', 'fin', 'arh'] : ['placFat', 'fatada'];
  if (h('tenc')) return h('decor') ? ['tencDec', 'fatada', 'termosistem'] : h('exter', 'fatada') ? ['tencExt', 'fatada', 'termosistem'] : ['tenc', 'fin', 'arh'];
  if (h('glet')) return ['glet', 'zugr', 'fin', 'arh'];
  if (h('zugr')) return str || h('metalic') ? ['metal', ...(str ? ['confectii'] : [])] : h('fatada', 'exter') ? ['tencDec', 'fatada'] : ['zugr', 'glet', 'fin', 'arh'];
  if (h('pard', 'plinta')) return ['pard', 'fin', 'arh'];
  // zidărie
  if (h('centura') && (!h('zid') || h('beton', 'armare', 'cofraj'))) return ['centura', ...STRUCT];
  if (h('zid')) {
    const cm = c.map((x) => /^(\d{2})(cm)?$/.exec(x)).find((x) => x), g = cm ? +cm[1] : 0;
    return h('exter') || (!h('inter') && g >= 30 && g < 50) ? ['zidExt', 'zid', 'inchideri', 'arh'] : h('inter', 'compart') || (g && g <= 15) ? ['zidInt', 'zid', 'arh'] : ['zid', 'inchideri', 'arh'];
  }
  if (h('compart')) return ['compart', 'fin', 'arh'];
  // elemente de structură
  if (h('fund')) return ['fund', 'infra', 'struct'];
  if (h('infra')) return ['infra', 'struct'];
  for (const e of ['suprabet', 'lift', 'diafragma', 'soclu', 'planseu', 'grinda', 'stalp', 'contrav', 'monolit']) if (h(e)) return h('metalic') && e !== 'lift' && !h('beton') ? [e, 'metal', ...STRUCT] : [e, 'prefab', ...STRUCT];
  if (h('scara', 'rampa')) return h('metalic', 'exter', 'tabla') ? ['confectii'] : ['scara', ...(str ? STRUCT : [])];
  if (h('structura') && h('metalic')) return ['metal', ...STRUCT];
  if (h('supra')) return ['supra', 'struct'];
  if (str && c.join(' ').includes('c8 10')) return ['fund', 'infra', 'struct'];
  if (h('beton', 'armare', 'cofraj')) return [h('cofraj') ? 'cofraj' : h('armare') ? 'armare' : 'beton', ...(str || !afar ? ['struct'] : [])];
  if (h('structura')) return ['struct'];
  if (h('fin')) return h('fatada', 'exter') ? ['fatada'] : ['fin'];
  if (h('fatada')) return ['fatada'];
  return [];
}

// ---------- listele de bani

type Obiect = { aparte: boolean; anonim: boolean; corpuri: Set<string>; ob: string; nume: Set<string>; afara: boolean };
type Lista = { text: string; obiect: Obiect; meserie: string; str: boolean; canal: boolean; afara: boolean; nivel: string };

/** Meseria din numele listei: o instalație, demolări, organizare, structură sau gol. */
function meserieLista(s: Semne): string {
  if (s.has('dem')) return 'dem';
  if (s.has('org')) return 'org';
  return meseriiInst(s)[0] ?? '';
}

/**
 * Leagă articolele cu bani de rândurile din grafic: id articol → id rând.
 * Cere aceeași clădire, aceeași meserie și un singur rând potrivit. Altfel articolul rămâne nelegat.
 */
export function leagaBani(randuri: RandGrafic[], articole: ArticolBani[], liste: DocBani['liste']): Record<string, string> {
  const noduri = arbore(randuri);
  const rez: Record<string, string> = {};
  if (!noduri.length) return rez;

  // obiectele din documentul cu banii
  const obiecte = new Map<string, Obiect>(), foi = new Map<string, Lista>(), dupaCod = new Map(liste.map((l) => [l.cod, l]));
  const coduriListe = liste.map((l) => l.cod).filter(Boolean).sort((a, b) => b.length - a.length);
  const foaie = (a: ArticolBani): Lista => {
    const k = `${a.lista}|${a.obiect}`, gata = foi.get(k);
    if (gata) return gata;
    const l = dupaCod.get(a.lista) ?? dupaCod.get(coduriListe.find((c) => a.lista.startsWith(c)) ?? '');
    const text = `${l?.nume ?? ''} ; ${a.lista}`, s = semne(cuvinte(text)), c = coduri(text), nume = numeObiect(text);
    const corp = c.find((x) => x.fel !== 'ob'), ob = c.find((x) => x.fel === 'ob')?.nr ?? (a.obiect || l?.obiect || '');
    const mes = meserieLista(s), aparte = mes === 'dem' || mes === 'org';
    const cheie = aparte ? `${mes} ${a.lista}` : ob || corp?.fel === 'corp' ? `ob ${ob || corp?.nr}` : corp ? `${corp.fel} ${corp.nr}` : s.has('cladire') ? [...new Set(nume)].sort().join(' ') : '';
    const o = obiecte.get(cheie) ?? { aparte, anonim: !cheie, corpuri: new Set<string>(), ob, nume: new Set<string>(), afara: true };
    if (corp) o.corpuri.add(`${corp.fel} ${corp.nr}`);
    const af = eAfara(s);
    nume.forEach((x) => o.nume.add(x));
    o.afara = o.afara && af;
    obiecte.set(cheie, o);
    const f = { text, obiect: o, meserie: mes, str: s.has('structura') || /\bstr\b/.test(simplu(text)), canal: s.has('canal') && !s.has('apa'), afara: af, nivel: nivelul(text) };
    foi.set(k, f);
    return f;
  };
  articole.forEach(foaie);
  const O = [...obiecte.values()].filter((o) => !o.aparte), cladiri = O.filter((o) => !o.anonim && (!o.afara || o.corpuri.size));
  const cateAu = new Map<string, number>();
  O.forEach((o) => o.nume.forEach((x) => cateAu.set(x, (cateAu.get(x) ?? 0) + 1)));

  // al cui e fiecare rând: obiectele lui, null = tot șantierul, 'strain' = o clădire pe care banii nu o cunosc
  type Al = Set<Obiect> | null | 'strain';
  const dupaNume = (t: string): Obiect | null => {
    const n = new Set(numeObiect(t));
    let max = 0, best: Obiect | null = null;
    for (const o of cladiri) {
      let p = 0;
      n.forEach((x) => { if (o.nume.has(x)) p += cateAu.get(x) === 1 ? 2 : 0.5; });
      if (p > max) { max = p; best = o; } else if (p === max) best = null;
    }
    return max >= 1 ? best : null;
  };
  const texte = noduri.map((n) => [n, ...n.sus].map((x) => x.r.nume));
  const locuriG = new Set<string>();
  let numereBune = true;
  for (const t of new Set(texte.flat())) {
    const c = coduri(t);
    if (!c.length) continue;
    c.forEach((x) => locuriG.add(`${x.fel} ${x.nr}`));
    const o = dupaNume(t);
    if (o && c.length === 1 && !o.corpuri.size && o.ob && o.ob !== c[0].nr) numereBune = false;
  }
  const memo = new Map<string, Al>();
  const alCui = (t: string): Al => {
    if (memo.has(t)) return memo.get(t)!;
    const c = coduri(t), o = dupaNume(t);
    let al: Al = null;
    if (o) al = new Set([o]);
    else if (c.length) {
      const v = c.flatMap((x) => {
        const drept = cladiri.filter((y) => y.corpuri.has(`${x.fel} ${x.nr}`) || (x.fel === 'ob' && y.ob === x.nr));
        return drept.length ? drept : x.fel === 'corp' && numereBune ? cladiri.filter((y) => !y.corpuri.size && y.ob === x.nr) : [];
      });
      al = v.length ? new Set(v) : cladiri.length === 1 && locuriG.size === 1 ? null : 'strain';
    } else if (cuvinte(t).some((x) => CLADIRE.test(x)) && cladiri.length > 1) al = 'strain';
    memo.set(t, al);
    return al;
  };
  type Tinta = { id: string; nume: string; al: Al; afara: boolean; niv: string; cuv: Set<string> };
  const dupaTema = new Map<string, Tinta[]>(), prezente = new Set<Obiect>();
  noduri.forEach((n, i) => {
    let al: Al = null, niv = '';
    for (const t of texte[i]) { al = alCui(t); if (al) break; }
    for (const t of texte[i]) { niv = nivelul(t); if (niv) break; }
    if (al && al !== 'strain') al.forEach((o) => prezente.add(o));
    const x: Tinta = { id: n.r.id, nume: n.r.nume, al, afara: afara(n), niv, cuv: new Set(cuvinte(n.r.nume).filter((c) => c.length > 3).map((c) => c.slice(0, 6))) };
    temeRand(n).forEach((t) => dupaTema.set(t, [...(dupaTema.get(t) ?? []), x]));
  });
  const cuLoc = [...dupaTema.values()].some((v) => v.some((x) => x.al));
  const amandoua = noduri.some(afara) && noduri.some((n) => !afara(n)) && O.some((o) => !o.afara);

  // ce fel de lucrare e fiecare articol
  const teme = new Map<string, string[]>();
  const temeArticol = (a: ArticolBani, f: Lista): string[] => {
    const k = `${f.meserie}|${f.canal}|${f.str}|${f.afara}|${a.nume}`, gata = teme.get(k);
    if (gata) return gata;
    const tot = cuvinte(a.nume), c = inceputul(tot), s = semne(c);
    let v: string[];
    if (f.meserie === 'org' || s.has('org')) v = ['org'];
    else if (c.length && etichete(c[0]).includes('dem')) v = ['dem'];
    else if (f.meserie === 'dem') v = s.has('dem') || /\b(moloz|evacuare|incarcare)/.test(c.slice(0, 4).join(' ')) ? ['dem'] : [];
    else if (f.meserie) v = temeInst(f.meserie === 'san' && s.has('inc') ? 'inc' : f.meserie, c, s);
    else {
      const m = meseriiInst(s)[0], sapInst = m && are(s, 'sap', 'umpl');
      v = sapInst || INSTALATII.includes(primul(c)) ? [] : temeConstructii(c, s, f.str, f.afara);
      if (!v.length && !are(s, 'rost', 'scara')) v = m ? temeInst(m, c, s) : c.length < tot.length && !s.size ? temeConstructii(tot, semne(tot), f.str, f.afara) : [];
    }
    // Într-o listă numai de canalizare, tuburile și căminele sunt ale canalizării.
    if (f.canal && f.meserie === 'san' && v.includes('san') && !v.includes('san.canal')) v = ['san.canal', ...v];
    teme.set(k, v);
    return v;
  };
  const fise = articole.map((a) => { const f = foaie(a); return { a, f, t: temeArticol(a, f) }; });
  // „Cofraj” sau „Armătură” fără alt cuvânt, între două articole de același fel din aceeași listă, e tot de acolo.
  const gol = (t: string[]) => t[0] === 'cofraj' || t[0] === 'armare' || t[0] === 'beton';
  const vecin = (i: number, p: number) => {
    let j = i + p;
    while (j >= 0 && j < fise.length && fise[j].a.lista === fise[i].a.lista && gol(fise[j].t)) j += p;
    return j >= 0 && j < fise.length && fise[j].a.lista === fise[i].a.lista ? fise[j].t : NIMIC;
  };
  /** Demolările se leagă doar de rândul care numește aceeași clădire sau de unul general. */
  const demolare = (f: Lista, a: ArticolBani): string => {
    const t = f.meserie === 'dem' ? f.text : a.nume, c = new Set(coduri(t).map((x) => x.nr)), n = new Set(numeObiect(t));
    const v = (dupaTema.get('dem') ?? []).map((x) => {
      const cr = coduri(x.nume), nr = cuvinte(x.nume).some((y) => CLADIRE.test(y)) ? numeObiect(x.nume) : [];
      return { x, p: cr.filter((y) => c.has(y.nr)).length * 2 + nr.filter((y) => n.has(y)).length, general: !cr.length && !nr.length };
    });
    const m = Math.max(0, ...v.map((y) => y.p)), b = v.filter((y) => (m ? y.p === m : y.general));
    const u = b.length > 1 ? ceaMaiApropiata(b.map((y) => y.x), a.nume) : b.map((y) => y.x);
    return u.length === 1 ? u[0].id : '';
  };
  const deUnde = (t: string[]) => (t.includes('fund') ? ['fund', 'infra', 'struct'] : t[0] === 'pardBeton' ? t : NIMIC);

  fise.forEach(({ a, f, t }, i) => {
    if (gol(t) && f.str) {
      const x = deUnde(vecin(i, -1)), y = deUnde(vecin(i, 1));
      if (x.length && x[0] === y[0]) t = [t[0], ...x];
    }
    if (t[0] === 'dem') {
      const id = demolare(f, a);
      if (id) rez[a.id] = id;
      return;
    }
    if (f.obiect.aparte && t[0] !== 'org') return;
    const o = f.obiect, cunoscut = prezente.has(o) || o.afara || (!cuLoc && (o.anonim || cladiri.length < 2));
    const niv = nivelul(a.nume) || f.nivel, cod = coduri(a.nume, false).find((x) => x.fel !== 'ob' && locuriG.has(`${x.fel} ${x.nr}`));
    const alLui = cod ? alCui(cod.text) : null;
    // Un rând care numește doar clădirea ține tot ce e la ea.
    // Umplutura nu e stâlpi și grinzi: unde fundațiile au rândul lor, nu cade pe structura întreagă.
    if ((t[0] === 'umpl' || t[0] === 'sap') && dupaTema.get('fund')?.some((x) => !x.al || (x.al !== 'strain' && x.al.has(o)))) t = t.filter((x) => x !== 'struct');
    if (prezente.has(o)) t = [...t, ...(t.length && !f.meserie && !t.includes('inst') ? ['constr'] : []), 'tot'];
    for (let k = 0; k < t.length; k++) {
      // Când clădirea nu se regăsește în grafic, doar potrivirea exactă și unică trece.
      if (!cunoscut && k > 0) return;
      let v = dupaTema.get(t[k]);
      if (!v) continue;
      if (t[k] === 'tot' || t[k] === 'constr') v = v.filter((x) => x.al && x.al !== 'strain' && x.al.has(o));
      const peste = t[0] === 'gard' || t[0] === 'verde' || t[0] === 'trotuar' || t[0] === 'bordura' || t[0] === 'pavaj' || t[0] === 'uzura' || t[0] === 'semn';
      if (amandoua && !peste) v = v.filter((x) => x.afara === f.afara || t[0] === 'org');
      if (/^usi/.test(t[0]) && /metalic/i.test(a.nume)) v = v.filter((x) => !/pvc|lemn/i.test(x.nume));
      if (niv) v = v.filter((x) => !x.niv || x.niv === niv);
      if (prezente.has(o) || (cunoscut && !o.afara)) {
        const lor = alLui && alLui !== 'strain' ? alLui : null;
        const ale = v.filter((x) => x.al && x.al !== 'strain' && (lor ? [...lor].some((y) => (x.al as Set<Obiect>).has(y)) : x.al.has(o)));
        v = ale.length ? ale : v.filter((x) => x.al === null || (x.al === 'strain' && cladiri.length < 2) || (peste && x.afara));
      } else if (!o.afara) v = v.filter((x) => x.al === null || x.al === 'strain');
      if (!v.length) continue;
      if (v.length > 1) v = ceaMaiApropiata(v, a.nume);
      if (v.length === 1) rez[a.id] = v[0].id;
      return;
    }
  });
  return rez;
}

/** Între mai multe rânduri de același fel hotărăsc cuvintele comune, doar dacă unul singur are cele mai multe. */
function ceaMaiApropiata<T extends { cuv: Set<string> }>(v: T[], nume: string): T[] {
  const c = new Set(cuvinte(nume).filter((x) => x.length > 3).map((x) => x.slice(0, 6)));
  const p = v.map((x) => { let n = 0; x.cuv.forEach((y) => { if (c.has(y)) n++; }); return n; });
  const m = Math.max(...p);
  return m ? v.filter((_, i) => p[i] === m) : v;
}

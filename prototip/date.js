// Date inventate. Structura seamănă cu a unei hale reale, cifrele nu.
// start/stop: zile față de azi. f: cât la sută e deja făcut.
const LUCRARE = { nume: 'Hala nouă', faze: [
  { id: 'fundatie', nume: 'Fundație', c: '#8b6b4e', start: -52, stop: -30, articole: [
    { id: 'sapatura', nume: 'Săpătură', um: 'm³', cantitate: 260, pret: 40, f: 1, alias: 'sapat excavatie pamant' },
    { id: 'beton', nume: 'Beton în fundații', um: 'm³', cantitate: 125, pret: 586, f: 1, alias: 'betonat' },
    { id: 'armatura', nume: 'Armătură', um: 'kg', cantitate: 4600, pret: 6.6, f: 1, alias: 'fier otel' } ] },
  { id: 'structura', nume: 'Structură', c: '#ff6a2b', start: -36, stop: -12, articole: [
    { id: 'stalpi', nume: 'Stâlpi prefabricați', um: 'buc', cantitate: 10, pret: 10098, f: 1 },
    { id: 'grinzi', nume: 'Grinzi', um: 'buc', cantitate: 5, pret: 32288, f: 1, alias: 'grinda ferme' } ] },
  { id: 'inchideri', nume: 'Acoperiș și fațadă', c: '#5b7ea8', start: -18, stop: 9, articole: [
    { id: 'panacop', nume: 'Panouri acoperiș', um: 'm²', cantitate: 640, pret: 165, f: .82, alias: 'tabla invelitoare sandwich' },
    { id: 'panfat', nume: 'Panouri fațadă', um: 'm²', cantitate: 480, pret: 150, f: .55, alias: 'pereti exteriori sandwich fatade' },
    { id: 'jgheab', nume: 'Jgheaburi și burlane', um: 'm', cantitate: 96, pret: 85, f: .25, alias: 'jgheab burlan' },
    { id: 'usi', nume: 'Uși industriale', um: 'buc', cantitate: 6, pret: 5900, f: 0, alias: 'usa poarta sectionala' } ] },
  { id: 'arhitectura', nume: 'Finisaje interioare', c: '#d9922e', start: -13, stop: 23, articole: [
    { id: 'pereti', nume: 'Pereți gips-carton', um: 'm²', cantitate: 420, pret: 238, f: .37, alias: 'rigips perete gipscarton' },
    { id: 'tavane', nume: 'Tavane false', um: 'm²', cantitate: 300, pret: 180, f: .15, alias: 'tavan casetat rigips gipscarton' },
    { id: 'vopsitorie', nume: 'Vopsitorie', um: 'm²', cantitate: 1200, pret: 28, f: 0, alias: 'vopsit vopsea zugravit lavabil' } ] },
  { id: 'sanitare', nume: 'Instalații sanitare', c: '#1f9bb5', start: -8, stop: 28, articole: [
    { id: 'teava', nume: 'Țeavă apă', um: 'm', cantitate: 180, pret: 146, f: .4, alias: 'tevi conducta ppr' },
    { id: 'canalizare', nume: 'Canalizare', um: 'm', cantitate: 90, pret: 95, f: .44, alias: 'teava pvc scurgere' },
    { id: 'obiecte', nume: 'Obiecte sanitare', um: 'buc', cantitate: 14, pret: 1200, f: 0, alias: 'lavoar wc chiuveta' } ] },
  { id: 'electrice', nume: 'Instalații electrice', c: '#c9a400', start: 4, stop: 34, articole: [
    { id: 'cabluri', nume: 'Cabluri', um: 'm', cantitate: 2400, pret: 18, f: 0, alias: 'cablu tras' },
    { id: 'tablouri', nume: 'Tablouri electrice', um: 'buc', cantitate: 3, pret: 8500, f: 0, alias: 'tablou' },
    { id: 'corpuri', nume: 'Corpuri de iluminat', um: 'buc', cantitate: 58, pret: 310, f: 0, alias: 'lampi lampa becuri led' },
    { id: 'prize', nume: 'Prize', um: 'buc', cantitate: 64, pret: 85, f: 0, alias: 'priza intrerupatoare' } ] },
  { id: 'platforma', nume: 'Platformă exterioară', c: '#7b8794', start: 16, stop: 39, articole: [
    { id: 'balast', nume: 'Strat de balast', um: 'm³', cantitate: 210, pret: 120, f: 0, alias: 'piatra umplutura' },
    { id: 'pavaj', nume: 'Beton platformă', um: 'm²', cantitate: 700, pret: 96, f: 0, alias: 'pavaj curte exterior' } ] }
] };
// Împarte ce e deja făcut pe zile lucrătoare trecute, ca istoricul și calendarul să fie pline.
function exemplu(M, azi) {
  const log = []; let id = 1;
  const faze = LUCRARE.faze.map((f, fi) => {
    const inceput = M.plus(azi, f.start), final = M.plus(azi, f.stop);
    f.articole.forEach((a, ai) => {
      let rest = Math.round(a.cantitate * a.f); if (!rest) return;
      const z = []; for (let d = inceput; d < azi && d <= final; d = M.plus(d, 1)) if (M.data(d).getDay() % 6) z.push(d);
      const n = f.articole.length, ales = z.filter((_, i) => a.um === 'buc' ? true : (i + ai) % n < 2);
      const zi = (ales.length ? ales : z).slice(0, a.um === 'buc' ? rest : undefined);
      zi.forEach((d, i) => { const r = zi.length - i, q = r === 1 ? rest : Math.min(rest, Math.round(rest / r * (.75 + ((i * 7 + ai * 3 + fi) % 6) / 10))); if (q > 0) { log.push({ id: id++, a: a.id, d, q }); rest -= q; } });
    });
    return { id: f.id, nume: f.nume, c: f.c, inceput, final, articole: f.articole.map(({ f: _, ...a }) => a) };
  });
  log.push({ id: id++, a: 'pereti', d: azi, q: 12 });
  return { faze, log };
}
if (typeof module !== 'undefined') module.exports = { LUCRARE, exemplu };

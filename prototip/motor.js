// Motorul aplicației: calcule și înțelegerea textului. Funcții pure, fără ecran.
// Procentele și banii nu se salvează niciodată; se calculează din notări.
const Motor = (() => {
  const ZI = 864e5;
  // Zilele sunt text local AAAA-LL-ZZ. Calculele dintre zile se fac pe ora 12, ca să nu conteze ora de vară.
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const data = (s) => { const [a, l, z] = s.split('-').map(Number); return new Date(a, l - 1, z, 12); };
  const plus = (s, n) => { const d = data(s); d.setDate(d.getDate() + n); return iso(d); };
  const zile = (a, b) => Math.round((data(b) - data(a)) / ZI);
  const lucratoare = (a, b) => { let n = 0; for (let z = a; z <= b; z = plus(z, 1)) if (data(z).getDay() % 6) n++; return n; };

  function calcul(faze, log, azi) {
    const exec = {}, peZi = {}, pret = {};
    faze.forEach((f) => f.articole.forEach((a) => { pret[a.id] = a.pret; }));
    for (const e of log) {
      if (!(e.a in pret)) continue;
      exec[e.a] = (exec[e.a] || 0) + e.q;
      peZi[e.d] = (peZi[e.d] || 0) + e.q * pret[e.a];
    }
    const T = { val: 0, exec: 0, plan: 0, faze: [], art: {}, peZi };
    for (const f of faze) {
      const F = { ...f, val: 0, exec: 0, art: [] };
      for (const a of f.articole) {
        const e = exec[a.id] || 0, val = a.cantitate * a.pret, p = Math.min(1, e / a.cantitate);
        const A = { ...a, faza: f.id, exec: e, val, p, rest: Math.max(0, a.cantitate - e) };
        F.val += val; F.exec += val * p; F.art.push(A); T.art[a.id] = A;
      }
      F.p = F.val ? F.exec / F.val : 0;
      F.plan = planificat(f, azi);
      F.durata = f.inceput && f.final ? zile(f.inceput, f.final) + 1 : 0;
      F.urma = Math.max(0, Math.round((F.plan - F.p) * F.durata));
      F.ramase = f.final && azi <= f.final ? lucratoare(azi < f.inceput ? f.inceput : azi, f.final) : 0;
      F.stare = F.p >= 0.9999 ? 'gata' : !F.durata ? 'fara' : azi < f.inceput && !F.exec ? 'urmeaza' : azi > f.final ? 'depasit' : F.urma >= 1 ? 'urma' : 'timp';
      T.val += F.val; T.exec += F.exec; T.plan += F.val * F.plan; T.faze.push(F);
    }
    T.p = T.val ? T.exec / T.val : 0; T.planP = T.val ? T.plan / T.val : 0;
    // Contribuția zilei la total, plafonată la contract, ca suma zilelor să dea exact totalul.
    T.zi = (z) => T.p - procent(faze, log.filter((e) => e.d !== z));
    return T;
  }
  const planificat = (f, z) => !f.inceput || !f.final ? 0 : Math.min(1, Math.max(0, (zile(f.inceput, z) + 1) / (zile(f.inceput, f.final) + 1)));
  function procent(faze, log) {
    const q = {}; log.forEach((e) => { q[e.a] = (q[e.a] || 0) + e.q; });
    let v = 0, x = 0;
    faze.forEach((f) => f.articole.forEach((a) => { const t = a.cantitate * a.pret; v += t; x += t * Math.min(1, (q[a.id] || 0) / a.cantitate); }));
    return v ? x / v : 0;
  }

  // Cât trebuie făcut pe zi, rotunjit în sus la ceva ce se poate măsura pe șantier.
  const peZi = (rest, zile, um) => {
    if (!(rest > 0)) return 0;
    const r = zile > 0 ? rest / zile : rest;
    return Math.min(rest, um === 'buc' || r >= 10 ? Math.ceil(r - 1e-9) : Math.ceil(r * 10 - 1e-9) / 10);
  };
  // Lista zilei. Se calculează din ce era făcut până ieri, ca ținta să nu se miște în timp ce notezi.
  // Din fiecare fază începută: cel mult două articole, întâi cele deja începute, apoi cele mai valoroase.
  function deLucru(faze, log, azi, max = 6) {
    const T = calcul(faze, log.filter((e) => e.d < azi), azi), f0 = {};
    log.forEach((e) => { if (e.d === azi) f0[e.a] = (f0[e.a] || 0) + e.q; });
    return T.faze.filter((f) => f.durata && f.inceput <= azi && f.stare !== 'gata').sort((a, b) => (b.stare === 'depasit') - (a.stare === 'depasit') || b.urma - a.urma).flatMap((f) => {
      const c = f.art.filter((a) => a.rest > 0).sort((a, b) => b.rest * b.pret - a.rest * a.pret), inc = c.filter((a) => a.exec > 0);
      return (inc.length ? inc : c).slice(0, 2).map((a) => ({ a: a.id, faza: f.id, tinta: peZi(a.rest, f.ramase, a.um), facut: f0[a.id] || 0 }));
    }).slice(0, max);
  }

  // ---- „30 mp gips-carton, 12 grinzi și am terminat săpătura” -> notări
  const curat = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/²/g, '2').replace(/³/g, '3');
  const UNIT = { m2: 'm²', mp: 'm²', metripatrati: 'm²', m3: 'm³', mc: 'm³', metricubi: 'm³', cubi: 'm³', kg: 'kg', kilograme: 'kg', kile: 'kg', kil: 'kg', tone: 't', tona: 't', t: 't', buc: 'buc', bucati: 'buc', bucata: 'buc', m: 'm', ml: 'm', metri: 'm', metru: 'm' };
  const NUM = { un: 1, o: 1, unu: 1, una: 1, doi: 2, doua: 2, trei: 3, patru: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, noua: 9, zece: 10 };
  const STOP = new Set('am azi ieri s-a sa facut fac montat montare turnat turnare pus pusa puse dat executat lucrat realizat si de la din cu pe in un o cei cele mai inca doar a ai au fost patrati patrat cubi liniari lei'.split(' '));
  const TOT = /^(termin|gata|finaliz|tot$|toata$|toate$|restul$|complet)/;
  const numar = (s) => {
    s = String(s).trim().replace(/\s/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
    s = s.replace(',', '.');
    return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN;
  };
  const NR = /^\d[\d.,]*$/;

  function bucati(text) {
    let t = curat(text).replace(/metri\s+patrati/g, 'mp').replace(/metri\s+cubi/g, 'mc').replace(/metri\s+liniari/g, 'ml');
    t = t.replace(/(\d)\s*(m2|m3|mp|mc|ml|kg|buc|m|t)\b/g, '$1 $2');
    const out = [];
    for (const seg of t.split(/,(?!\d)|;|\n|\.(?!\d)|\bsi\b|\bplus\b|\bapoi\b/)) {
      const w = seg.split(/[^a-z0-9.,-]+/).map((x) => x.replace(/^[.,-]+|[.,-]+$/g, '')).filter(Boolean);
      if (!w.length) continue;
      // „30 mp pereți 12 m țeavă”: fără virgulă, fiecare număr de la început deschide altă notare.
      const primul = w.findIndex((x) => NR.test(x)), inainte = w.slice(0, Math.max(0, primul)).some((x) => !STOP.has(x));
      let cur = [];
      w.forEach((x) => { if (NR.test(x) && !inainte && cur.some((y) => NR.test(y)) && cur.some((y) => !NR.test(y) && !(y in UNIT) && !STOP.has(y))) { out.push(cur); cur = []; } cur.push(x); });
      if (cur.length) out.push(cur);
    }
    return out;
  }
  const asemanare = (q, k) => {
    if (q === k) return 3;
    let i = 0; while (i < q.length && q[i] === k[i]) i++;
    const m = Math.min(q.length, k.length);
    if (i === q.length && i >= 3) return 2.2;                       // început de cuvânt, cât încă se scrie
    return i >= 4 && i >= m - 2 || i >= 3 && i >= m - 1 ? 2 : 0;    // pereții / pereți, grinzile / grinzi
  };
  const cuvinte = (s) => curat(s).split(/[^a-z0-9]+/).filter((x) => x.length > 1 && !STOP.has(x));

  function cauta(text, articole, um, recente = []) {
    const q = Array.isArray(text) ? text : cuvinte(text);
    if (!q.length) return [];
    return articole.map((a) => {
      const nume = cuvinte(a.nume), alte = cuvinte(a.alias || '');
      let s = 0, gasite = 0;
      for (const w of q) {
        const m = Math.max(0, ...nume.map((k) => asemanare(w, k)), ...alte.map((k) => asemanare(w, k) * 0.75));
        if (m) { gasite++; s += m; }
      }
      if (!gasite) return null;
      s *= gasite / q.length;
      if (um) s += a.um === um ? 1 : -1.5;
      const r = recente.indexOf(a.id); if (r >= 0) s += 0.4 - Math.min(0.3, r * 0.05);
      if (a.rest > 0) s += 0.3;
      return { a, s };
    }).filter((x) => x && x.s > 0.8).sort((x, y) => y.s - x.s);
  }

  function intelege(text, articole, recente) {
    return bucati(text).map((w) => {
      let q = null, um = null, tot = false; const rest = [];
      w.forEach((x) => {
        if (NR.test(x) && q === null) { const n = numar(x); if (n > 0) q = n; } else if (x in UNIT && !um) um = UNIT[x];
        else if (TOT.test(x)) tot = true; else rest.push(x);
      });
      if (q === null) { const i = rest.findIndex((x) => x in NUM); if (i >= 0) { q = NUM[rest[i]]; rest.splice(i, 1); } }
      const c = rest.flatMap((x) => x.split(/[^a-z0-9]+/)).filter((x) => x.length > 1 && !STOP.has(x));
      if (!c.length && q === null) return null;
      const g = cauta(c, articole, um, recente), a = g[0] && g[0].a;
      if (a && q === null && tot) q = a.rest;
      return { brut: w.join(' '), a: a ? a.id : null, q, um, nesigur: !!(g[1] && g[0].s - g[1].s < 0.5), alte: g.slice(0, 4).map((x) => x.a.id), umDiferit: !!(a && um && a.um !== um) };
    }).filter(Boolean);
  }
  return { iso, data, plus, zile, lucratoare, calcul, planificat, procent, peZi, deLucru, curat, numar, cauta, intelege };
})();
if (typeof module !== 'undefined') module.exports = Motor;

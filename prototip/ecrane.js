{
const M = Motor, $ = (i) => document.getElementById(i), CHEIE = 'jurnal-santier-1';
const azi = () => M.iso(new Date());
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nr = (x, d = 2) => (+x).toLocaleString('ro-RO', { maximumFractionDigits: d, useGrouping: 'always' });
const lei = (x) => nr(x, 0) + ' lei', pc = (x, d = 0) => nr(x * 100, d) + '%';
const pc1 = (x) => (x * 100).toLocaleString('ro-RO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
// Nimic nu arată 100% dacă nu e chiar gata.
const pa = (p) => p >= .9999 ? 'Gata' : pc(Math.min(.99, p));
const zi = (s, o = { day: 'numeric', month: 'long' }) => M.data(s).toLocaleDateString('ro-RO', o);
const mare = (s) => s[0].toUpperCase() + s.slice(1);
const nz = (n) => n === 1 ? 'o zi' : n + (n % 100 > 0 && n % 100 < 20 ? '' : ' de') + ' zile';
const nl = (n) => n === 1 ? 'o lucrare' : n + (n % 100 > 0 && n % 100 < 20 ? '' : ' de') + ' lucrări';
const ic = (p) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I = { azi: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', luc: 'M4 6h9M8 12h10M12 18h8', luna: 'M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4', x: 'M6 6l12 12M18 6L6 18', inap: 'M15 5l-7 7 7 7', cos: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', ok: 'M5 12.5l5 5L19 7' };

let S, T, tab = 'azi', ziSel = azi(), luna = azi().slice(0, 7), stiva = [], C = null, anulare = null, vechi = {};
const nou = () => ({ ...exemplu(M, azi()), urm: 1e4 });
try { S = JSON.parse(localStorage.getItem(CHEIE)); } catch {}
if (!S || !S.faze || !S.log) S = nou();
const tine = () => { try { localStorage.setItem(CHEIE, JSON.stringify(S)); } catch {} };
const recalc = () => { T = M.calcul(S.faze, S.log, azi()); };
const recente = () => [...new Set([...S.log].sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : b.id - a.id).map((e) => e.a))];
const faza = (id) => T.faze.find((f) => f.id === id), art = (id) => T.art[id];
const leiZi = (z) => T.peZi[z] || 0;

// ---- Hala: fiecare fază e o piesă din clădire. Punctat = de făcut, plin = făcut.
function hala() {
  const K = {
    fundatie: ['x', 24, 270, '#c4ccd8', ['M24 176h270v10H24z', 'M34 186h22v11H34zM98 186h22v11H98zM162 186h22v11h-22zM226 186h22v11h-22zM268 186h22v11h-22z']],
    structura: ['x', 32, 254, '#ff6a2b', ['M40 82h8v94h-8zM104 82h8v94h-8zM168 82h8v94h-8zM232 82h8v94h-8zM274 82h8v94h-8z', 'M32 74h254v8H32z']],
    inchideri: ['x', 22, 274, '#eef3fb', ['M22 74L159 36l137 38h-26L159 44 48 74z', 'M48 88h56v26H48zM48 117h56v26H48zM48 146h20v30H48zM96 146h8v30h-8zM68 146h28v7H68z']],
    arhitectura: ['y', 90, 86, '#ffc98a', ['M112 96h56v32h-20v48h-36z', 'M176 90h56v5h-56z', 'M240 104h34v72h-34z']],
    sanitare: ['x', 176, 60, '#66d9ef', ['M178 166h52v5h-52zM186 140h5v26h-5zM204 140h5v26h-5zM222 140h5v26h-5z', 'M182 133h13v7h-13zM200 133h13v7h-13zM218 133h13v7h-13z']],
    electrice: ['x', 176, 60, '#ffe066', ['M178 98h52v3h-52z', 'M183 101h12l4 9h-20zM211 101h12l4 9h-20z']],
    platforma: ['x', 294, 90, '#a9b8cf', ['M296 178h88v8h-88z', 'M316 150h38v20h-38zM356 157h15l6 7v6h-21z', 'M328 174m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M364 174m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0']]
  };
  let d = '', g = '';
  for (const f of T.faze) {
    const k = K[f.id]; if (!k) continue;
    const [ax, a, w, c, ps] = k, p = f.p, v = vechi[f.id] ?? p, path = ps.map((x) => `<path d="${x}"/>`).join('');
    const box = (q) => ax === 'x' ? `x="${a}" y="0" width="${w * q}" height="210"` : `x="0" y="${a + w * (1 - q)}" width="400" height="${w * q}"`;
    d += `<clipPath id="k-${f.id}"><rect class="k" ${box(v)} data-ax="${ax}" data-a="${a}" data-w="${w}" data-p="${p}"/></clipPath>`;
    g += `<g data-f="${f.id}" data-do="faza" role="button" tabindex="0" aria-label="${f.nume}, ${pa(p)}"><g fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1" stroke-dasharray="3 2.5">${path}</g><g fill="${c}" stroke="${c}" stroke-width="1.5" clip-path="url(#k-${f.id})">${path}</g></g>`;
    vechi[f.id] = p;
  }
  return `<svg viewBox="0 22 400 180" aria-label="Hala, cât s-a construit"><defs>${d}</defs><path d="M0 187h24M294 187h106" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>${g}</svg>`;
}
const umple = () => requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('rect.k').forEach((r) => {
  const { ax, a, w, p } = r.dataset; if (ax === 'x') r.style.width = w * p + 'px'; else { r.style.height = w * p + 'px'; r.style.y = +a + w * (1 - p) + 'px'; }
})));

const stare = (f) => ({ gata: ['Gata', 'ok'], timp: ['La timp', ''], urma: [nz(f.urma) + ' în urmă', 'red'], depasit: ['Termen depășit', 'red'], urmeaza: ['Începe pe ' + zi(f.inceput, { day: 'numeric', month: 'short' }), ''], fara: ['Fără termen', ''] })[f.stare] || ['', ''];
const inel = (p, c) => `<span class="sq" style="--c:${c}" aria-hidden="true"><i style="height:${p * 100}%"></i></span>`;
const ritm = (a, f) => f.ramase && a.rest ? `${nr(M.peZi(a.rest, f.ramase, a.um))} ${a.um} pe zi` : '';
const intrari = (z) => S.log.filter((e) => e.d === z).sort((a, b) => b.id - a.id);
const randNota = (e) => { const a = art(e.a), f = faza(a.faza); return `<button class="row" data-do="edit" data-id="${e.id}"><i class="dot" style="background:${f.c}"></i><span>${a.nume}<small>${e.t ? e.t + ', ' : ''}${f.nume}</small></span><span class="r num">${nr(e.q)} ${a.um}<small>${lei(e.q * a.pret)}</small></span></button>`; };

const P = {
  azi() {
    const z = ziSel, z0 = azi(), e0 = z === z0, n = intrari(z), lu = M.plus(z, -((M.data(z).getDay() + 6) % 7)), S7 = Array.from({ length: 7 }, (_, i) => M.plus(lu, i)), mx = Math.max(1, ...S7.map(leiZi));
    const L = e0 ? M.deLucru(S.faze, S.log, z0) : [], at = L.filter((x) => x.facut >= x.tinta - 1e-9).length;
    return `<div class="wk">${S7.map((d, i) => { const v = leiZi(d); return `<button data-do="zi" data-z="${d}" class="${d === z ? 'on' : ''}" ${d > z0 ? 'disabled' : ''} aria-label="${zi(d, { weekday: 'long', day: 'numeric', month: 'long' })}"><small>${['L', 'Ma', 'Mi', 'J', 'V', 'S', 'D'][i]}</small><b>${M.data(d).getDate()}</b><em><i style="height:${v ? 3 + 19 * v / mx : 0}px"></i></em></button>`; }).join('')}</div>
<div class="s3 num"><div><b>+${pc1(Math.max(0, T.zi(z)))}</b><small>${e0 ? 'azi' : 'în ziua asta'}</small></div><div><b>${pc1(T.p)}</b><small>gata în total</small></div><div><b>${pc1(1 - T.p)}</b><small>mai este</small></div></div>
<div class="dh"><h1>${e0 ? 'Azi' : mare(zi(z, { weekday: 'long', day: 'numeric', month: 'long' }))}</h1>${e0 ? '' : '<button class="chip" data-do="zi" data-z="' + z0 + '">Azi</button>'}<button class="ic" data-do="sapt" data-n="-7" aria-label="Săptămâna trecută">${ic(I.inap)}</button><button class="ic" data-do="sapt" data-n="7" style="rotate:180deg" aria-label="Săptămâna următoare" ${S7[6] >= z0 ? 'hidden' : ''}>${ic(I.inap)}</button></div>
${e0 && !n.length && new Date().getHours() >= 17 ? '<div class="note">N-ai notat nimic azi. Durează câteva secunde.</div>' : ''}
<div class="in">${e0 ? `<section><h2>De lucru azi<small>${L.length ? at + ' din ' + L.length + ' gata' : ''}</small></h2><div class="card">${L.map((x) => { const a = art(x.a), f = faza(x.faza), ok = x.facut >= x.tinta - 1e-9, s = stare(f); return `<button class="row" data-do="noteaza" data-a="${x.a}">${ok ? `<span class="bx ok">${ic(I.ok)}</span>` : `<span class="bx"><i style="height:${x.facut / x.tinta * 100}%"></i></span>`}<span>${a.nume}<small class="${f.stare === 'gata' ? '' : s[1]}">${f.nume}${s[1] === 'red' ? ', ' + s[0].toLowerCase() : ''}</small></span><span class="r num">${x.facut ? `${nr(x.facut)} din <b>${nr(x.tinta)}</b> ${a.um}` : `<b>${nr(x.tinta)}</b> ${a.um}`}</span></button>`; }).join('') || '<p class="pad" style="color:var(--mut)">Nimic planificat azi. Poți nota orice, mai jos.</p>'}</div></section>` : ''}
<section><h2>Făcut${n.length ? `<small class="num">${lei(leiZi(z))}</small>` : ''}</h2><div class="card">${n.map(randNota).join('') || '<p class="pad" style="color:var(--mut)">Încă nimic notat.</p>'}</div></section></div>`;
  },
  luc() {
    const cu = T.faze.filter((f) => f.durata), z = azi();
    let ax = '', tr = () => '', cap = '';
    if (cu.length) {
      const a = cu.map((f) => f.inceput).sort()[0], b = cu.map((f) => f.final).sort().pop(), L = M.zile(a, b) + 1, X = (s) => M.zile(a, s) / L * 100;
      for (let m = a; m <= b;) { const d = M.data(m), u = M.iso(new Date(d.getFullYear(), d.getMonth() + 1, 1, 12)), e = u > b ? M.plus(b, 1) : u; ax += `<span style="width:${M.zile(m, e) / L * 100}%">${M.zile(m, e) / L > .1 ? zi(m, { month: 'long' }) : ''}</span>`; m = e; }
      const ac = z >= a && z <= b ? `<u style="left:${X(z)}%"></u>` : '';
      tr = (f) => f.durata ? `<span class="trk" style="display:block"><i style="left:${X(f.inceput)}%;width:${f.durata / L * 100}%"><i style="width:${f.p * 100}%;background:${f.c}"></i></i>${ac}</span>` : '';
      const r = M.zile(z, b); cap = r >= 0 ? `${nz(r)} rămase` : 'Termen depășit';
    }
    const dif = T.p - T.planP;
    return `<div class="hero"><div class="t"><h1>${LUCRARE.nume}</h1><span>${cap}</span></div>${hala()}<div class="big num"><div><b>${pc1(T.p)}</b><small>Mai sunt ${lei(T.val - T.exec)}</small></div>${T.planP ? `<div class="z r"><b style="color:#ffd84d">${dif >= -.005 ? 'La timp' : pc1(-dif)}</b><small>${dif >= -.005 ? 'față de grafic' : 'sub grafic'}</small></div>` : ''}</div></div><div class="in"><section class="card pad" style="border-top:0"><div class="ba num" style="margin-bottom:8px"><span><b>${pc1(T.p)}</b> făcut</span><span>trebuia <b>${pc1(T.planP)}</b></span></div><svg id="curba" height="150" style="width:100%;display:block" role="img" aria-label="Făcut față de plan"></svg></section>
<section><div class="card"><div class="ax">${ax}</div>${T.faze.map((f) => { const s = stare(f); return `<button class="f" data-do="faza" data-f="${f.id}"><span class="l"><b class="g" style="font-weight:600">${f.nume}</b><span class="num">${f.p >= .9999 ? '' : pc(f.p)}</span></span>${tr(f)}<span class="l" style="margin-top:7px;font-size:14px;color:var(--mut)"><span class="g ${s[1]}">${s[0]}</span><span class="num">${lei(f.exec)} din ${lei(f.val)}</span></span></button>`; }).join('')}</div><small style="padding:10px 16px">Linia albastră e ziua de azi. Apasă pe o fază ca să vezi articolele sau să schimbi termenele.</small></section><button class="alt" data-do="copiaza">Copiază procentele pentru birou</button></div>`;
  },
  luna() {
    const [a, l] = luna.split('-').map(Number), d1 = new Date(a, l - 1, 1, 12), nzile = new Date(a, l, 0).getDate(), gol = (d1.getDay() + 6) % 7, z0 = azi();
    const zl = Array.from({ length: nzile }, (_, i) => `${luna}-${String(i + 1).padStart(2, '0')}`), max = Math.max(1, ...zl.map(leiZi)), tot = zl.reduce((s, z) => s + leiZi(z), 0);
    const pf = {}; S.log.forEach((e) => { if (e.d.startsWith(luna)) { const x = art(e.a); pf[x.faza] = (pf[x.faza] || 0) + e.q * x.pret; } });
    const sc = (v) => v >= 1000 ? nr(v / 1000, v < 1e4 ? 1 : 0) + 'k' : nr(v, 0);
    return `<div class="head" style="display:flex;align-items:center;gap:8px"><h1 class="g">${mare(zi(luna + '-01', { month: 'long' }))}</h1><button class="ic" data-do="luna" data-n="-1" aria-label="Luna trecută">${ic(I.inap)}</button><button class="ic" data-do="luna" data-n="1" aria-label="Luna următoare" style="rotate:180deg" ${luna >= z0.slice(0, 7) ? 'disabled hidden' : ''}>${ic(I.inap)}</button></div>
<div class="in" style="padding-top:14px"><section class="card pad"><small>Lucrări făcute în lună</small><b class="num" style="font-size:38px;letter-spacing:-1.5px;line-height:1.2;display:block;margin-bottom:14px">${lei(tot)}</b><div class="cal num">${['L', 'Ma', 'Mi', 'J', 'V', 'S', 'D'].map((x) => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(gol)}${zl.map((z, i) => { const v = leiZi(z), k = v ? 22 + 78 * Math.sqrt(v / max) : 0; return `<button data-do="zi" data-z="${z}" ${z > z0 ? 'disabled' : ''} class="${z === z0 ? 'az' : ''}" aria-label="${zi(z)}, ${lei(v)}" style="${v ? `background:color-mix(in srgb,var(--acc) ${k}%,light-dark(#fff,#fff));color:#000` : ''}">${i + 1}${v ? `<em>${sc(v)}</em>` : ''}</button>`; }).join('')}</div><small style="margin-top:12px">Sumele sunt în mii de lei. Apasă pe o zi ca s-o vezi sau s-o completezi.</small></section>
${Object.keys(pf).length ? `<section><h2>Pe faze</h2><div class="card">${T.faze.filter((f) => pf[f.id]).map((f) => `<div class="row" style="min-height:52px"><i class="dot" style="background:${f.c}"></i><span>${f.nume}</span><span class="r num">${lei(pf[f.id])}</span></div>`).join('')}</div></section>` : ''}
<section><h2>Tot contractul</h2><div class="st num"><div class="card"><small>Făcut</small><b>${lei(T.exec)}</b></div><div class="card"><small>Mai este</small><b>${lei(T.val - T.exec)}</b></div></div></section><button data-do="reset" style="color:var(--accT);min-height:44px;text-align:center">Date inventate. Reia exemplul de la început</button></div>`;
  }
};
// Curba: cât trebuia făcut și cât s-a făcut, zi de zi.
function curba() {
  const s = $('curba'); if (!s) return; const cu = S.faze.filter((f) => f.inceput && f.final); if (!cu.length) { s.closest('section').hidden = true; return; }
  const W = s.clientWidth, H = 150, z = azi(), a = [...cu.map((f) => f.inceput), ...S.log.map((e) => e.d)].sort()[0], b = [...cu.map((f) => f.final), z].sort().pop(), L = M.zile(a, b) || 1;
  const X = (d) => 2 + M.zile(a, d) / L * (W - 4), Y = (p) => H - 4 - p * (H - 12), pl = [], fa = [];
  const pasi = Math.max(1, Math.round(L / 45)), v = T.val;
  const pas = (i) => { const d = M.plus(a, i); pl.push(X(d) + ',' + Y(S.faze.reduce((t, f, k) => t + T.faze[k].val * M.planificat(f, d), 0) / v)); if (d <= z) fa.push([X(d), Y(M.procent(S.faze, S.log.filter((e) => e.d <= d)))]); };
  for (let i = 0; i < L; i += pasi) pas(i); pas(L); if (z < b) fa.push([X(z), Y(T.p)]);
  const F = fa.map((p) => p.join()).join(' '), u = fa[fa.length - 1];
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = `<path d="M0 ${H - 4}H${W}M0 ${Y(.5)}H${W}M0 ${Y(1)}H${W}" stroke="var(--line)"/><polygon points="${fa[0][0]},${H - 4} ${F} ${u[0]},${H - 4}" fill="var(--acc)" opacity=".2"/><polyline points="${pl.join(' ')}" fill="none" stroke="var(--mut)" stroke-width="2" stroke-dasharray="5 4"/><polyline points="${F}" fill="none" stroke="var(--acc)" stroke-width="3.5"/><rect x="${u[0] - 5}" y="${u[1] - 5}" width="10" height="10" fill="var(--acc)" stroke="var(--card)" stroke-width="2"/><text x="${Math.min(W - 40, u[0] + 10)}" y="${Math.min(H - 12, u[1] + 24)}" font-size="14" font-weight="600" fill="var(--accT)">făcut</text><text x="${W - 4}" y="${Y(1) + 22}" text-anchor="end" font-size="14" fill="var(--mut)">plan</text>`;
}
function desen(sus) {
  recalc(); const p = $('page'), y = p.scrollTop; p.innerHTML = P[tab](); p.scrollTop = sus ? 0 : y;
  $('tabs').innerHTML = '<div>' + [['azi', 'Zile'], ['luc', 'Lucrare'], ['luna', 'Luna']].map(([k, n]) => `<button data-do="tab" data-t="${k}" ${tab === k ? 'aria-current="page"' : ''}>${n}</button>`).join('') + '</div>'; $('ft').hidden = tab !== 'azi';
  umple(); curba();
}

// ---- Foaia de jos
const cap = (t, st = I.x, dr = '') => `<div class="sh"><button class="ic" data-do="inapoi" aria-label="Înapoi">${ic(st)}</button><h1>${t}</h1>${dr || '<span style="width:44px"></span>'}</div>`;
const V = {
  faza({ f: id }) {
    const f = faza(id), s = stare(f);
    return cap(f.nume, stiva.length > 1 ? I.inap : I.x) + `<div class="sb"><section class="card pad"><div class="ba num" style="align-items:baseline"><b style="font-size:40px;letter-spacing:-1.5px;line-height:1">${pc(f.p >= .9999 ? 1 : Math.min(.99, f.p))}</b><span class="${s[1]}">${s[0]}</span></div><div class="bar" style="margin:12px 0"><i style="width:${f.p * 100}%;background:${f.c}"></i></div><div class="ba num"><span>${lei(f.exec)} făcut</span><span>${lei(f.val - f.exec)} rămas</span></div></section>
<section class="card pad"><div class="dt"><label for="d1">Începe<input type="date" id="d1" data-dt="inceput" data-f="${f.id}" value="${f.inceput || ''}"></label><label for="d2">Se termină<input type="date" id="d2" data-dt="final" data-f="${f.id}" value="${f.final || ''}"></label></div></section>
<section><h2>Articole</h2><div class="card">${[...f.art].sort((a, b) => (a.p >= 1) - (b.p >= 1)).map((a) => `<button class="row" data-do="art" data-a="${a.id}">${inel(a.p, f.c)}<span class="g">${a.nume}<small class="num">${a.rest ? 'Mai sunt ' + nr(a.rest) + ' ' + a.um + (f.stare !== 'urmeaza' && ritm(a, f) ? ', ' + ritm(a, f) : '') : 'Terminat'}</small></span><span class="r num">${pa(a.p)}</span></button>`).join('')}</div></section></div>`;
  },
  art({ a: id }) {
    const a = art(id), f = faza(a.faza), l = S.log.filter((e) => e.a === id).sort((x, y) => x.d < y.d ? 1 : -1);
    return cap(a.nume, stiva.length > 1 ? I.inap : I.x) + `<div class="sb"><section class="card pad"><div class="ba num" style="align-items:baseline"><b style="font-size:40px;letter-spacing:-1.5px;line-height:1">${pc(a.p >= .9999 ? 1 : Math.min(.99, a.p))}</b><span>${nr(a.exec)} din ${nr(a.cantitate)} ${a.um}</span></div><div class="bar" style="margin:12px 0"><i style="width:${a.p * 100}%;background:${f.c}"></i></div><div class="ba num"><span>Mai sunt ${nr(a.rest)} ${a.um}</span><span>${nr(a.pret)} lei / ${a.um}</span></div></section>
<section><h2>Când s-a lucrat</h2><div class="card">${l.map((e) => `<button class="row" style="min-height:52px" data-do="edit" data-id="${e.id}"><span>${mare(zi(e.d, { weekday: 'long', day: 'numeric', month: 'long' }))}</span><span class="r num">${nr(e.q)} ${a.um}</span></button>`).join('') || '<p class="pad" style="color:var(--mut)">Încă nimic.</p>'}</div></section></div><div class="sf"><button class="cta" data-do="noteaza" data-a="${a.id}">Notează aici</button></div>`;
  },
  alege() {
    return cap('Toate articolele', I.inap) + `<div class="sb"><input class="srch" id="cauta" type="search" placeholder="Caută" autocomplete="off"><div id="lista" style="display:grid;gap:18px">${listaArt('')}</div></div>`;
  },
  nota() {
    const alt = C.edit || C.z !== azi();
    return cap(C.edit ? 'Modifică' : C.una ? 'Cât s-a făcut' + (alt ? ' pe ' + zi(C.z) : ' azi') + '?' : alt ? 'Ce s-a făcut pe ' + zi(C.z) + '?' : 'Ce s-a făcut azi?', I.x, C.edit ? `<button class="ic red" data-do="sterge" aria-label="Șterge">${ic(I.cos)}</button>` : '') + `<div class="sb${C.edit || C.una ? ' scurt' : ''}">${C.edit || C.una ? '' : `<div class="card pad"><textarea id="text" aria-label="Ce s-a făcut" placeholder="30 mp gips-carton, 12 m țeavă și 2 uși" autocapitalize="sentences" enterkeyhint="done">${esc(C.text)}</textarea><small>Scrie sau apasă microfonul de pe tastatură și spune.</small></div>`}<div id="linii" style="display:grid"></div><div id="rec"></div></div><div class="sf"><button class="cta" id="salv" data-do="salveaza"></button></div>`;
  }
};
const listaArt = (q) => {
  const but = (a) => `<button class="row" data-do="pune" data-a="${a.id}"><span>${a.nume}<small>${a.rest ? 'Mai sunt ' + nr(a.rest) + ' ' + a.um : 'Terminat'}</small></span></button>`;
  if (q.trim()) { const g = M.cauta(q, Object.values(T.art), null, recente()); return g.length ? `<div class="card">${g.map((x) => but(x.a)).join('')}</div>` : '<p style="color:var(--mut);padding:0 16px">Nu am găsit nimic.</p>'; }
  return T.faze.map((f) => `<section><h2>${f.nume}</h2><div class="card">${f.art.map(but).join('')}</div></section>`).join('');
};
function foaie() {
  const s = $('sheet'), v = stiva[stiva.length - 1];
  $('veil').classList.toggle('on', !!v); s.classList.toggle('on', !!v); s.inert = !v; $('page').inert = $('tabs').inert = $('ft').inert = !!v;
  if (!v) return;
  $('toast').classList.remove('on');
  s.innerHTML = V[v.v](v); s.setAttribute('aria-label', s.querySelector('h1').textContent);
  if (v.v === 'nota') { linii(); const t = $('text'); if (C.edit || C.man.length) { const i = s.querySelector('.q input'); if (i) { i.focus(); i.select(); } } else if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
}
const deschide = (v) => { stiva.push(v); foaie(); };

// ---- Compozitorul: C.man = alese din listă, C.auto = înțelese din text, C.alt = corecturi făcute de om
const toate = () => [...C.auto.map((l, i) => ({ ...l, ...(C.alt[i + '|' + l.brut] || {}), k: 'a' + i, cheie: i + '|' + l.brut })), ...C.man.map((l, i) => ({ ...l, k: 'm' + i }))];
const qv = (l) => { const n = typeof l.q === 'string' ? M.numar(l.q) : l.q; return n > 0 ? n : 0; };
const bune = () => toate().filter((l) => l.a && qv(l));
// Cât era executat înainte de linia asta: baza, plus liniile de deasupra pe același articol.
const baza = (l, L) => { let b = art(l.a).exec - (C.edit ? C.edit.q : 0); for (const x of L) { if (x.k === l.k) break; if (x.a === l.a) b += qv(x); } return b; };
function efect(l, L) {
  const a = art(l.a), b = baza(l, L), q = qv(l), p0 = Math.min(1, b / a.cantitate), p1 = Math.min(1, (b + q) / a.cantitate), peste = Math.max(0, b + q - Math.max(b, a.cantitate));
  return `<div class="ba num"><span>${pc(p0)} → <b>${pc(p1)}</b></span><span>${q ? lei(q * a.pret) : 'Cât s-a făcut?'}</span></div><div class="bar"><i style="width:${p0 * 100}%"></i><i class="n" style="left:${p0 * 100}%;width:${(p1 - p0) * 100}%"></i></div>${peste > 1e-6 ? `<small class="red">Cu ${nr(peste)} ${a.um} peste cantitatea din contract</small>` : ''}${l.umDiferit && !l.confirmat ? `<small class="red">Ai spus ${l.um}, articolul se măsoară în ${a.um}</small>` : ''}`;
}
function linii() {
  if (!C.edit) C.auto = M.intelege(C.text, Object.values(T.art), recente());
  const L = toate();
  $('linii').innerHTML = L.map((l) => {
    if (!l.a) return `<div class="card ln"><div class="h"><span class="g">Nu știu ce e „${esc(l.brut)}”</span></div><div class="chips"><button class="chip" data-do="cauta" data-k="${l.k}">Alege din listă</button></div></div>`;
    const a = art(l.a), alte = l.nesigur && !l.confirmat ? l.alte : [];
    return `<div class="card ln"><div class="h"><span class="g"><button data-do="cauta" data-k="${l.k}" style="font-weight:600">${a.nume}</button><small>${faza(a.faza).nume}</small></span><label class="q"><input id="q-${l.k}" data-q="${l.k}" inputmode="decimal" autocomplete="off" aria-label="Cantitate, ${a.nume}" value="${l.q == null ? '' : typeof l.q === 'string' ? esc(l.q) : String(+l.q.toFixed(3)).replace('.', ',')}" placeholder="0"><span>${a.um}</span></label></div>${alte.length > 1 ? `<div class="chips">${alte.map((x) => `<button class="chip ${x === l.a ? 'on' : ''}" data-do="alt" data-k="${l.k}" data-a="${x}">${art(x).nume}</button>`).join('')}</div>` : ''}${qv(l) || C.edit ? '' : (() => { const x = C.z === azi() && M.deLucru(S.faze, S.log, C.z).find((y) => y.a === l.a), r = x ? +(x.tinta - x.facut).toFixed(3) : 0; return `<div class="chips num">${r > 0 && r < a.rest ? `<button class="chip" data-do="cat" data-k="${l.k}" data-q="${r}">${x.facut ? 'Până la țintă' : 'Ținta'}: ${nr(r)} ${a.um}</button>` : ''}${a.rest > 0 ? `<button class="chip" data-do="cat" data-k="${l.k}" data-q="${a.rest}">Tot: ${nr(a.rest)} ${a.um}</button>` : ''}</div>`; })()}<div id="e-${l.k}" style="display:grid;gap:8px">${efect(l, L)}</div></div>`;
  }).join('');
  if (!C.edit && !C.una) $('rec').innerHTML = `<h2>${L.length ? 'Mai adaugă' : 'Sau alege'}</h2><div class="chips">${recente().filter((i) => art(i).rest && !L.some((l) => l.a === i)).slice(0, 5).map((i) => `<button class="chip" data-do="pune" data-a="${i}">${art(i).nume}</button>`).join('')}<button class="chip" data-do="cauta" style="color:var(--accT)">Toate</button></div>`;
  butonSalv();
}
function butonSalv() { const n = bune().length, L = toate(), t = L.length - n, b = $('salv'); b.disabled = !n || t > 0; b.textContent = C.edit ? 'Salvează' : !L.length ? 'Salvează' : t && C.una ? 'Salvează' : t ? 'Completează ' + (t === 1 ? 'ce lipsește' : 'cele ' + t + ' lipsuri') : `Salvează ${nl(n)}`; }
const schimba = (k, v) => { const l = toate().find((x) => x.k === k); if (k[0] === 'm') Object.assign(C.man[+k.slice(1)], v); else C.alt[l.cheie] = { ...C.alt[l.cheie], ...v }; };
const compune = (o = {}) => { C = { z: o.z || ziSel, text: o.text || '', auto: [], alt: {}, man: o.a ? [{ a: o.a, q: null }] : [], edit: null, tinta: null, una: !!o.a }; deschide({ v: 'nota' }); };
let tt;
const toast = (m, u) => { const t = $('toast'); anulare = u; t.innerHTML = `<span class="g">${m}</span>${u ? '<button data-do="anuleaza">Anulează</button>' : ''}`; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 5000); };
const cuLog = (f) => { const v = S.log; S.log = f(v.slice()); tine(); return () => { S.log = v; tine(); }; };

const A = {
  tab: (d) => { tab = d.t; if (tab === 'azi') ziSel = azi(); if (tab === 'luna') luna = azi().slice(0, 7); desen(1); },
  luna: (d) => { const [a, l] = luna.split('-').map(Number); luna = M.iso(new Date(a, l - 1 + +d.n, 1, 12)).slice(0, 7); desen(); },
  noteaza: (d) => compune(d), faza: (d) => deschide({ v: 'faza', f: d.f }), art: (d) => deschide({ v: 'art', a: d.a }), zi: (d) => { ziSel = d.z; tab = 'azi'; desen(1); },
  sapt: (d) => { const z = M.plus(ziSel, +d.n); ziSel = z > azi() ? azi() : z; desen(); },
  cat: (d) => { schimba(d.k, { q: +d.q }); linii(); },
  copiaza: () => {
    const t = `${LUCRARE.nume}, ${zi(azi(), { day: 'numeric', month: 'long', year: 'numeric' })}\nTotal\t${pc1(T.p)}\n` + T.faze.map((f) => `${f.nume}\t${pc1(f.p)}\n` + f.art.map((a) => `  ${a.nume}\t${pc1(a.p)}\t${nr(a.exec)} din ${nr(a.cantitate)} ${a.um}`).join('\n')).join('\n');
    const nu = () => toast('Telefonul nu a permis copierea');
    try { navigator.clipboard.writeText(t).then(() => toast('Copiat. Lipește-l într-un mesaj sau în Excel.'), nu); } catch { nu(); }
  },
  edit: (d) => { const e = S.log.find((x) => x.id === +d.id); C = { z: e.d, text: '', auto: [], alt: {}, man: [{ a: e.a, q: e.q }], edit: e }; deschide({ v: 'nota' }); },
  inapoi: () => { stiva.pop(); foaie(); }, inchide: () => { stiva = []; foaie(); },
  cauta: (d) => { C.tinta = d.k || null; deschide({ v: 'alege' }); },
  pune: (d) => { if (C.tinta) schimba(C.tinta, { a: d.a, confirmat: 1 }); else C.man.push({ a: d.a, q: null }); const k = C.tinta || 'm' + (C.man.length - 1); C.tinta = null; if (stiva[stiva.length - 1].v === 'alege') { stiva.pop(); foaie(); } else linii(); const i = $('q-' + k); if (i) i.focus(); },
  alt: (d) => { schimba(d.k, { a: d.a, confirmat: 1 }); linii(); },
  salveaza: () => {
    const L = bune(), e = C.edit, z = C.z, inainte = T.p;
    const u = cuLog((l) => e ? l.map((x) => x.id === e.id ? { ...x, a: L[0].a, q: qv(L[0]) } : x) : [...l, ...L.map((x) => ({ id: S.urm++, a: x.a, d: z, q: qv(x), t: z === azi() ? new Date().toTimeString().slice(0, 5) : undefined }))]);
    stiva.pop(); if (!e) { stiva = []; tab = 'azi'; ziSel = z; }
    desen(); foaie();
    const F = [...new Set(L.map((x) => art(x.a).faza))].map(faza), f = F.sort((a, b) => b.urma - a.urma)[0], s = stare(f);
    toast(e ? 'Modificat' : `Salvat. +${pc1(Math.max(0, T.p - inainte))} din lucrare<small>${f.nume}: ${s[0].toLowerCase()}</small>`, u);
  },
  sterge: () => { const id = C.edit.id, u = cuLog((l) => l.filter((x) => x.id !== id)); stiva.pop(); desen(); foaie(); toast('Șters', u); },
  anuleaza: () => { if (anulare) anulare(); anulare = null; $('toast').classList.remove('on'); desen(); if (stiva.length && stiva[stiva.length - 1].v !== 'nota') foaie(); },
  reset: () => { const v = S; S = nou(); tine(); luna = azi().slice(0, 7); ziSel = azi(); desen(1); toast('Exemplul a fost reluat', () => { S = v; tine(); }); },
  incearca: (d) => { stiva = []; tab = 'azi'; ziSel = azi(); desen(1); compune({ text: d.x }); }
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) A[b.dataset.do](b.dataset); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && stiva.length) A.inapoi(); else if (e.key === 'Enter' && e.target.id === 'text') { e.preventDefault(); e.target.blur(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-do]')) { e.preventDefault(); A[e.target.dataset.do](e.target.dataset); } });
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'text') { C.text = t.value; linii(); }
  else if (t.id === 'cauta') $('lista').innerHTML = listaArt(t.value);
  else if (t.matches('input[data-q]')) { schimba(t.dataset.q, { q: t.value }); const L = toate(); L.forEach((l) => { const x = $('e-' + l.k); if (x) x.innerHTML = efect(l, L); }); butonSalv(); }
});
document.addEventListener('change', (e) => {
  const { dt, f: id } = e.target.dataset; if (!dt || !e.target.value) return;
  const f = S.faze.find((x) => x.id === id); f[dt] = e.target.value;
  if (f.inceput && f.final && f.final < f.inceput) { f[dt === 'final' ? 'inceput' : 'final'] = e.target.value; }
  tine(); desen(); foaie();
});
$('tryb').innerHTML = ['30 mp gips-carton, 12 m țeavă și 2 uși', 'am terminat canalizarea', '45 metri pătrați panouri 8 metri jgheab'].map((x) => `<button data-do="incearca" data-x="${x}">„${x}”</button>`).join('');
const ro = new ResizeObserver(curba); ro.observe($('page'));
let ziua = azi(); document.addEventListener('visibilitychange', () => { if (!document.hidden && azi() !== ziua) { if (ziSel === ziua) ziSel = azi(); ziua = azi(); if (!stiva.length) desen(); } });
desen(1);
}

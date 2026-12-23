// Interfața, lobby-ul și rolurile din rețea. Gazda rulează motorul; dacă dispare, alt jucător preia jocul.
import { creeazaHarta, CULORI } from './harta.js';
import { PERSONAJE, poza } from './personaje.js';
import { motor, MAX, RUNDE } from './motor.js';
import { citeste, CATEGORII } from './intrebari.js';
import { conecteaza } from './retea.js';
import { canta, comutaSunet, eMut } from './sunet.js';

const $ = s => document.querySelector(s), ecran = $('#ecran'), sus = $('#sus'), jos = $('#jos'), anunt = $('#anunt');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nr = n => Number(n).toLocaleString('de-DE');
const LITERE = 'ABCDEFGHJKLMNPRSTUVXYZ', citesteJson = (k, d) => { try { return JSON.parse(localStorage[k]) ?? d; } catch { return d; } };
const partajare = navigator.share && matchMedia('(pointer: coarse)').matches;
const numeCurat = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Anonim';
const ICO = { // pictograme proprii, linie de 2.5
  sunet: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6M19.500 6a8 8 0 0 1 0 12"/>', mut: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>', reguli: '<path d="M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 18v.1"/>', iesi: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', harta: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>' };
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;
const COROANA = '<svg class="lider" viewBox="0 0 64 56" role="img" aria-label="Conduce"><path d="M8 50 4 14l15 13L32 6l13 21 15-13-4 36z" fill="#ffc928" stroke="#241726" stroke-width="5" stroke-linejoin="round"/></svg>';
const TURN = d => `<svg viewBox="0 0 12 15" aria-hidden="true"><path d="M1 14V2h2.500v2h1.700V2h1.600v2h1.700V2H11v12z" fill="${d ? 'var(--c)' : 'none'}" stroke="#241726" stroke-width="1.600"/></svg>`;

const [intreb, geo] = await Promise.all([citeste(f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.text(); })), fetch('date/berlin.json').then(r => r.json())]).catch(e => { ecran.innerHTML = '<div class="card"><p class="eroare">Jocul nu s-a putut încărca. Verifică internetul și reîncarcă pagina.</p></div>'; throw e; });
const NUME = geo.bezirke.map(b => b.nume);
const harta = await creeazaHarta($('#harta'), $('#etichete'), geo, t => alegeTeren(t)).catch(e => { console.error(e); return { actualizeaza() {}, seteazaOptiuni() {}, zboara() {}, marja() {} }; }); // fără WebGL se joacă din butoane
const M = motor(intreb, geo.bezirke.map(b => b.vecini), citesteJson('vazute', []));

let S = null, eu = sessionStorage.id ||= Math.random().toString(36).slice(2, 10), R = null, cod = '', gazda = false, profil = citesteJson('profil', null) ?? { nume: '', ch: Math.random() * 8 | 0 };
let ultim = 0, bate = 0, ultimaBataie = Date.now(), decalaj = 0, vazutLa = {}, asteapta = null, cautLa = 0, semn = '', cheieK = -1, startK = 0, tastat = '', trimis = false, ecranNou = '', sec = -1;

const locMeu = () => S ? S.j.findIndex(p => p.id === eu) : -1;
const ramas = () => S.sf - (Date.now() + decalaj);

// ---------- rețea ----------
const difuzeaza = () => { ultim = Date.now(); S.v++; S.acum = Date.now(); R.trimite({ t: 'stare', S }); try { sessionStorage.joc = JSON.stringify(S); localStorage.vazute = JSON.stringify(M.vazute()); } catch {} deseneaza(); };
const preiaRolul = () => { gazda = true; const d = ultim - S.acum; // ceasul gazdei vechi → ceasul meu
  S.t0 += d; S.sf += d; decalaj = 0; S.gazda = eu; vazutLa = Object.fromEntries(S.j.map(p => [p.id, Date.now()])); };
const primeste = m => {
  if (m.t === 'stare') {
    const N = m.S; if (!N || !Array.isArray(N.j) || !Array.isArray(N.ter)) return;
    if (gazda && !(N.ep > S.ep || (N.ep === S.ep && N.gazda < eu))) return;
    if (!gazda && S && (N.ep < S.ep || (N.ep === S.ep && N.gazda === S.gazda && N.v <= S.v) || (N.ep === S.ep && N.gazda > S.gazda))) return;
    if (gazda) gazda = false;
    S = N; ultim = Date.now(); decalaj = S.acum - ultim;
    if (asteapta && (asteapta.k !== S.k || (asteapta.t === 'rasp' && S.rasp[locMeu()]))) asteapta = null;
    deseneaza(); return;
  }
  if (!gazda) return;
  let p = S.j.find(x => x.id === m.de);
  if (m.t === 'salut') {
    const nume = numeCurat(m.nume); let nou = false;
    if (!p && S.faza !== 'lobby') { p = S.j.find(x => !x.bot && !x.on && x.nume === nume); if (p) { p.id = m.de; nou = true; } } // revine de pe alt telefon sau alt tab
    if (!p && S.faza === 'lobby' && S.j.length < MAX) { p = { id: m.de, nume, ch: 0, bot: false, on: true, pct: 0 }; S.j.push(p); p.ch = liber(m.ch, p); nou = true; canta('alege'); }
    if (p) { vazutLa[p.id] = Date.now(); if (!p.on) { p.on = true; nou = true; } }
    if (nou || Date.now() - ultim > 400) difuzeaza(); return;
  }
  if (!p) return; vazutLa[p.id] = Date.now(); if (!p.on && m.t !== 'pleaca') { p.on = true; difuzeaza(); }
  if (m.t === 'pleaca') { if (S.faza === 'lobby') S.j = S.j.filter(x => x !== p); else p.on = false; difuzeaza(); }
  else aplica(S.j.indexOf(p), m);
};
const liber = (ch, eu2) => { ch = Number.isInteger(ch) && PERSONAJE[ch] ? ch : 0; while (S.j.some(p => p !== eu2 && p.ch === ch)) ch = (ch + 1) % PERSONAJE.length; return ch; };
const aplica = (loc, m) => { if (m.k !== S.k) return; const n = JSON.stringify([S.k, S.rasp, S.ter]); if (m.t === 'alege') M.selecteaza(S, loc, m.x, Date.now()); if (m.t === 'rasp') M.raspunde(S, loc, m, Date.now()); if (JSON.stringify([S.k, S.rasp, S.ter]) !== n) difuzeaza(); };
const actiune = m => { m.k = S.k; if (gazda) aplica(locMeu(), m); else { asteapta = m; R.trimite(m); } };
const alegeTeren = t => { if (S && S.cine === locMeu() && ['baza', 'alege', 'atac'].includes(S.faza) && S.opt.includes(t) && !asteapta) { canta('alege'); actiune({ t: 'alege', x: t }); } };

const intra = (c, caGazda) => {
  cod = c; gazda = caGazda; S = null; semn = ''; cautLa = ultim = Date.now(); asteapta = null; R?.inchide(); history.replaceState(null, '', '#' + cod);
  R = conecteaza(cod, eu, primeste, ok => { if (ok) { ultim = Math.max(ultim, Date.now() - 1000); if (!gazda) R.trimite({ t: 'salut', ...profil }); } });
  if (caGazda) { S = M.lobby(cod, eu); S.j.push({ id: eu, nume: numeCurat(profil.nume), ch: profil.ch, bot: false, on: true, pct: 0 }); difuzeaza(); } else asteptare();
};
const pleaca = () => { R?.trimite({ t: 'pleaca' }); const r = R; setTimeout(() => r?.inchide(), 400); R = null; S = null; gazda = false; semn = ''; delete sessionStorage.joc; history.replaceState(null, '', location.pathname); acasa(); };

setInterval(() => {
  const t = Date.now(), pauza = t - ultimaBataie > 3000; ultimaBataie = t; if (!R) return;
  if (pauza) { ultim = t; if (gazda) for (const id in vazutLa) vazutLa[id] = t; } // telefonul a dormit: nu trage concluzii pripite
  if (gazda) {
    let nou = false;
    for (const p of S.j) if (!p.bot && p.id !== eu) { const on = t - (vazutLa[p.id] ??= t) < 12000; if (p.on && !on) { p.on = false; nou = true; } }
    if (S.faza === 'lobby') { const n = S.j.length; S.j = S.j.filter(p => p.bot || p.on || p.id === eu); nou ||= n !== S.j.length; }
    if (!pauza && M.tic(S, t)) nou = true;
    if (nou || t - ultim > 2000) difuzeaza();
  } else {
    if (t - bate > 2000) { bate = t; R.trimite(asteapta ?? (locMeu() < 0 ? { t: 'salut', ...profil } : { t: 'ping' })); }
    if (S && locMeu() >= 0 && R.viu()) { const rang = S.j.filter(p => !p.bot && p.on && p.id !== S.gazda).findIndex(p => p.id === eu); // gazda a dispărut?
      if (rang >= 0 && t - ultim > 9000 + rang * 4000) { const g = S.j.find(p => p.id === S.gazda); if (g) g.on = false; preiaRolul(); S.ep++; spune('Gazda s-a deconectat. Jocul continuă de la tine.', true); difuzeaza(); } }
    if (!S && t - cautLa > 12000) { const c = cod; R.inchide(); R = null; acasa(`Nu am găsit camera ${c}. Verifică dacă gazda o are deschisă și dacă ai scris codul corect.`, c); }
  }
}, 250);
addEventListener('pagehide', () => { if (R && !gazda) R.trimite({ t: 'pleaca' }); });

// ---------- ecrane ----------
const arata = (html, clasa = '') => { ecran.className = clasa; ecran.innerHTML = html; };
const spune = (t, mic) => { anunt.innerHTML = t ? `<span class="${mic ? 'mic' : ''}">${esc(t)}</span>` : ''; clearTimeout(spune.t); spune.t = setTimeout(() => { anunt.innerHTML = ''; }, 4500); };
const bust = (p, fata = 'normal') => `<img src="${poza(p.ch, { bust: true, fata })}" alt="">`;
const c = i => `--c:${CULORI[i]}`;

function acasa(eroare = '', codVechi = '') {
  document.body.classList.add('acasa'); sus.hidden = jos.hidden = true; anunt.innerHTML = ''; harta.seteazaOptiuni([]); harta.marja(0, 0);
  arata(`<div class="card"><div class="semn"><h1>Cucerește Berlinul</h1></div>
    <p class="sub">Răspunzi la întrebări, cucerești Bezirke și asediezi cetățile prietenilor. 2–4 jucători.</p>
    <div class="camp"><label for="nume">Numele tău</label><input id="nume" maxlength="14" autocomplete="nickname" value="${esc(profil.nume)}"></div>
    <fieldset class="alegpers"><legend class="eti">Personajul tău</legend>${PERSONAJE.map((p, i) => `<label><input type="radio" name="ch" value="${i}" ${i === profil.ch ? 'checked' : ''}><img src="${poza(i, { bust: true })}" alt="">${p.nume}</label>`).join('')}</fieldset>
    <p class="eroare" role="alert">${esc(eroare)}</p>
    <div class="intrare"><button class="buton" id="creeaza">Creează o cameră</button>
      <form id="intraf"><div class="camp"><label for="cod">Ai un cod?</label><input id="cod" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(codVechi)}"></div><button class="buton alb">Intră</button></form></div>
    <button class="text" data-f="reguli">Cum se joacă?</button></div>`);
  const ia = () => { const n = $('#nume').value.trim(); if (!n) { ecran.querySelector('.eroare').textContent = 'Scrie-ți numele, ca să te recunoască prietenii.'; $('#nume').focus(); return false; } profil = { nume: numeCurat(n), ch: +ecran.querySelector('[name=ch]:checked').value }; localStorage.profil = JSON.stringify(profil); return true; };
  $('#creeaza').onclick = () => { if (ia()) intra(Array.from({ length: 4 }, () => LITERE[Math.random() * LITERE.length | 0]).join(''), true); };
  $('#intraf').onsubmit = e => { e.preventDefault(); const k = $('#cod').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(k)) { ecran.querySelector('.eroare').textContent = 'Codul camerei are 4 litere.'; $('#cod').focus(); } else if (ia()) intra(k, false); };
}
function asteptare() { arata(`<div class="card incarca"><h2>Caut camera ${esc(cod)}…</h2><button class="text" data-f="iesi">Renunță</button></div>`); }

function lobby() {
  document.body.classList.add('acasa'); sus.hidden = jos.hidden = true; const link = location.href;
  arata(`<div class="card"><p class="sub">Trimite prietenilor linkul sau codul:</p><div class="codmare" aria-label="Codul camerei: ${[...cod].join(' ')}">${esc(cod)}</div>
    <div class="randb"><button class="buton alb" id="copiaza">${partajare ? 'Trimite linkul' : 'Copiază linkul'}</button></div>
    <ul class="locuri">${Array.from({ length: MAX }, (_, i) => { const p = S.j[i]; return p ? `<li style="${c(i)}">${gazda && p.bot ? `<button class="x" data-scoate="${i}" aria-label="Scoate ${esc(p.nume)}">×</button>` : ''}<img src="${poza(p.ch, { scara: .4 })}" alt="${PERSONAJE[p.ch]?.nume ?? ''}">${esc(p.nume)}<small>${p.id === S.gazda ? 'gazda' : p.bot ? 'robot' : 'pregătit'}</small></li>` : `<li class="gol">${gazda ? '<button class="text" data-f="robot">+ robot</button>' : 'loc liber'}</li>`; }).join('')}</ul>
    <div class="randb">${gazda ? `<button class="buton" id="start" ${S.j.length < 2 ? 'disabled' : ''}>Începe jocul</button>` : `<p class="stare">${locMeu() < 0 ? 'Camera este plină. Poți privi jocul.' : 'Gazda pornește jocul.'}</p>`}</div>
    ${gazda && S.j.length < 2 ? '<p class="sub">Ai nevoie de cel puțin 2 jucători. Poți adăuga și un robot.</p>' : ''}
    <div class="randb"><button class="text" data-f="reguli">Cum se joacă?</button><button class="text" data-f="iesi">Ieși din cameră</button></div></div>`);
  $('#copiaza').onclick = async e => { const b = e.target; try { if (partajare) await navigator.share({ title: 'Cucerește Berlinul', text: `Intră în camera ${cod}!`, url: link }); else { await navigator.clipboard.writeText(link); b.textContent = 'Link copiat'; } } catch (x) { if (x.name !== 'AbortError') prompt('Copiază linkul:', link); } };
  if ($('#start')) $('#start').onclick = () => { M.porneste(S, Date.now()); difuzeaza(); };
}

function hud() {
  document.body.classList.remove('acasa'); sus.hidden = false; const max = Math.max(...S.j.map(p => p.pct)), activ = S.duel ? [S.duel.a, S.duel.d] : ['num', 'numr'].includes(S.faza) ? [] : [S.cine];
  sus.innerHTML = `<ul class="lista" style="--n:${S.j.length}">${S.j.map((p, i) => `<li class="juc ${activ.includes(i) ? 'activ' : ''} ${p.out ? 'iesit' : ''}" style="${c(i)}">${p.pct === max && S.j.filter(x => x.pct === max).length === 1 ? COROANA : ''}${bust(p, p.out ? 'trist' : 'normal')}<div class="nume">${esc(p.nume)}${!p.bot && !p.on ? ' (plecat)' : ''}</div><div class="pct">${nr(p.pct)}<span class="turn" role="img" aria-label="${p.tur} turnuri">${[0, 1, 2].map(k => TURN(k < p.tur && !p.out)).join('')}</span></div></li>`).join('')}</ul>
    <div class="unelte"><button class="rotund" data-f="vedere" aria-label="Arată toată harta">${ico('harta')}</button><button class="rotund" data-f="sunet" aria-label="${eMut() ? 'Pornește sunetul' : 'Oprește sunetul'}">${ico(eMut() ? 'mut' : 'sunet')}</button><button class="rotund" data-f="reguli" aria-label="Reguli">${ico('reguli')}</button><button class="rotund" data-f="iesi" aria-label="Ieși din joc">${ico('iesi')}</button></div>`;
}
const plan = () => S.pas < 0 || !S.runda && S.runda !== 0 ? '' : `<div class="runde" aria-label="Runda ${S.runda + 1} din ${RUNDE}">${S.prog.map((r, a) => r.map((p, b) => { const k = a * S.j.length + b; return `<img class="${k < S.pas || S.j[p].out ? 'gata' : k === S.pas ? 'acum' : ''}" style="${c(p)}" src="${poza(S.j[p].ch, { bust: true })}" alt="">`; }).join('')).join('<span></span>')}</div>`;
const BARA = '<div class="bara"><i></i></div>';

function alegere() {
  const al = S.cine === locMeu(), p = S.j[S.cine], T = { baza: ['Alege Bezirkul pentru cetatea ta', 'își alege cetatea'], alege: ['Ia un Bezirk liber', 'alege un Bezirk'], atac: ['Pe cine ataci?', 'se pregătește de atac'] }[S.faza];
  jos.hidden = false; jos.innerHTML = `<div class="cutie"><div class="rand"><h2>${al ? T[0] : `${esc(p.nume)} ${T[1]}`}</h2><span class="ceas"></span></div>${BARA}${al ? `<div class="alegeri">${S.opt.map(t => `<button data-teren="${t}">${NUME[t].replace(/-.*/, x => `<span class="rest">${x}</span>`)}${S.faza === 'atac' ? ` <small>${esc(S.j[S.ter[t].o].nume)}${S.ter[t].b >= 0 ? ', cetate' : ''}</small>` : ''}</button>`).join('')}</div>` : ''}${S.faza === 'atac' ? plan() : ''}</div>`;
}
const capDuel = r => { if (!S.duel) return ''; const { a, d, t } = S.duel, f = i => r ? (r(i) ? 'vesel' : 'trist') : 'lupta'; return `<div class="duel"><div style="${c(a)}">${bust(S.j[a], f(a))}<span>${esc(S.j[a].nume)}<small>atacă ${NUME[t]}</small></span></div><b>vs</b><div style="${c(d)}">${bust(S.j[d], f(d))}<span>${esc(S.j[d].nume)}<small>${S.ter[t].b === d ? 'își apără cetatea' : 'apără'}</small></span></div></div>`; };

function intrebare() {
  const loc = locMeu(), joc = S.part.includes(loc), gata = S.rasp[loc], arat = S.faza.endsWith('r'), q = S.q, n = q.t === 'n', rand = n ? intreb.num[q.i] : intreb.cat[q.c][q.i];
  const cat = n ? (S.duel ? 'Departajare: cel mai apropiat câștigă' : 'Cine e cel mai aproape?') : CATEGORII[q.c];
  const cap = `<div class="rand"><span class="categ">${cat}</span><span class="ceas"></span></div>${BARA}${capDuel(arat && !n ? i => S.rasp[i]?.v === 0 : arat ? i => S.loc[0] === i : null)}<h2 class="q">${esc(rand[0])}</h2>`;
  let corp;
  if (!n) corp = `<div class="var">${q.ord.map((o, k) => { const cine = arat ? S.part.filter(p => S.rasp[p]?.v === o) : []; return `<button data-r="${o}" ${!joc || gata || arat ? 'disabled' : ''} class="${arat ? (o === 0 ? 'corect' : cine.length ? 'gresit' : '') : gata?.v === o ? 'ales' : ''}"><b>${'ABCD'[k]}</b><span>${esc(rand[1 + o])}</span>${cine.length ? `<span class="cine">${cine.map(p => `<img src="${poza(S.j[p].ch, { bust: true })}" style="${c(p)}" alt="${esc(S.j[p].nume)}">`).join('')}</span>` : ''}</button>`; }).join('')}</div>`;
  else if (arat) { const an = rand[1] < 2200 && !rand[2] ? rand[1] : nr(rand[1]), f = v => !rand[2] && v < 2200 ? v : nr(v);
    corp = `<p class="raspuns">${an} ${esc(rand[2])}</p><ol class="clas">${[...S.loc, ...S.part.filter(p => !S.loc.includes(p))].map((p, k) => { const r = S.rasp[p], pr = !S.duel && r ? ['+2 Bezirke', '+1 Bezirk'][k] : S.duel && !k && r ? 'câștigă' : ''; return `<li class="${pr ? 'premiu' : ''}" style="${c(p)}">${bust(S.j[p], pr ? 'vesel' : 'trist')}<span>${esc(S.j[p].nume)}<br><small>${pr || '&nbsp;'}</small></span><span class="dr"><b>${r ? f(r.v) : 'fără răspuns'}</b><br><small>${r ? `${r.v === rand[1] ? 'exact' : 'diferență ' + nr(Math.abs(r.v - rand[1]))}, ${(r.ms / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s` : ''}</small></span></li>`; }).join('')}</ol>`; }
  else corp = joc && !gata ? `<div class="numeric"><div class="afis" id="afis" aria-live="polite"></div><div class="taste">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-t="${k}">${k}</button>`).join('')}<button data-t="x" aria-label="Șterge">⌫</button><button data-t="0">0</button><button class="ok" data-t="ok">OK</button></div></div>` : gata ? `<div class="afis" style="text-align:center">${gata.v} <small>${esc(rand[2])}</small></div>` : '';
  const lipsa = S.part.filter(p => !S.rasp[p]).map(p => S.j[p].nume);
  const st = arat ? '' : !joc ? `Privești. Răspund: ${S.part.map(p => esc(S.j[p].nume)).join(' și ')}` : gata ? `Îi așteptăm pe: ${esc(lipsa.join(', '))}` : '';
  jos.hidden = true; arata(`<section class="card intreb ${arat || Object.keys(S.rasp).length ? '' : 'nou'}">${cap}${corp}${arat ? '' : `<p class="stare">${st}</p>`}</section>`, 'jos'); jos.innerHTML = ''; if ($('#afis')) afiseaza();
}
const afiseaza = () => { $('#afis').innerHTML = `${tastat || '<small>scrie un număr</small>'} <small>${esc(intreb.num[S.q.i][2])}</small>`; };
const tasta = k => { if (!$('#afis') || asteapta) return; if (k === 'x') tastat = tastat.slice(0, -1); else if (k === 'ok') { if (tastat) raspunde(+tastat); return; } else if (tastat.length < 8) tastat = String(+(tastat + k)); afiseaza(); };
const raspunde = v => { if (trimis) return; trimis = true; canta('alege'); actiune({ t: 'rasp', v, ms: Math.round(performance.now() - startK) }); ecran.querySelectorAll('.var button,.taste button').forEach(b => { b.disabled = true; if (+b.dataset.r === v && b.dataset.r) b.classList.add('ales'); }); };

function rezultat() {
  const { tip, a, d, t } = S.rez, A = S.j[a].nume, D = S.j[d].nume, tur = S.j[d].tur;
  spune({ cucerit: `${A} cucerește ${NUME[t]}!`, turn: `${A} dărâmă un turn! Lui ${D} îi ${tur === 1 ? 'mai rămâne 1 turn' : `mai rămân ${tur} turnuri`}. Asediul continuă.`, cetate: `Cetatea lui ${D} a căzut! ${A} ia toate teritoriile.`, aparat: `${D} apără ${NUME[t]} și primește 100 de puncte.`, nimic: `Nimeni nu a câștigat duelul. ${NUME[t]} rămâne la ${D}.` }[tip]);
  canta(['cucerit', 'turn', 'cetate'].includes(tip) ? 'cucerit' : 'rau'); jos.hidden = true;
}
function final() {
  sus.hidden = jos.hidden = true; document.body.classList.add('acasa'); const L = S.clas, n = L.length, ord = n > 2 ? [L[1], L[0], ...L.slice(2)] : [L[1], L[0]], M2 = ['#ffc928', '#d5dbe3', '#dc9a60', '#f3e4c6'], I = [96, 66, 44, 22];
  arata(`<div class="card final"><h2 style="font-size:clamp(24px,5vw,38px);line-height:1.1">${esc(S.j[L[0]].nume)} a cucerit Berlinul!</h2>
    <div class="podium" style="--n:${n}">${ord.map(p => { const k = L.indexOf(p), j = S.j[p]; return `<div style="animation-delay:${(n - k) * .25}s"><img src="${poza(j.ch, { fata: k === 0 ? 'vesel' : k === 3 ? 'trist' : 'normal', loc: k < 3 ? k + 1 : 0 })}" alt="${esc(j.nume)}, locul ${k + 1}"><div class="t" style="--m:${M2[k]};min-height:${I[k] + 78}px"><span>${k + 1}. ${esc(j.nume)}</span><b>${nr(j.pct)}</b><small>${j.rasp ? `${j.bune} din ${j.rasp} dueluri corecte` : 'fără dueluri'}</small></div></div>`; }).join('')}</div>
    <div class="randb">${gazda ? '<button class="buton" id="iar">Joacă din nou</button>' : '<p class="stare">Gazda poate porni o nouă partidă.</p>'}<button class="buton alb" data-f="iesi">Ieși</button></div></div>${Array.from({ length: 36 }, (_, i) => `<i class="conf" style="left:${i * 2.8}%;background:${[...CULORI, '#ffcf1f'][i % 5]};animation-delay:${-(i * 37 % 40) / 10}s;animation-duration:${3 + i % 4 * .6}s"></i>`).join('')}`);
  if ($('#iar')) $('#iar').onclick = () => { Object.assign(S, M.lobby(cod, eu), { ep: S.ep, v: S.v, k: S.k + 1, j: S.j.filter(p => p.bot || p.on).map(p => ({ id: p.id, nume: p.nume, ch: p.ch, bot: p.bot, on: p.on, pct: 0 })) }); difuzeaza(); };
}

function deseneaza() {
  if (!S) return; const f = S.faza;
  if (S.k !== cheieK) { cheieK = S.k; tastat = ''; trimis = false; startK = performance.now(); sec = -1;
    if (f === 'rez') rezultat(); else if (f === 'final') canta('final'); else if (['num', 'duel', 'dnum'].includes(f)) { canta('intrebare'); spune(''); } else if (f === 'duelr' && S.part.includes(locMeu())) canta(S.rasp[locMeu()]?.v === 0 ? 'bine' : 'rau'); else if (f === 'numr' || f === 'dnumr') canta(S.loc[0] === locMeu() ? 'bine' : 'alege');
    if (f === 'atac') { const r = S.runda + 1; if (S.pas % S.j.length === 0) spune(S.pas ? `Runda ${r} din ${RUNDE}` : 'Începe războiul!'); }
    if (f === 'rez') harta.zboara(S.rez.t); else if (['atac', 'num', 'alege', 'baza', 'final', 'lobby'].includes(f)) harta.zboara(); }
  const s = JSON.stringify([S.k, S.rasp, S.j, S.gazda, gazda]); if (s === semn) return; semn = s;
  harta.actualizeaza(S); const alegF = ['baza', 'alege', 'atac'].includes(f); harta.seteazaOptiuni(alegF && S.cine === locMeu() ? S.opt : []);
  if (f === 'lobby') return lobby(); if (f === 'final') return final();
  hud(); const e = S.k + f + JSON.stringify(S.rasp) + S.j.map(p => p.on).join(); if (e === ecranNou) return; ecranNou = e;
  if (alegF) { ecran.innerHTML = ''; alegere(); } else if (S.q && f !== 'rez') intrebare(); else ecran.innerHTML = '';
  if (alegF) requestAnimationFrame(() => harta.marja(sus.offsetHeight + 8, Math.min(jos.offsetHeight + 8, innerHeight * .4)));
}

// cronometrul
setInterval(() => {
  if (!S || !R || S.faza === 'lobby' || S.faza === 'final' || S.faza === 'rez') return; const ce = document.querySelector('.ceas'), b = document.querySelector('.bara'); if (!ce) return;
  const r = Math.max(0, ramas()), tot = Math.max(1, S.sf - S.t0), n = Math.ceil(r / 1000), decide = !S.faza.endsWith('r'); ce.textContent = decide ? n : ''; b.firstChild.style.transform = `scaleX(${Math.min(1, r / tot)})`; b.classList.toggle('graba', decide && n <= 5);
  if (n !== sec) { sec = n; const loc = locMeu(); if (decide && n <= 5 && n > 0 && (S.cine === loc && !S.duel || S.part?.includes(loc) && !S.rasp[loc])) canta('tic'); }
}, 100);

// ---------- evenimente ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.teren) alegeTeren(+d.teren); else if (d.r && !trimis) raspunde(+d.r); else if (d.t) tasta(d.t);
  else if (d.scoate && gazda) { S.j.splice(+d.scoate, 1); difuzeaza(); }
  else if (d.f === 'reguli') $('#reguli').showModal(); else if (d.f === 'vedere') harta.zboara(); else if (d.f === 'sunet') { comutaSunet(); hud(); }
  else if (d.f === 'robot' && gazda && S.j.length < MAX) { const p = { id: 'bot' + Math.random().toString(36).slice(2, 7), nume: '', ch: 0, bot: true, on: true, pct: 0 }; S.j.push(p); p.ch = liber(Math.random() * 8 | 0, p); p.nume = ['Bearlin', 'Sir Spree', 'Punkista', 'DJ Bezirk', 'Chef Wurst', 'Astra', 'Prof. Zahl', 'Dracula'][p.ch]; difuzeaza(); }
  else if (d.f === 'iesi' && (!S || S.faza === 'lobby' || S.faza === 'final' || confirm('Ieși din joc? Te poți întoarce cu același nume și același cod.'))) pleaca();
});
addEventListener('keydown', e => { if (!S || $('#reguli').open) return; if ($('#afis')) { if (/^\d$/.test(e.key)) tasta(e.key); else if (e.key === 'Backspace') tasta('x'); else if (e.key === 'Enter') { e.preventDefault(); tasta('ok'); } } else if (S.faza === 'duel') { const b = document.querySelectorAll('.var button')['abcd'.indexOf(e.key.toLowerCase())]; if (b && !b.disabled) b.click(); } });

// pornire: reluare după reîncărcare, link cu cod sau ecranul de start
{ const h = location.hash.slice(1).toUpperCase(), v = (() => { try { return JSON.parse(sessionStorage.joc); } catch { return null; } })();
  if (/^[A-Z]{4}$/.test(h) && v?.cod === h && v.j.some(p => p.id === eu)) { cod = h; intra(h, false); S = v; ultim = Date.now(); if (v.gazda === eu) { S.acum ??= Date.now(); preiaRolul(); } deseneaza(); }
  else acasa('', /^[A-Z]{4}$/.test(h) ? h : ''); }

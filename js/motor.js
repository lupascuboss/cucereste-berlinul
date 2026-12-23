// Regulile jocului (fără DOM și fără rețea). Doar gazda rulează acest motor; ceilalți primesc starea S gata calculată.
export const RUNDE = 4, P_BAZA = 1000, P_LIBER = 200, P_CUCERIT = 400, P_APARARE = 100, TURNURI = 3, MAX = 4;
const TIMP = { baza: 20, num: 25, alege: 20, atac: 25, duel: 20, dnum: 20, numr: 7, duelr: 5, dnumr: 7, rez: 5, start: 4 };
const amestec = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const alege = a => a[Math.random() * a.length | 0];

/** Î = { cat: {geografie: [[întrebare, corect, greșit×3], …]}, num: [[întrebare, număr, unitate], …] }, vecini = listă de vecini per Bezirk */
export function motor(I, vecini, vazute = []) {
  const vaz = new Set(vazute);
  const nou = lista => { // o întrebare nevăzută; dacă s-au terminat, o luăm de la capăt
    let l = lista.filter(id => !vaz.has(id));
    if (!l.length) { lista.forEach(id => vaz.delete(id)); l = lista; }
    const id = alege(l); vaz.add(id); return id;
  };
  const intreaba = (S, tip) => {
    if (tip === 'n') S.q = { t: 'n', i: +nou(I.num.map((_, i) => 'n:' + i)).slice(2) };
    else { const c = alege(Object.keys(I.cat)); S.q = { t: 'm', c, i: +nou(I.cat[c].map((_, i) => c + ':' + i)).split(':')[1], ord: amestec([0, 1, 2, 3]) }; }
    S.rasp = {};
  };
  const faza = (S, f, now) => { S.faza = f; S.k++; S.t0 = now; S.sf = now + (TIMP[f] || 0) * 1000; S.bd = S.j.map(() => 2500 + Math.random() * 5000); };
  const vii = S => S.j.map((_, i) => i).filter(i => !S.j[i].out);
  const libere = S => S.ter.map((_, i) => i).filter(i => S.ter[i].o < 0);
  const ale = (S, p) => S.ter.map((_, i) => i).filter(i => S.ter[i].o === p);
  const auto = p => p.bot || !p.on;
  const val = q => q.t === 'n' ? I.num[q.i][1] : 0;

  const optiuni = S => {
    if (S.faza === 'baza') {
      const l = libere(S), departe = l.filter(i => vecini[i].every(v => S.ter[v].o < 0));
      return departe.length > 2 ? departe : l; // și ultimul jucător are de unde alege
    }
    if (S.faza === 'alege') {
      const l = libere(S), lipite = l.filter(i => vecini[i].some(v => S.ter[v].o === S.cine));
      return lipite.length ? lipite : l;
    }
    if (S.faza === 'atac') return S.ter.map((_, i) => i).filter(i => S.ter[i].o !== S.cine && vecini[i].some(v => S.ter[v].o === S.cine));
    return [];
  };
  const puncte = S => S.j.forEach((p, i) => { p.pct = p.bonus + ale(S, i).reduce((s, t) => s + S.ter[t].v, 0); });

  const lobby = (cod, id) => ({ cod, gazda: id, ep: 1, v: 0, k: 0, faza: 'lobby', j: [], ter: vecini.map(() => ({ o: -1, v: 0, b: -1 })), t0: 0, sf: 0, bd: [] });
  const porneste = (S, now) => {
    if (S.j.length < 2) return;
    S.j.forEach(p => Object.assign(p, { bonus: 0, pct: 0, out: false, tur: TURNURI, bune: 0, rasp: 0 }));
    S.ter = vecini.map(() => ({ o: -1, v: 0, b: -1 }));
    S.ord = amestec(S.j.map((_, i) => i)); S.pas = 0; S.rez = null; S.q = null; S.rasp = {}; S.clas = null;
    S.prog = Array.from({ length: RUNDE }, (_, r) => S.ord.map((_, i) => S.ord[(i + (S.ord.length > 2 ? r : 0)) % S.ord.length]));
    S.cine = S.ord[0]; faza(S, 'baza', now); S.opt = optiuni(S);
  };
  const urmExpansiune = (S, now) => {
    if (!libere(S).length) { S.pas = -1; return urmAtac(S, now); }
    S.duel = null; intreaba(S, 'n'); S.part = vii(S); faza(S, 'num', now);
  };
  const urmAlege = (S, now) => {
    if (!S.coada.length || !libere(S).length) return urmExpansiune(S, now);
    S.cine = S.coada.shift(); faza(S, 'alege', now); S.opt = optiuni(S);
  };
  const final = (S, now) => {
    puncte(S);
    S.clas = S.j.map((_, i) => i).sort((a, b) => S.j[b].pct - S.j[a].pct || ale(S, b).length - ale(S, a).length || S.j[b].bune - S.j[a].bune || a - b);
    S.duel = null; S.q = null; faza(S, 'final', now);
  };
  const urmAtac = (S, now) => {
    const plan = S.prog.flat();
    do S.pas++; while (S.pas < plan.length && S.j[plan[S.pas]].out);
    if (S.pas >= plan.length || vii(S).length < 2) return final(S, now);
    S.runda = S.pas / S.j.length | 0; S.duel = null; S.q = null;
    S.cine = plan[S.pas]; faza(S, 'atac', now); S.opt = optiuni(S);
  };
  const ia = (S, t, p, v) => { S.ter[t].o = p; S.ter[t].v = Math.max(S.ter[t].v, v); };
  const clasament = S => { // cel mai aproape de răspuns, apoi cel mai rapid
    const a = val(S.q);
    return S.part.filter(p => S.rasp[p]).sort((x, y) => Math.abs(S.rasp[x].v - a) - Math.abs(S.rasp[y].v - a) || S.rasp[x].ms - S.rasp[y].ms);
  };
  const cucereste = (S, now) => {
    const { a, d, t } = S.duel, T = S.ter[t], D = S.j[d];
    if (T.b === d) {
      D.tur--;
      if (D.tur > 0) S.rez = { tip: 'turn', a, d, t };
      else { D.out = true; T.b = -1; ale(S, d).forEach(x => { S.ter[x].o = a; }); S.rez = { tip: 'cetate', a, d, t }; }
    } else { ia(S, t, a, P_CUCERIT); S.rez = { tip: 'cucerit', a, d, t }; }
    faza(S, 'rez', now);
  };
  const apara = (S, now, tip) => { if (tip === 'aparat') S.j[S.duel.d].bonus += P_APARARE; S.rez = { tip, ...S.duel }; faza(S, 'rez', now); };

  const selecteaza = (S, p, t, now) => {
    if (p !== S.cine || !S.opt.includes(t)) return;
    if (S.faza === 'baza') {
      S.ter[t] = { o: p, v: P_BAZA, b: p }; puncte(S);
      if (++S.pas < S.ord.length) { S.cine = S.ord[S.pas]; faza(S, 'baza', now); S.opt = optiuni(S); } else urmExpansiune(S, now);
    } else if (S.faza === 'alege') { ia(S, t, p, P_LIBER); puncte(S); urmAlege(S, now); }
    else if (S.faza === 'atac') {
      S.duel = { a: p, d: S.ter[t].o, t }; S.part = [p, S.duel.d]; intreaba(S, 'm'); faza(S, 'duel', now);
    }
  };
  const inchide = (S, now) => { // toți au răspuns sau a expirat timpul
    if (S.faza === 'duel') S.part.forEach(p => { S.j[p].rasp++; if (S.rasp[p]?.v === 0) S.j[p].bune++; });
    S.loc = S.q.t === 'n' ? clasament(S) : null;
    faza(S, S.faza + 'r', now);
  };
  const avanseaza = (S, now) => {
    if (S.faza === 'numr') {
      const c = S.loc.length ? S.loc : amestec(vii(S)).slice(0, 1); // nu a răspuns nimeni: decide norocul, ca jocul să meargă mai departe
      S.coada = [c[0], c[0], ...(c.length > 1 ? [c[1]] : [])]; urmAlege(S, now);
    } else if (S.faza === 'duelr') {
      const A = S.rasp[S.duel.a]?.v === 0, D = S.rasp[S.duel.d]?.v === 0;
      if (A && D) { intreaba(S, 'n'); faza(S, 'dnum', now); }
      else if (A) cucereste(S, now); else apara(S, now, D ? 'aparat' : 'nimic');
    } else if (S.faza === 'dnumr') { if (S.loc[0] === S.duel.a) cucereste(S, now); else apara(S, now, S.loc.length ? 'aparat' : 'nimic'); }
    else if (S.faza === 'rez') { // asediul unei cetăți continuă cât timp atacatorul câștigă
      if (S.rez.tip === 'turn') { intreaba(S, 'm'); faza(S, 'duel', now); } else urmAtac(S, now);
    }
    puncte(S);
  };
  const raspBot = (S, p) => {
    const ms = Math.round(S.bd[p]);
    if (S.q.t === 'm') return { v: Math.random() < .55 ? 0 : 1 + (Math.random() * 3 | 0), ms };
    const a = val(S.q), z = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    return { v: Math.max(0, Math.round(I.num[S.q.i][2] === '' && a > 1000 && a < 2100 ? a + z * 40 : a * (1 + z * .6))), ms };
  };
  const INTREB = ['num', 'duel', 'dnum'], ALEG = ['baza', 'alege', 'atac'];
  const raspunde = (S, p, r, now) => {
    if (!INTREB.includes(S.faza) || !S.part.includes(p) || S.rasp[p]) return;
    const max = S.q.t === 'm' ? 3 : 99999999;
    if (!Number.isInteger(r.v) || r.v < 0 || r.v > max) return;
    S.rasp[p] = { v: r.v, ms: Math.min(Math.max(0, +r.ms || 0), now - S.t0) };
    if (S.part.every(x => S.rasp[x])) inchide(S, now);
  };
  /** apelat des de gazdă; întoarce true dacă starea s-a schimbat */
  const tic = (S, now) => {
    if (S.faza === 'lobby' || S.faza === 'final') return false;
    const k = S.k, n = Object.keys(S.rasp).length;
    if (ALEG.includes(S.faza)) {
      const p = S.j[S.cine];
      if (now > S.sf + 1000 || (auto(p) && now - S.t0 > S.bd[S.cine] / 2)) {
        // robotul preferă terenurile, nu cetățile
        const usor = S.opt.filter(t => S.ter[t].b < 0); selecteaza(S, S.cine, alege(usor.length && Math.random() < .75 ? usor : S.opt), now);
      }
    } else if (INTREB.includes(S.faza)) {
      for (const p of S.part) if (S.k === k && auto(S.j[p]) && !S.rasp[p] && now - S.t0 > S.bd[p]) raspunde(S, p, raspBot(S, p), now);
      if (S.k === k && now > S.sf + 1500) inchide(S, now); // 1,5 s în plus pentru rețea
    } else if (now > S.sf) avanseaza(S, now);
    return S.k !== k || Object.keys(S.rasp).length !== n;
  };
  return { lobby, porneste, selecteaza, raspunde, tic, vazute: () => [...vaz] };
}

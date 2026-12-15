"use strict";
// Planning kiné : agenda 8h-23h, du 15 décembre au 30 juin. OTR (Desmet, Papalia) : méthode des J, chaque partie revue au moins 5 fois ;
// anat en priorité jusqu'au 4 janvier ; MSP : tout vu une fois au 1er février ; semaines respi et neuro en janvier ; repas, sport.
// Ce que tu fais dans les applis est noté tout seul (journal commun « kine_journal ») et tu peux le décocher.
// Lit la progression des applis anat, ortho et MSP (même site jadejade19.github.io → même stockage du navigateur).
(function () {
const D = window.PDATA;
const KEY = "planning-kine-v1";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const loadK = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const saveK = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// ======================== Dates ========================
const pad = n => String(n).padStart(2, "0");
const dk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const addD = (k, n) => { const d = pd(k); d.setDate(d.getDate() + n); return dk(d); };
const diffD = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const realToday = () => dk(new Date());
const TODAY = () => { const t = realToday(); return t < D.debut ? D.debut : t > D.fin ? D.fin : t; };
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const dLong = k => { const d = pd(k); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
const dShort = k => { const d = pd(k); return `${JOURS[d.getDay()].slice(0, 3)}. ${d.getDate()}`; };
const dow = k => pd(k).getDay();
const hm = m => `${Math.floor(m / 60)}h${pad(Math.round(m % 60))}`;
const dur = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + pad(m % 60) : ""}` : `${m} min`;
const toMin = s => { const m = /^(\d{1,2})[h:](\d{0,2})$/.exec(String(s).trim()); return m ? +m[1] * 60 + (+m[2] || 0) : null; };
const toHHMM = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const days = (a, b) => { const L = []; for (let k = a; k <= b; k = addD(k, 1)) L.push(k); return L; };
const plural = (n, s, p) => `${n} ${n > 1 ? (p || s + "s") : s}`;
const EXAM_ORTHO = (D.exams.find(e => e.matiere === "ortho") || {}).d || "2027-01-04";
const HOLI = ["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"];

// ======================== État ========================
const DEF = { v: 1, blocks: {}, moved: {}, hidden: {}, extra: [], examTime: {}, ortho: {}, msp: {}, meals: {}, sport: {}, shop: {}, light: {}, mspJ: {}, mission: {}, done: [], jOff: {}, jOffDay: {},
  set: { anatOk: 908, anatTotal: 3149, anatKo: 163, orthoFin: "2026-12-28", orthoApres: true, fin: "2027-06-30", mspFin: "2027-01-31", anatFin: "2027-01-27", respiWeek: "2027-01-11", neuroWeek: "2027-01-18", otrDays: "2027-01-02,2027-01-03", orthoMin: 5, anatUrl: "../ANATPARFAITJADE/", orthoUrl: "../OTRPARFAITJADE/", mspUrl: "../MSPARFAITJADE/" } };
let ST = loadK(KEY, null) || {};
for (const k in DEF) if (ST[k] === undefined) ST[k] = JSON.parse(JSON.stringify(DEF[k]));
ST.set = { ...DEF.set, ...ST.set };
if (["../appli-ortho/", "../ortho-4e/"].includes(ST.set.orthoUrl)) ST.set.orthoUrl = DEF.set.orthoUrl; if (["../revisions-msp/", "../quemsp/"].includes(ST.set.mspUrl)) ST.set.mspUrl = DEF.set.mspUrl; if (ST.set.anatUrl === "../dernierjade/") ST.set.anatUrl = DEF.set.anatUrl;
for (const id in ST.msp) if (typeof ST.msp[id] === "string" && !(ST.mspJ[id] || []).length) ST.mspJ[id] = [ST.msp[id]];
if (+ST.set.anatOk === 670 && +ST.set.anatTotal === 2987) Object.assign(ST.set, { anatOk: 908, anatKo: 163, anatTotal: 3149 }); // chiffres réels du 8 décembre
if (!ST.set.v2) { Object.assign(ST.set, { orthoApres: true, v2: 1 }); if (ST.set.orthoFin <= "2026-12-24") ST.set.orthoFin = "2026-12-28"; } // mise à jour du 15 décembre
if (ST.set.fin) D.fin = ST.set.fin;
const save = () => { saveK(KEY, ST); PLAN = null; JC = null; };
let PLAN = null;

// ======================== Lecture des autres applis ========================
const SN = D.snap;
const hash = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36); };
const ANB = SN.anat.map(b => ({ c: b.c, r: b.r, n: b.h.split(",").length }));
const AHASH = {}; SN.anat.forEach((b, i) => b.h.split(",").forEach(h => { AHASH[h] = i; }));
const ANAT_TOTAL = ANB.reduce((s, b) => s + b.n, 0);
const CAT = { muscle: "Muscles", nerf: "Nerfs", ligament: "Ligaments", artic: "Articulations", os: "Os", autre: "Autres", palpa: "Palpation" };
const REG = { ms: "Membre sup.", mi: "Membre inf.", ax: "Tête, cou, tronc" };
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return +d; };

function anatStats() {
  const P = loadK("revanat-progress-v1", {}) || {}, blocks = ANB.map(b => ({ ...b, ok: 0, ko: 0 })), t0 = startOfToday();
  let ok = 0, ko = 0, todayN = 0, todayOk = 0, seen = 0, ok2 = 0; const tF = +pd(FEB1);
  for (const id in P) { const p = P[id]; if (!p || typeof p !== "object") continue; if (!("r" in p)) continue; const i = AHASH[hash(id)]; seen++;
    if (p.r) { ok++; if (i !== undefined) blocks[i].ok++; if ((p.t || 0) >= tF) ok2++; } else { ko++; if (i !== undefined) blocks[i].ko++; }
    if ((p.t || 0) >= t0) { todayN++; if (p.r) todayOk++; } }
  const live = seen > 0;
  if (!live) { ok = +ST.set.anatOk || 0; ko = +ST.set.anatKo || 0; }
  const total = Math.max(ANAT_TOTAL, +ST.set.anatTotal || 0, ok + ko);
  blocks.forEach(b => { b.todo = b.n - b.ok - b.ko; });
  return { live, ok, ko, ok2, rest2: total - ok2, total, todo: total - ok - ko, rest: total - ok, todayN, todayOk, blocks };
}
const ORTP = () => { const a = loadK("revanat-ortho-v1", {}) || {}, b = loadK("kineortho-ortp-v1", null); if (!b) return a; const o = { ...a }; for (const k in b) if (!o[k] || (b[k] && (b[k].t || 0) >= (o[k].t || 0))) o[k] = b[k]; return o; }; // l'appli ortho range ses QCM dans « kineortho-ortp-v1 » depuis le 13/12
function orthoChStat(ch, P = ORTP()) { const ids = ch.q ? ch.q.split(",") : []; let ok = 0, ko = 0; ids.forEach(id => { const r = P["q:" + id]; if (r) r.r ? ok++ : ko++; }); return { n: ids.length, ok, ko }; }
function orthoAll() { const P = ORTP(); let ok = 0, ko = 0, n = 0; SN.ortho.ch.forEach(c => { const s = orthoChStat(c, P); ok += s.ok; ko += s.ko; n += s.n; }); (SN.ortho.extra ? SN.ortho.extra.split(",") : []).forEach(id => { n++; const r = P["q:" + id]; if (r) r.r ? ok++ : ko++; }); return { ok, ko, n }; }
function mspStats() {
  const P = loadK("revanat-msp-v1", {}) || {}, by = {};
  for (const k in P) { if (!k.startsWith("msp:")) continue; const pid = k.slice(4, k.indexOf(":", 4)); const r = P[k]; const s = by[pid] || (by[pid] = { ok: 0, ko: 0 }); if (r && r.r) s.ok++; else s.ko++; }
  let ok = 0, ko = 0; for (const pid in by) { ok += by[pid].ok; ko += by[pid].ko; }
  return { by, ok, ko, n: SN.msp.p.reduce((s, p) => s + p.n, 0) };
}
const SHARED = () => loadK("kine_shared_progress", {}) || {};
// ======================== Journal : ce que tu as fait (lu dans les applis) ========================
// Les applis anat, ortho, MSP et Pathologies notent dans « kine_journal » chaque série de QCM, chaque page lue (avec le temps
// passé) et chaque enfant revu. Pour ce qui a été fait avant cette mise à jour (ou dans une appli pas encore mise à jour),
// le planning le retrouve grâce à l'heure de la dernière réponse à chaque QCM.
const APPN = { anat: "Anat", ortho: "OTR", msp: "MSP", patho: "Pathologies", moi: "Ajouté par toi" };
const APPE = { anat: "🧠", ortho: "🦴", msp: "🩺", patho: "👶", moi: "✍️" };
const GAPJ = 10 * 60e3;
const tsDay = t => dk(new Date(t));
const tsMin = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const atMin = (k, m) => +pd(k) + m * 60e3;
const MSPNOMS = () => loadK("revanat-msp-noms-v1", {}) || {};
function sessionsOf(ts, mk) { // ts : [[t, ok, groupe]] → séances (réponses à moins de 10 min d'écart)
  ts.sort((a, b) => a[0] - b[0]); const out = []; let cur = null;
  ts.forEach(([t, ok, g]) => { if (!cur || t - cur.t2 > GAPJ) { cur = { t, t2: t, n: 0, ok: 0, g: {} }; out.push(cur); } cur.t2 = t; cur.n++; if (ok) cur.ok++; if (g) cur.g[g] = (cur.g[g] || 0) + 1; });
  return out.map(mk);
}
let JC = null;
function JN() {
  if (JC) return JC;
  const lim = Date.now() - 75 * 864e5, raw = (loadK("kine_journal", []) || []).filter(e => e && e.t > lim && e.a && e.k);
  const covered = (a, t) => raw.some(e => e.a === a && e.k === "qcm" && t >= e.t - 60e3 && t <= e.t2 + 60e3);
  const inf = [], names = {}; raw.forEach(e => { if (e.g && e.l) names[e.a + "|" + e.g] = e.l; });
  const mn = MSPNOMS();
  // QCM retrouvés par l'heure de la dernière réponse
  const A = loadK("revanat-progress-v1", {}) || {}, ta = [];
  for (const id in A) { const p = A[id]; if (p && p.t > lim && !covered("anat", p.t)) ta.push([p.t, p.r]); }
  inf.push(...sessionsOf(ta, s => ({ t: s.t, t2: s.t2, a: "anat", k: "qcm", g: "anat", l: "QCM d'anat", n: s.n, ok: s.ok, inf: 1 })));
  const O = ORTP(), to = [];
  for (const k in O) { const r = O[k]; if (r && r.t > lim && k.startsWith("q:") && !covered("ortho", r.t)) to.push([r.t, r.r, QCH[k.slice(2)] || ""]); }
  inf.push(...sessionsOf(to, s => { const g = Object.keys(s.g).sort((x, y) => s.g[y] - s.g[x]); return { t: s.t, t2: s.t2, a: "ortho", k: "qcm", g: "auto", l: g.length ? g.slice(0, 3).map(id => OCH_BY[id] ? OCH_BY[id].t : id).join(" · ") : "QCM d'ortho", n: s.n, ok: s.ok, inf: 1 }; }));
  const M = loadK("revanat-msp-v1", {}) || {}, tm = [];
  for (const k in M) { const r = M[k]; if (!k.startsWith("msp:") || !r || !(r.t > lim) || covered("msp", r.t)) continue; tm.push([r.t, r.r, k.slice(4, k.indexOf(":", 4))]); }
  inf.push(...sessionsOf(tm, s => { const g = Object.keys(s.g).sort((x, y) => s.g[y] - s.g[x]); return { t: s.t, t2: s.t2, a: "msp", k: "qcm", g: g.length === 1 ? g[0] : "auto", l: g.slice(0, 3).map(id => mn[id] || (MSP_BY[id] || {}).t || id).join(" · ") || "QCM MSP", n: s.n, ok: s.ok, inf: 1 }; }));
  const PQ = loadK("appli-patho-qcm", {}) || {}, tp = [];
  for (const k in PQ) { const r = PQ[k]; if (r && r.t > lim && !covered("patho", r.t)) tp.push([r.t, r.r]); }
  inf.push(...sessionsOf(tp, s => ({ t: s.t, t2: s.t2, a: "patho", k: "qcm", g: "auto", l: "QCM des pathologies", n: s.n, ok: s.ok, inf: 1 })));
  // Enfants revus (« Je l'ai revue aujourd'hui ») : l'appli Pathologies garde l'heure de chaque révision
  const REVP = loadK("appli-patho-revisions", {}) || {};
  for (const g in REVP) (REVP[g] || []).forEach(t => { if (!(t > lim)) return; if (raw.some(e => e.a === "patho" && e.k === "rev" && e.g === g && tsDay(e.t) === tsDay(t))) return;
    const pid = g.startsWith("msp:") ? g.slice(4) : "", nom = names["patho|" + g] || mn[pid] || (MSP_BY[pid] || {}).t || g.replace(/^[a-z]+:/, "").replace(/[-_]/g, " ");
    inf.push({ t, t2: t, a: "patho", k: "rev", g, l: nom, inf: 1 }); });
  // Ce que tu as ajouté toi-même (« ✅ J'ai fait… »)
  const man = (ST.done || []).map(x => ({ t: atMin(x.d, x.s), t2: atMin(x.d, x.e), a: "moi", k: x.ty, g: x.ref || x.ty, l: x.l || "", n: +x.n || 0, man: x.id, ty: x.ty, ref: x.ref }));
  // On n'ignore que les annulations : un enfant « dé-revu » dans l'appli n'est plus dans ses révisions
  const live = raw.filter(e => e.k !== "rev" || (REVP[e.g] || []).some(t => tsDay(t) === tsDay(e.t)));
  const E = [...live, ...inf, ...man].map(e => { e.id = e.man ? "m|" + e.man : `${e.a}|${e.k}|${e.g}|${e.t}`; e.off = !!ST.jOff[e.id]; e.day = tsDay(e.t); return e; }).sort((a, b) => a.t - b.t);
  // Passages automatiques : un cours d'OTR (ou une fiche MSP) compte comme revu ce jour-là si tu l'as lu assez longtemps,
  // fait au moins la moitié de ses QCM, revu son enfant, ou si tu l'as ajouté toi-même.
  const ao = {}, am = {}, add = (o, id, d) => { (o[id] ||= new Set()).add(d); }, read = {};
  E.forEach(e => { if (e.off) return;
    if (e.k === "page") { const key = e.a + "|" + e.g + "|" + e.day; read[key] = (read[key] || 0) + (e.d || 0); }
    if (e.a === "patho" && e.k === "rev") { if (e.g.startsWith("msp:") && MSP_BY[e.g.slice(4)]) add(am, e.g.slice(4), e.day); if (e.g.startsWith("orthoch:") && OCH_BY[e.g.slice(8)]) add(ao, e.g.slice(8), e.day); }
    if (e.man && e.ty === "ortho" && OCH_BY[e.ref]) add(ao, e.ref, e.day);
    if (e.man && e.ty === "msp" && MSP_BY[e.ref]) add(am, e.ref, e.day); });
  for (const key in read) { const [a, g, d] = key.split("|"), sec = read[key];
    if (a === "ortho" && g.startsWith("ch/") && OCH_BY[g.slice(3)] && sec >= 480) add(ao, g.slice(3), d);
    if (a === "ortho" && g.startsWith("final/") && FINAL[g.slice(6)]) { const L = FINAL[g.slice(6)]; if (sec >= 480 * L.length) L.forEach(id => add(ao, id, d)); }
    if (a === "msp" && g.startsWith("p/") && MSP_BY[g.slice(2)] && sec >= 300) add(am, g.slice(2), d); }
  { const per = {}; for (const k in O) { const r = O[k]; if (!r || !r.t || !k.startsWith("q:")) continue; const ch = QCH[k.slice(2)]; if (!ch) continue; const key = ch + "|" + tsDay(r.t); per[key] = (per[key] || 0) + 1; }
    for (const key in per) { const [ch, d] = key.split("|"), n = (OCH_BY[ch].q || "").split(",").length; if (per[key] >= Math.max(4, Math.ceil(n / 2))) add(ao, ch, d); } }
  { const per = {}; for (const k in M) { const r = M[k]; if (!k.startsWith("msp:") || !r || !r.t) continue; const pid = k.slice(4, k.indexOf(":", 4)); if (!MSP_BY[pid]) continue; const key = pid + "|" + tsDay(r.t); per[key] = (per[key] || 0) + 1; }
    for (const key in per) { const [pid, d] = key.split("|"); if (per[key] >= Math.max(5, Math.ceil(MSP_BY[pid].n / 2))) add(am, pid, d); } }
  const merge = (man, auto, pre) => { const s = new Set([...(man || []), ...(auto || [])]); return [...s].filter(d => !ST.jOffDay[pre + d]).sort(); };
  const od = {}, md = {};
  OCH.forEach(c => { od[c.id] = merge(ST.ortho[c.id], ao[c.id], `o|${c.id}|`); });
  MSP_P.forEach(p => { md[p.id] = merge(ST.mspJ[p.id], am[p.id], `m|${p.id}|`); });
  JC = { E, od, ao, am, md };
  return JC;
}
const isAutoO = (id, d) => !!(JN().ao[id] && JN().ao[id].has(d)), isAutoM = (id, d) => !!(JN().am[id] && JN().am[id].has(d));
// Coche / décoche un passage (o = OTR, m = MSP) pour le jour d
function togglePass(kind, id, d) {
  const man = kind === "o" ? ST.ortho : ST.mspJ, auto = kind === "o" ? isAutoO(id, d) : isAutoM(id, d), key = `${kind}|${id}|${d}`, L = (man[id] || []).slice();
  const on = (kind === "o" ? JN().od[id] : JN().md[id]).includes(d);
  if (on) { if (L.includes(d)) { man[id] = L.filter(x => x !== d); if (!man[id].length) delete man[id]; } if (auto) ST.jOffDay[key] = 1; }
  else { delete ST.jOffDay[key]; if (!auto) { L.push(d); man[id] = L.sort(); } }
}
// Regroupe ce que tu as fait un jour donné en plages « ✅ » (une par appli et par moment de la journée)
function doneBlocks(k) {
  const E = JN().E.filter(e => e.day === k && (e.k !== "page" || (e.d || 0) >= 60)), out = [];
  const byA = {}; E.forEach(e => (byA[e.a + (e.man ? "|" + e.man : "")] ||= []).push(e));
  for (const key in byA) { let cur = null;
    byA[key].forEach(e => { if (!cur || e.t > cur.t2 + 20 * 60e3) { cur = { a: e.a, t: e.t, t2: e.t2, L: [] }; out.push(cur); } cur.L.push(e); cur.t2 = Math.max(cur.t2, e.t2, e.t + (e.d || 0) * 1000); }); }
  return out.sort((x, y) => x.t - y.t).map(b => { const s = Math.max(DAY0, Math.min(DAY1 - 15, tsMin(b.t))), e = Math.min(DAY1, Math.max(s + 15, tsMin(b.t2) + (b.t2 > b.t ? 1 : 10)));
    const on = b.L.filter(x => !x.off); return { id: "j|" + b.L[0].id, k, s, e, kind: "fait", t: blockTitle(b.a, on.length ? on : b.L), emo: "✅", mov: false, items: b.L, off: !on.length }; });
}
function blockTitle(a, L) {
  if (a === "moi") { const x = L[0]; return `${TYPN[x.ty] || "Fait"}${x.n ? " : " + x.n : ""}${x.l ? " · " + x.l : ""}`; }
  const q = L.filter(e => e.k === "qcm"), r = L.filter(e => e.k === "rev"), p = L.filter(e => e.k === "page"), parts = [];
  if (r.length) parts.push(`${plural(r.length, "enfant revu", "enfants revus")}`);
  if (q.length) { const n = q.reduce((s, e) => s + (e.n || 0), 0), ok = q.reduce((s, e) => s + (e.ok || 0), 0); parts.push(`${n} QCM (${ok} bonnes)`); }
  if (p.length) parts.push(`lu : ${[...new Set(p.map(e => e.l || e.g))].slice(0, 2).join(", ")}${p.length > 2 ? "…" : ""}`);
  return `${APPN[a] || a} : ${parts.join(" · ")}`;
}
const TYPN = { ortho: "OTR", msp: "MSP", anat: "QCM d'anat", enfants: "Enfants revus", respi: "Respi", neuro: "Neuro", cas: "Cas cliniques", autre: "Révision" };
function doneHtml(L) {
  return L.map(e => { const lab = e.k === "qcm" ? `${e.n} QCM · ${e.ok || 0} bonnes${e.l ? " · " + esc(e.l) : ""}` : e.k === "rev" ? `👶 ${esc(e.l || e.g)}` : e.k === "page" ? `📖 ${esc(e.l || e.g)} (${dur(Math.max(1, Math.round((e.d || 0) / 60)))})` : `${esc(TYPN[e.ty] || "")}${e.n ? " : " + e.n : ""}${e.l ? " · " + esc(e.l) : ""}`;
    return `<label class="jline ${e.off ? "off" : ""}"><input type="checkbox" data-act="joff" data-id="${esc(e.id)}" ${e.off ? "" : "checked"}><span>${hm(tsMin(e.t))} · ${lab}${e.inf ? ` <span class="small">(retrouvé)</span>` : ""}</span>${e.man ? `<button class="link" data-act="jdel" data-id="${esc(e.man)}">Supprimer</button>` : ""}</label>`; }).join("");
}
const sharedDay = (app, k) => { const a = SHARED()[app]; const v = a && a.parJour && a.parJour[k]; return v ? (typeof v === "object" ? v : { bonnes: +v, total: +v }) : { bonnes: 0, total: 0 }; };

// ======================== Événements fixes ========================
function fixedOf(k) {
  const L = [];
  D.cours.filter(c => c.d === k).forEach((c, i) => L.push({ id: `c|${k}|${i}`, k, s: c.s, e: c.e, kind: "cours", t: "Cours", emo: "🏫", train: true }));
  ST.extra.filter(x => x.d === k).forEach(x => { if (x.s != null) L.push({ id: "x|" + x.id, k, s: x.s, e: x.e, kind: x.type, t: x.t, emo: x.type === "exam" ? "🎓" : "🏫", train: !!x.train }); });
  D.exams.filter(x => x.d === k).forEach(x => { const t = ST.examTime[x.id]; if (t) L.push({ id: "e|" + x.id, k, s: t.s, e: t.e, kind: "exam", t: x.t, emo: "🎓", train: t.train !== false }); });
  // Trains : 1 h avant le premier cours et 1 h après le dernier d'un même bloc (moins de 2 h d'écart = même bloc)
  const withT = L.filter(x => x.train).sort((a, b) => a.s - b.s), chains = [];
  withT.forEach(x => { const c = chains[chains.length - 1]; if (c && x.s - c.e < 120) c.e = Math.max(c.e, x.e); else chains.push({ s: x.s, e: x.e }); });
  chains.forEach((c, i) => {
    L.push({ id: `t|${k}|${i}a`, k, s: Math.max(DAY0, c.s - 60), e: c.s, kind: "train", t: "Train (aller) · QCM anat", emo: "🚆" });
    L.push({ id: `t|${k}|${i}b`, k, s: c.e, e: Math.min(1380, c.e + 60), kind: "train", t: "Train (retour) · QCM anat", emo: "🚆" });
  });
  return L;
}
const allDayOf = k => [...D.exams.filter(x => x.d === k && !ST.examTime[x.id]).map(x => ({ id: "e|" + x.id, t: x.t, emo: "🎓", kind: "exam" })),
  ...ST.extra.filter(x => x.d === k && x.s == null).map(x => ({ id: "x|" + x.id, t: x.t, emo: x.type === "exam" ? "🎓" : "🏫", kind: x.type }))];
const coursOn = k => D.cours.some(c => c.d === k) || ST.extra.some(x => x.d === k && x.type === "cours");
const examOn = k => D.exams.some(x => x.d === k) || ST.extra.some(x => x.d === k && x.type === "exam");

// ======================== Planification des révisions ========================
const INT = [1, 3, 5, 7, 14, 21, 30]; // méthode des J : écart après le 1er passage, le 2e, le 3e…
const ZONE_ORDER = SN.ortho.zones.map(z => z.id);
const OCH = [...SN.ortho.ch].sort((a, b) => ZONE_ORDER.indexOf(a.z) - ZONE_ORDER.indexOf(b.z));
const OCH_BY = Object.fromEntries(OCH.map(c => [c.id, c]));
const ZONE = Object.fromEntries(SN.ortho.zones.map(z => [z.id, z]));
const CELL_ORDER = ["otr", "neuro", "respi", "sport", "geria"];
const MSP_P = [...SN.msp.p].sort((a, b) => CELL_ORDER.indexOf(a.c) - CELL_ORDER.indexOf(b.c));
const MSP_BY = Object.fromEntries(MSP_P.map(p => [p.id, p]));
const CELL = Object.fromEntries(SN.msp.cells.map(c => [c.id, c]));
const QCH = {}; SN.ortho.ch.forEach(c => (c.q ? c.q.split(",") : []).forEach(q => { QCH[q] = c.id; })); // QCM → partie du cours
const FINAL = { cerv: OCH.filter(c => /^cerv-ch-(intro|etio|clinique|commune|trauma|imagerie)$/.test(c.id)).map(c => c.id), radc: OCH.filter(c => /^cerv-ch-(radic|hd|racines|arthrose|ttt|autres)$/.test(c.id)).map(c => c.id),
  lomb: OCH.filter(c => c.z === "lomb" && +c.id.slice(6) <= 14).map(c => c.id), radl: OCH.filter(c => c.z === "lomb" && +c.id.slice(6) >= 15).map(c => c.id) }; // cours final Desmet → parties
const MSP_FIN = ST.set.mspFin, ANAT_FIN = ST.set.anatFin, FEB1 = addD(ANAT_FIN, 5), GOAL2 = D.fin, FIN2 = addD(D.fin, -5);
const OTR_DAYS = String(ST.set.otrDays || "").split(",").filter(Boolean); // journées complètes OTR 4e année
const WEEKS = [["respi", ST.set.respiWeek, "🫁", "Respi"], ["neuro", ST.set.neuroWeek, "🧠", "Neuro"]].filter(w => w[1]).map(([c, a, ico, nom]) => ({ c, a, b: addD(a, 6), ico, nom }));
const weekOf = k => WEEKS.find(w => k >= w.a && k <= w.b);
const dFr = k => { const d = pd(k); return `${d.getDate() === 1 ? "1er" : d.getDate()} ${MOIS[d.getMonth()]}`; };
const ORTHO_REV_FIN = addD(EXAM_ORTHO, -1); // les rappels ortho doivent être finis la veille de l'examen
const orthoActive = k => k <= EXAM_ORTHO || ST.set.orthoApres;

const adj = (k, w) => { if (HOLI.includes(k)) w *= 0.5; if (coursOn(k)) w *= 0.75; if (ST.light[k]) w *= 0.35; return w; };
function wMain(k) { // poids d'une journée pour la MSP (hors semaines respi / neuro) : peu avant l'examen d'ortho
  if (k === EXAM_ORTHO || OTR_DAYS.includes(k) || weekOf(k) || examOn(k)) return 0;
  return adj(k, (k === D.debut ? 0.6 : 1) * (k < EXAM_ORTHO ? 0.35 : 1.4));
}
function wWeek(k) { return examOn(k) ? 0 : adj(k, 1); } // semaines respi / neuro
function wAnat(k) { // anat : priorité avec l'OTR jusqu'au 4 janvier
  if (k === EXAM_ORTHO || OTR_DAYS.includes(k) || examOn(k)) return 0;
  return adj(k, (k === D.debut ? 0.6 : 1) * (weekOf(k) ? 0.6 : 1));
}
function wOrtho(k) { let w = k === D.debut ? 0.4 : 1; if (HOLI.includes(k)) w *= 0.6; if (coursOn(k)) w *= 0.8; if (ST.light[k]) w *= 0.4; return w; }

const oD = id => JN().od[id] || [];
const jStage = id => oD(id).length;
// Méthode des J adaptative : si le temps manque pour atteindre le nombre minimal de passages avant la date limite, les écarts se resserrent.
function nextDue(L, minPass, lim) { if (!L || !L.length) return null; const n = L.length, last = L[n - 1]; let gap = INT[Math.min(n - 1, INT.length - 1)];
  if (n < minPass) gap = Math.min(gap, Math.max(1, Math.floor(diffD(last, lim) / (minPass - n)))); return { n, due: addD(last, gap), gap }; }
function jNext(id) { const L = oD(id); return L.length < 4 && TODAY() <= ORTHO_REV_FIN ? nextDue(L, 4, ORTHO_REV_FIN) : nextDue(L, +ST.set.orthoMin || 5, FIN2); } // OTR : 1er passage + 3 rappels avant l'examen, puis au moins 5 passages au total avant le 30 juin
const mJ = id => JN().md[id] || [];
function mspIsDone(p, ms) { if (mJ(p.id).length) return true; const s = ms.by[p.id]; return p.n > 0 && s && s.ok >= 0.9 * p.n; }
function mspVol(p, ms) { const s = ms.by[p.id] || { ok: 0 }; return Math.max(0, p.n - s.ok) + 15; }

function computePlan() {
  const T = TODAY(), plan = {}, ms = mspStats(), an = anatStats();
  const get = k => plan[k] || (plan[k] = { oNew: [], msp: [], anat: 0, anat2: 0 });
  // --- Ortho : nouveaux cours (1er passage) répartis jusqu'à la date limite
  if (orthoActive(T)) {
    const doneToday = OCH.filter(c => oD(c.id)[0] === T).map(c => c.id);
    const pool = OCH.filter(c => !jStage(c.id)).map(c => c.id);
    let fin = ST.set.orthoFin; if (fin < T) fin = T;
    if (fin > addD(EXAM_ORTHO, -5)) fin = addD(EXAM_ORTHO, -5) < T ? T : addD(EXAM_ORTHO, -5); // tout vu au moins une fois 5 jours avant l'examen
    get(T).oNew.push(...doneToday);
    let first = true;
    for (let k = T; k <= fin && pool.length; k = addD(k, 1)) {
      const sumW = days(k, fin).reduce((s, j) => s + wOrtho(j), 0), base = pool.length + (first ? doneToday.length : 0);
      let q = Math.ceil(base * wOrtho(k) / sumW - 1e-9); if (first) q -= doneToday.length;
      get(k).oNew.push(...pool.splice(0, Math.max(0, q))); first = false;
    }
    if (pool.length) get(T).oNew.push(...pool);
  }
  // --- MSP : chaque fiche vue une fois d'ici le 1er février (sans méthode des J). Les fiches de respi et de neuro vont dans
  //     leur semaine de janvier ; les autres sont réparties selon leur volume de QCM restants. Ce qui n'est pas fait est re-réparti.
  {
    MSP_P.forEach(p => { if (!mJ(p.id).length && mspIsDone(p, ms)) { ST.mspJ[p.id] = [addD(T, -1)]; saveK(KEY, ST); JC = null; } }); // fiche réussie à 90 % dans l'appli = vue
    const vol = id => mspVol(MSP_BY[id], ms);
    const doneToday = MSP_P.filter(p => mJ(p.id)[0] === T).map(p => p.id);
    const pool = MSP_P.filter(p => !mspIsDone(p, ms)).map(p => p.id);
    get(T).msp.push(...doneToday);
    const spread = (ids, a, b, wf, first) => { // répartit les fiches ids sur les jours a → b selon le poids wf
      const L = days(a < T ? T : a, b < T ? T : b).filter(k => wf(k) > 0); if (!L.length) return ids;
      const fv = first ? first.reduce((x, id) => x + vol(id), 0) : 0;
      L.forEach((k, i) => { const sumW = L.slice(i).reduce((x, j) => x + wf(j), 0), tot = ids.reduce((x, id) => x + vol(id), 0) + (k === T ? fv : 0);
        const target = tot * wf(k) / sumW - (k === T ? fv : 0), last = i === L.length - 1; let acc = 0;
        while (ids.length && (last || (acc === 0 ? target > vol(ids[0]) * 0.5 : acc + vol(ids[0]) * 0.5 <= target))) { acc += vol(ids[0]); get(k).msp.push(ids.shift()); } });
      return ids; };
    let rest = [];
    WEEKS.forEach(w => { const ids = pool.filter(id => MSP_BY[id].c === w.c); if (w.b >= T) rest.push(...spread(ids, w.a, w.b, wWeek, doneToday.filter(id => MSP_BY[id].c === w.c))); else rest.push(...ids); });
    rest.push(...pool.filter(id => !WEEKS.some(w => w.c === MSP_BY[id].c)));
    rest = MSP_P.filter(p => rest.includes(p.id)).map(p => p.id); // ordre : OTR, neuro, respi, sport, gériatrie
    const left = spread(rest, T, MSP_FIN < T ? T : MSP_FIN, wMain, doneToday.filter(id => !WEEKS.some(w => w.c === MSP_BY[id].c && T >= w.a && T <= w.b)));
    if (left.length) get(T).msp.push(...left);
  }
  // --- MSP 2e tour (après le 1er février) : chaque fiche revue une 2e fois avant la fin, réparti régulièrement
  {
    const st = T > MSP_FIN ? T : addD(MSP_FIN, 1), fin = T > FIN2 ? T : FIN2, ids = MSP_P.filter(p => mJ(p.id).length < 2).map(p => p.id);
    const doneT = MSP_P.filter(p => mJ(p.id).length >= 2 && mJ(p.id)[mJ(p.id).length - 1] === T).map(p => p.id); if (T > MSP_FIN) get(T).m2 = doneT.slice();
    const L = days(st, fin).filter(k => wAnat(k) > 0);
    L.forEach((k, i) => { const sumW = L.slice(i).reduce((x, j) => x + wAnat(j), 0), n = i === L.length - 1 ? ids.length : Math.round(ids.length * wAnat(k) / sumW); (get(k).m2 ||= []).push(...ids.splice(0, n)); });
  }
  // --- Anat : nombre de QCM par jour
  {
    let rest = an.rest + an.todayOk; const fin = T > ANAT_FIN ? T : ANAT_FIN;
    for (let k = T; k <= fin && rest > 0; k = addD(k, 1)) {
      const sumW = days(k, fin).reduce((s, j) => s + wAnat(j), 0) || 1; const n = Math.ceil(rest * wAnat(k) / sumW);
      get(k).anat = n; rest -= n;
    }
  }
  // --- Anat 2e tour : chaque QCM réussi une 2e fois (après le 1er février) avant le 15 mai
  {
    const st = T > FEB1 ? T : addD(FEB1, 1), fin = T > FIN2 ? T : FIN2;
    let rest = T > FEB1 ? an.rest2 + an.todayOk : an.total;
    for (let k = st; k <= fin && rest > 0; k = addD(k, 1)) {
      const sumW = days(k, fin).reduce((s, j) => s + wAnat(j), 0) || 1; const n = Math.ceil(rest * wAnat(k) / sumW);
      get(k).anat = n; get(k).anat2 = 1; rest -= n;
    }
  }
  return { T, plan, ms, an };
}
const P = () => PLAN || (PLAN = computePlan());

// Tâches de révision d'une journée
function tasksOf(k) {
  const { T, plan, ms, an } = P(), p = plan[k] || { oNew: [], msp: [], anat: 0, anat2: 0 }, L = [], wk = weekOf(k), otrDay = OTR_DAYS.includes(k);
  if (k < T || examOn(k)) return L; // jour d'examen : pas d'autres révisions prévues
  if (otrDay) L.push({ key: "otrday", kind: "ortho", emo: "🦴", t: `Journée complète OTR 4e année : ${k === OTR_DAYS[0] ? "Desmet (cours final, cas, questions d'examen)" : "Papalia (TM, hanche, sacro-iliaque, bilans pas à pas)"}`, min: 300 });
  const ortho = orthoActive(k);
  // Ortho nouveaux
  if (ortho && p.oNew.length) L.push({ key: "onew", kind: "ortho", emo: "🦴", t: `Ortho : ${plural(p.oNew.length, "nouveau cours", "nouveaux cours")} (1er passage)`, min: 35 * p.oNew.length, items: p.oNew });
  // Ortho rappels (méthode des J) : uniquement ceux déjà « débloqués »
  if (ortho) {
    const rev = OCH.filter(c => { const c2 = oD(c.id), n = jNext(c.id); if (!n) return false;
      if (k === T) return n.due <= T || (c2.length >= 2 && c2[c2.length - 1] === T); return n.due === k; }).map(c => c.id);
    if (rev.length) L.push({ key: "orev", kind: "rev", emo: "🔁", t: `Ortho : ${plural(rev.length, "rappel")} (méthode des J)`, min: 12 * rev.length, items: rev });
    if (otrDay || k === addD(EXAM_ORTHO, -1)) L.push({ key: "oblanc", kind: "ortho", emo: "📝", t: "Ortho : examen blanc (40 QCM) + questions d'examen", min: 75 });
    else if (k < EXAM_ORTHO) L.push({ key: "oko", kind: "ortho", emo: "🦴", t: "Ortho : QCM « Révision du jour » (tes erreurs d'abord)", min: 15 });
  }
  // MSP
  if (p.msp.length) { const min = p.msp.reduce((s, id) => s + Math.round(mspVol(MSP_BY[id], ms) * 0.55), 0); L.push({ key: "msp", kind: "msp", emo: "🩺", t: `MSP : ${plural(p.msp.length, "fiche")}`, min: Math.max(20, min), items: p.msp }); }
  if (p.m2 && p.m2.length) L.push({ key: "mrev", kind: "mrev", emo: "🔁", t: `MSP 2e tour : ${plural(p.m2.length, "fiche")}`, min: 12 * p.m2.length, items: p.m2 });
  if (wk) { L.push({ key: "wk1", kind: "msp", emo: wk.ico, t: `Semaine ${wk.nom} : théorie (cours, tout connaître)`, min: 90 }); L.push({ key: "wk2", kind: "msp", emo: wk.ico, t: `Semaine ${wk.nom} : cas cliniques (pratique)`, min: 60 }); }
  if (k > FIN2) L.push({ key: "mspblanc", kind: "msp", emo: "📝", t: "MSP : examen blanc + QCM mélangés (échecs)", min: 75 });
  else if (!otrDay && k > EXAM_ORTHO && ms.ko > 0) L.push({ key: "mspko", kind: "msp", emo: "🩺", t: "MSP : QCM mélangés, échecs", min: 15 });
  // Anat
  if (p.anat > 0) L.push({ key: "anat", kind: "anat", emo: "🧠", t: `Anat : ${p.anat} QCM${p.anat2 ? " (2e réussite)" : ""}`, min: Math.ceil(p.anat * 0.6), n: p.anat });
  if (k > ANAT_FIN && k <= FEB1 || k > FIN2) L.push({ key: "anatko", kind: "anat", emo: "🧠", t: "Anat : tour complet des échecs", min: 45 });
  return L;
}

// ======================== Mission du jour ========================
function countsOf(k) { const tasks = tasksOf(k), n = key => ((tasks.find(t => t.key === key) || {}).items || []).length;
  return { o: n("onew") + n("orev"), m: n("msp") + n("mrev"), a: (tasks.find(t => t.key === "anat") || { n: 0 }).n }; }
// QCM d'anat faits un jour donné (sans ce que tu as décoché) ; null si je ne vois rien
function anatDone(k) { const E = JN().E.filter(e => e.day === k && !e.off && (e.a === "anat" && e.k === "qcm" || e.man && e.ty === "anat")); return E.length ? E.reduce((s, e) => s + (e.n || 0), 0) : P().an.live ? 0 : null; }
const kidsDone = k => JN().E.filter(e => e.day === k && !e.off && (e.a === "patho" && e.k === "rev" || e.man && e.ty === "enfants")).reduce((s, e) => s + (e.man ? (+e.n || 1) : 1), 0);
function missionNow() { // la mission est fixée à la 1re ouverture du jour ; ce qui n'est pas fait est réparti sur les jours suivants
  const T = TODAY(), an = P().an; let M = ST.mission[T];
  if (!M) M = ST.mission[T] = countsOf(T);
  M.do = OCH.filter(c => oD(c.id).includes(T)).length; M.dm = MSP_P.filter(p => mJ(p.id).includes(T)).length; M.da = anatDone(T); M.dk = kidsDone(T);
  saveK(KEY, ST); return M;
}
function missionCard(k) {
  const T = TODAY(), isT = k === T, M = isT ? missionNow() : countsOf(k);
  const line = (lab, n, d) => `<div class="task"><div><b>${lab} : ${n}</b>${isT ? `<div class="small">${d == null ? "Fait : je ne vois pas ton appli d'anat (pas sur le même site)" : `Fait : ${d}${d > n ? ` · <b>+${d - n} en plus 🎉</b>` : d >= n ? " · ✔ mission remplie" : ` · reste ${n - d} (sinon réparti sur les jours suivants)`}`}</div>${d != null && n ? bar(Math.min(d, n), 0, n) : ""}` : ""}</div></div>`;
  let h = `<section class="card"><h3>🎯 Mission ${isT ? "du jour" : "prévue"}</h3>${line("🦴 Parties d'OTR (nouvelles + rappels)", M.o, M.do)}${line("🩺 Fiches MSP", M.m, M.dm)}${line("🧠 Questions d'anatomie", M.a, M.da)}${isT && M.dk ? `<p class="small">👶 ${plural(M.dk, "enfant revu", "enfants revus")} aujourd'hui dans l'appli Pathologies.</p>` : ""}
    <p class="small">Tout se coche tout seul d'après ce que tu fais dans tes applis (tu peux décocher dans « ✅ Ce que tu as fait »). Si tu en fais moins, le reste est réparti sur les jours suivants pour tenir les dates : OTR vu + revu 3 fois avant le 4 janvier puis chaque partie ${ST.set.orthoMin || 5} fois avant le ${dFr(D.fin)}, anat tout réussi au ${dFr(ANAT_FIN)} puis une 2e fois avant le ${dFr(FIN2)}, MSP tout vu une fois au ${dFr(addD(MSP_FIN, 1))}. Si tu en fais plus, les jours suivants s'allègent.</p>`;
  const hist = Object.keys(ST.mission).filter(d => d < T).sort().slice(-7).reverse();
  if (isT && hist.length) { const f = (d, n) => d == null ? `?/${n}` : `${d}/${n}${d > n ? ` (+${d - n})` : ""}`;
    h += `<details><summary class="small">📒 Les jours précédents</summary>${hist.map(d => { const x = ST.mission[d]; return `<div class="jrow"><span>${dShort(d)}</span><span class="small">ortho ${f(x.do || 0, x.o)} · MSP ${f(x.dm || 0, x.m)} · anat ${f(x.da, x.a)}</span></div>`; }).join("")}</details>`; }
  return h + `</section>`;
}

// ======================== Repas ========================
const REC = Object.fromEntries(D.recettes.map(r => [r.id, r]));
function mealOf(k, m) { const o = ST.meals[k + "|" + m]; if (o && REC[o]) return REC[o]; const rot = m === "matin" ? D.rotMatin : D.rotSoir; return REC[rot[diffD(D.debut, k) % rot.length]]; }
const unitPrice = id => { const g = D.ing[id]; return g[4] / g[2]; };
const recPrice = r => Object.entries(r.i).reduce((s, [id, q]) => s + q * unitPrice(id), 0);
const eur = v => v.toFixed(2).replace(".", ",") + " €";
const weekStart = k => addD(k, -((dow(k) + 1) % 7)); // semaines du samedi au vendredi (courses le samedi)
function weeks() { const L = []; for (let k = weekStart(D.debut); k <= D.fin; k = addD(k, 7)) L.push(k); return L; }
function shopping(ws) {
  // simulation des restes d'une semaine à l'autre (produits qui se gardent) jusqu'à la semaine demandée
  let stock = {}, res = null;
  for (const w of weeks()) {
    if (w > ws) break;
    const need = {};
    days(w < D.debut ? D.debut : w, addD(w, 6) > D.fin ? D.fin : addD(w, 6)).forEach(k => ["matin", "soir"].forEach(m => { const r = mealOf(k, m); for (const [id, q] of Object.entries(r.i)) need[id] = (need[id] || 0) + q; }));
    const buy = {}, ns = {};
    for (const id in need) { const g = D.ing[id], have = stock[id] || 0, miss = need[id] - have; const packs = miss > 1e-9 ? Math.ceil(miss / g[2] - 1e-9) : 0; buy[id] = { packs, need: need[id], have }; const left = have + packs * g[2] - need[id]; if (g[5] && left > 1e-9) ns[id] = left; }
    for (const id in stock) if (!need[id] && D.ing[id][5]) ns[id] = stock[id];
    stock = ns; if (w === ws) res = buy;
  }
  return res || {};
}

// ======================== Sport ========================
function sportOf(k) {
  if (k < D.debut || k > D.fin) return null;
  const typ = d => D.rotSport[dow(d)];
  if (examOn(k)) return null;
  return typ(k) || null;
}
function sportPhase(k) {
  if (k <= "2026-12-13") return { nom: "Prise en main", txt: "Fais 1 série de moins que prévu et garde 3 répétitions en réserve : on apprend le geste et on trouve ses charges.", moins: 1 };
  if (k >= addD(EXAM_ORTHO, -7) && k <= EXAM_ORTHO) return { nom: "Semaine allégée (examen d'ortho)", txt: "1 série de moins par exercice, charges habituelles : on garde le rythme sans se fatiguer avant l'examen.", moins: 1 };
  return { nom: "Progression", txt: "Garde 1 à 2 répétitions en réserve. Quand tu atteins le haut de la fourchette à toutes les séries avec une bonne technique, augmente la charge d'environ 2,5 à 5 % la séance suivante.", moins: 0 };
}

// ======================== Mise en page d'une journée ========================
const DAY0 = 480, DAY1 = 1380; // 8h - 23h
const KINDS = {
  cours: { c: "#4f6bed", l: "Cours" }, train: { c: "#7c8798", l: "Train" }, exam: { c: "#e5484d", l: "Examen" },
  ortho: { c: "#e8930c", l: "Ortho" }, rev: { c: "#d9480f", l: "Rappels J" }, msp: { c: "#0f9d8a", l: "MSP" }, mrev: { c: "#0b7285", l: "Rappels MSP" }, anat: { c: "#7c4ddb", l: "Anat" },
  repas: { c: "#5f9e1f", l: "Repas" }, sport: { c: "#d6336c", l: "Sport" }, pause: { c: "#9a9a9a", l: "Pause" }, user: { c: "#3b82f6", l: "Perso" }, fait: { c: "#2f9e44", l: "✅ Fait" }
};
const STUDY_WIN = [[510, 750], [810, 1170], [1215, 1350]];
function place(len, pref, occ, wins, gap = 0) {
  const free = t => occ.every(o => t + len + gap <= o.s || t >= o.e + gap);
  const inWin = t => wins.some(([a, b]) => t >= a && t + len <= b);
  const cands = []; for (let t = pref; t <= DAY1 - len; t += 5) cands.push(t); for (let t = DAY0; t < pref; t += 5) cands.push(t);
  return cands.find(t => inWin(t) && free(t)) ?? null;
}
function layout(k) {
  const T = TODAY(), ev = [], occ = [];
  fixedOf(k).forEach(f => { ev.push({ ...f, mov: false }); occ.push(f); });
  if (k <= realToday()) doneBlocks(k).forEach(b => { ev.push(b); if (!b.off) occ.push(b); }); // ce que tu as fait (lu dans tes applis)
  Object.values(ST.blocks).filter(b => b.d === k).forEach(b => { const e = { id: "u|" + b.id, k, s: b.s, e: b.e, kind: "user", t: b.t, emo: b.emo || "", color: b.color, note: b.note, mov: true, uid: b.id }; ev.push(e); occ.push(e); });
  // plages automatiques déplacées ici depuis un autre jour
  Object.entries(ST.moved).forEach(([fid, mv]) => { if (mv.d === k && !fid.startsWith(k + "|") && mv.snap && !ST.hidden[fid]) { const e = { ...mv.snap, id: fid, k, s: mv.s, e: Math.min(DAY1, mv.s + mv.len), mov: true }; ev.push(e); occ.push(e); } });
  const auto = (id, kind, t, emo, len, pref, wins, extra = {}) => {
    const fid = k + "|" + id, mv = ST.moved[fid]; if (ST.hidden[fid]) return null;
    if (mv && mv.d && mv.d !== k) return null;
    if (mv && mv.len) len = mv.len;
    let s = mv ? mv.s : place(len, pref, occ, wins, extra.gap || 0);
    if (s == null && extra.short) { len = extra.short; s = place(len, pref, occ, wins, 0); }
    if (s == null) return { unplaced: true, len, t };
    const e = { id: fid, k, s, e: Math.min(DAY1, s + len), kind, t, emo, mov: true, auto: id, ...extra }; ev.push(e); occ.push(e); return e;
  };
  const unplaced = [];
  const bf = mealOf(k, "matin"), din = mealOf(k, "soir");
  auto("bf", "repas", "Petit-déjeuner", "🍳", 30, 480, [[480, 630]], { meal: "matin" });
  auto("din", "repas", "Dîner", "🍲", 45, 1170, [[1080, 1320]], { meal: "soir" });
  const sp = sportOf(k);
  if (sp) auto("sport", "sport", `Salle : ${D.seances[sp].nom.replace(/^Séance /, "séance ")}`, "🏋️", 75, 1050, [[480, 1290]], { sp });
  auto("lunch", "pause", "Déjeuner", "🥪", 45, 750, [[690, 870]], { short: 30 });
  // révisions
  const tasks = tasksOf(k);
  let wins = STUDY_WIN, minPref = 0;
  if (k === realToday()) { const d = new Date(), now = Math.ceil((d.getHours() * 60 + d.getMinutes()) / 15) * 15; minPref = now; wins = STUDY_WIN.map(([a, b]) => [Math.max(a, now), b]).filter(([a, b]) => b - a >= 15); }
  let trainMin = fixedOf(k).filter(f => f.kind === "train").reduce((s, f) => s + f.e - f.s, 0);
  tasks.forEach(tk => {
    let m = tk.min;
    if (tk.key === "anat" && trainMin > 0) { const inT = Math.min(m, Math.round(trainMin * 0.8)); m -= inT; tk.inTrain = inT; }
    if (tk.items && tk.items.length) { // un créneau par cours d'ortho ou par fiche MSP
      const per = Math.max(10, Math.round(m / tk.items.length / 5) * 5), ms = P().ms;
      tk.items.forEach(id => { const isM = tk.key === "msp" || tk.key === "mrev", nm = isM ? MSP_BY[id].t : OCH_BY[id].t;
        if (k === TODAY() && (tk.key === "onew" ? oD(id)[0] === k : tk.key === "orev" ? oD(id).slice(-1)[0] === k : tk.key === "msp" ? mJ(id)[0] === k || mspIsDone(MSP_BY[id], ms) && mJ(id).includes(k) : mJ(id).slice(-1)[0] === k)) return; // déjà fait aujourd'hui : plus de créneau
        const len = tk.key === "msp" ? Math.max(15, Math.round(mspVol(MSP_BY[id], ms) * 0.55 / 5) * 5) : per;
        const lab = { onew: "Ortho", orev: "Rappel ortho", msp: "MSP", mrev: "Rappel MSP" }[tk.key] || "";
        const r = auto(`rev-${tk.key}-${id}`, tk.kind, `${lab} : ${nm}`, tk.emo, len, Math.max(minPref, 510), wins, { task: tk.key, item: id, gap: 5 });
        if (r && r.unplaced) unplaced.push(r); });
      return;
    }
    const parts = Math.ceil(m / 90);
    for (let i = 0; i < parts; i++) {
      const len = Math.max(15, Math.round(m / parts / 5) * 5);
      const r = auto(`rev-${tk.key}-${i}`, tk.kind, tk.t + (parts > 1 ? ` (${i + 1}/${parts})` : ""), tk.emo, len, Math.max(minPref, tk.kind === "anat" ? 840 : 510), wins, { task: tk.key, gap: 10 });
      if (r && r.unplaced) unplaced.push(r);
    }
  });
  if (trainMin) { const a = tasks.find(t => t.key === "anat"); ev.filter(e => e.kind === "train").forEach(e => { e.note = a && a.inTrain ? `📱 Dans le train : fais environ ${Math.round(a.inTrain / 0.6 / (ev.filter(x => x.kind === "train").length))} QCM d'anat (commence par tes échecs).` : "📱 Dans le train : fais des QCM d'anat (tes échecs d'abord)."; }); }
  return { ev: ev.sort((a, b) => a.s - b.s || a.e - b.e), unplaced, tasks, allDay: allDayOf(k), past: k < T };
}
function lanes(ev) {
  const res = []; let cluster = [], end = -1;
  const flush = () => { const cols = []; cluster.forEach(e => { let i = cols.findIndex(c => c <= e.s); if (i < 0) { i = cols.length; cols.push(0); } cols[i] = e.e; e.lane = i; }); cluster.forEach(e => { e.lanes = cols.length; }); res.push(...cluster); cluster = []; };
  ev.forEach(e => { if (e.s >= end && cluster.length) flush(); cluster.push(e); end = Math.max(end, e.e); }); if (cluster.length) flush();
  return res;
}

// ======================== Interface ========================
let TAB = (location.hash.slice(2) || "planning").split("/")[0];
let VIEW = { k: TODAY(), mode: innerWidth >= 900 ? 7 : innerWidth >= 600 ? 3 : 1 };
let RK = TODAY(); // jour affiché dans « Révisions »
let MW = weekStart(TODAY()); // semaine affichée dans « Repas »
let EVMAP = {};
const HPX = 52;
const app = $("#app");

function render() {
  PLAN = null; JC = null;
  document.querySelectorAll(".bottom-nav a").forEach(a => a.classList.toggle("on", a.dataset.n === TAB));
  const fn = { planning: vPlanning, revisions: vRevisions, repas: vRepas, sport: vSport, cours: vCours }[TAB] || vPlanning;
  app.innerHTML = fn();
  if (TAB === "planning") { const g = $(".grid-scroll"); if (g && !render.scrolled) { const now = new Date(); g.scrollTop = Math.max(0, ((now.getHours() * 60 + now.getMinutes() - DAY0) / 60 - 1.5) * HPX); render.scrolled = true; } }
}

// ---------- Planning ----------
function startOfView() { return VIEW.k; }
function vPlanning() {
  const n = VIEW.mode, a = startOfView(), L = days(a, addD(a, n - 1)), T = TODAY(); EVMAP = {};
  const toExam = diffD(T, EXAM_ORTHO), toEnd = diffD(T, D.fin);
  const title = n === 1 ? dLong(L[0]) : `${dShort(L[0])} → ${dShort(L[L.length - 1])} ${MOIS[pd(L[L.length - 1]).getMonth()]}`;
  const lays = L.map(k => (k < D.debut || k > D.fin) ? null : layout(k));
  const hasAll = lays.some(l => l && l.allDay.length);
  const nowMin = (() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); })();
  return `<section class="count">${toExam >= 0 ? `<span>🎓 Exam d'ortho : <b>${toExam === 0 ? "aujourd'hui" : "J-" + toExam}</b></span>` : ""}${T <= FEB1 ? `<span>🧠🩺 Anat + MSP ${dFr(FEB1)} : <b>J-${diffD(T, FEB1)}</b></span>` : ""}<span>📅 ${dFr(D.fin)} : <b>J-${toEnd}</b></span>${(M => `<span>🎯 Mission du jour : <b>${M.o} ortho · ${M.m} MSP · ${M.a} anat</b></span>`)(missionNow())}</section>
  <div class="cal-head">
    <button class="ico" data-act="nav" data-d="-1" aria-label="Précédent">‹</button>
    <b class="cal-title">${esc(title)}</b>
    <button class="ico" data-act="nav" data-d="1" aria-label="Suivant">›</button>
    <button class="sm" data-act="today">Aujourd'hui</button>
    <span class="seg">${[[1, "Jour"], [3, "3 j"], [7, "Semaine"]].map(([v, l]) => `<button class="${n === v ? "on" : ""}" data-act="mode" data-v="${v}">${l}</button>`).join("")}</span>
    <button class="sm" data-act="jadd" data-k="${L.includes(realToday()) ? realToday() : L[0]}">✅ J'ai fait…</button><button class="primary sm" data-act="add" data-k="${L[0] < T && L.includes(T) ? T : L[0]}">＋ Perso</button>
  </div>
  <div class="cal" style="--cols:${n}">
    <div class="heads"><div></div>${L.map((k, i) => `<div class="dhead ${k === realToday() ? "now" : ""}" data-act="day" data-k="${k}"><b>${dShort(k)}</b>${lays[i] && ST.light[k] ? " 🌙" : ""}</div>`).join("")}</div>
    ${hasAll ? `<div class="heads allday"><div></div>${lays.map(l => `<div>${l ? l.allDay.map(x => { EVMAP[x.id] = { ...x, s: null }; return `<button class="ad ${x.kind}" data-act="ev" data-id="${esc(x.id)}">${x.emo} ${esc(x.t)}</button>`; }).join("") : ""}</div>`).join("")}</div>` : ""}
    <div class="grid-scroll"><div class="grid" style="height:${(DAY1 - DAY0) / 60 * HPX}px">
      <div class="hours">${Array.from({ length: (DAY1 - DAY0) / 60 }, (_, i) => `<span style="top:${i * HPX}px">${DAY0 / 60 + i}h</span>`).join("")}</div>
      ${L.map((k, i) => { const l = lays[i]; if (!l) return `<div class="col off"></div>`;
        return `<div class="col ${l.past ? "past" : ""}" data-k="${k}">${Array.from({ length: (DAY1 - DAY0) / 60 }, (_, h) => `<i class="hl" style="top:${h * HPX}px"></i>`).join("")}
        ${k === realToday() && nowMin >= DAY0 && nowMin <= DAY1 ? `<i class="nowline" style="top:${(nowMin - DAY0) / 60 * HPX}px"></i>` : ""}
        ${lanes(l.ev).map(e => { EVMAP[e.id] = e; const c = e.color || KINDS[e.kind].c, top = (e.s - DAY0) / 60 * HPX, h = Math.max(16, (e.e - e.s) / 60 * HPX - 2);
          return `<div class="ev ${e.kind} ${e.mov ? "mov" : "fix"} ${e.off ? "off" : ""} ${h < 30 ? "tiny" : ""}" data-id="${esc(e.id)}" data-mov="${e.mov ? 1 : 0}" style="top:${top}px;height:${h}px;left:calc(${e.lane / e.lanes * 100}% + 1px);width:calc(${100 / e.lanes}% - 3px);--c:${c}">
            ${e.mov ? `<i class="rz top" data-rz="top"></i>` : ""}<b>${e.emo ? e.emo + " " : ""}${esc(e.t)}</b><span>${hm(e.s)}–${hm(e.e)}${e.mov || e.kind === "fait" ? "" : " 🔒"}${e.off ? " · pas compté" : ""}</span>${e.mov ? `<i class="rz bot" data-rz="bot"></i>` : ""}</div>`; }).join("")}
        ${l.unplaced.length ? `<div class="unpl" title="Pas assez de place">⚠ ${dur(l.unplaced.reduce((s, u) => s + u.len, 0))} sans place</div>` : ""}</div>`; }).join("")}
    </div></div>
  </div>
  <p class="small hint">Glisse une plage pour la déplacer, même vers un autre jour (sur téléphone : appui long puis glisse). Tire la petite barre du haut ou du bas pour changer l'heure de début ou de fin. Pour l'envoyer une autre semaine : touche-la et change le jour. 🔒 Cours, examens et trains ne bougent pas. ✅ = ce que tu as fait, noté tout seul d'après tes applis : touche-le pour décocher ce que tu n'as pas vraiment révisé. « ✅ J'ai fait… » : ajoute toi-même ce que tu as fait hors des applis. « ＋ Perso » : tes rendez-vous et activités perso.</p>
  <div class="legend">${Object.entries(KINDS).filter(([k]) => k !== "user").map(([k, v]) => `<span style="--c:${v.c}"><i></i>${v.l}</span>`).join("")}</div>`;
}

// ---------- Révisions ----------
const OURL = id => `${ST.set.orthoUrl}#/ortho/ch/${id}`;
const MURL = (id, s = "") => `${ST.set.mspUrl}#/msp/p/${id}${s}`;
function bar(ok, ko, n) { n = Math.max(1, n); return `<div class="bar"><i class="ok" style="width:${ok / n * 100}%"></i><i class="ko" style="width:${ko / n * 100}%"></i></div>`; }
function vRevisions() {
  const T = TODAY(), k = RK < T ? T : RK, { ms, an } = P(), tasks = tasksOf(k), isT = k === T, OP = ORTP();
  const tk = key => tasks.find(t => t.key === key);
  const onew = tk("onew"), orev = tk("orev"), msp = tk("msp"), anat = tk("anat");
  const oa = orthoAll(), oJ0 = OCH.filter(c => jStage(c.id)).length;
  const total = tasks.reduce((s, t) => s + t.min, 0);
  let h = `<section class="card"><div class="rnav"><button class="ico" data-act="rk" data-d="-1">‹</button><h2>${isT ? "Aujourd'hui, " : ""}${dLong(k)}</h2><button class="ico" data-act="rk" data-d="1">›</button></div>
    <p class="small">Environ <b>${dur(total)}</b> de révisions prévues. ${ST.light[k] ? "🌙 Journée allégée." : ""} <button class="link" data-act="light" data-k="${k}">${ST.light[k] ? "Revenir à une journée normale" : "🌙 Alléger cette journée"}</button></p>
    ${!isT ? `<p class="small">📅 Aperçu : la liste réelle se fera ce jour-là, selon ce que tu auras fait d'ici là. Les rappels J n'apparaissent que quand le passage précédent est fait.</p>` : ""}</section>`;
  h += missionCard(k);
  if (isT) { const bl = doneBlocks(T); h += `<section class="card sub-fait"><h3>✅ Ce que tu as fait aujourd'hui</h3>${bl.length ? bl.map(b => `<details class="jblock"><summary><b>${hm(b.s)}–${hm(b.e)}</b> ${esc(b.t)}${b.off ? " <span class=\"small\">(pas compté)</span>" : ""}</summary>${doneHtml(b.items)}</details>`).join("") : `<p class="small">Rien pour l'instant. Tout ce que tu fais dans tes applis (QCM, cours lus, enfants revus) apparaîtra ici tout seul.</p>`}
    <p class="small">Décoche ce que tu n'estimes pas avoir vraiment révisé : ça ne comptera plus dans ton avancement ni dans ta mission.</p><div class="actions"><button data-act="jadd" data-k="${T}">✅ J'ai fait autre chose…</button></div></section>`; }
  // Ortho
  if (orthoActive(k)) {
    h += `<section class="card sub-ortho"><h3>🦴 Ortho : nouveaux cours (1er passage)</h3>`;
    if (onew) h += onew.items.map(id => { const c = OCH_BY[id], s = orthoChStat(c, OP), done = jStage(id) > 0;
      return `<div class="task ${done ? "done" : ""}"><div><b>${ZONE[c.z].ico} ${esc(c.t)}</b><div class="small">${s.n ? `QCM : ${s.ok}/${s.n} réussis${s.ko ? ` · ${s.ko} à revoir` : ""}` : "Pas de QCM"}${done ? ` · ✔ 1er passage fait${isAutoO(id, oD(id)[0]) ? " (noté tout seul)" : ""}` : ""}</div>${s.n ? bar(s.ok, s.ko, s.n) : ""}</div>
        <div class="tact"><a class="btn sm" href="${OURL(id)}">Ouvrir</a>${isT ? `<button class="sm ${done ? "" : "primary"}" data-act="j0" data-id="${id}">${done ? "Annuler" : "✔ Fait"}</button>` : ""}</div></div>`; }).join("");
    else h += `<p class="small">${oJ0 === OCH.length ? "🎉 Tous les cours ont eu leur 1er passage." : "Rien de nouveau ce jour-là."}</p>`;
    h += `</section><section class="card sub-rev"><h3>🔁 Ortho : rappels (méthode des J)</h3>`;
    if (orev) h += orev.items.map(id => { const c = OCH_BY[id], n = jNext(id), L = oD(id), doneT = L.length >= 2 && L[L.length - 1] === T && k === T, late = n && n.due < T && !doneT ? diffD(n.due, T) : 0, s = orthoChStat(c, OP);
      return `<div class="task ${doneT ? "done" : ""}"><div><b>${ZONE[c.z].ico} ${esc(c.t)}</b><div class="small">${doneT ? `✔ ${L.length}e passage fait${isAutoO(id, T) ? " (noté tout seul)" : ""}` : `${L.length + 1}e passage (J+${n.gap})`}${late ? ` · <span class="late">en retard de ${plural(late, "jour")}</span>` : ""} · QCM ${s.ok}/${s.n}</div></div>
        <div class="tact"><a class="btn sm" href="${OURL(id)}">Ouvrir</a>${isT ? `<button class="sm ${doneT ? "" : "primary"}" data-act="jrev" data-id="${id}">${doneT ? "Annuler" : "✔ Revu"}</button>` : ""}</div></div>`; }).join("");
    else h += `<p class="small">Aucun rappel ${isT ? "aujourd'hui" : "connu pour ce jour"}.</p>`;
    if (isT) { const nx = Object.keys(P().plan).filter(d => d > T).sort().flatMap(d => P().plan[d].oNew).filter(id => !jStage(id)).slice(0, 3);
      if (nx.length) h += `<details><summary class="small">➕ En faire plus (cours prévus les jours suivants)</summary>${nx.map(id => `<div class="task"><div><b>${ZONE[OCH_BY[id].z].ico} ${esc(OCH_BY[id].t)}</b></div><div class="tact"><a class="btn sm" href="${OURL(id)}">Ouvrir</a><button class="sm" data-act="j0" data-id="${id}">✔ Fait</button></div></div>`).join("")}</details>`; }
    h += `<p class="small">Méthode : 1er passage → lendemain → 3 jours après → 5 → 7 → 14 → 21 → 30. Chaque rappel apparaît seulement quand le précédent est fait, à compter du jour où tu l'as fait. Si le temps manque, les écarts se resserrent : au moins 3 rappels avant l'examen, puis chaque partie revue au moins ${ST.set.orthoMin || 5} fois avant le ${dFr(D.fin)}. Un passage se coche tout seul si tu lis la partie au moins 8 minutes dans l'appli ortho, si tu fais au moins la moitié de ses QCM dans la journée, ou si tu lis le cours final Desmet en entier. Pour revoir un cours : relis-le, puis fais ses QCM (bouton « QCM de ce chapitre » en bas du cours).</p>`;
    const ok2 = tk("oko") || tk("oblanc"); if (ok2) h += `<div class="task"><div><b>${ok2.emo} ${esc(ok2.t)}</b><div class="small">QCM ortho : ${oa.ok}/${oa.n} réussis · ${oa.ko} à revoir · aujourd'hui ${sharedDay("ortho", k).bonnes} bonnes</div></div><div class="tact"><a class="btn sm" href="${ST.set.orthoUrl}#/ortho">Ouvrir</a></div></div>`;
    h += `</section>`;
  }
  // MSP
  h += `<section class="card sub-msp"><h3>🩺 MSP : fiches du jour</h3>`;
  if (msp) h += msp.items.map(id => { const p = MSP_BY[id], s = ms.by[id] || { ok: 0, ko: 0 }, done = mspIsDone(p, ms);
    return `<div class="task ${done ? "done" : ""}"><div><b>${CELL[p.c] ? CELL[p.c].ico || "" : ""} ${esc(p.t)}</b><div class="small">${p.n ? `QCM : ${s.ok}/${p.n} réussis${s.ko ? ` · ${s.ko} à revoir` : ""}` : "Lecture"}${p.k ? ` · ${p.k} cas` : ""}${done ? " · ✔ maîtrisée" : ""}</div>${p.n ? bar(s.ok, s.ko, p.n) : ""}</div>
      <div class="tact"><a class="btn sm" href="${MURL(id)}">Fiche</a>${p.n ? `<a class="btn sm" href="${MURL(id, "/qcm")}">QCM</a>` : ""}${isT ? `<button class="sm ${mJ(id)[0] === T ? "" : "primary"}" data-act="mspdone" data-id="${id}">${mJ(id)[0] === T && mJ(id).length === 1 ? "Annuler" : done ? "✔ Vue" : "✔ Fait"}</button>` : ""}</div></div>`; }).join("");
  else h += `<p class="small">Pas de nouvelle fiche ce jour-là.</p>`;
  const mrv = tk("mrev");
  if (mrv) h += `<h4>🔁 MSP 2e tour (après le ${dFr(MSP_FIN)})</h4>` + mrv.items.map(id => { const p = MSP_BY[id], L = mJ(id), doneT = L.length >= 2 && L[L.length - 1] === T && isT;
    return `<div class="task ${doneT ? "done" : ""}"><div><b>${CELL[p.c] ? CELL[p.c].ico || "" : ""} ${esc(p.t)}</b><div class="small">${doneT ? "✔ revue" : "2e passage"}</div></div>
      <div class="tact"><a class="btn sm" href="${MURL(id)}">Fiche</a>${p.n ? `<a class="btn sm" href="${MURL(id, "/qcm")}">QCM</a>` : ""}${isT ? `<button class="sm ${doneT ? "" : "primary"}" data-act="mrev" data-id="${id}">${doneT ? "Annuler" : "✔ Revue"}</button>` : ""}</div></div>`; }).join("");
  { const wk = weekOf(k); if (wk) h += `<div class="task"><div><b>${wk.ico} Semaine ${esc(wk.nom)} (${dFr(wk.a)} → ${dFr(wk.b)})</b><div class="small">Théorie : tout connaître (cours, fiches ${esc(wk.nom)} de l'appli MSP). Pratique : cas cliniques chaque jour.</div></div></div>`; }
  if (isT) { const nx = Object.keys(P().plan).filter(d => d > T).sort().flatMap(d => P().plan[d].msp).filter(id => !mJ(id).length).slice(0, 3);
    if (nx.length) h += `<details><summary class="small">➕ En faire plus (fiches prévues les jours suivants)</summary>${nx.map(id => `<div class="task"><div><b>${esc(MSP_BY[id].t)}</b></div><div class="tact"><a class="btn sm" href="${MURL(id)}">Fiche</a><button class="sm" data-act="mspdone" data-id="${id}">✔ Fait</button></div></div>`).join("")}</details>`; }
  const mko = tk("mspko") || tk("mspblanc"); if (mko) h += `<div class="task"><div><b>${mko.emo} ${esc(mko.t)}</b><div class="small">${ms.ko} QCM MSP à revoir · aujourd'hui ${sharedDay("msp", k).bonnes} bonnes</div></div><div class="tact"><a class="btn sm" href="${ST.set.mspUrl}#/msp/mix">Ouvrir</a></div></div>`;
  h += `<p class="small">Une fiche est cochée toute seule quand tu la lis au moins 5 minutes, quand tu fais au moins la moitié de ses QCM dans la journée, quand tu revois son enfant dans l'appli Pathologies, ou quand tu as réussi 90 % de ses QCM. Objectif : toutes les fiches vues une fois au ${dFr(addD(MSP_FIN, 1))}, sans méthode des J. Les fiches respi et neuro sont dans leur semaine de janvier.</p></section>`;
  // Anat
  h += `<section class="card sub-anat"><h3>🧠 Anat</h3>`;
  if (anat) {
    const done = isT ? anatDone(T) || 0 : 0, sug = [...an.blocks].sort((a, b) => (b.ko * 3 + b.todo) - (a.ko * 3 + a.todo)), rot = diffD(D.debut, k) % 3, pick = [sug[rot % sug.length], sug[(rot + 1) % sug.length]].filter(Boolean);
    h += `<div class="task"><div><b>${anat.n} QCM ${isT ? "aujourd'hui" : "ce jour-là"}</b>${isT && (an.live || done) ? `<div class="small">Déjà répondu aujourd'hui : <b>${done}</b> / ${anat.n}</div>${bar(Math.min(done, anat.n), 0, anat.n)}` : ""}</div></div>
      ${an.ko ? `<p class="small">Commence par le paquet <b>Échecs</b> (${an.ko} QCM) dans l'onglet Général.</p>` : ""}
      <p class="small">Puis, par exemple :</p>${pick.map(b => `<div class="task"><div><b>${CAT[b.c]} · ${REG[b.r]}</b><div class="small">${an.live ? `${b.todo} jamais faits · ${b.ko} échecs · ${b.ok}/${b.n} réussis` : `${b.n} QCM`}</div></div><div class="tact"><button class="sm" data-act="anat" data-c="${b.c}" data-r="${b.r}">Ouvrir</button></div></div>`).join("")}`;
  } else h += `<p class="small">${an.rest <= 0 ? "🎉 Tout est réussi !" : "Pas de QCM prévu ce jour-là."}</p>`;
  const ako = tk("anatko"); if (ako) h += `<p><b>${esc(ako.t)}</b></p>`;
  h += `</section>`;
  // Bilan
  h += `<section class="card"><h3>📊 Où tu en es</h3>
    <p><b>OTR</b> (pour le ${dLong(EXAM_ORTHO)}) : ${oJ0}/${OCH.length} parties vues au moins une fois · QCM ${oa.ok}/${oa.n}</p>${bar(oJ0, 0, OCH.length)}
    <p><b>OTR</b> : ${OCH.filter(c => jStage(c.id) >= 4).length}/${OCH.length} parties vues + revues 3 fois (4 janvier)</p>${bar(OCH.filter(c => jStage(c.id) >= 4).length, 0, OCH.length)}
    <p><b>OTR</b> : ${OCH.filter(c => jStage(c.id) >= (ST.set.orthoMin || 5)).length}/${OCH.length} parties revues ${ST.set.orthoMin || 5} fois (${dFr(D.fin)})</p>${bar(OCH.filter(c => jStage(c.id) >= (ST.set.orthoMin || 5)).length, 0, OCH.length)}
    <p><b>MSP</b> (${dFr(addD(MSP_FIN, 1))} : tout vu une fois) : ${MSP_P.filter(p => mspIsDone(p, ms)).length}/${MSP_P.length} fiches vues · ${MSP_P.filter(p => mJ(p.id).length >= 2).length}/${MSP_P.length} revues une 2e fois · QCM ${ms.ok}/${ms.n}</p>${bar(MSP_P.filter(p => mspIsDone(p, ms)).length, 0, MSP_P.length)}
    <p><b>Anat</b> (${dFr(ANAT_FIN)} : tout réussi) : ${an.ok}/${an.total} QCM réussis · ${an.todo} jamais faits · ${an.ko} échecs</p>${bar(an.ok, an.ko, an.total)}
    <p><b>Anat</b> (${dFr(FIN2)} : 2e réussite) : ${an.ok2}/${an.total} QCM réussis depuis le ${dFr(FEB1)}</p>${bar(an.ok2, 0, an.total)}
    ${an.live ? "" : `<p class="small">⚠ Je ne vois pas encore ta progression d'anat : j'utilise tes chiffres (Cours & exams → Réglages). Une fois les applis sur le même site, elle se lit toute seule.</p>`}
    <p class="small">🎁 Les récompenses (XP, croquettes, animaux, enfants) viennent des QCM que tu fais dans les applis ortho, MSP et anat : le planning ne les compte pas une deuxième fois.</p></section>`;
  // Tableau méthode des J
  h += `<details class="card"><summary><b>📋 Tableau de la méthode des J (OTR)</b></summary>${SN.ortho.zones.map(z => `<h4>${z.ico} ${esc(z.nom)}</h4>${OCH.filter(c => c.z === z.id).map(c => { const L = oD(c.id), n = jNext(c.id);
      return `<div class="jrow"><span>${esc(c.t)}</span><span class="jdots">${L.map((d, i) => `<i title="${dLong(d)}">${i === 0 ? "J0" : "R" + i}</i>`).join("")}</span><span class="small">${n ? `prochain : ${n.due <= T ? "<b>à faire</b>" : dShort(n.due)}` : "pas commencé"}</span></div>`; }).join("")}`).join("")}</details>`;
  return h;
}

// ---------- Repas ----------
function vRepas() {
  const W = weeks(), ws = W.includes(MW) ? MW : W[0], i = W.indexOf(ws), L = days(ws < D.debut ? D.debut : ws, addD(ws, 6) > D.fin ? D.fin : addD(ws, 6));
  const buy = shopping(ws), byR = {}; let tot = 0;
  for (const id in buy) { const b = buy[id], g = D.ing[id]; if (!b.packs) continue; const p = b.packs * g[4]; tot += p; (byR[g[1]] ||= []).push({ id, b, g, p }); }
  const conso = L.reduce((s, k) => s + recPrice(mealOf(k, "matin")) + recPrice(mealOf(k, "soir")), 0);
  const opt = (m, cur) => D.recettes.filter(r => r.m === m).map(r => `<option value="${r.id}" ${r.id === cur ? "selected" : ""}>${esc(r.n)}</option>`).join("");
  return `<section class="card"><div class="rnav"><button class="ico" data-act="mw" data-d="-1" ${i ? "" : "disabled"}>‹</button><h2>Repas du ${dShort(L[0])} au ${dShort(L[L.length - 1])}</h2><button class="ico" data-act="mw" data-d="1" ${i < W.length - 1 ? "" : "disabled"}>›</button></div>
    <p class="small">Petit-déjeuner et dîner, moins de 15 min de préparation (la cuisson peut être plus longue, sans surveillance). Fruits et légumes de saison (décembre-janvier). Change un plat avec la liste déroulante : la liste de courses se met à jour.</p></section>
    ${L.map(k => `<section class="card day-meals"><h3>${dLong(k)}</h3>${["matin", "soir"].map(m => { const r = mealOf(k, m); return `<div class="meal"><div class="mtop"><span>${m === "matin" ? "🍳 Matin" : "🍲 Soir"}</span><select data-act="meal" data-k="${k}" data-m="${m}">${opt(m, r.id)}</select></div>
      <div class="small">⏱️ ${r.prep} min${r.cuis ? ` + ${r.cuis} min de cuisson` : ""} · 💪 ≈ ${r.prot} g de protéines · 💶 ≈ ${eur(recPrice(r))} <button class="link" data-act="recette" data-id="${r.id}">Voir la recette</button></div></div>`; }).join("")}</section>`).join("")}
    <section class="card"><h2>🛒 Liste de courses (samedi ${dShort(ws < D.debut ? D.debut : ws).slice(5)})</h2>
      <p class="budget ${tot > 70 ? "over" : ""}">Total estimé : <b>${eur(tot)}</b> / 70 € ${tot > 70 ? "⚠ au-dessus du budget : remplace un plat" : `· il reste ≈ ${eur(70 - tot)} pour tes midis et en-cas`}</p>
      <p class="small">Valeur réellement mangée cette semaine ≈ ${eur(conso)} (le reste des paquets sert la semaine suivante quand ça se garde : je le déduis automatiquement). Prix = estimations en supermarché (marques distributeur), ils varient selon le magasin.</p>
      ${Object.keys(D.rayons).filter(r => byR[r]).map(r => `<h4>${D.rayons[r]}</h4>${byR[r].map(x => { const ck = ST.shop[ws + "|" + x.id]; const unit = x.g[3] === "" ? "" : x.g[3];
        return `<label class="shop ${ck ? "done" : ""}"><input type="checkbox" data-act="shop" data-k="${ws}|${x.id}" ${ck ? "checked" : ""}><span>${x.b.packs > 1 || !x.g[2] || x.g[2] === 1 ? `<b>${x.b.packs} ×</b> ` : ""}${esc(x.g[0])}</span><span class="small">${eur(x.p)}</span></label>`; }).join("")}`).join("")}
      <details><summary>Placard : à avoir une fois (≈ ${eur(D.placard.reduce((s, p) => s + p[1], 0))} si tu n'as rien)</summary><ul>${D.placard.map(p => `<li>${esc(p[0])} · ≈ ${eur(p[1])}</li>`).join("")}</ul></details>
    </section>
    <details class="card"><summary><b>🥗 Repères généraux</b></summary>
      <p class="small">Ce sont des repères généraux pour une adulte en bonne santé, pas un avis médical ni un régime personnalisé. En cas de doute (fatigue, règles abondantes, végétarisme strict…), demande à ton médecin ou à un·e diététicien·ne.</p>
      <ul>
        <li><b>Protéines</b> : pour aider la prise de muscle, les repères courants se situent autour de 1,2 à 1,6 g par kg et par jour, soit environ 75 à 95 g pour toi, répartis sur la journée. Matin + soir prévus ici en apportent 40 à 60 g : ajoute une source au déjeuner (œufs, jambon, poulet, lentilles, fromage blanc…).</li>
        <li><b>Énergie</b> : ton poids te convient ; pour construire du muscle, l'idée est surtout de ne pas manger moins qu'avant les jours de sport. Écoute ta faim.</li>
        <li><b>Fer</b> (tu ne manges ni poisson ni beaucoup de viande) : lentilles, pois chiches, œufs, bœuf haché, épinards, avec un fruit riche en vitamine C (kiwi, orange, clémentine) au même repas.</li>
        <li><b>Oméga-3 sans poisson</b> : huile de colza pour les vinaigrettes, noix.</li>
        <li><b>Calcium</b> : produits laitiers (fromage blanc, yaourt, lait, fromage) 2 à 3 fois par jour.</li>
        <li><b>Fruits et légumes</b> : au moins 5 portions par jour ; en décembre-janvier : pomme, poire, clémentine, orange, kiwi, poireau, carotte, potimarron, chou-fleur, endive, mâche, betterave, patate douce.</li>
        <li><b>Vitamine D</b> : en hiver, l'ensoleillement est faible ; si tu te poses la question d'un complément, parles-en à ton médecin.</li>
        <li><b>Eau</b> : boire régulièrement, surtout les jours de salle.</li>
      </ul></details>`;
}

// ---------- Sport ----------
function vSport() {
  const T = TODAY(), L = days(T, D.fin).filter(k => sportOf(k)).slice(0, 12);
  const last = id => { const ks = Object.keys(ST.sport).filter(x => x.endsWith("|" + id) && ST.sport[x]).sort(); return ks.length ? { k: ks[ks.length - 1].split("|")[0], v: ST.sport[ks[ks.length - 1]] } : null; };
  return `<section class="card"><h2>🏋️ Fessiers : 3 séances par semaine</h2>
    <p>Lundi : séance A · mercredi : séance B · samedi : séance C (environ 1 h 15 avec l'échauffement). Les séances sont dans ton planning et se déplacent par glisser-déposer. Pas de séance le jour d'un examen.</p>
    <p class="small">Repères généraux, pas un avis médical. Une douleur articulaire ou vive pendant un exercice = on arrête et on demande conseil. N'hésite pas à demander à un coach de ta salle de vérifier ta technique au hip thrust et au soulevé de terre roumain la première fois.</p>
    <details><summary><b>Échauffement (8 à 10 min)</b></summary><ul>${D.echauffement.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details>
    <details><summary><b>Récupération</b></summary><ul><li>Au moins 1 jour sans salle entre deux séances de fessiers (c'est le cas avec lundi, mercredi, samedi).</li><li>Le sommeil compte autant que la séance : vise 7 à 9 h.</li><li>Un repas ou un en-cas avec des protéines dans les heures qui suivent la séance (fromage blanc, œufs, jambon…).</li><li>Marche, vélo ou étirements doux les autres jours si tu en as envie.</li></ul></details></section>
    ${L.map(k => { const sp = sportOf(k), S = D.seances[sp], ph = sportPhase(k);
      return `<details class="card" ${k === L[0] ? "open" : ""}><summary><b>${dLong(k)}</b> · ${esc(S.nom)} <span class="small">(${esc(ph.nom)})</span></summary>
      <p class="small">${esc(ph.txt)}</p>
      ${S.ex.map(x => { const l = last(x.id), cur = ST.sport[k + "|" + x.id] || ""; return `<div class="ex"><div><b>${esc(x.n)}</b><div><span class="pill">${Math.max(2, x.s - ph.moins)} séries × ${esc(x.r)}</span> <span class="pill">repos ${esc(x.rep)}</span></div><div class="small">${esc(x.c)}</div></div>
        <label class="small">Charge : <input data-act="charge" data-k="${k}|${x.id}" value="${esc(cur)}" placeholder="${l ? esc(l.v) : "ex. 30 kg"}" size="7"></label>${l && l.k !== k ? `<div class="small">Dernière fois (${dShort(l.k)}) : ${esc(l.v)}</div>` : ""}</div>`; }).join("")}</details>`; }).join("")}`;
}

// ---------- Cours & exams ----------
function vCours() {
  const T = TODAY(), list = [
    ...D.cours.filter(c => c.d >= D.debut).map((c, i) => ({ d: c.d, s: c.s, e: c.e, t: "Cours", type: "cours", fixe: true })),
    ...D.exams.map(x => ({ d: x.d, s: ST.examTime[x.id] && ST.examTime[x.id].s, e: ST.examTime[x.id] && ST.examTime[x.id].e, t: x.t, type: "exam", fixe: true, ex: x.id })),
    ...ST.extra.map(x => ({ ...x, mine: true }))].sort((a, b) => a.d.localeCompare(b.d) || (a.s || 0) - (b.s || 0));
  const S = ST.set;
  return `<section class="card"><h2>🏫 Cours et 🎓 examens</h2><p class="small">Ils sont fixes dans le planning (🔒) : impossible de les déplacer. Pour chaque cours, une heure de train 🚆 est ajoutée avant et après.</p>
    ${list.map(x => `<div class="task ${x.d < T ? "done" : ""}"><div><b>${x.type === "exam" ? "🎓" : "🏫"} ${esc(x.t)}</b><div class="small">${dLong(x.d)} · ${x.s != null ? `${hm(x.s)}–${hm(x.e)}` : "heure à préciser"}${x.d >= T ? ` · dans ${plural(diffD(T, x.d), "jour")}` : ""}</div></div>
      <div class="tact">${x.ex && x.s == null ? `<button class="sm" data-act="examtime" data-id="${x.ex}">Préciser l'heure</button>` : ""}${x.mine ? `<button class="sm" data-act="delextra" data-id="${x.id}">Supprimer</button>` : ""}</div></div>`).join("")}
    <div class="actions"><button class="primary" data-act="addextra">＋ Ajouter un cours ou un examen</button></div></section>
    <section class="card"><h2>⚙️ Réglages</h2>
      <label class="frow">Date limite des 1ers passages en ortho <input type="date" data-act="set" data-f="orthoFin" value="${esc(S.orthoFin)}" min="${D.debut}" max="${addD(EXAM_ORTHO, -5)}"></label>
      <p class="small">Par défaut le 28 décembre : chaque partie a encore le temps d'avoir ses 3 rappels avant l'examen (les écarts se resserrent si besoin).</p>
      <label class="frow"><input type="checkbox" data-act="setb" data-f="orthoApres" ${S.orthoApres ? "checked" : ""}> Continuer l'OTR après l'examen (rappels jusqu'au ${dFr(D.fin)})</label>
      <label class="frow">Nombre de passages minimum de chaque partie d'OTR avant la fin <input type="number" min="4" max="10" data-act="set" data-f="orthoMin" value="${esc(S.orthoMin || 5)}"></label>
      <h4>Dates</h4>
      <label class="frow">Fin du planning <input type="date" data-act="set" data-f="fin" value="${esc(S.fin)}" min="2027-02-01"></label>
      <label class="frow">MSP : tout vu une fois au plus tard le <input type="date" data-act="set" data-f="mspFin" value="${esc(S.mspFin)}"></label>
      <label class="frow">Anat : tout réussi au plus tard le <input type="date" data-act="set" data-f="anatFin" value="${esc(S.anatFin)}"></label>
      <label class="frow">Semaine respi : à partir du <input type="date" data-act="set" data-f="respiWeek" value="${esc(S.respiWeek)}"></label>
      <label class="frow">Semaine neuro : à partir du <input type="date" data-act="set" data-f="neuroWeek" value="${esc(S.neuroWeek)}"></label>
      <p class="small">Après un changement de date, rouvre l'appli pour que tout le planning soit recalculé.</p>
      <h4>Anat (si l'appli d'anat n'est pas sur le même site)</h4>
      <div class="frow3"><label>QCM au total <input type="number" data-act="set" data-f="anatTotal" value="${esc(S.anatTotal)}"></label><label>Réussis <input type="number" data-act="set" data-f="anatOk" value="${esc(S.anatOk)}"></label><label>Échecs <input type="number" data-act="set" data-f="anatKo" value="${esc(S.anatKo)}"></label></div>
      <h4>Adresses des applis</h4>
      <label class="frow">Anat <input data-act="set" data-f="anatUrl" value="${esc(S.anatUrl)}"></label>
      <label class="frow">Ortho <input data-act="set" data-f="orthoUrl" value="${esc(S.orthoUrl)}"></label>
      <label class="frow">MSP <input data-act="set" data-f="mspUrl" value="${esc(S.mspUrl)}"></label>
      <h4>Sauvegarde</h4>
      <div class="actions"><button data-act="export">💾 Sauvegarder mon planning</button><label class="btn">📂 Restaurer<input type="file" accept=".json,application/json" data-act="import" hidden></label></div>
      <p class="small">Le planning est gardé sur ce téléphone, dans ce navigateur.</p></section>`;
}

// ======================== Fenêtres ========================
function modal(html) { closeModal(); const m = document.createElement("div"); m.className = "modal"; m.innerHTML = `<div class="sheet" role="dialog">${html}<div class="actions"><button data-act="close">Fermer</button></div></div>`; m.addEventListener("click", e => { if (e.target === m) closeModal(); }); document.body.appendChild(m); }
function closeModal() { document.querySelectorAll(".modal").forEach(m => m.remove()); }
const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#64748b"];
function blockForm(b) {
  const nw = !b.id;
  modal(`<h2>${nw ? "Nouvelle plage" : "Modifier la plage"}</h2>
    <label class="frow">Quoi <input id="fT" value="${esc(b.t || "")}" placeholder="ex. Révision palpation, RDV…" maxlength="60"></label>
    <label class="frow">Emoji (facultatif) <input id="fE" value="${esc(b.emo || "")}" maxlength="4" size="4"></label>
    <label class="frow">Jour <input id="fD" type="date" value="${b.d}" min="${D.debut}" max="${D.fin}"></label>
    <div class="frow3"><label>Début <input id="fS" type="time" value="${toHHMM(b.s)}" min="07:00" max="23:00" step="300"></label><label>Fin <input id="fF" type="time" value="${toHHMM(b.e)}" min="07:00" max="23:00" step="300"></label></div>
    <div class="frow">Couleur <span class="swatches">${COLORS.map(c => `<button class="sw ${c === (b.color || COLORS[0]) ? "on" : ""}" data-act="sw" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join("")}<input id="fC" type="color" value="${b.color || COLORS[0]}"></span></div>
    <label class="frow">Note <textarea id="fN" rows="2">${esc(b.note || "")}</textarea></label>
    <div class="actions"><button class="primary" data-act="saveblock" data-id="${b.id || ""}">Enregistrer</button>${nw ? "" : `<button class="danger" data-act="delblock" data-id="${b.id}">Supprimer</button>`}</div>`);
}
function doneForm(k) {
  const now = new Date(), e = k === realToday() ? Math.max(DAY0 + 30, Math.min(DAY1, Math.round((now.getHours() * 60 + now.getMinutes()) / 5) * 5)) : 720, s0 = Math.max(DAY0, e - 60);
  const oOpt = SN.ortho.zones.map(z => `<optgroup label="${esc(z.nom)}">${OCH.filter(c => c.z === z.id).map(c => `<option value="${c.id}">${esc(c.t)}</option>`).join("")}</optgroup>`).join("");
  const mOpt = SN.msp.cells.map(c => `<optgroup label="${esc(c.nom)}">${MSP_P.filter(p => p.c === c.id).map(p => `<option value="${p.id}">${esc(p.t)}</option>`).join("")}</optgroup>`).join("");
  modal(`<h2>✅ J'ai fait…</h2><p class="small">Pour ce que tu as révisé hors des applis (livre, fiches papier, cas cliniques…). Ce que tu fais dans les applis est déjà noté tout seul.</p>
    <label class="frow">Quoi <select id="jT" data-act="jtype"><option value="ortho">🦴 Une partie d'OTR (Desmet / Papalia)</option><option value="msp">🩺 Une fiche MSP</option><option value="anat">🧠 Des QCM d'anat</option><option value="enfants">👶 Des pathologies / enfants</option><option value="respi">🫁 Respi</option><option value="neuro">🧠 Neuro</option><option value="cas">🩻 Des cas cliniques</option><option value="autre">✍️ Autre</option></select></label>
    <label class="frow jf jf-ortho">Partie <select id="jO">${oOpt}</select></label>
    <label class="frow jf jf-msp" hidden>Fiche <select id="jM">${mOpt}</select></label>
    <label class="frow jf jf-n" hidden>Combien <input id="jN" type="number" min="0" value="10"></label>
    <label class="frow jf jf-l" hidden>Détail (facultatif) <input id="jL" maxlength="80" placeholder="ex. pneumothorax, BPCO, AVC…"></label>
    <label class="frow">Jour <input id="jD" type="date" value="${k}" min="${addD(D.debut, -10)}" max="${realToday()}"></label>
    <div class="frow3"><label>De <input id="jS" type="time" value="${toHHMM(s0)}" step="300"></label><label>À <input id="jF" type="time" value="${toHHMM(e)}" step="300"></label></div>
    <div class="actions"><button class="primary" data-act="jsave">Ajouter</button></div>`);
}
function taskHtml(tk) {
  const { ms } = P(), OP = ORTP();
  if (tk.key === "onew" || tk.key === "orev") return `<ul>${tk.items.map(id => `<li><a href="${OURL(id)}">${esc(OCH_BY[id].t)}</a> <span class="small">(QCM ${orthoChStat(OCH_BY[id], OP).ok}/${orthoChStat(OCH_BY[id], OP).n})</span></li>`).join("")}</ul>`;
  if (tk.key === "msp" || tk.key === "mrev") return `<ul>${tk.items.map(id => `<li><a href="${MURL(id)}">${esc(MSP_BY[id].t)}</a> <span class="small">(${(ms.by[id] || { ok: 0 }).ok}/${MSP_BY[id].n} QCM)</span></li>`).join("")}</ul>`;
  if (tk.key === "anat") return `<p>${tk.n} QCM d'anat${tk.inTrain ? `, dont une partie dans le train` : ""}. Commence par les échecs.</p>`;
  return "";
}
function openEvent(id) {
  const e = EVMAP[id]; if (!e) return;
  const when = e.s != null ? `<p class="small">${dLong(e.k || TODAY())} · ${hm(e.s)}–${hm(e.e)} (${dur(e.e - e.s)})</p>` : "";
  if (e.kind === "user") { const b = ST.blocks[e.uid]; return blockForm({ ...b }); }
  if (e.kind === "fait") return modal(`<h2>✅ ${esc(e.t)}</h2>${when}<p class="small">Noté tout seul d'après tes applis (ou ajouté par toi). Décoche ce que tu n'estimes pas avoir vraiment révisé : ça ne comptera plus dans ton avancement ni dans ta mission.</p>${doneHtml(e.items)}`);
  let body = "";
  if (e.kind === "cours") body = `<p>🔒 Cours fixe : il ne peut pas être déplacé.</p>`;
  if (e.kind === "train") body = `<p>🔒 Trajet en train (1 h) lié au cours.</p><p>${esc(e.note || "")}</p><div class="actions"><a class="btn primary" href="${ST.set.anatUrl}">🧠 Ouvrir les QCM d'anat</a></div>`;
  if (e.kind === "exam") body = `<p>🔒 Examen fixe. Bon courage !</p>${id.startsWith("e|") ? `<div class="actions"><button data-act="examtime" data-id="${id.slice(2)}">Préciser ou changer l'heure</button></div>` : ""}`;
  const src = e.srcK || e.k;
  if (e.meal) { const r = mealOf(src, e.meal); body = recHtml(r) + `<div class="actions"><button data-act="gorepas" data-k="${e.k}">Changer de plat</button></div>`; }
  if (e.sp) body = `<p>${esc(D.seances[e.sp].nom)}</p><ul>${D.seances[e.sp].ex.map(x => `<li>${esc(x.n)} : ${Math.max(2, x.s - sportPhase(e.k).moins)} × ${esc(x.r)}</li>`).join("")}</ul><div class="actions"><button data-act="gosport">Voir la séance</button></div>`;
  if (e.task) { const tk = tasksOf(src).find(t => t.key === e.task); body = (src !== e.k ? `<p class="small">Déplacé depuis le ${dLong(src)}.</p>` : "") + (e.item ? taskHtml({ key: e.task, items: [e.item] }) : tk ? taskHtml(tk) : "") + `<div class="actions"><button class="primary" data-act="gorev" data-k="${src < TODAY() ? TODAY() : src}">Ouvrir mes révisions du jour</button></div>`; }
  if (e.kind === "pause") body = `<p>Pause déjeuner (libre).</p>`;
  const editA = e.auto ? `<h4>Déplacer ou changer la durée</h4><div class="frow3"><label>Jour <input id="mD" type="date" value="${e.k}" min="${D.debut}" max="${D.fin}"></label><label>Début <input id="mS" type="time" value="${toHHMM(e.s)}" step="300"></label><label>Fin <input id="mF" type="time" value="${toHHMM(e.e)}" step="300"></label></div><div class="actions"><button class="primary" data-act="saveauto" data-id="${esc(id)}">Enregistrer</button></div>` : "";
  const autoA = e.auto ? `<div class="actions">${ST.moved[id] ? `<button data-act="reset" data-id="${esc(id)}">Remettre à l'heure prévue</button>` : ""}<button data-act="hide" data-id="${esc(id)}">Retirer du planning ce jour-là</button></div>` : "";
  modal(`<h2>${e.emo || ""} ${esc(e.t)}</h2>${when}${body}${editA}${autoA}`);
}
function storeAuto(ev, k, s, len) {
  const home = ev.id.slice(0, 10), mv = { s, len };
  if (k !== home) mv.d = k, mv.snap = { kind: ev.kind, t: ev.t, emo: ev.emo, meal: ev.meal, sp: ev.sp, task: ev.task, item: ev.item, auto: ev.auto, srcK: ev.srcK || home };
  ST.moved[ev.id] = mv;
}
function recHtml(r) {
  return `<h3>${esc(r.n)}</h3><p class="small">⏱️ ${r.prep} min de préparation${r.cuis ? ` · ${r.cuis} min de cuisson` : ""} · 💪 ≈ ${r.prot} g de protéines · 💶 ≈ ${eur(recPrice(r))}</p>
    <h4>Ingrédients (1 personne)</h4><ul>${Object.entries(r.i).map(([id, q]) => { const g = D.ing[id], nm = g[0].replace(/\s*\(.*\)$/, ""); return `<li>${g[3] ? `${q} ${g[3]} de ${nm.toLowerCase()}` : id === "tomate" || id === "pchiche" || id === "hrouge" ? `${q === 0.5 ? "½" : q === 0.25 ? "¼" : q} boîte de ${nm.toLowerCase()}` : `${q === 0.5 ? "½" : q} ${nm.toLowerCase()}${["oeuf", "yaourt", "jambon", "steak", "painburger", "wrap"].includes(id) && q > 1 ? "" : ""}`}</li>`; }).join("")}<li class="small">+ placard : huile, sel, poivre, épices</li></ul>
    <h4>Étapes</h4><ol>${r.r.map(x => `<li>${esc(x)}</li>`).join("")}</ol>`;
}

// ======================== Actions ========================
const ACT = {
  nav: el => { VIEW.k = addD(startOfView(), +el.dataset.d * VIEW.mode); if (VIEW.k < addD(D.debut, -6)) VIEW.k = D.debut; if (VIEW.k > D.fin) VIEW.k = D.fin; render(); },
  today: () => { VIEW.k = TODAY(); render.scrolled = false; render(); },
  mode: el => { VIEW.mode = +el.dataset.v; render(); },
  day: el => { VIEW.k = el.dataset.k; VIEW.mode = 1; render(); },
  add: el => { const k = el.dataset.k; blockForm({ d: k, s: 600, e: 660, t: "" }); },
  ev: el => openEvent(el.dataset.id),
  close: closeModal,
  sw: el => { document.querySelectorAll(".sw").forEach(s => s.classList.toggle("on", s === el)); $("#fC").value = el.dataset.c; },
  saveblock: el => {
    const id = el.dataset.id || "b" + Date.now().toString(36), s = toMin($("#fS").value), e = toMin($("#fF").value), d = $("#fD").value, t = $("#fT").value.trim();
    if (!t) return toast("Écris ce que tu veux noter."); if (s == null || e == null || e <= s) return toast("Vérifie les heures (la fin après le début)."); if (s < DAY0 || e > DAY1) return toast("Le planning va de 7h à 23h.");
    if (!d || d < D.debut || d > D.fin) return toast(`Choisis un jour entre le ${dLong(D.debut)} et le ${dLong(D.fin)}.`);
    ST.blocks[id] = { id, d, s, e, t, emo: $("#fE").value.trim(), color: $("#fC").value, note: $("#fN").value.trim() }; save(); closeModal(); render();
  },
  delblock: el => { delete ST.blocks[el.dataset.id]; save(); closeModal(); render(); },
  saveauto: el => { const ev = EVMAP[el.dataset.id], k = $("#mD").value, s = toMin($("#mS").value), e = toMin($("#mF").value);
    if (!ev) return; if (!k || k < D.debut || k > D.fin) return toast(`Choisis un jour entre le ${dLong(D.debut)} et le ${dLong(D.fin)}.`); if (s == null || e == null || e - s < 5) return toast("Vérifie les heures (la fin après le début)."); if (s < DAY0 || e > DAY1) return toast("Le planning va de 7h à 23h.");
    storeAuto(ev, k, s, e - s); save(); closeModal(); render(); },
  reset: el => { delete ST.moved[el.dataset.id]; save(); closeModal(); render(); },
  hide: el => { ST.hidden[el.dataset.id] = 1; save(); closeModal(); render(); toast("Retiré. Tu peux le remettre depuis la plage « ＋ » si besoin."); },
  gorepas: el => { closeModal(); MW = weekStart(el.dataset.k); go("repas"); },
  gosport: () => { closeModal(); go("sport"); },
  gorev: el => { closeModal(); RK = el.dataset.k; go("revisions"); },
  rk: el => { const k = addD(RK < TODAY() ? TODAY() : RK, +el.dataset.d); if (k >= TODAY() && k <= D.fin) { RK = k; render(); } },
  light: el => { const k = el.dataset.k; if (ST.light[k]) delete ST.light[k]; else ST.light[k] = 1; save(); render(); },
  j0: el => { const id = el.dataset.id, T = TODAY(), L = oD(id); if (!L.length || (L.length === 1 && L[0] === T)) togglePass("o", id, T); save(); render(); },
  jrev: el => { const id = el.dataset.id, T = TODAY(), L = oD(id); if (L.length && (L[L.length - 1] === T ? L.length >= 2 : true)) togglePass("o", id, T); save(); render(); },
  mspdone: el => { const id = el.dataset.id, T = TODAY(), L = mJ(id); if (!L.length || (L.length === 1 && L[0] === T)) { togglePass("m", id, T); if (!mJ(id).length) delete ST.msp[id]; } save(); render(); },
  mrev: el => { const id = el.dataset.id, T = TODAY(), L = mJ(id); if (L.length && (L[L.length - 1] === T ? L.length >= 2 : true)) togglePass("m", id, T); save(); render(); },
  jadd: el => doneForm(el.dataset.k && el.dataset.k <= realToday() ? el.dataset.k : realToday()),
  jsave: () => { const ty = $("#jT").value, d = $("#jD").value, s = toMin($("#jS").value), e = toMin($("#jF").value), n = Math.max(0, +$("#jN").value || 0), l = $("#jL").value.trim();
    if (!d || d > realToday()) return toast("Choisis un jour passé ou aujourd'hui."); if (s == null || e == null || e <= s) return toast("Vérifie les heures (la fin après le début).");
    const x = { id: "d" + Date.now().toString(36), ty, d, s, e, l };
    if (ty === "ortho") { x.ref = $("#jO").value; x.l = OCH_BY[x.ref].t; } else if (ty === "msp") { x.ref = $("#jM").value; x.l = MSP_BY[x.ref].t; } else if (ty !== "respi" && ty !== "neuro" && ty !== "autre" || n) x.n = n;
    ST.done.push(x); save(); closeModal(); render(); toast("Ajouté ✅"); },
  jdel: el => { ST.done = ST.done.filter(x => x.id !== el.dataset.id); save(); closeModal(); render(); },
  anat: el => { const s = loadK("revanat-settings-v1", {}) || {}; s.reg = el.dataset.r; saveK("revanat-settings-v1", s); location.href = `${ST.set.anatUrl}#/${el.dataset.c}`; },
  mw: el => { const W = weeks(), i = W.indexOf(MW) + +el.dataset.d; if (W[i]) { MW = W[i]; render(); } },
  recette: el => modal(recHtml(REC[el.dataset.id])),
  examtime: el => { const id = el.dataset.id, t = ST.examTime[id] || { s: 540, e: 720 };
    modal(`<h2>Heure de l'examen</h2><div class="frow3"><label>Début <input id="xS" type="time" value="${toHHMM(t.s)}"></label><label>Fin <input id="xF" type="time" value="${toHHMM(t.e)}"></label></div><label class="frow"><input type="checkbox" id="xT" ${t.train === false ? "" : "checked"}> Ajouter le train (1 h avant et après)</label><div class="actions"><button class="primary" data-act="saveexam" data-id="${id}">Enregistrer</button>${ST.examTime[id] ? `<button data-act="clearexam" data-id="${id}">Toute la journée</button>` : ""}</div>`); },
  saveexam: el => { const s = toMin($("#xS").value), e = toMin($("#xF").value); if (s == null || e == null || e <= s) return toast("Vérifie les heures."); ST.examTime[el.dataset.id] = { s, e, train: $("#xT").checked }; save(); closeModal(); render(); },
  clearexam: el => { delete ST.examTime[el.dataset.id]; save(); closeModal(); render(); },
  addextra: () => modal(`<h2>Ajouter un cours ou un examen</h2><p class="small">Une fois ajouté, il sera fixe dans le planning (non déplaçable).</p>
    <label class="frow">Type <select id="aY"><option value="cours">🏫 Cours</option><option value="exam">🎓 Examen</option></select></label>
    <label class="frow">Intitulé <input id="aT" placeholder="ex. Examen d'anat" maxlength="60"></label>
    <label class="frow">Jour <input id="aD" type="date" min="${D.debut}" max="${D.fin}" value="${TODAY()}"></label>
    <div class="frow3"><label>Début <input id="aS" type="time" value="09:00"></label><label>Fin <input id="aF" type="time" value="12:00"></label></div>
    <label class="frow"><input type="checkbox" id="aA"> Toute la journée / heure inconnue</label>
    <label class="frow"><input type="checkbox" id="aR" checked> Ajouter le train (1 h avant et après)</label>
    <div class="actions"><button class="primary" data-act="saveextra">Ajouter</button></div>`),
  saveextra: () => { const all = $("#aA").checked, s = toMin($("#aS").value), e = toMin($("#aF").value), d = $("#aD").value, type = $("#aY").value;
    if (!d) return toast("Choisis un jour."); if (!all && (s == null || e == null || e <= s)) return toast("Vérifie les heures.");
    ST.extra.push({ id: "x" + Date.now().toString(36), type, t: $("#aT").value.trim() || (type === "exam" ? "Examen" : "Cours"), d, s: all ? null : s, e: all ? null : e, train: $("#aR").checked }); save(); closeModal(); render(); },
  delextra: el => modal(`<h2>Supprimer ?</h2><p>Ce cours ou cet examen que tu as ajouté sera retiré du planning.</p><div class="actions"><button class="danger" data-act="delextra2" data-id="${el.dataset.id}">Supprimer</button></div>`),
  delextra2: el => { ST.extra = ST.extra.filter(x => x.id !== el.dataset.id); save(); closeModal(); render(); },
  export: () => { const b = new Blob([JSON.stringify(ST, null, 1)], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `planning-kine-${realToday()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
};
const CHANGE = {
  joff: el => { if (el.checked) delete ST.jOff[el.dataset.id]; else ST.jOff[el.dataset.id] = 1; save(); el.closest(".jline").classList.toggle("off", !el.checked); render(); },
  jtype: el => { const t = el.value, show = { "jf-ortho": t === "ortho", "jf-msp": t === "msp", "jf-n": !["ortho", "msp"].includes(t), "jf-l": !["ortho", "msp", "anat"].includes(t) }; for (const c in show) document.querySelectorAll("." + c).forEach(x => { x.hidden = !show[c]; }); },
  meal: el => { ST.meals[el.dataset.k + "|" + el.dataset.m] = el.value; save(); render(); },
  shop: el => { if (el.checked) ST.shop[el.dataset.k] = 1; else delete ST.shop[el.dataset.k]; save(); el.closest(".shop").classList.toggle("done", el.checked); },
  charge: el => { const k = el.dataset.k; if (el.value.trim()) ST.sport[k] = el.value.trim(); else delete ST.sport[k]; save(); },
  set: el => { const f = el.dataset.f; let v = el.value; if (el.type === "number") v = Math.max(0, +v || 0); if (/Url$/.test(f) && v && !v.endsWith("/")) v += "/"; ST.set[f] = v; save(); toast("Enregistré"); if (["fin", "mspFin", "anatFin", "respiWeek", "neuroWeek", "orthoMin"].includes(f)) setTimeout(() => location.reload(), 600); },
  setb: el => { ST.set[el.dataset.f] = el.checked; save(); },
  import: el => { const f = el.files[0]; if (!f) return; f.text().then(t => { const o = JSON.parse(t); if (!o || typeof o !== "object" || !o.set) throw 0; ST = { ...JSON.parse(JSON.stringify(DEF)), ...o }; save(); render(); toast("Planning restauré"); }).catch(() => toast("Ce fichier n'est pas une sauvegarde du planning.")); }
};
document.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (!el || el.tagName === "SELECT" || el.tagName === "INPUT" && el.type !== "button" || el.tagName === "LABEL") return; if (el.closest(".grid") && el.classList.contains("ev")) return; const f = ACT[el.dataset.act]; if (f) { e.preventDefault(); f(el); } });
document.addEventListener("change", e => { const el = e.target.closest("[data-act]"); if (el && CHANGE[el.dataset.act]) CHANGE[el.dataset.act](el); });
function toast(m) { const t = document.createElement("div"); t.className = "toast"; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
function go(tab) { TAB = tab; location.hash = "#/" + tab; render(); window.scrollTo(0, 0); }
addEventListener("hashchange", () => { closeModal(); const t = (location.hash.slice(2) || "planning").split("/")[0]; if (t !== TAB) { TAB = t; render(); } });
addEventListener("storage", e => { if (e.key === KEY) { ST = loadK(KEY, ST); } JC = null; if (!document.querySelector(".modal")) render(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && !drag && !document.querySelector(".modal")) render(); });

// ======================== Glisser-déposer et étirer ========================
// Déplacer : glisse la plage (sur téléphone : appui long). Durée : tire la poignée du haut ou du bas.
let drag = null;
const colAt = x => [...document.querySelectorAll(".grid .col[data-k]")].find(c => { const r = c.getBoundingClientRect(); return x >= r.left && x < r.right; });
document.addEventListener("pointerdown", e => {
  const el = e.target.closest(".grid .ev"); if (!el || e.button > 0) return;
  const mov = el.dataset.mov === "1", rz = mov && e.target.dataset ? e.target.dataset.rz : null;
  drag = { el, id: el.dataset.id, x: e.clientX, y: e.clientY, type: e.pointerType, mov, rz, started: false, moved: false, pid: e.pointerId };
  if (rz) { e.preventDefault(); startDrag(); return; }
  if (mov && e.pointerType !== "mouse") drag.timer = setTimeout(() => { if (drag && !drag.moved) { startDrag(); if (navigator.vibrate) navigator.vibrate(12); } }, 380);
});
function startDrag() {
  const d = drag, ev = EVMAP[d.id], col = d.el.parentElement, r = col.getBoundingClientRect();
  d.started = true; d.ev = ev; d.mode = d.rz ? "rz-" + d.rz : "move"; d.len = ev.e - ev.s; d.k = ev.k; d.s = ev.s; d.e = ev.e;
  d.grab = (d.y - r.top) / HPX * 60 + DAY0 - ev.s;
  d.el.classList.add("dragging"); d.el.style.left = "1px"; d.el.style.width = "calc(100% - 3px)";
  try { d.el.setPointerCapture(d.pid); } catch {}
}
document.addEventListener("pointermove", e => {
  const d = drag; if (!d) return;
  if (!d.started) {
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) { if (d.type === "mouse" && d.mov) startDrag(); else { d.moved = true; clearTimeout(d.timer); } }
    if (!d.started) return;
  }
  e.preventDefault();
  let col = d.el.parentElement;
  if (d.mode === "move") { const c = colAt(e.clientX); if (c && c !== col) { c.appendChild(d.el); col = c; d.k = c.dataset.k; } }
  const r = col.getBoundingClientRect(), at = (e.clientY - r.top) / HPX * 60 + DAY0;
  if (d.mode === "move") { d.s = Math.max(DAY0, Math.min(DAY1 - d.len, Math.round((at - d.grab) / 15) * 15)); d.e = d.s + d.len; }
  else if (d.mode === "rz-bot") d.e = Math.max(d.s + 10, Math.min(DAY1, Math.round(at / 5) * 5));
  else d.s = Math.min(d.e - 10, Math.max(DAY0, Math.round(at / 5) * 5));
  d.el.style.top = (d.s - DAY0) / 60 * HPX + "px"; d.el.style.height = Math.max(16, (d.e - d.s) / 60 * HPX - 2) + "px";
  d.el.querySelector("span").textContent = `${hm(d.s)}–${hm(d.e)}`;
  const sc = $(".grid-scroll"); if (sc) { const sr = sc.getBoundingClientRect(); if (e.clientY < sr.top + 30) sc.scrollTop -= 8; else if (e.clientY > sr.bottom - 30) sc.scrollTop += 8; }
}, { passive: false });
document.addEventListener("touchmove", e => { if (drag && drag.started) e.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", e => { if (e.target.closest(".grid .ev")) e.preventDefault(); });
const endPtr = cancel => () => {
  const d = drag; if (!d) return; clearTimeout(d.timer); drag = null;
  if (d.started) {
    const ev = d.ev, changed = d.k !== ev.k || d.s !== ev.s || d.e !== ev.e;
    if (!cancel && changed) { if (ev.kind === "user") { const b = ST.blocks[ev.uid]; b.d = d.k; b.s = d.s; b.e = d.e; } else storeAuto(ev, d.k, d.s, d.e - d.s); save(); }
    render();
    if (!cancel && !changed && !d.rz) openEvent(d.id);
  } else if (!d.moved && !cancel) openEvent(d.id);
};
document.addEventListener("pointerup", endPtr(false));
document.addEventListener("pointercancel", endPtr(true));

// ======================== Démarrage ========================
render();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();

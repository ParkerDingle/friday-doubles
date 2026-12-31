/* Where the club's data lives. Every store offers put(path, data), del(path), clear() and load(everything),
   and calls back with the whole picture whenever anything changes.
     local    this phone only (practice)
     claude   the shared copy inside the Claude prototype
     firebase the shared copy for the hosted version, live on every phone */
(function (root) {
  const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };
  const blank = () => ({ players: {}, nights: {}, events: {} });
  const open = nights => Object.entries(nights).filter(([, n]) => !n.final && n.v === 3).map(([id, n]) => ({ id, ...n })).sort((a, b) => a.t - b.t)[0] || null;
  const pool = async (list, f) => { let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (i < list.length) await f(list[i++]); })); };

  function local(cb) {
    let D = blank(); try { const x = JSON.parse(ls.get("fd-local")); if (x && x.players) D = x; } catch { }
    const save = () => { ls.set("fd-local", JSON.stringify(D)); cb.data(D); };
    const at = p => { const s = p.split("/"); return s.length === 2 ? [D[s[0]], s[1]] : [D.events[s[1]] ??= {}, s[3]]; };
    setTimeout(() => cb.data(D));
    return { kind: "local", now: () => Date.now(), empty: () => !Object.keys(D.players).length, async put(p, d) { const [o, k] = at(p); o[k] = d; save(); }, async del(p) { const [o, k] = at(p); delete o[k]; save(); }, async clear() { D = blank(); save(); }, async load(x) { D = JSON.parse(JSON.stringify(x)); save(); } };
  }

  function claude(db, cb) {
    const D = blank(); let off = null, night = null, got = 0, ready = false;
    const fail = e => cb.note(e.code === "revoked" ? "Lost the connection. Reload to reconnect." : "Can't reach the shared scores right now.");
    const slow = setTimeout(() => cb.note("Still connecting…"), 10000), say = () => ready && cb.data(D);
    const take = k => s => { const o = {}; s.docs.forEach(d => { o[d.id] = d.data(); }); D[k] = o; if (!s.metadata.fromCache && (got |= k === "players" ? 1 : 2) === 3 && !ready) { ready = true; clearTimeout(slow); cb.note(""); } if (k === "nights") follow(); say(); };
    function follow() { const n = open(D.nights); if ((n && n.id) === night) return; if (off) off(); off = null; night = n && n.id; if (night) { const id = night; off = db.collection("nights/" + id + "/events").onSnapshot(s => { const o = {}; s.docs.forEach(d => { o[d.id] = d.data(); }); D.events = { [id]: o }; say(); }, fail); } }
    db.collection("players").onSnapshot(take("players"), fail); db.collection("nights").onSnapshot(take("nights"), fail);
    const st = { kind: "claude", now: () => Date.now(), put: (p, d) => db.doc(p).set(d), del: p => db.doc(p).delete(),
      async clear() { const ns = (await db.collection("nights").get()).docs, ps = (await db.collection("players").get()).docs; for (const n of ns) { await pool((await db.collection("nights/" + n.id + "/events").get()).docs, d => st.del("nights/" + n.id + "/events/" + d.id)); await st.del("nights/" + n.id); } await pool(ps, d => st.del("players/" + d.id)); },
      async load(x) { await pool(Object.entries(x.players), ([k, v]) => st.put("players/" + k, v)); for (const n in x.events) await pool(Object.entries(x.events[n]), ([k, v]) => st.put("nights/" + n + "/events/" + k, v)); await pool(Object.entries(x.nights), ([k, v]) => st.put("nights/" + k, v)); } };
    return st;
  }

  const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  // anyone with the link can write to the shared copy, so nothing in it is trusted: odd keys are dropped and nothing can turn into page code
  const clean = x => typeof x === "string" ? x.replace(/[<>"`]/g, "").slice(0, 300) : Array.isArray(x) ? x.map(clean) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => /^[\w-]{1,40}$/.test(k)).map(([k, v]) => [k, clean(v)])) : x;
  const people = x => Object.fromEntries(Object.entries(x).filter(([, p]) => p && typeof p.name === "string" && p.name));
  async function firebase(cfg, cb) {
    await script("vendor/firebase-app-compat.js"); await script("vendor/firebase-database-compat.js");
    const db = root.firebase.initializeApp(cfg).database(), ref = p => db.ref("friday/" + p.replace(/^nights\/([^/]+)\/events\//, "events/$1/"));
    const D = blank(); let night = null, off = null, got = 0, skew = 0; const say = () => got === 3 && cb.data(D), fail = () => cb.note("The database refused that. Check its rules.");
    db.ref(".info/serverTimeOffset").on("value", s => { skew = s.val() || 0; }); let was = false;
    db.ref(".info/connected").on("value", s => { if (s.val()) { was = true; cb.note(""); } else if (was) cb.note("No signal. Scores will send when you're back online."); });
    setTimeout(() => { if (got !== 3) cb.note("Still connecting…"); }, 8000);
    const take = (k, bit) => s => { D[k] = clean(s.val() || {}); if (k === "players") D[k] = people(D[k]); got |= bit; if (k === "nights") { const n = open(D.nights); if ((n && n.id) !== night) { if (off) off(); off = null; night = n && n.id; D.events = {}; if (night) { const id = night, r = ref("events/" + id), f = r.on("value", v => { D.events = { [id]: clean(v.val() || {}) }; say(); }, fail); off = () => r.off("value", f); } } } say(); };
    ref("players").on("value", take("players", 1), fail); ref("nights").on("value", take("nights", 2), fail);
    return { kind: "firebase", now: () => Date.now() + skew, put: (p, d) => ref(p).set(d), del: p => ref(p).remove(), // real people and finished nights can't be deleted from the site, only the pretend club can
      clear() { const o = { "events/sampletonight": null }; for (const p in D.players) if (D.players[p].sample) o["players/" + p] = null; for (const n in D.nights) if (n.startsWith("sample")) o["nights/" + n] = null; return db.ref("friday").update(o); },
      load(x) { const o = {}; for (const k of ["players", "nights", "events"]) for (const i in x[k]) o[k + "/" + i] = x[k][i]; return db.ref("friday").update(o); } };
  }

  // picks the right one: Firebase if it's set up, the Claude copy inside the prototype, otherwise this phone
  async function pick(cb) {
    if (root.FIREBASE) { try { return await firebase(root.FIREBASE, cb); } catch { cb.note("Couldn't load the shared scores. This phone is on its own copy."); return local(cb); } }
    const cap = root.claude && root.claude.use ? root.claude.use("db") : null; if (!cap) return local(cb);
    const d = await Promise.race([Promise.resolve(cap).catch(() => null), new Promise(r => setTimeout(r, 12000, null))]); return d ? claude(d, cb) : local(cb);
  }
  root.STORE = { pick, local, open, ls };
})(self);

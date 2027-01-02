/* Where the club's data lives. Every store offers put(path, data), del(path), clear() and load(everything),
   and calls back with the whole picture whenever anything changes.
     local    this phone only (practice)
     claude   the shared copy inside the Claude prototype
     firebase the shared copy for the hosted version, live on every phone */
(function (root) {
  const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };
  const blank = () => ({ players: {}, nights: {}, events: {} });
  const open = nights => Object.entries(nights).filter(([, n]) => !n.final && n.v === 4).map(([id, n]) => ({ id, ...n })).sort((a, b) => a.t - b.t)[0] || null;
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
    const D = blank(); let night = null, off = null, got = 0, skew = 0, bad = false; const say = () => got === 3 && cb.data(D), fail = () => { bad = true; tell(); };
    db.ref(".info/serverTimeOffset").on("value", s => { skew = s.val() || 0; });
    // out: what this phone has sent that the database hasn't confirmed. It's kept through a reload, so a score entered with no signal isn't lost
    let out = {}, live = false, was = false, lost = 0, said = ""; const t0 = Date.now(), keep = () => ls.set("fd-out", Object.keys(out).length ? JSON.stringify(out) : null);
    try { out = JSON.parse(ls.get("fd-out")) || {}; } catch { }
    function tell() {                                  // one line under the title, only when something has been wrong for a few seconds
      const n = Date.now(), stuck = Object.values(out).some(x => n - x.at > 4000);
      const m = bad ? "The database refused that. Check its rules." : was && !live ? (n - lost > 3000 ? "No signal. Scores will send when you're back online." : said) : got !== 3 ? (n - t0 > 8000 ? "Still connecting…" : "") : stuck ? "Slow signal. Still sending…" : "";
      if (m !== said) cb.note(said = m);
      if (live && Object.values(out).some(x => n - x.at > 9000)) fresh();
    }
    // a phone that slept or switched networks can sit on a dead connection that still looks fine. Start a new one, and whatever is waiting goes out again
    let kicked = 0, slept = 0; function fresh() { if (Date.now() - kicked < 12000) return; kicked = Date.now(); db.goOffline(); db.goOnline(); }
    document.addEventListener("visibilitychange", () => { if (document.hidden) slept = Date.now(); else if (slept && Date.now() - slept > 20000) fresh(); });
    // and one that has nothing to send would never notice, so while a night is on, ask for something tiny now and then
    setInterval(() => { if (document.hidden || !live || !night) return; let back = false; const yes = () => { back = true; }; ref("ping").once("value").then(yes, yes); setTimeout(() => { if (!back && live) fresh(); }, 7000); }, 15000);
    setInterval(tell, 1000);
    db.ref(".info/connected").on("value", s => { live = !!s.val(); if (live) was = true; else lost = Date.now(); tell(); });
    const send = (p, d) => { const x = out[p] = { d, at: Date.now() }; keep(); const done = () => { if (out[p] === x) delete out[p]; keep(); tell(); }; return ref(p).set(d).then(done, e => { done(); throw e; }); };
    for (const p in out) { if (Date.now() - out[p].at < 108e5) send(p, out[p].d).catch(() => { }); else delete out[p]; } keep();
    const take = (k, bit) => s => { D[k] = clean(s.val() || {}); if (k === "players") D[k] = people(D[k]); got |= bit; if (k === "nights") { const n = open(D.nights); if ((n && n.id) !== night) { if (off) off(); off = null; night = n && n.id; D.events = {}; if (night) { const id = night, r = ref("events/" + id), f = r.on("value", v => { D.events = { [id]: clean(v.val() || {}) }; say(); }, fail); off = () => r.off("value", f); } } } say(); };
    ref("players").on("value", take("players", 1), fail); ref("nights").on("value", take("nights", 2), fail);
    return { kind: "firebase", now: () => Date.now() + skew,
      // the database stamps each event with the moment it arrives. A score that shows up late goes last, so it can't change where people were already told to go
      stamp: () => ({ ".sv": "timestamp" }),
      // with no signal the change is queued, so don't keep the screen waiting for an answer
      put(p, d) { const s = send(p, d); s.catch(() => { }); return Promise.race([s, new Promise(r => setTimeout(r, 2000))]); }, del: p => ref(p).remove(), // real people and finished nights can't be deleted from the site, only the pretend club can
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

/* Friday doubles engine: no page code, no database code.
   State is rebuilt by replaying the night's events in time order, so every phone
   works out the same courts. Event types:
   in, out {p} · start · courts {on:[court numbers], last: it's the last round} · uneven {v:"five"|"wait"} · go {c: court that shouldn't wait} or go {mv: moves an officer made by hand}
   score, fix {s, g, k, a, b}   (set id, game index, player key, points for each team)

   Moving between courts: it's a ladder, and court 1 is the top. When a court finishes its games, whoever scored the
   most moves up a court and whoever scored the least moves down one. Everyone else stays. Nobody can move up from the
   top court or down from the bottom one, so only one person leaves those. A court starts again once the people coming
   from the courts next to it are there. If one of those still has a while to go, whoever is waiting around plays an
   extra game in the meantime. It counts for ratings but not for who moves. */
(function (root) {
  const TO = 11, MAXC = 6, MIN_GAMES = 6, WINDOW = 4;
  const LEVELS = { new: 850, some: 1000, lots: 1150 };
  const pk = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
  const keyOf = g => [...g.a, ...g.b].join(",");
  const validScore = (a, b) =>
    Number.isInteger(a) && Number.isInteger(b) && Math.max(a, b) === TO && Math.min(a, b) >= 0 && a !== b;

  /* ---- ratings: Elo on the team average, scaled by margin ---- */
  function rate(base, log) {
    const r = {}, n = {}, w = {};
    for (const p in base) { r[p] = base[p].r; n[p] = base[p].g; w[p] = 0; }
    for (const g of log) {
      const avg = t => (r[t[0]] + r[t[1]]) / 2;
      const ea = 1 / (1 + 10 ** ((avg(g.b) - avg(g.a)) / 400));
      const sa = g.sa > g.sb ? 1 : 0;
      const m = 0.75 + 0.5 * Math.abs(g.sa - g.sb) / TO;
      g.d = {};
      for (const [team, sign] of [[g.a, 1], [g.b, -1]]) for (const p of team) {
        const k = n[p] < 9 ? 40 : 24;
        g.d[p] = sign * k * m * (sa - ea);
      }
      for (const p in g.d) { r[p] += g.d[p]; n[p]++; if ((g.a.includes(p) ? g.sa > g.sb : g.sb > g.sa)) w[p]++; }
    }
    return { r, n, w };
  }

  /* ---- who partners whom ---- */
  function rotation(ps, r) {
    const s = [...ps].sort((x, y) => r[y] - r[x] || (x < y ? -1 : 1));
    if (s.length === 4) {
      const [p, q, u, v] = s;            // closest game first
      return [[p, v, q, u], [p, u, q, v], [p, q, u, v]].map(x => ({ a: [x[0], x[1]], b: [x[2], x[3]] }));
    }
    // five players, five games: everyone sits once and partners everyone once
    return [0, 1, 2, 3, 4].map(i => {
      const at = d => s[(i + d) % 5];
      return { a: [at(1), at(4)], b: [at(2), at(3)], sit: s[i] };
    });
  }

  // points each player has scored in a set, with games played
  function points(set) {
    const v = {};
    set.players.forEach(p => { v[p] = { pts: 0, n: 0, w: 0 }; });
    set.games.forEach(g => {
      if (g.sa == null || g.extra) return;               // an extra game counts for ratings, not for who moves
      for (const [team, mine, theirs] of [[g.a, g.sa, g.sb], [g.b, g.sb, g.sa]]) for (const p of team) if (v[p]) { v[p].pts += mine; v[p].n++; v[p].w += mine > theirs; }
    });
    return v;
  }
  // best to worst on a finished court: most total points (per game, in case a sub joined late), then wins, then rating
  function order(set, r) {
    const v = points(set), avg = p => v[p].n ? v[p].pts / v[p].n : 5.5, win = p => v[p].n ? v[p].w / v[p].n : 0.5;
    return [...set.players].sort((x, y) => avg(y) - avg(x) || win(y) - win(x) || r[y] - r[x] || (x < y ? -1 : 1));
  }
  /* Where everyone on a finished court goes. It's known the moment the last score is in, and it doesn't change:
     {wait: the courts that have to finish first, extra: they're playing an extra game while they wait, again: can this group play on instead of waiting,
      list: [{p, pts, to: up|stay|down|line|done|gone, court}]} */
  function directions(st, set) {
    const v = points(set), at = p => { if (set.next[p] != null) return set.next[p]; for (const c in st.next) if (st.next[c].includes(p) && st.lastSet[p] === set.id) return +c; return null; };
    const list = order(set, st.r).map(p => {
      const c = at(p); return { p, pts: v[p].pts, court: c, to: !st.here[p] ? "gone" : c == null ? (st.last ? "done" : "line") : c === set.court ? "stay" : c < set.court ? "up" : "down" };
    });
    const now = st.just[set.court] === set.id, c = st.courts[set.court];
    return { wait: now && !(c && !c.filler) ? [...(st.wait[set.court] || [])].sort((x, y) => x - y) : [], extra: !!(now && c && c.filler), again: canStay(st, set), list };
  }
  // a finished group can only play on while it's still waiting for the courts next to it
  const canStay = (st, set) => !st.last && !!(st.wait[set.court] || []).length && !st.courts[set.court] && st.just[set.court] === set.id;
  /* Moves an officer makes by hand, as a list like ["p1:p2", "p3:#4", "p5:#line"]: swap two people, send someone to a court,
     or send someone to the line. This only works out where everyone ends up, so the screen can show it before it's saved:
     {on: who's playing on each court, in the order of the game they're on, next: who's going to each court after that,
      line, who: everyone who ended up somewhere new, bad: {court: how many people it has} for courts left with the wrong number} */
  function arrange(st, ops) {
    const real = c => st.courts[c] && !st.courts[c].filler ? st.courts[c] : null, told = new Set(Object.values(st.next).flat());
    const L = { on: {}, next: {}, line: [...st.queue, ...Object.values(st.courts).flatMap(s => s && s.filler ? s.players : [])].filter(p => !told.has(p)), last: {}, was: {}, who: [], bad: {} };
    for (const c in st.courts) if (real(c)) { const s = real(c), g = s.games.find(g => g.sa == null); L.on[c] = [...g.a, ...g.b, ...(g.sit ? [g.sit] : [])]; }
    for (const c in st.next) L.next[c] = [...st.next[c]];
    const places = () => { const m = {}; for (const c in L.on) L.on[c].forEach((p, i) => { if (p) m[p] = [L.on[c], i, "on" + c + "." + i]; }); for (const c in L.next) L.next[c].forEach((p, i) => { m[p] = [L.next[c], i, "next" + c]; }); L.line.forEach((p, i) => { m[p] = [L.line, i, "line"]; }); return m; };
    const before = places(), base = {}; for (const c in L.on) L.was[c] = [...L.on[c]]; for (const c in L.next) base[c] = L.next[c].length;
    for (const p in before) L.last[p] = st.lastSet[p];
    const size = l => l.filter(Boolean).length;
    for (const op of ops || []) {
      const [a, b] = String(op).split(":"), P = places(), A = P[a], B = P[b]; if (!A || a === b) continue;
      if (B) { A[0][A[1]] = b; B[0][B[1]] = a; [L.last[a], L.last[b]] = [L.last[b], L.last[a]]; continue; }
      if (b !== "#line" && !/^#[1-6]$/.test(b)) continue;
      const c = b.slice(1), to = b === "#line" ? L.line : L.on[c] || (st.last || !st.open.includes(+c) ? null : L.next[c] ??= []);
      if (!to || to === A[0] || b !== "#line" && size(to) + (L.on[c] ? 0 : (st.wait[c] || []).length) > 4) continue;
      const home = Object.keys(L.on).find(k => L.on[k] === A[0]);
      if (!home) A[0].splice(A[1], 1);
      else if (A[0].length > 4) { const sit = A[0].pop(); if (sit !== a) A[0][A[1]] = sit; }        // whoever was sitting steps in
      else A[0][A[1]] = null;
      const gap = L.on[c] ? to.indexOf(null) : -1; if (gap < 0) to.push(a); else to[gap] = a;
      delete L.last[a];
    }
    const after = places();
    L.who = Object.keys(before).filter(p => before[p][2] !== after[p][2]);
    for (const c in L.on) if (size(L.on[c]) < 4) L.bad[c] = size(L.on[c]);
    for (const c in L.next) if (!L.on[c]) { const n = L.next[c].length, w = (st.wait[c] || []).length; if (n !== (base[c] || 0) && (n || w) && n + w < 4) L.bad[c] = n; }
    L.ok = L.who.length > 0 && !Object.keys(L.bad).length;
    return L;
  }
  const courtList = c => Array.isArray(c) ? c : Array.from({ length: c || 5 }, (_, i) => i + 1);

  function replay(night, base, events) {
    const st = {
      started: false, last: false, open: courtList(night.courts), next: {}, wait: {}, just: {}, uneven: night.uneven || "five",
      here: {}, queue: [], courts: {}, sets: {}, log: [], games: {}, count: {}, sat: {}, fills: {}, lastSet: {}, moved: [],
      lastT: 0
    };
    base = Object.assign({}, base);
    let R = rate(base, st.log);
    const has = p => { if (!base[p]) return false; st.games[p] ??= 0; st.sat[p] ??= 0; return true; };

    function seat(court, ps, t) {
      const n = st.count[court] = (st.count[court] || 0) + 1;
      const set = { id: "c" + court + "n" + n, court, players: ps, games: rotation(ps, R.r), next: {}, t0: t, t };
      st.courts[court] = set; st.sets[set.id] = set; delete st.next[court]; delete st.wait[court]; delete st.fills[court];
      st.queue = st.queue.filter(p => !ps.includes(p));
      ps.forEach(p => { const was = st.sets[st.lastSet[p]]; if (was && was.done && was.next[p] == null) was.next[p] = court; st.lastSet[p] = set.id; });
    }

    /* st.next[c] is who has been told to be on court c next. They're in the queue, but not in line.
       st.wait[c] is which courts still have to finish and send someone before court c can start. */
    const cap = () => st.uneven === "five" ? 5 : 4, left = s => s.games.filter(g => g.sa == null).length, owes = (c, n) => (st.wait[c] || []).includes(n);
    const run = c => st.courts[c] && !st.courts[c].filler ? st.courts[c] : null;     // a real set, not an extra game to pass the time
    const on = () => Object.keys(st.courts).map(run).filter(Boolean), empty = () => st.open.filter(c => !run(c)).sort((x, y) => x - y);
    const line = () => { const told = new Set(Object.values(st.next).flat()); return st.queue.filter(p => !told.has(p)); };
    const short = () => empty().filter(c => st.next[c]);                         // courts with some people on them, waiting for more
    const ladder = X => st.open.filter(c => c === X || run(c) || (st.wait[c] || []).length || (st.next[c] || []).length > 3).sort((x, y) => x - y);   // the courts in play, top to bottom
    const trade = (X, n) => n && (run(n) || owes(n, X)) ? n : 0;           // the court next door, if it can swap someone with us
    const sides = X => { const L = ladder(X), i = L.indexOf(X); return [trade(X, L[i - 1]), trade(X, L[i + 1])]; };
    // a court that needs people: one that came up short, or an unused one once there are enough people for it
    const hungry = (X = 0) => short().find(c => c !== X && !(st.wait[c] || []).length && st.next[c].length < 4) || (Object.keys(st.here).length >= 4 * (new Set([...on().map(s => s.court), ...short(), ...(X ? [X] : [])]).size + 1) ? empty().find(c => c !== X && !st.next[c]) : 0) || 0;

    // The court next door can be a whole round behind, still waiting to start. Then there's nobody to swap with yet, so keep playing.
    function extra(set) {
      const X = set.court; if (st.last || !st.open.includes(X) || set.players.length > 4 && hungry(X)) return false;
      return ladder(X).length > 1 && !sides(X).some(Boolean);
    }
    // Everyone who's standing around at a waiting court: the ones who stay, whoever has arrived, and the ones who can't leave yet.
    // That's always a full group, so if the court they're waiting on has two games or more to go, they play one.
    function filler(t) {
      for (const X of short()) {
        const w = st.wait[X] || []; if (!w.length || st.courts[X] || !w.some(n => run(n) && left(run(n)) > 1)) continue;
        const ps = [...st.next[X], ...w.flatMap(n => (st.next[n] || []).filter(p => st.lastSet[p] === st.just[X]))];
        if (ps.length < 4 || ps.length > 5 || !ps.every(p => st.queue.includes(p))) continue;
        const n = st.count[X] = (st.count[X] || 0) + 1, k = st.fills[X] = (st.fills[X] || 0) + 1, all = rotation(ps, R.r);
        const set = { id: "c" + X + "n" + n, court: X, players: ps, filler: true, of: st.just[X], games: [{ ...all[(k - 1) % all.length], extra: true }], next: {}, t0: t, t };
        st.courts[X] = set; st.sets[set.id] = set; st.queue = st.queue.filter(p => !ps.includes(p));
      }
    }

    // a court just finished: one up, one down, and the rest stay
    function split(set) {
      const X = set.court, T = cap(), G = order(set, R.r).filter(p => st.here[p]); if (!st.open.includes(X) || G.length < 4) return;   // they go to the line
      const [U, D] = sides(X), m = G.length, L = line().filter(p => !G.includes(p)), S = hungry(X);
      const go = []; if (U) go.push([G.shift(), U]); if (D) go.push([G.pop(), D]);
      if (S && m > 4) go.push([S < X ? G.shift() : G.pop(), S]);                  // our fifth person helps start another court
      const came = st.next[X] || [], size = G.length + came.length + [U, D].filter(c => c && !owes(c, X)).length, add = S ? 0 : Math.min(L.length, Math.max(0, T - size));
      // more people than spots: people in line come on, and whoever has sat out the least takes a turn sitting
      let sit = Math.max(size + add - T, S ? 0 : Math.ceil((L.length - add) / (on().filter(s => st.open.includes(s.court)).length + 1)));
      if (!U && !D && L.length > 3 && L.length < 6 && L.every(p => st.lastSet[p] && st.lastSet[p] === st.lastSet[L[0]])) sit = Math.min(sit, 2);   // the whole line is one old group, so mix the two up
      const out = [...G].reverse().sort((x, y) => st.sat[x] - st.sat[y]).slice(0, sit), come = L.slice(0, add + Math.min(out.length, L.length - add));
      come.forEach(p => st.sat[p]++);
      st.next[X] = [...came, ...G.filter(p => !out.includes(p)), ...come]; st.wait[X] = [];
      for (const [p, c] of go) {
        (st.next[c] ??= []).push(p); if (c === S) continue;
        if (owes(c, X)) st.wait[c] = st.wait[c].filter(n => n !== X); else st.wait[X].push(c);
      }
    }

    function fill(t, force) {
      if (!st.started || st.last) return;                // last round: courts finish what they're playing and nobody new goes on
      if (force && !st.courts[force] && st.next[force] && (st.wait[force] || []).length) {             // "don't wait, play again": whoever was leaving for a court that isn't done comes back
        for (const n of st.wait[force]) { const p = (st.next[n] || []).find(p => st.lastSet[p] === st.just[force]); if (p) { st.next[n] = st.next[n].filter(x => x !== p); st.next[force].push(p); } }
        st.wait[force] = [];
      }
      const on2 = p => Object.values(st.courts).some(s => s && s.filler && s.players.includes(p));
      for (let guard = 0; guard < 80; guard++) {
        for (const c in st.next) {
          st.next[c] = st.next[c].filter(p => st.queue.includes(p) || on2(p)); if (!run(c)) st.wait[c] = (st.wait[c] || []).filter(n => run(n) && st.open.includes(n));
          st.next[c].length = Math.min(st.next[c].length, 5 - (run(c) ? 0 : st.wait[c].length));             // never more than five. Anyone over goes to the front of what opens next
          if (!st.next[c].length || !st.open.includes(+c)) { delete st.next[c]; delete st.wait[c]; }
        }
        const wait = short(), here = Object.keys(st.here).length, T = cap(), L = line();
        if (wait.length && here < 4 * (on().length + wait.length)) { const c = wait.sort((x, y) => st.next[x].length - st.next[y].length || y - x)[0]; delete st.next[c]; delete st.wait[c]; continue; }   // too few people left for this many courts
        const ready = wait.filter(c => !st.courts[c] && !(st.wait[c] || []).length && !st.next[c].some(on2)), c = ready.find(c => st.next[c].length + L.length > 3);
        if (c) { const ps = [...st.next[c], ...L].slice(0, Math.max(hungry(c) ? 4 : T, st.next[c].length)); ps.forEach(p => { if (L.includes(p)) st.sat[p]++; }); seat(c, ps, t); continue; }
        if (ready.length) { const from = wait.find(c => st.next[c].length > 4 && !on2(st.next[c][st.next[c].length - 1])); if (from) { st.next[ready[0]].push(st.next[from].pop()); continue; } }     // still short: borrow a fifth
        const free = empty().filter(c => !st.next[c] && !st.courts[c]);
        if (!free.length || L.length < 4) {
          const spot = L.length && !hungry() && wait.find(c => st.next[c].length + st.wait[c].length < T); if (!spot) break;      // a late arrival joins a court that's about to start
          st.next[spot].push(L[0]); st.sat[L[0]]++; continue;
        }
        // enough people for new courts. Ratings decide who starts where, best on top. Early on, two or three extra wait so the next arrival can start another court
        const k = Math.min(free.length, Math.floor(L.length / 4)), total = k === 1 && free.length > 1 && L.length > 5 ? 4 : Math.min(L.length, k * T), ps = L.slice(0, total).sort((x, y) => R.r[y] - R.r[x] || (x < y ? -1 : 1));
        for (let i = 0, at = 0, five = total - 4 * k; i < k; i++) { const n = five-- > 0 ? 5 : 4; seat(free[i], ps.slice(at, at + n), t); at += n; }
      }
      filler(t);
    }

    function finish(set) {
      set.done = true; st.courts[set.court] = null;
      if (set.filler) { st.queue.push(...set.players.filter(p => st.here[p])); return; }          // nobody's directions change
      st.just[set.court] = set.id;
      const back = set.players.filter(p => st.here[p]);
      back.sort((x, y) => st.games[x] - st.games[y]);
      st.queue.push(...back); if (st.started && !st.last) split(set);
    }

    // five down to four: play the pairings still missing
    function fewer(ps, done) {
      const been = new Set(done.flatMap(g => [pk(...g.a), pk(...g.b)])), all = rotation(ps, R.r), left = all.filter(g => !been.has(pk(...g.a)) && !been.has(pk(...g.b)));
      return left.length ? left : all.slice(0, 1);
    }

    // an officer moved people around. Finished games stay as they are, and the games still to play get the new names
    function shuffle(e) {
      if (!st.started) return; const L = arrange(st, e.mv); if (!L.ok) return;
      for (const s of Object.values(st.courts)) if (s && s.filler && s.players.some(p => L.who.includes(p))) finish(s);          // call off an extra game that just lost someone
      for (const c in L.on) {
        const set = st.courts[c], was = L.was[c], now = L.on[c]; if (was.join() === now.join()) continue;
        const done = set.games.filter(g => g.sa != null), to = {}; was.forEach((p, i) => { to[p] = now[i]; });
        const old = set.players; set.players = now.filter(Boolean);
        if (now.length === was.length) { const f = l => l.map(p => to[p]); set.games = set.games.map(g => g.sa != null ? g : { ...g, a: f(g.a), b: f(g.b), ...(g.sit ? { sit: to[g.sit] } : {}) }); }
        else if (now.length === 4) set.games = [...done, ...fewer(set.players, done)];
        else {                                           // four up to five: five games in all, and whoever just joined doesn't sit first
          const all = rotation(set.players, R.r), fresh = g => !old.includes(g.sit); all.sort((x, y) => fresh(x) - fresh(y));
          set.games = [...done, ...all.slice(0, Math.max(2, 5 - done.length))];
        }
      }
      st.next = {}; for (const c in L.next) if (L.next[c].length) st.next[c] = L.next[c];
      const busy = new Set(Object.values(st.courts).filter(Boolean).flatMap(s => s.players)), idle = [...L.line, ...Object.values(st.next).flat()].filter(p => !busy.has(p)); st.queue = idle;
      for (const p of L.who) {
        const c = Object.keys(L.on).find(c => L.on[c].includes(p)), z = st.sets[st.lastSet[p]];
        if (c) { if (z && z.done && z.next[p] == null) z.next[p] = +c; st.lastSet[p] = st.courts[c].id; }
        else if (L.last[p]) st.lastSet[p] = L.last[p]; else delete st.lastSet[p];
      }
      st.moved.push({ id: e.id, who: L.who }); fill(e.t);
    }

    const evs = [...events].sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
    // a score that's fixed right away, before anything else happens, counts as if it was entered right the first time, so the moves are right too
    evs.forEach((e, i) => {
      if (e.ty !== "fix" || !validScore(e.a, e.b)) return; let j = i; const same = x => x && (x.ty === "score" || x.ty === "fix") && x.s === e.s && x.g === e.g;
      while (same(evs[j - 1])) j--; for (; j < i; j++) if (evs[j].ty === "score" && evs[j].k === e.k && e.t - evs[j].t < 9e4) { evs[j] = { ...evs[j], a: e.a, b: e.b }; break; }
    });
    for (const e of evs) {
      st.lastT = e.t;
      if (e.ty === "in") {
        if (!has(e.p) || st.here[e.p]) continue;
        st.here[e.p] = true; st.queue.push(e.p); fill(e.t);
      } else if (e.ty === "out") {
        if (!st.here[e.p]) continue;
        delete st.here[e.p];
        if (st.queue.includes(e.p)) { st.queue = st.queue.filter(p => p !== e.p); fill(e.t); continue; }
        const set = Object.values(st.courts).find(s => s && s.players.includes(e.p));
        if (!set) continue;
        if (set.filler) { finish(set); fill(e.t); continue; }
        const done = set.games.filter(g => g.sa != null);
        // next in line takes the spot. If nobody is in line, a court of four borrows someone who is waiting to move
        const idle = l => (l || []).filter(p => st.queue.includes(p));
        const sub = st.last ? null : line()[0] || (set.players.length === 4 ? idle(st.next[set.court])[0] || short().filter(c => st.next[c].length > 4).map(c => idle(st.next[c]).pop())[0] || short().flatMap(c => idle(st.next[c]))[0] || st.queue[0] : null);
        if (sub) {
          st.queue = st.queue.filter(p => p !== sub); st.lastSet[sub] = set.id; for (const c in st.next) st.next[c] = st.next[c].filter(p => p !== sub);
          set.players = set.players.map(p => p === e.p ? sub : p);
          set.games = set.games.map(g => g.sa != null ? g : {
            a: g.a.map(p => p === e.p ? sub : p), b: g.b.map(p => p === e.p ? sub : p), ...(g.sit ? { sit: g.sit === e.p ? sub : g.sit } : {})
          });
        } else {
          set.players = set.players.filter(p => p !== e.p);
          if (set.players.length === 4) {
            set.games = [...done, ...fewer(set.players, done)];
          } else {                                      // three left: back to the front of the line
            set.games = done; set.done = true; st.courts[set.court] = null;
            st.queue.unshift(...set.players);
          }
        }
        fill(e.t);
      } else if (e.ty === "start") { if (!st.started) { st.started = true; fill(e.t); } }
      else if (e.ty === "courts") { st.open = Array.isArray(e.on) ? [...new Set(e.on)].filter(c => c >= 1 && c <= MAXC) : courtList(e.n); if (st.last = !!e.last) st.next = {}, st.wait = {}; fill(e.t); }
      else if (e.ty === "uneven") { st.uneven = e.v === "wait" ? "wait" : "five"; }
      else if (e.ty === "go") { if (e.mv) shuffle(e); else fill(e.t, e.c); }
      else if (e.ty === "score") {
        const set = st.sets[e.s], g = set && !set.done && set.games[e.g];
        if (!g || g.sa != null || set.games.findIndex(x => x.sa == null) !== e.g || keyOf(g) !== e.k || !validScore(e.a, e.b)) continue;
        g.sa = e.a; g.sb = e.b; g.t = e.t; g.set = set.id; g.i = e.g; g.court = set.court; set.t = e.t;
        st.log.push(g); [...g.a, ...g.b].forEach(p => st.games[p]++);
        R = rate(base, st.log);
        if (e.g === set.games.length - 1) { if (!set.filler && extra(set)) { set.extra = (set.extra || 0) + 1; const all = rotation(set.players, R.r); set.games.push({ ...all[(set.extra - 1) % all.length], extra: true }); } else { finish(set); fill(e.t); } }
      } else if (e.ty === "fix") {
        const g = st.log.find(x => x.set === e.s && x.i === e.g);
        if (!g || keyOf(g) !== e.k || !validScore(e.a, e.b)) continue;
        g.sa = e.a; g.sb = e.b; g.fixed = true; R = rate(base, st.log);
      }
    }
    st.r = R.r; st.n = R.n; st.w = R.w; st.held = Object.keys(st.next).length > 0;
    return st;
  }

  /* ---- season: ratings carried from one closed night to the next ---- */
  function season(players, nights) {
    const closed = Object.values(nights).filter(n => n.final).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.t - b.t));
    const base = {}, hist = {};
    for (const id in players) { const s = LEVELS[players[id].level] || 1000; base[id] = { r: s, g: 0 }; hist[id] = [s]; }
    closed.forEach(n => { for (const id in base) { if (n.final[id]) base[id] = { r: n.final[id].r, g: n.final[id].g }; hist[id].push(base[id].r); } });
    return { base, hist, closed };
  }
  // change over the last WINDOW nights, counting tonight if one is running
  function improved(hist, now, live) {
    const past = live ? WINDOW - 1 : WINDOW;
    return now - hist[Math.max(0, hist.length - 1 - past)];
  }

  /* ---- made-up players, for testing ---- */
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SAMPLE = [["Parker D.", "some"], ["Maya R.", "lots"], ["Devon K.", "some"], ["Tessa B.", "new"], ["Jordan P.", "some"], ["Andre W.", "lots"], ["Lily C.", "new"], ["Marcus T.", "some"], ["Priya S.", "some"], ["Cole H.", "lots"], ["Nina F.", "new"], ["Owen G.", "some"], ["Bri M.", "some"], ["Isaac L.", "new"], ["Kayla J.", "lots"], ["Theo N.", "some"], ["Sam V.", "some"], ["Rosa E.", "new"], ["Eli Q.", "some"], ["Hannah Y.", "some"], ["Trey A.", "lots"], ["Zoe I.", "new"], ["Caleb O.", "some"], ["Ava U.", "some"]];
  function guess(r, g, rand) {
    const avg = t => (r[t[0]] + r[t[1]]) / 2;
    const p = 1 / (1 + 10 ** ((avg(g.b) - avg(g.a)) / 400));
    const aw = rand() < p, close = 1 - Math.abs(p - 0.5) * 1.2;
    const lose = Math.max(0, Math.min(10, Math.round(3 + 7 * close * rand() + (rand() - 0.5) * 3)));
    return aw ? [TO, lose] : [lose, TO];
  }
  const api = { arrange, canStay, order, points, directions, TO, MAXC, MIN_GAMES, WINDOW, LEVELS, SAMPLE, replay, rate, rotation, season, improved, keyOf, validScore, rng, guess, pk };
  if (typeof module !== "undefined") module.exports = api; else root.FD = api;
})(typeof self !== "undefined" ? self : this);

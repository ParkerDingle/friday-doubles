/* Friday doubles engine: no page code, no database code.
   State is rebuilt by replaying the night's events in time order, so every phone
   works out the same courts. Event types:
   in, out {p} · start · courts {on:[court numbers], last: it's the last round} · uneven {v:"five"|"wait"} · go {c: court that shouldn't wait}
   score, fix {s, g, k, a, b}   (set id, game index, player key, points for each team)

   Moving between courts: court 1 is the top court. Every time a court finishes, some of the group moves:
   the highest point totals go up a court, or the lowest go down one, and two people always stay to
   welcome the next pair. Nobody is ever told "you all stay" unless theirs is the only court playing. */
(function (root) {
  const TO = 11, MAXC = 6, MIN_GAMES = 6, WINDOW = 4, EXTRA = 3;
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
     {with: the court the movers are waiting on, or null, hold: is the home court still short of people,
      again: can this group choose to play on instead, list: [{p, pts, to: up|stay|down|line|done|gone, court}]} */
  function directions(st, set) {
    const v = points(set), at = p => { if (set.next[p] != null) return set.next[p]; for (const c in st.next) if (st.next[c].includes(p) && st.lastSet[p] === set.id) return +c; return null; };
    const list = order(set, st.r).map(p => {
      const c = at(p); return { p, pts: v[p].pts, court: c, to: !st.here[p] ? "gone" : c == null ? (st.last ? "done" : "line") : c === set.court ? "stay" : c < set.court ? "up" : "down" };
    });
    const off = list.filter(x => x.court != null && set.next[x.p] == null), far = off.find(x => x.court !== set.court && st.courts[x.court]);
    return { with: far ? far.court : null, hold: off.some(x => x.court === set.court), again: canStay(st, set), list };
  }
  // a finished group can only decide to play on while all of them are still waiting
  const canStay = (st, set) => !st.last && !st.courts[set.court] && set.players.length > 3 && set.players.every(p => st.here[p] && st.queue.includes(p) && st.lastSet[p] === set.id) && (st.next[set.court] || []).every(p => set.players.includes(p));
  const courtList = c => Array.isArray(c) ? c : Array.from({ length: c || 5 }, (_, i) => i + 1);

  function replay(night, base, events) {
    const st = {
      started: false, last: false, open: courtList(night.courts), next: {}, circle: {}, court: {}, uneven: night.uneven || "five",
      here: {}, queue: [], courts: {}, sets: {}, log: [], games: {}, count: {}, together: {}, lastSet: {}, skips: {},
      lastT: 0
    };
    base = Object.assign({}, base);
    let R = rate(base, st.log);
    const has = p => { if (!base[p]) return false; st.games[p] ??= 0; st.skips[p] ??= 0; return true; };

    const cost = ps => {
      let tog = 0, prev = 0, hi = -1e9, lo = 1e9;
      ps.forEach((p, i) => {
        hi = Math.max(hi, R.r[p]); lo = Math.min(lo, R.r[p]);
        for (let j = 0; j < i; j++) {
          tog += st.together[pk(p, ps[j])] || 0;
          if (st.lastSet[p] && st.lastSet[p] === st.lastSet[ps[j]]) prev++;
        }
      });
      return (hi - lo) + 40 * tog + 80 * prev;
    };

    function seat(court, ps, t) {
      const n = st.count[court] = (st.count[court] || 0) + 1;
      const set = { id: "c" + court + "n" + n, court, players: ps, games: rotation(ps, R.r), next: {}, t0: t, t };
      st.courts[court] = set; st.sets[set.id] = set; delete st.circle[court];
      st.queue = st.queue.filter(p => !ps.includes(p));
      ps.forEach((p, i) => {
        st.skips[p] = 0;
        for (let j = 0; j < i; j++) { const k = pk(p, ps[j]); st.together[k] = (st.together[k] || 0) + 1; }
      });
      set.from = {};
      ps.forEach(p => { const was = st.sets[st.lastSet[p]]; if (was && was.done && was.next[p] == null) was.next[p] = court; });
      ps.forEach(p => { set.from[p] = st.court[p] || 0; st.court[p] = court; st.lastSet[p] = set.id; });
    }

    // the best `size` people from pool, always including `must`
    function choose(pool, must, size) {
      const rest = pool.filter(p => !must.includes(p));
      let best = null, bc = Infinity;
      (function walk(i, pick) {
        if (pick.length === size) {
          const c = cost(pick) + pick.reduce((s, p) => s + 25 * pool.indexOf(p) + 15 * st.games[p], 0);
          if (c < bc - 1e-9) { bc = c; best = [...pick]; }
          return;
        }
        for (let k = i; k < rest.length; k++) walk(k + 1, [...pick, rest[k]]);
      })(0, must.slice(0, size));
      return best;
    }

    /* st.next[c] is who has been told to go to court c next. They're in the queue, but not in line. */
    const cap = () => st.uneven === "five" ? 5 : 4, left = s => s.games.filter(g => g.sa == null).length;
    const on = () => Object.values(st.courts).filter(Boolean), empty = () => st.open.filter(c => !st.courts[c]).sort((x, y) => x - y);
    const line = () => { const told = new Set(Object.values(st.next).flat()); return st.queue.filter(p => !told.has(p)); };
    const short = () => empty().filter(c => st.next[c]);                         // courts with some people on them, waiting for more
    const others = set => on().filter(s => s !== set && st.open.includes(s.court));

    // Is it worth one more game? Only when nobody else is waiting and every other court is still two games or more from done.
    const near = q => q.filter(s => left(s) < 2 && !st.next[s.court]);
    const room = set => Object.keys(st.here).length < 4 * (on().filter(s => s !== set).length + 2) ? [] : empty().filter(c => c !== set.court && !st.next[c]);   // an unused court there are enough people for
    const extra = set => !st.last && set.players.length > 3 && (set.extra || 0) < EXTRA && st.open.includes(set.court) && !st.next[set.court] && !line().length && !short().length && !room(set).length && others(set).length && Math.min(...others(set).map(left)) > 1;

    // a court just finished: decide who stays and who goes, and where
    function split(set) {
      const X = set.court, T = cap(), G = order(set, R.r).filter(p => st.here[p]), m = G.length;
      const came = st.next[X] || [], L = line().filter(p => !G.includes(p)), a = came.length + L.length, wait = short().filter(c => c !== X), busy = others(set);
      // the whole line is one old group: let two people stay on so the groups get mixed up
      if (st.open.includes(X) && m > 3 && !came.length && a > 3 && a < 6 && L.every(p => st.lastSet[p] && st.lastSet[p] === st.lastSet[L[0]])) { st.next[X] = G.slice(0, 2); return; }
      if (!st.open.includes(X) || m < 4 || a > 3 || (!busy.length && !wait.length && !came.length && !room(set).length)) return;   // the line sorts it out
      const soon = near(busy);
      let k = m - (a === 0 || (a === 1 && T === 5 && !came.length && (wait.length || soon.length)) ? 2 : a === 1 ? 3 : Math.min(m - 2, T - a)), D = wait.sort((x, y) => st.next[y].length - st.next[x].length || Math.abs(x - X) - Math.abs(y - X))[0];
      // one more court is about to finish and the rest have only just started: trade in a circle of three, so that court isn't left on its own
      if (D && soon.length === 1 && busy.every(s => s === soon[0] || left(s) > 1) && !st.circle[D]) { st.circle[D] = 1; D = soon[0].court; }
      else if (D) k = Math.max(1, Math.min(k, T - st.next[D].length));
      else {
        if (room(set).length) D = room(set)[0];
        else { const y = busy.filter(s => !st.next[s.court]).sort((x, y) => left(x) - left(y) || Math.abs(x.court - X) - Math.abs(y.court - X) || x.t - y.t)[0]; if (y) D = y.court; }
        if (!D) {                                          // every other court already has people on the way: squeeze in where there's space
          const y = busy.filter(s => st.next[s.court].length < 5).sort((x, y) => st.next[x.court].length - st.next[y.court].length)[0]; if (y) { D = y.court; k = Math.max(1, Math.min(k, 5 - st.next[D].length)); }
        }
      }
      if (!D) return;
      const go = D < X ? G.slice(0, k) : G.slice(m - k);
      st.next[X] = [...came, ...G.filter(p => !go.includes(p)).slice(0, 5 - came.length)]; st.next[D] = [...(st.next[D] || []), ...go];
    }

    function fill(t, force) {
      if (!st.started || st.last) return;                // last round: courts finish what they're playing and nobody new goes on
      const five = st.uneven === "five";
      if (force) {                                       // "don't wait, play again"
        const set = Object.values(st.sets).filter(s => s.done && s.court === force && canStay(st, s)).pop();
        if (set) { for (const c in st.next) { st.next[c] = st.next[c].filter(p => !set.players.includes(p)); if (!st.next[c].length) delete st.next[c]; } seat(force, set.players, t); }
      }
      for (let guard = 0; guard < 60; guard++) {
        for (const c in st.next) { st.next[c] = st.next[c].filter(p => st.queue.includes(p)); if (!st.next[c].length || !st.open.includes(+c)) delete st.next[c]; }
        const wait = short(), here = Object.keys(st.here).length;
        if (wait.length && here < 4 * (on().length + wait.length)) { delete st.next[wait.sort((x, y) => st.next[x].length - st.next[y].length)[0]]; continue; }   // too few people left for this many courts

        const L = line(), T = cap(), own = c => p => { const s = st.sets[st.lastSet[p]]; return !(s && s.court === c && s === just); };
        const c = wait.sort((x, y) => st.next[x].length - st.next[y].length).find(c => st.next[c].length + L.length > 3);
        if (c) { const ps = [...st.next[c], ...L.filter((p, i) => i < 4 - st.next[c].length || own(c)(p))].slice(0, Math.max(T, st.next[c].length)); delete st.next[c]; seat(c, ps, t); continue; }

        const free = empty().filter(c => !st.next[c]), pool = L;
        // someone new walked in and there's an unused court: people waiting on a busy court can go play there right now
        if (free.length && !wait.length && L.length && L.length < 4) {
          const far = Object.keys(st.next).sort((x, y) => st.next[y].length - st.next[x].length).find(c => st.next[c].length + L.length > 3);
          if (far) { delete st.next[far]; continue; }
        }
        if (!free.length || pool.length < 4) break;
        const fresh = pool.filter(p => !(just && just.players.includes(p)));
        if (free.length >= 2 && pool.length >= 8) {       // several courts at once: split by rating, then mix
          const k = Math.min(free.length, Math.floor(pool.length / 4));
          const total = five ? Math.min(pool.length, k * 5) : k * 4;
          const ps = pool.slice(0, total).sort((x, y) => R.r[y] - R.r[x] || (x < y ? -1 : 1));
          const gs = []; let extra = total - 4 * k;
          for (let i = 0, at = 0; i < k; i++) { const n = extra-- > 0 ? 5 : 4; gs.push(ps.slice(at, at + n)); at += n; }
          for (let pass = 0, moved = true; moved && pass < 8; pass++) {
            moved = false;
            for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++)
              for (let x = 0; x < gs[i].length; x++) for (let y = 0; y < gs[j].length; y++) {
                const was = cost(gs[i]) + cost(gs[j]);
                [gs[i][x], gs[j][y]] = [gs[j][y], gs[i][x]];
                if (cost(gs[i]) + cost(gs[j]) < was - 1e-9) moved = true;
                else [gs[i][x], gs[j][y]] = [gs[j][y], gs[i][x]];
              }
          }
          gs.forEach((g, i) => seat(free[i], g, t));
          continue;
        }

        let ps;
        if (fresh.length >= 4) {
          const size = five && pool.length === 5 ? 5 : 4;
          const must = [pool[0], ...pool.slice(1).filter(p => st.skips[p] >= 2)].slice(0, size);
          ps = choose([...new Set([...must, ...fresh.slice(0, 8), ...(size === 5 ? pool : [])])], must, size);
        } else ps = choose(pool, fresh, five ? Math.min(5, pool.length) : 4);
        const cut = Math.max(...ps.map(p => pool.indexOf(p)));
        pool.slice(0, cut).forEach(p => { if (!ps.includes(p)) st.skips[p]++; });
        seat(just && free.includes(just.court) ? just.court : free[0], ps, t);
      }
    }

    let just = null;                                     // the court that finished on this event
    function finish(set) {
      set.done = true; st.courts[set.court] = null; just = set;
      const back = set.players.filter(p => st.here[p]);
      back.sort((x, y) => st.games[x] - st.games[y]);
      st.queue.push(...back); if (st.started && !st.last) split(set);
    }

    const evs = [...events].sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
    // a score that's fixed right away, before anything else happens, counts as if it was entered right the first time, so the moves are right too
    evs.forEach((e, i) => {
      if (e.ty !== "fix" || !validScore(e.a, e.b)) return; let j = i; const same = x => x && (x.ty === "score" || x.ty === "fix") && x.s === e.s && x.g === e.g;
      while (same(evs[j - 1])) j--; for (; j < i; j++) if (evs[j].ty === "score" && evs[j].k === e.k && e.t - evs[j].t < 9e4) { evs[j] = { ...evs[j], a: e.a, b: e.b }; break; }
    });
    for (const e of evs) {
      st.lastT = e.t; just = null;
      if (e.ty === "in") {
        if (!has(e.p) || st.here[e.p]) continue;
        st.here[e.p] = true; st.queue.push(e.p); fill(e.t);
      } else if (e.ty === "out") {
        if (!st.here[e.p]) continue;
        delete st.here[e.p];
        if (st.queue.includes(e.p)) { st.queue = st.queue.filter(p => p !== e.p); fill(e.t); continue; }
        const set = Object.values(st.courts).find(s => s && s.players.includes(e.p));
        if (!set) continue;
        const done = set.games.filter(g => g.sa != null);
        // next in line takes the spot. If nobody is in line, a court of four borrows someone who is waiting to move
        const sub = st.last ? null : line()[0] || (set.players.length === 4 ? (st.next[set.court] || [])[0] || short().flatMap(c => st.next[c])[0] || st.queue[0] : null);
        if (sub) {
          st.queue = st.queue.filter(p => p !== sub); st.skips[sub] = 0; st.lastSet[sub] = set.id; set.from[sub] = st.court[sub] || 0; st.court[sub] = set.court;
          set.players = set.players.map(p => p === e.p ? sub : p);
          set.games = set.games.map(g => g.sa != null ? g : {
            a: g.a.map(p => p === e.p ? sub : p), b: g.b.map(p => p === e.p ? sub : p), ...(g.sit ? { sit: g.sit === e.p ? sub : g.sit } : {})
          });
        } else {
          set.players = set.players.filter(p => p !== e.p);
          if (set.players.length === 4) {               // five down to four: play the pairings still missing
            const been = new Set(done.flatMap(g => [pk(...g.a), pk(...g.b)]));
            const all = rotation(set.players, R.r);
            const left = all.filter(g => !been.has(pk(...g.a)) && !been.has(pk(...g.b)));
            set.games = [...done, ...(left.length ? left : all.slice(0, 1))];
          } else {                                      // three left: back to the front of the line
            set.games = done; set.done = true; st.courts[set.court] = null;
            st.queue.unshift(...set.players);
          }
        }
        fill(e.t);
      } else if (e.ty === "start") { if (!st.started) { st.started = true; fill(e.t); } }
      else if (e.ty === "courts") { st.open = Array.isArray(e.on) ? e.on.filter(c => c >= 1 && c <= MAXC) : courtList(e.n); if (st.last = !!e.last) st.next = {}; fill(e.t); }
      else if (e.ty === "uneven") { st.uneven = e.v === "wait" ? "wait" : "five"; }
      else if (e.ty === "go") fill(e.t, e.c);
      else if (e.ty === "score") {
        const set = st.sets[e.s], g = set && !set.done && set.games[e.g];
        if (!g || g.sa != null || set.games.findIndex(x => x.sa == null) !== e.g || keyOf(g) !== e.k || !validScore(e.a, e.b)) continue;
        g.sa = e.a; g.sb = e.b; g.t = e.t; g.set = set.id; g.i = e.g; g.court = set.court; set.t = e.t;
        st.log.push(g); [...g.a, ...g.b].forEach(p => st.games[p]++);
        R = rate(base, st.log);
        if (e.g === set.games.length - 1) { if (extra(set)) { set.extra = (set.extra || 0) + 1; const all = rotation(set.players, R.r); set.games.push({ ...all[(set.extra - 1) % all.length], extra: true }); } else { finish(set); fill(e.t); } }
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
  const api = { canStay, order, points, directions, TO, MAXC, MIN_GAMES, WINDOW, LEVELS, SAMPLE, replay, rate, rotation, season, improved, keyOf, validScore, rng, guess, pk };
  if (typeof module !== "undefined") module.exports = api; else root.FD = api;
})(typeof self !== "undefined" ? self : this);

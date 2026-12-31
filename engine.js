/* Friday doubles engine: no page code, no database code.
   State is rebuilt by replaying the night's events in time order, so every phone
   works out the same courts. Event types:
   in, out {p} · start · courts {on:[court numbers]} · uneven {v:"five"|"wait"} · go {c: court that shouldn't wait}
   score, fix {s, g, k, a, b}   (set id, game index, player key, points for each team)

   Moving between courts: court 1 is the top court. When two courts have finished,
   the two highest point totals from each play together on the higher court and the
   others play together on the lower one. */
(function (root) {
  const TO = 11, MAXC = 6, MIN_GAMES = 6, WINDOW = 4, HOLD = 1;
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
      if (g.sa == null) return;
      for (const [team, mine, theirs] of [[g.a, g.sa, g.sb], [g.b, g.sb, g.sa]]) for (const p of team) if (v[p]) { v[p].pts += mine; v[p].n++; v[p].w += mine > theirs; }
    });
    return v;
  }
  // best to worst on a finished court: most total points (per game, in case a sub joined late), then wins, then rating
  function order(set, r) {
    const v = points(set), avg = p => v[p].n ? v[p].pts / v[p].n : 5.5, win = p => v[p].n ? v[p].w / v[p].n : 0.5;
    return [...set.players].sort((x, y) => avg(y) - avg(x) || win(y) - win(x) || r[y] - r[x] || (x < y ? -1 : 1));
  }
  // when two finished courts trade: how many the higher one keeps, how many the lower one sends up.
  // If one of them had five players, the other one gets the five next.
  const share = (hi, lo) => ({ keep: hi === 5 && lo === 5 ? 3 : 2, up: lo === 5 && hi !== 5 ? 3 : 2 });

  /* Where everyone on a finished court goes. It's known the moment the last score is in:
     {with: the court they're waiting on, or null, list: [{p, pts, to: up|stay|down|line|gone, court}]} */
  function directions(st, set) {
    const v = points(set), o = order(set, st.r), mate = st.sets[st.mate[set.id]], plan = {};
    if (mate) {
      const ps = o.filter(p => st.queue.includes(p) && st.lastSet[p] === set.id), top = set.court < mate.court;
      const n = top ? share(ps.length, mate.players.length).keep : share(mate.players.length, ps.length).up;
      const hi = Math.min(set.court, mate.court), lo = Math.max(set.court, mate.court);
      ps.forEach((p, i) => { plan[p] = i < n ? hi : lo; });
    }
    return {
      with: mate ? mate.court : null,
      list: o.map(p => {
        const c = set.next[p] != null ? set.next[p] : plan[p];
        return { p, pts: v[p].pts, court: c == null ? null : c, to: !st.here[p] ? "gone" : c == null ? "line" : c === set.court ? "stay" : c < set.court ? "up" : "down" };
      })
    };
  }
  const courtList = c => Array.isArray(c) ? c : Array.from({ length: c || 5 }, (_, i) => i + 1);

  function replay(night, base, events) {
    const st = {
      started: false, open: courtList(night.courts), off: [], court: {}, uneven: night.uneven || "five",
      here: {}, queue: [], courts: {}, sets: {}, log: [], games: {}, count: {}, together: {}, lastSet: {}, skips: {},
      mate: {}, lastT: 0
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
      st.courts[court] = set; st.sets[set.id] = set;
      st.queue = st.queue.filter(p => !ps.includes(p));
      ps.forEach((p, i) => {
        st.skips[p] = 0;
        for (let j = 0; j < i; j++) { const k = pk(p, ps[j]); st.together[k] = (st.together[k] || 0) + 1; }
      });
      set.from = {};
      ps.forEach(p => { const was = st.sets[st.lastSet[p]]; if (was && was.done && was.next[p] == null) was.next[p] = court; });
      ps.forEach(p => { set.from[p] = st.court[p] || 0; st.court[p] = court; st.lastSet[p] = set.id; });
      st.off = st.off.filter(s => s.players.some(p => st.lastSet[p] === s.id && st.queue.includes(p)));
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

    // finished groups still waiting to be placed, best to worst
    const resting = () => st.off.map(s => ({ id: s.id, court: s.court, ps: order(s, R.r).filter(p => st.queue.includes(p) && st.lastSet[p] === s.id) })).filter(g => g.ps.length);

    function fill(t, force) {
      if (!st.started) return;
      const five = st.uneven === "five";
      for (let guard = 0; guard < 60; guard++) {
        const q = st.queue, groups = resting();
        let solo = null;
        if (force) { const g = groups.find(x => x.court === force); if (g) { delete st.mate[g.id]; solo = g.id; } }
        for (const g of groups) {                        // drop a pairing that can no longer happen
          const m = st.sets[st.mate[g.id]]; if (!m) continue;
          const mg = groups.find(x => x.id === m.id);
          if (g.ps.length < 4 || (m.done && !mg) || (mg && mg.ps.length < 4) || !st.open.includes(g.court) || !st.open.includes(m.court)) delete st.mate[g.id];
        }

        // both courts of a pair are done: the two highest totals from each go to the higher court
        const first = groups.find(g => groups.some(x => x.id === st.mate[g.id]));
        if (first) {
          const other = groups.find(x => x.id === st.mate[first.id]);
          const [hi, lo] = first.court < other.court ? [first, other] : [other, first], n = share(hi.ps.length, lo.ps.length);
          const A = [...hi.ps.slice(0, n.keep), ...lo.ps.slice(0, n.up)], B = [...lo.ps.slice(n.up), ...hi.ps.slice(n.keep)];
          const inLine = q.filter(p => !groups.some(g => g.ps.includes(p)));
          if (five) for (const g of [B, A]) if (g.length === 4 && inLine.length) g.push(inLine.shift());
          delete st.mate[first.id];
          seat(hi.court, A, t); seat(lo.court, B, t);
          continue;
        }

        const held = groups.filter(g => st.mate[g.id]), saved = new Set(held.flatMap(g => g.ps));
        const free = st.open.filter(c => !st.courts[c] && !held.some(g => g.court === c)).sort((x, y) => x - y);
        const pool = q.filter(p => !saved.has(p));
        if (!free.length || pool.length < 4) break;
        const rest = groups.filter(g => !st.mate[g.id]), fresh = pool.filter(p => !rest.some(g => g.ps.includes(p)));

        if (!fresh.length && rest.length > 1 && rest[0].court !== rest[1].court && rest[0].ps.length > 3 && rest[1].ps.length > 3 && free.includes(rest[0].court) && free.includes(rest[1].court)) {
          st.mate[rest[0].id] = rest[1].id; continue;
        }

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

        // one group just finished and nobody is in line: pair it with a court on its last game, so everyone
        // on the court can be told where to go right away. If there isn't one, the group plays again.
        if (!fresh.length && rest.length === 1 && rest[0].ps.length > 3 && solo !== rest[0].id && free.includes(rest[0].court)) {
          const taken = new Set(held.map(g => st.mate[g.id]));
          const soon = Object.values(st.courts).filter(s => s && !taken.has(s.id) && st.open.includes(s.court) && s.players.length > 3 && s.games.filter(g => g.sa == null).length <= HOLD).sort((x, y) => x.t - y.t)[0];
          if (soon) { st.mate[rest[0].id] = soon.id; continue; }
        }

        let ps;
        if (fresh.length >= 4) {
          const size = five && pool.length === 5 ? 5 : 4;
          const must = [pool[0], ...pool.slice(1).filter(p => st.skips[p] >= 2)].slice(0, size);
          ps = choose([...new Set([...must, ...fresh.slice(0, 8), ...(size === 5 ? pool : [])])], must, size);
        } else ps = choose(pool, fresh, five ? Math.min(5, pool.length) : 4);
        const cut = Math.max(...ps.map(p => pool.indexOf(p)));
        pool.slice(0, cut).forEach(p => { if (!ps.includes(p)) st.skips[p]++; });
        const own = rest.find(g => g.ps.some(p => ps.includes(p)) && free.includes(g.court));
        seat(own ? own.court : free[0], ps, t);
        force = null;
      }
    }

    function finish(set) {
      set.done = true; st.courts[set.court] = null; st.off.push(set);
      const back = set.players.filter(p => st.here[p]);
      back.sort((x, y) => st.games[x] - st.games[y]);
      st.queue.push(...back);
    }

    const evs = [...events].sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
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
        const done = set.games.filter(g => g.sa != null);
        if (st.queue.length) {                          // next in line takes the spot
          const sub = st.queue.shift(); st.skips[sub] = 0; st.lastSet[sub] = set.id; set.from[sub] = st.court[sub] || 0; st.court[sub] = set.court;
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
      else if (e.ty === "courts") { st.open = Array.isArray(e.on) ? e.on.filter(c => c >= 1 && c <= MAXC) : courtList(e.n); fill(e.t); }
      else if (e.ty === "uneven") { st.uneven = e.v === "wait" ? "wait" : "five"; }
      else if (e.ty === "go") fill(e.t, e.c);
      else if (e.ty === "score") {
        const set = st.sets[e.s], g = set && !set.done && set.games[e.g];
        if (!g || g.sa != null || set.games.findIndex(x => x.sa == null) !== e.g || keyOf(g) !== e.k || !validScore(e.a, e.b)) continue;
        g.sa = e.a; g.sb = e.b; g.t = e.t; g.set = set.id; g.i = e.g; g.court = set.court; set.t = e.t;
        st.log.push(g); [...g.a, ...g.b].forEach(p => st.games[p]++);
        R = rate(base, st.log);
        if (e.g === set.games.length - 1) { finish(set); fill(e.t); }
      } else if (e.ty === "fix") {
        const g = st.log.find(x => x.set === e.s && x.i === e.g);
        if (!g || keyOf(g) !== e.k || !validScore(e.a, e.b)) continue;
        g.sa = e.a; g.sb = e.b; g.fixed = true; R = rate(base, st.log);
      }
    }
    st.r = R.r; st.n = R.n; st.w = R.w; st.held = resting().some(g => st.mate[g.id]);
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
  const api = { order, points, directions, TO, MAXC, MIN_GAMES, WINDOW, LEVELS, SAMPLE, replay, rate, rotation, season, improved, keyOf, validScore, rng, guess, pk };
  if (typeof module !== "undefined") module.exports = api; else root.FD = api;
})(typeof self !== "undefined" ? self : this);

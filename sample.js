/* A made-up club for testing: 24 players, three finished Fridays and one night in progress. */
(function (root) {
  const E = root.FD || require("./engine.js");
  const TRUE_SKILL = { new: 830, some: 1010, lots: 1200 };
  function sampleClub(now) {
    const rand = E.rng(2027), players = {}, truth = {}, nights = {}, events = {};
    E.SAMPLE.forEach(([name, level], i) => {
      const id = "s" + String(i + 1).padStart(2, "0");
      players[id] = { name, level, sample: true };
      truth[id] = TRUE_SKILL[level] + (rand() - 0.5) * 180;
    });
    const ids = Object.keys(players);
    function play(nid, night, who, t, rounds, live) {
      const base = E.season(players, nights).base, evs = []; let n = 0;
      const add = (o, gap) => { t += gap || 20000; evs.push(Object.assign({ id: "e" + String(++n).padStart(4, "0"), t }, o)); };
      who.forEach(p => add({ ty: "in", p })); add({ ty: "start" });
      let S = E.replay(night, base, evs);
      for (let r = 0; r < rounds; r++) {
        for (let c = 1; c <= E.MAXC; c++) {
          const s = S.courts[c]; if (!s || (live && r === rounds - 1 && c % 2)) continue;
          const g = s.games.findIndex(x => x.sa == null); const [a, b] = E.guess(truth, s.games[g], rand);
          add({ ty: "score", s: s.id, g, k: E.keyOf(s.games[g]), a, b }, live ? 95000 : 60000);
          S = E.replay(night, base, evs);
        }
        ids.forEach(p => { truth[p] += live ? 0 : p === "s04" ? 9 : p === "s14" ? 6 : 1; });
      }
      return { S, evs };
    }
    const day = d => { const x = new Date(now); x.setDate(x.getDate() - ((x.getDay() + 2) % 7 || 7) - 7 * (d + 1)); return x; };
    const iso = x => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
    for (let k = 2; k >= 0; k--) {
      const d = day(k), night = { date: iso(d), t: d.getTime(), courts: 5, uneven: "five", v: 4, sample: true };
      const who = ids.filter(() => rand() < 0.86), { S } = play("x", night, who, night.t, 11, false);
      night.final = {}; who.forEach(p => { night.final[p] = { r: Math.round(S.r[p] * 10) / 10, g: S.n[p] }; });
      night.games = S.log.length; nights["sample" + (3 - k)] = night;
    }
    const id = "sampletonight", night = { date: iso(new Date(now)), t: now, courts: 5, uneven: "five", v: 4, sample: true };
    // three people have just walked in and court 5 is free, so whoever tries this out gets a game right away
    const late = ["s08", "s13", "s17"], who = ids.filter(p => !["s01", "s18", "s22", "s23", "s24", ...late].includes(p));
    const { evs } = play(id, night, who, 0, 5, true); let lt = evs[evs.length - 1].t;
    late.forEach((p, i) => evs.push({ id: "z" + i, t: lt += 9000, ty: "in", p }));
    const shift = now - 60000 - evs[evs.length - 1].t; evs.forEach(e => { e.t += shift; });
    night.t = evs[0].t - 1000; nights[id] = night;
    events[id] = {}; evs.forEach(e => { const o = Object.assign({}, e); delete o.id; events[id][e.id] = o; });
    return { players, nights, events, truth };
  }
  if (typeof module !== "undefined") module.exports = sampleClub; else root.sampleClub = sampleClub;
})(typeof self !== "undefined" ? self : this);

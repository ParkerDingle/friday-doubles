/* The world behind the app: one canvas in chunky pixels, plus the name tags on top of it.
   Two places: the court (seen from behind the baseline) and the map (all six from above). */
(function (root) {
  const A = root.ART, still = matchMedia("(prefers-reduced-motion:reduce)");
  const BULBS = [[159,124],[168,126],[177,128],[186,129],[195,130],[204,131],[213,131],[222,131],[231,130],[240,128],[249,127],[258,124],[55,109],[64,113],[73,117],[82,119],[91,122],[100,123],[109,124],[118,125],[127,125],[136,125],[145,124],[154,122],[271,123],[280,124],[289,125],[298,125],[307,125],[316,124],[325,122],[334,120],[343,118],[352,115],[361,111],[370,107]];
  const CX = 210, BASE = 264, FENCE = 172, BAN = 139;      // landmarks in scene.png
  const cv = document.getElementById("cv"), g = cv.getContext("2d"), lab = document.getElementById("lab");
  const bg = new Image(); let s = 3, W = 0, H = 0, top = 100, topTo = 100, ox = 0, st = null, map = null, ground = null, last = 0, t = 0, shake = 0;
  const pos = {}, tags = {}, bits = [];
  let ball = { a: 0, k: 0, from: 0, to: 0 };
  bg.src = "scene.png";

  /* ---- little top-down people for the map ---- */
  const MINI = [["..oooooo..", ".ohhhhhho.", "ohhHhhhhho", "ohssssssho", "ossessesso", ".osssssso.", "..otttTo..", ".sottttTs.", "..oppPPo..", "..owoowo.."], ["..oooooo..", ".ohhhhhho.", "ohhHhhhhho", "ohssssssho", "ossessesso", ".osssssso.", "..otttTo..", ".sottttTs.", "..oppPPo..", "..owooo..."], ["..oooooo..", ".ohhhhhho.", "ohhHhhhhho", "ohssssssho", "ossessesso", ".osssssso.", "..otttTo..", ".sottttTs.", "..oppPPo..", "...ooowo.."]];
  const minis = {};
  function mini(seed, f) {
    const k = seed + f; if (minis[k]) return minis[k]; const L = A.look(seed), c = document.createElement("canvas"); c.width = 10; c.height = 11; const x = c.getContext("2d");
    const hat = L.style === "cap" || L.style === "band", col = { o: "#0b0f2b", h: L.hair[0], H: L.hair[1], s: L.skin[0], e: "#171334", t: L.shirt[0], T: L.shirt[1], p: L.shorts[0], P: L.shorts[1], w: "#fff" };
    MINI[f].forEach((r, j) => { for (let i = 0; i < 10; i++) { let v = col[r[i]]; if (!v) continue; if (hat && (L.style === "cap" ? j < 3 : j === 2) && "hH".includes(r[i])) v = L.band[0]; x.fillStyle = v; x.fillRect(i, j + 1, 1, 1); } });
    if (L.style === "bun" || L.style === "curls") { x.fillStyle = "#0b0f2b"; x.fillRect(3, 0, 4, 1); x.fillStyle = L.hair[0]; x.fillRect(4, 0, 2, 2); }
    if (L.style === "long") { x.fillStyle = L.hair[0]; x.fillRect(0, 5, 1, 2); x.fillRect(9, 5, 1, 2); }
    return minis[k] = c;
  }

  function size() {
    const w = innerWidth, h = root.innerHeight, d = Math.min(3, devicePixelRatio || 1), room = h - (st && st.room || 250);
    let z = Math.min(w / 125, Math.max(room / 118, 2)); if (w > 700) z = Math.min(4, room / 128);
    s = Math.max(1, Math.floor(z * d) / d); W = Math.ceil(w / s); H = Math.ceil(h / s);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; ground = null; } cv.style.width = W * s + "px"; cv.style.height = H * s + "px";
    ox = Math.round(CX - W / 2);
    document.documentElement.style.setProperty("--px", s + "px");
  }

  /* ---- the map ---- */
  const hsh = (x, y) => { let v = Math.imul(x, 374761393) + Math.imul(y, 668265263); v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967296; };
  function layout(line) {
    const wide = innerWidth > 700, cols = wide ? 3 : 2, rows = 6 / cols, hd = Math.ceil(76 / s), per = wide ? 12 : 4, two = line > per && H * s > 640, ft = Math.ceil(66 / s) + (line ? 13 + Math.ceil(18 / s) + (two ? 18 : 0) : 0), gx = wide ? 14 : 5, lb = Math.ceil(25 / s) + 1;
    const cw = Math.min(wide ? 92 : 64, Math.floor((W - gx * (cols + 1)) / cols)), ch = Math.max(38, Math.min(66, Math.floor((H - hd - ft) / rows) - lb - 2)), x0 = Math.floor((W - cols * cw - (cols - 1) * gx) / 2), out = [];
    const py = Math.min(ch + lb + 8, Math.floor((H - hd - ft) / rows));
    for (let i = 0; i < 6; i++) out.push({ x: x0 + (i % cols) * (cw + gx), y: hd + lb + Math.floor(i / cols) * py, w: cw, h: ch });
    return { r: out, line: hd + rows * py + 2, x0, per, show: per * (two ? 2 : 1) };
  }
  function drawGround() {
    ground = document.createElement("canvas"); ground.width = W; ground.height = H; const x = ground.getContext("2d");
    x.fillStyle = "#0f2246"; x.fillRect(0, 0, W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = hsh(i, j); if (v > .985) { x.fillStyle = "#1d3b6b"; x.fillRect(i, j, 1, 1); } else if (v < .02) { x.fillStyle = "#0a1733"; x.fillRect(i, j, 1, 1); } }
    const leaf = (cx, cy, r) => { for (const [dx, k, c] of [[0, 1, "#0b1a33"], [-1, .86, "#133049"], [-2, .6, "#1f4759"], [-3, .3, "#35685f"]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / r, n = .86 + .2 * hsh(cx + (i >> 1), cy + (j >> 1)); if (d < k * n) { x.fillStyle = c; x.fillRect(cx + i + dx, cy + j + dx, 1, 1); } } };
    leaf(4, 2, 15); leaf(W - 34, -3, 13); leaf(W + 2, H - 18, 13); leaf(-2, H - 14, 12); if (W > 200) { leaf(6, H >> 1, 16); leaf(W - 6, (H >> 1) + 14, 17); leaf(W >> 1, -6, 16); }
    for (const c of map.L.r) {
      x.fillStyle = "#0a1733"; x.fillRect(c.x - 2, c.y - 1, c.w + 4, c.h + 4);
    }
  }
  function drawTop(c, i) {
    const m = map.courts[i], on = m.state === "play", dim = m.state === "closed", R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, { x, y, w, h } = c, ln = dim ? "#2b4170" : "#eef4ff", mid = y + (h >> 1), k = Math.round(h * .09);
    R(dim ? "#12264c" : "#1b4a63", x - 2, y - 2, w + 4, h + 4); R(dim ? "#132a55" : on ? "#2a56ad" : "#234a94", x, y, w, h); if (!dim) R(on ? "#4279d0" : "#3563ad", x, mid - k, w, 2 * k);
    R(ln, x, y, w, 1); R(ln, x, y + h - 1, w, 1); R(ln, x, y, 1, h); R(ln, x + w - 1, y, 1, h); R(ln, x, mid - k, w, 1); R(ln, x, mid + k, w, 1); R(ln, x + (w >> 1), y, 1, h / 2 - k); R(ln, x + (w >> 1), mid + k, 1, h / 2 - k);
    if (!dim) { R("#0a174755", x - 2, mid + 1, w + 4, 1); R("#ffffff", x - 2, mid - 1, w + 4, 1); R("#aebbe6", x - 2, mid, w + 4, 1); }
  }

  /* ---- people ---- */
  function want(p, x, y, o) {                               // where someone should be standing now
    let q = pos[p]; if (!q) q = pos[p] = { x: o.x0 ?? x, y: o.y0 ?? y, a: 0 };
    if (o.snap || still.matches) { q.x = x; q.y = y; } if (q.tx !== x || q.ty !== y || o.snap) { q.fx = q.x; q.fy = q.y; q.tx = x; q.ty = y; q.t0 = t; q.d = Math.max(.35, Math.min(1.7, Math.hypot(x - q.x, y - q.y) / (o.speed || 46))); }
    Object.assign(q, { bare: false }, o, { on: true });
  }
  function court(o) {                                       // {far:[p,p], near:[p,p], side, extra:[p], me, won, rest, name(p), room, top}
    const fresh = !st || st.mode !== "court"; st = { ...o, mode: "court" }; size(); topTo = o.head ? FENCE - o.head / s : BASE - (innerHeight - o.room) / s; if (fresh || still.matches) top = topTo;
    for (const p in pos) pos[p].on = false; const put = (p, x, y, e) => want(p, x, y, { snap: fresh || o.snap, speed: 52, ...e });
    if (!o.head) {
      (o.far || []).forEach((p, i) => put(p, CX + (i ? 20 : -20), 186, { side: "far" })); (o.near || []).forEach((p, i) => put(p, CX + (i ? 30 : -30), 249, { side: "near" }));
      if (o.side) put(o.side, CX + 53, 222, { side: "sit" });
      (o.extra || []).slice(0, 12).forEach((p, i) => put(p, CX + [0, -24, 24, -44, 44, -12, 12, -34, 34, 0, -22, 22][i], [246, 249, 249, 246, 246, 228, 228, 226, 226, 186, 187, 187][i], { side: "idle", bare: i > 4 }));
    }
    tagsNow(o); const r = document.documentElement.style; const bt = Math.round((BAN - topTo) * s); r.setProperty("--bt", bt + "px"); document.body.classList.toggle("tight", !o.head && bt < 34); r.setProperty("--bh", Math.round(23 * s) + "px"); hits(o); kick();
  }
  function maps(o) {                                        // {courts:[{state,top,bot,side}], line:[p], name}
    const fresh = !st || st.mode !== "map" || o.snap; st = { ...o, mode: "map", room: 0 }; document.body.classList.remove("tight"); size(); map = { courts: o.courts, L: layout(o.line.length) }; ground = ground && ground.n === o.line.length ? ground : null; if (!ground) { drawGround(); ground.n = o.line.length; }
    for (const p in pos) pos[p].on = false;
    o.courts.forEach((m, i) => { const c = map.L.r[i], put = (p, k, y) => p && want(p, c.x + Math.round(c.w * (k ? .75 : .25)), c.y + y, { snap: fresh, speed: 60, side: "map" }), hf = c.h >> 1, a = Math.max(12, Math.round(hf * .52)); (m.top || []).forEach((p, k) => put(p, k, a)); (m.bot || []).forEach((p, k) => put(p, k, c.h - 8)); if (m.side) want(m.side, c.x + c.w - 6, c.y - 3, { snap: fresh, speed: 60, side: "map", bare: true }); });
    o.line.slice(0, map.L.show).forEach((p, i) => want(p, map.L.x0 + 18 + (i % map.L.per) * 30, map.L.line + 11 + Math.floor(i / map.L.per) * 18, { snap: fresh, speed: 60, side: "map" })); tagsNow(o); hits(o); kick();
  }
  function tagsNow(o) {
    for (const p in tags) if (!pos[p] || !pos[p].on || pos[p].bare) tags[p].hidden = true;
    for (const p in pos) { if (!pos[p].on || pos[p].bare) continue; let e = tags[p]; if (!e) { e = tags[p] = document.createElement("div"); lab.append(e); } e.hidden = false; const n = o.name(p); if (e.textContent !== n) e.textContent = n; e.className = "tg " + pos[p].side + (p === o.me ? " me" : ""); e.style.fontSize = n.length > 9 ? Math.max(.68, 9.5 / n.length) + "em" : ""; }
  }
  function hits(o) {                                        // invisible buttons over the court halves or the six courts
    const box = document.getElementById("hits"), set = (b, x, y, w, h) => { b.style.cssText = `left:${x * s}px;top:${y * s}px;width:${w * s}px;height:${h * s}px`; };
    if (st.mode === "map") map.L.r.forEach((c, i) => { const b = box.children[2 + i], n = box.children[8 + i]; set(b, c.x - 2, c.y - 9, c.w + 4, c.h + 12); set(n, c.x - 1, c.y - Math.ceil(25 / s) - 1, c.w + 2, Math.ceil(25 / s)); });
    else { set(box.children[0], CX - 60 - ox, 158 - topTo, 120, 46); set(box.children[1], CX - 62 - ox, 206 - topTo, 124, 56); }
  }

  /* ---- drawing ---- */
  function step(q) { const k = Math.min(1, (t - q.t0) / q.d), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; q.x = q.fx + (q.tx - q.fx) * e; q.y = q.fy + (q.ty - q.fy) * e; return k < 1; }
  function person(p, q, ph) {
    const mv = step(q), x = Math.round(q.x), y = Math.round(q.y), fr = Math.floor(t * 8) % 2;
    if (st.mode === "map") { g.fillStyle = "#0a174766"; g.fillRect(x - 3, y - 1, 6, 2); g.drawImage(mini(q.look || p, mv ? 1 + fr : 0), x - 5, y - 11 - (mv && fr ? 1 : 0)); return; }
    const won = st.won && st.won === q.side, lost = st.won && !won, up = q.ty < q.fy - 3; let pose = q.side === "near" ? "b" : "f", dy = 0;
    if (mv) { pose = (up ? "x" : "w") + fr; } else if (won) { pose = "c"; dy = still.matches ? 0 : -Math.abs(Math.round(Math.sin(t * 7 + ph) * 3)); } else if (!still.matches) dy = Math.sin(t * 2.6 + ph * 1.7) > .3 ? -1 : 0;
    if (q.hit && t - q.hit < .22) dy -= 2;
    const X = x - ox, Y = Math.round(y - top); g.fillStyle = "#07103455"; g.fillRect(X - 6, Y - 2, 12, 3); g.fillRect(X - 4, Y + 1, 8, 1);
    if (lost) g.globalAlpha = .6; g.drawImage(A.sprite(st.look(p), pose), X - 9, Y - 29 + dy); g.globalAlpha = 1;
  }
  function rally(dt) {                                      // a ball keeps going back and forth while the game is on
    const F = [...(st.far || []).map(p => pos[p]), ...(st.near || []).map(p => pos[p])]; if (F.length < 4 || F.some(q => !q || t < q.t0 + q.d)) return;
    ball.k += dt / 1.05; if (ball.k >= 1) { ball.k = 0; ball.from = ball.to; const side = ball.from < 2 ? 2 : 0; ball.to = side + (Math.random() < .5 ? 0 : 1); if (F[ball.from]) F[ball.from].hit = t; ball.h = 14 + Math.random() * 12; }
    const a = F[ball.from], b = F[ball.to], k = ball.k, x = a.x + 6 + (b.x - a.x) * k, y = a.y - 8 + (b.y - a.y) * k, z = 4 * (ball.h || 16) * k * (1 - k), r = y > 215 ? 3 : 2;
    g.fillStyle = "#07103455"; g.fillRect(Math.round(x - ox), Math.round(y + 7 - top), r, 1); g.fillStyle = "#f4ff8a"; g.fillRect(Math.round(x - ox), Math.round(y - z - top), r, r); g.fillStyle = "#c7d94a"; g.fillRect(Math.round(x - ox) + r - 1, Math.round(y - z - top) + r - 1, 1, 1);
  }
  function party(side) { if (still.matches) return; const y = side === "far" ? 165 : 220; for (let i = 0; i < 54; i++) bits.push({ x: CX + (Math.random() - .5) * 90, y: y - Math.random() * 14, vx: (Math.random() - .5) * 40, vy: -30 - Math.random() * 50, c: ["#f3cf7a", "#fff", "#59b4ee", "#ef8fb4", "#5fc3a6"][i % 5], l: 1.6 }); }
  function frame(now) {
    raf = 0; if (document.hidden || !st) return; const dt = Math.min(.1, (now - last) / 1000 || 0); if (now - last < 30) { raf = requestAnimationFrame(frame); return; } last = now; t += dt;
    g.imageSmoothingEnabled = false;
    if (st.mode === "map") {
      if (!ground) { drawGround(); ground.n = st.line.length; } g.drawImage(ground, 0, 0); map.L.r.forEach(drawTop);
      for (const [p, q] of Object.entries(pos).filter(e => e[1].on).sort((a, b) => a[1].y - b[1].y)) { q.look = st.look(p); person(p, q, 0); }
    } else {
      top += (topTo - top) * Math.min(1, dt * 9); if (Math.abs(topTo - top) < .4) top = topTo; const T = Math.round(top);
      g.fillStyle = "#0a1531"; g.fillRect(0, 0, W, H); if (T < 0) { g.fillStyle = "#070b24"; g.fillRect(0, 0, W, -T); } if (bg.complete) g.drawImage(bg, ox, T, W, H, 0, 0, W, H);
      if (!still.matches) for (let i = 0; i < BULBS.length; i++) if (Math.sin(t * 1.7 + i * 2.4) > .82) { g.fillStyle = "#8a6a4a"; g.fillRect(BULBS[i][0] - ox, BULBS[i][1] - T, 1, 3); }
      if (!st.head) {
        const all = Object.entries(pos).filter(e => e[1].on).sort((a, b) => a[1].y - b[1].y); let net = false;
        all.forEach(([p, q], i) => { if (!net && q.y > 206) { net = true; if (bg.complete) g.drawImage(bg, CX - 60, 193, 120, 14, CX - 60 - ox, 193 - T, 120, 14); } person(p, q, A.hash(p) % 7); });
        if (!st.won && !st.rest && !still.matches) rally(dt);
        const glow = (n, a) => { g.globalAlpha = a; g.fillStyle = "#f3cf7a"; for (let y = n ? 207 : 174; y < (n ? 258 : 195); y++) { const w = 41 + (y - 174) / 84 * 19; g.fillRect(Math.round(CX - w - ox), y - T, Math.round(w * 2), 1); } g.globalAlpha = 1; };
        if (st.ask && !still.matches) { const v = Math.sin(t * 1.9); glow(v > 0, .2 * Math.max(0, Math.abs(v) - .35)); }
        if (st.won) glow(st.won === "near", .16 + .06 * Math.sin(t * 5));
        for (let i = bits.length; i--;) { const b = bits[i]; b.l -= dt; b.vy += 90 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.l < 0) { bits.splice(i, 1); continue; } g.fillStyle = b.c; g.fillRect(Math.round(b.x - ox), Math.round(b.y - T), 2, Math.sin(t * 14 + i) > 0 ? 2 : 1); }
      }
    }
    for (const p in tags) { const q = pos[p]; if (tags[p].hidden || !q) continue; const m = st.mode === "map", x = m ? q.x : q.x - ox, y = m ? q.y : q.y - top; tags[p].style.transform = `translate(${(x * s).toFixed(1)}px,${((y + 1) * s).toFixed(1)}px)`; }
    raf = requestAnimationFrame(frame);
  }
  let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  document.addEventListener("visibilitychange", kick); bg.onload = kick;
  root.SCENE = { court, maps, party, scale: () => s, mini };
})(self);

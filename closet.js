/* The closet: a full screen where someone builds their own player. The camera moves in on whatever is being changed,
   and the part that changed lights up. CLOSET.open({code, name, fresh, save(code) -> Promise<bool>, leave(go)}) */
(function (root) {
  const A = root.ART, L = A.LISTS, $ = i => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)"), OPT = Object.fromEntries(A.SLOTS);
  // thumbnails: x, y, width, height on the character, and how big each pixel is drawn
  const HEAD = [4, 0, 28, 27, 3], EYE = [9, 13, 18, 14, 4], FULL = [0, 0, 36, 46, 2];
  // cam: what the camera looks at (x, y) and how many character pixels tall the view is
  const TABS = [
    { n: "Skin", g: [["skin", HEAD, { hat: 0, suit: 0, eyes: 0 }]], cam: [18, 23, 38], off: { hat: 0, suit: 0 } },
    { n: "Hair", g: [["hair", HEAD, { hat: 0, suit: 0 }, ["hair"]]], c: "hairc", cam: [18, 18, 34], off: { hat: 0, suit: 0 } },
    { n: "Eyes", g: [["look", EYE, { eyes: 0, hat: 0, suit: 0 }], ["eyes", EYE, { hat: 0, suit: 0 }, 0, "Glasses"]], cam: [18, 20, 22] },
    { n: "Mouth", g: [["mouth", EYE, { beard: 0, hat: 0, suit: 0 }], ["beard", [6, 16, 24, 23, 3], { suit: 0 }, 0, "Beard"], ["mark", EYE, { beard: 0, hat: 0, suit: 0 }, 0, "Extras"]], c: "hairc", when: () => c.beard > 0, cam: [18, 23, 23] },
    { n: "Hat", g: [["hat", HEAD, 0, ["hat"]]], c: "hatc", when: () => c.hat && !L.HATS[c.hat][3], cam: [18, 14, 32] },
    { n: "Suit", g: [["suit", FULL, { hat: 0, back: 0 }]], c: "topc", when: () => c.suit && L.SUITS[c.suit][1].color, cam: [18, 23, 50] },
    { n: "Top", g: [["top", [6, 23, 24, 16, 3], { suit: 0 }, ["top"]]], c: "topc", cam: [18, 31, 25] },
    { n: "Legs", g: [["bot", [7, 32, 22, 14, 3], { suit: 0, kicks: 9 }, ["bot"]]], c: "botc", cam: [18, 37, 20] },
    { n: "Shoes", g: [["kicks", [8, 34, 20, 12, 4], { suit: 0, bot: 0 }, ["kicks"]]], c: "shoe", cam: [18, 38, 18] },
    { n: "Paddle", g: [["tool", [23, 14, 13, 25, 3], { suit: 0, back: 0 }, ["tool"]]], c: "pad", when: () => !L.TOOLS[c.tool][2], cam: [23, 27, 30] },
    { n: "Back", g: [["back", [0, 13, 36, 32, 2], { hair: 11, hat: 0, suit: 0 }, ["back"]]], c: "backc", when: () => c.back && !L.BACK[c.back][3], cam: [18, 24, 46], back: true },
    { n: "Friend", g: [["pal", [0, 29, 12, 17, 4]]], cam: [10, 36, 23] },
    { n: "Magic", g: [["magic", [-2, -3, 40, 50, 2]]], cam: [18, 22, 54] },
    { n: "Dance", g: [["move", [-2, -3, 40, 50, 2]]], cam: [18, 21, 58], dance: true }
  ];
  let c = null, start = "", tab = 0, back = false, o = null, raf = 0, t = 0, last = 0, hop = -9, cheer = 0, flash = null, bits = [], room = null, cam = null, W = 0, H = 0, d = 1, lastThumb = 0, spin = 0, wide = false;   // wide: step back and show the whole outfit
  const cv = $("ccv"), g = cv.getContext("2d"), code = () => A.encode(c), shown = () => A.encode({ ...c, ...(wide ? 0 : TABS[tab].off) });

  /* ---- the wardrobe behind them. Flat and plain, so the person stands out ---- */
  const RX = -62, RY = -30;                              // where the room's top left corner is, in character pixels
  function build() {
    const b = cv.parentNode.getBoundingClientRect(); d = Math.min(3, devicePixelRatio || 1); W = cv.width = Math.round(b.width * d); H = cv.height = Math.round(b.height * d); cv.style.width = b.width + "px"; cv.style.height = b.height + "px"; if (room) return;
    room = document.createElement("canvas"); room.width = 160; room.height = 110; const x = room.getContext("2d"), R = (v, a, b, w, h) => { x.fillStyle = v; x.fillRect(a - RX, b - RY, w, h); };
    R("#1a2a68", RX, RY, 160, 110); for (let i = RX; i < 100; i += 12) R("#16245c", i, RY, 1, 71); R("#5b3a2c", RX, 41, 160, 40); for (let j = 46; j < 80; j += 5) R("#4b2e25", RX, j, 160, 1);
    R("#0b0f2b", -9, -9, 54, 51); R("#9a6236", -8, -8, 52, 49); R("#2f4f9f", -5, -5, 46, 45); R("#c9a25a", -5, -2, 46, 1);
    const hang = (a, v) => { R("#0b0f2b", a - 1, 0, 6, 12); R(v, a, 1, 4, 10); R("#2f4f9f", a + 1, 1, 2, 1); }; hang(-3, "#a83f42"); hang(35, "#7d63b8");
    for (const a of [-23, 46]) { R("#0b0f2b", a - 1, -9, 15, 52); R("#a86f40", a, -8, 13, 50); R("#8d5630", a + 2, -5, 9, 19); R("#8d5630", a + 2, 18, 9, 20); R("#f2c14e", a < 0 ? a + 11 : a + 1, 15, 1, 3); }
    R("#0b0f2b", -4, 41, 44, 7); R("#24408f", -3, 42, 42, 5); for (let i = -3; i < 39; i += 4) R("#dfb65b", i, 42, 2, 5);
  }
  const target = () => { const [x, y, h] = wide ? [18, 22, cheer > 0 ? 58 : 50] : TABS[tab].cam, z = Math.max(1, Math.floor(Math.min(H / h, W / 40 * (h < 34 ? 1.35 : 1)))); return { x, y, z }; };
  function frame(now) {
    raf = 0; if ($("closet").hidden) return; const dt = Math.min(.1, (now - last) / 1000 || 0); if (now - last < 24) { raf = requestAnimationFrame(frame); return; } last = now; t += dt; if (cheer > 0) cheer -= dt; if (todo.length) work(9);
    const T = target(), T1 = TABS[tab]; if (!cam || still.matches) cam = T; else { const k = Math.min(1, dt * 9); for (const q of ["x", "y", "z"]) cam[q] += (T[q] - cam[q]) * k; if (Math.abs(cam.z - T.z) < .15) cam = T; }
    const z = cam.z, ax = Math.round(W / 2 - cam.x * z), ay = Math.round(H / 2 - cam.y * z); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = "#0a0f2b"; g.fillRect(0, 0, W, H); g.setTransform(z, 0, 0, z, ax, ay); g.drawImage(room, RX, RY);
    const k = shown(), h = t - hop, dance = !still.matches && (cheer > 0 || T1.dance) ? A.dance(c.move, t) : null, pose = cheer > 0 && still.matches ? "c" : back ? "b" : "f", dy = still.matches ? 0 : h < .3 ? -Math.round(Math.sin(h / .3 * Math.PI) * 3) : Math.sin(t * 2.6) > .3 ? -1 : 0, pal = A.pal(c.pal);
    g.fillStyle = "#07103488"; g.fillRect(8, 43, 20, 2); if (!still.matches) A.magic(g, c.magic, 18, 44, t, 1, false); if (pal) g.drawImage(pal, 0, Math.sin(t * 3) > .5 ? -1 : 0);
    if (dance) { g.save(); g.translate(18 + dance.x, 28 + dance.y); g.rotate(dance.r * Math.PI / 2); g.scale(dance.sx * dance.k, dance.k); g.drawImage(A.sprite(k, dance.pose), -18, -28 - (dance.k - 1) * 8); g.restore(); }
    else { g.drawImage(A.sprite(k, pose), 0, dy); if (flash && t - flash.t < .45 && flash.back === back) { g.globalAlpha = 1 - (t - flash.t) / .45; g.drawImage(flash.c, 0, dy); g.globalAlpha = 1; } }
    if (!still.matches) A.magic(g, c.magic, 18, 44, t, 1, true);
    for (let i = bits.length; i--;) { const b = bits[i]; b.l -= dt; b.y += b.v * dt; b.v += 40 * dt; b.x += b.u * dt; if (b.l < 0) { bits.splice(i, 1); continue; } g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
    if (now - lastThumb > 90 && !still.matches && ["Magic", "Dance"].includes(T1.n)) { lastThumb = now; live(); }
    raf = requestAnimationFrame(frame);
  }
  const pop = (x, y) => bits.push({ x, y, u: (Math.random() - .5) * 26, v: -9 - Math.random() * 17, l: .4 + Math.random() * .4, s: 1, c: ["#f3cf7a", "#fff", "#59b4ee", "#ef8fb4"][bits.length % 4] });
  // light up exactly the pixels that are different from before
  function changed(a, b) {
    if (a === b) return; const p = back ? "b" : "f", q = [a, b].map(k => A.sprite(k, p).getContext("2d").getImageData(0, 0, A.W, A.H)), m = document.createElement("canvas"), hit = []; m.width = A.W; m.height = A.H; const x = m.getContext("2d"), out = x.createImageData(A.W, A.H);
    for (let i = 0; i < out.data.length; i += 4) if (q[0].data[i] !== q[1].data[i] || q[0].data[i + 1] !== q[1].data[i + 1] || q[0].data[i + 2] !== q[1].data[i + 2] || q[0].data[i + 3] !== q[1].data[i + 3]) { if (q[1].data[i + 3]) { out.data[i] = out.data[i + 1] = 255; out.data[i + 2] = 235; out.data[i + 3] = 255; } hit.push(i / 4); }
    x.putImageData(out, 0, 0); flash = { c: m, t, back }; hop = t; if (!still.matches) for (let i = 0; i < Math.min(22, hit.length); i++) { const n = hit[Math.random() * hit.length | 0]; pop(n % A.W, n / A.W | 0); }
  }

  /* ---- what you can pick ---- */
  function draw(keep) {
    const T = TABS[tab], y = $("cgrid").scrollTop, colors = T.c && (!T.when || T.when());
    if (!$("ctabs").children.length) $("ctabs").innerHTML = TABS.map((q, i) => `<button role="tab" id="ct-${i}" data-ctab="${i}">${q.n}</button>`).join("");
    [...$("ctabs").children].forEach((b, i) => b.setAttribute("aria-selected", i === tab));
    $("ccol").hidden = !colors; if (colors && $("ccol").dataset.k !== T.c) { $("ccol").dataset.k = T.c; $("ccol").innerHTML = OPT[T.c].map((x, i) => `<button data-cset="${T.c}:${i}" aria-label="${x[0]}" title="${x[0]}"><canvas width="12" height="12"></canvas></button>`).join(""); [...$("ccol").children].forEach((b, i) => { const q = b.firstChild.getContext("2d"), f = A.swatch(OPT[T.c][i]); for (let m = 0; m < 12; m++) for (let n = 0; n < 12; n++) { q.fillStyle = f(n + 12, m + 12, n / 11, m / 11); q.fillRect(n, m, 1, 1); } }); }
    if ($("cgrid").dataset.k !== T.n) { $("cgrid").dataset.k = T.n; $("cgrid").innerHTML = T.g.map(([k, v, , , label]) => `${label ? `<h3>${label}</h3>` : ""}<div class="cg" role="group" aria-label="${label || T.n}">${OPT[k].map((x, i) => `<button data-cset="${k}:${i}" aria-label="${x[0]}" title="${x[0]}"><canvas width="${v[2]}" height="${v[3]}" style="width:${v[2] * v[4]}px;height:${v[3] * v[4]}px"></canvas>${i === 0 && /^No/.test(x[0]) ? "<b>None</b>" : ""}</button>`).join("")}</div>`).join(""); }
    if (keep) $("cgrid").scrollTop = y; thumbs(); press();
  }
  const each = f => $("cgrid").querySelectorAll("[data-cset]").forEach(b => { const [k, i] = b.dataset.cset.split(":"); f(b, k, +i, TABS[tab].g.find(q => q[0] === k)); });
  let todo = [];
  function thumbs() {                                    // each choice is drawn on your own character, with everything else faded. A few at a time, so taps stay quick
    todo = []; if (["Magic", "Dance"].includes(TABS[tab].n)) return live(); const p = TABS[tab].back ? "b" : "f";
    each((b, k, i, [, v, skip, only]) => { const f = () => { const x = b.firstChild.getContext("2d"); x.clearRect(0, 0, v[2], v[3]); if (k === "pal") { const q = A.pal(i); if (q) x.drawImage(q, -v[0], -v[1]); return; } x.drawImage(A.item(A.encode({ ...c, ...skip, [k]: i }), p, i || !["hat", "back"].includes(k) ? only || null : [], 0), -v[0], -v[1]); }; todo.push(f); });
    work(14);
  }
  const work = ms => { const e = performance.now() + ms; while (todo.length && performance.now() < e) todo.shift()(); };
  function live() {
    const s = A.sprite(code(), "f"); each((b, k, i, [, v]) => { const x = b.firstChild.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, v[2], v[3]); x.translate(-v[0], -v[1]); if (k === "magic") { A.magic(x, i, 18, 44, t, 1, false); x.globalAlpha = .55; x.drawImage(s, 0, 0); x.globalAlpha = 1; A.magic(x, i, 18, 44, t, 1, true); return; } const m = A.dance(i, t); x.translate(18 + m.x, 28 + m.y); x.rotate(m.r * Math.PI / 2); x.scale(m.sx * m.k, m.k); x.drawImage(A.sprite(code(), m.pose), -18, -28 - (m.k - 1) * 8); });
  }
  function press() {
    document.querySelectorAll("#closet [data-cset]").forEach(b => { const [k, i] = b.dataset.cset.split(":"); b.setAttribute("aria-pressed", c[k] === +i); });
    const k = TABS[tab].g[0][0]; $("cwhat").textContent = OPT[k][c[k]][0];
  }
  function set(k, i, b) {
    wide = false; clearTimeout(spin); const was = shown(), T = TABS[tab], col = T.c && (!T.when || T.when()), off = c.suit; if (c[k] === i && !(off && (k === "top" || k === "bot"))) return; c[k] = i; if ((k === "top" || k === "bot") && off) c.suit = 0;
    if ((T.c && (!T.when || T.when())) !== col) draw(true); else { if (T.c === k || T.g.length > 1 || off !== c.suit) thumbs(); press(); } $("cwhat").textContent = OPT[k][i][0]; changed(was, shown());
    if (b && b.closest("#ccol")) b.scrollIntoView({ block: "nearest", inline: "center", behavior: still.matches ? "auto" : "smooth" });
  }
  function go(i, focus) { tab = i; wide = false; back = !!TABS[i].back; flash = null; draw(); $("cgrid").scrollTop = 0; const b = $("ct-" + i); if (focus) b.focus({ preventScroll: true }); const s = $("ccol").querySelector("[aria-pressed=true]"); if (s) s.scrollIntoView({ block: "nearest", inline: "center" }); }
  function open(opts) {
    o = opts; c = { ...A.choices(o.code) }; start = o.fresh ? "" : code(); cheer = 0; bits = []; cam = null; $("cname").textContent = o.name + "'s closet"; $("csave").disabled = false; $("closet").hidden = false; $("cgrid").dataset.k = ""; go(0); build(); if (!raf) raf = requestAnimationFrame(frame);
  }
  const close = () => { $("closet").hidden = true; o = null; clearTimeout(spin); };
  function shuffle(n) {                                  // like a slot machine: a few quick outfits, then the real one
    wide = true; back = false; const was = code(); c = A.surprise(); if (n > 0) { hop = t; spin = setTimeout(() => o && shuffle(n - 1), 55 + (7 - n) * 14); return; } changed(was, code()); if (!still.matches) for (let i = 0; i < 30; i++) pop(5 + Math.random() * 26, 7 + Math.random() * 34); draw(true); $("cwhat").textContent = "Ta-da!";
  }
  $("closet").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || b.disabled || !o) return; const q = b.dataset;
    if (q.ctab) go(+q.ctab, true);
    else if (q.cset) { const [k, i] = q.cset.split(":"); set(k, +i, b); }
    else if (b.id === "cturn") { back = !back; flash = null; hop = t; }
    else if (b.id === "crand") { clearTimeout(spin); shuffle(still.matches ? 0 : 7); }
    else if (b.id === "cx") { if (start && code() !== start) o.leave(close); else close(); }
    else if (b.id === "csave") { b.disabled = true; clearTimeout(spin); const w = o; if (await w.save(code())) { back = false; wide = true; cheer = 1.3; $("cwhat").textContent = "Looking good!"; for (let i = 0; i < 40 && !still.matches; i++) pop(4 + Math.random() * 28, 7 + Math.random() * 34); setTimeout(() => o === w && close(), still.matches ? 0 : 1200); } else b.disabled = false; }
  });
  $("ctabs").addEventListener("keydown", e => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (s) { e.preventDefault(); go((tab + s + TABS.length) % TABS.length, true); } });
  addEventListener("resize", () => { if (o) build(); });
  root.CLOSET = { open, isOpen: () => !!o };
})(self);

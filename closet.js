/* The closet: a full screen where someone builds their own player. The camera moves in on whatever is being changed,
   and the part that changed lights up. CLOSET.open({code, name, fresh, save(code) -> Promise<bool>, leave(go)}) */
(function (root) {
  const A = root.ART, L = A.LISTS, $ = i => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)"), OPT = Object.fromEntries(A.SLOTS);
  // thumbnails: x, y, width, height on the character, and how big each pixel is drawn
  const HEAD = [5, 0, 42, 40, 2], EYE = [13, 20, 25, 20, 3], FULL = [0, 0, 52, 68, 1.5];
  // cam: what the camera looks at (x, y) and how many character pixels tall the view is
  const TABS = [
    { n: "Skin", g: [["skin", HEAD, { hat: 0, suit: 0, eyes: 0 }]], cam: [25.5, 34, 58], off: { hat: 0, suit: 0 } },
    { n: "Hair", g: [["hair", HEAD, { hat: 0, suit: 0 }, ["hair"]]], c: "hairc", cam: [25.5, 28, 50], off: { hat: 0, suit: 0 } },
    { n: "Eyes", g: [["look", EYE, { eyes: 0, hat: 0, suit: 0 }], ["eyes", EYE, { hat: 0, suit: 0 }, 0, "Glasses"]], cam: [25.5, 29, 32] },
    { n: "Mouth", g: [["mouth", EYE, { beard: 0, hat: 0, suit: 0 }], ["beard", [9, 24, 34, 34, 2], { suit: 0 }, 0, "Beard"], ["mark", EYE, { beard: 0, hat: 0, suit: 0 }, 0, "Extras"]], c: "hairc", when: () => c.beard > 0, cam: [25.5, 33, 34] },
    { n: "Hat", g: [["hat", HEAD, 0, ["hat"]]], c: "hatc", when: () => c.hat && !L.HATS[c.hat][3], cam: [25.5, 22, 48] },
    { n: "Suit", g: [["suit", FULL, { hat: 0, back: 0 }]], c: "topc", when: () => c.suit && L.SUITS[c.suit][1].color, cam: [25.5, 34, 76] },
    { n: "Top", g: [["top", [9, 34, 34, 24, 2.5], { suit: 0 }, ["top"]]], c: "topc", cam: [25.5, 45, 38] },
    { n: "Legs", g: [["bot", [10, 47, 32, 21, 2.5], { suit: 0, kicks: 9 }, ["bot"]]], c: "botc", cam: [25.5, 56, 32] },
    { n: "Shoes", g: [["kicks", [11, 49, 30, 19, 2.5], { suit: 0, bot: 0 }, ["kicks"]]], c: "shoe", cam: [25.5, 57, 28] },
    { n: "Paddle", g: [["tool", [34, 21, 18, 36, 2], { suit: 0, back: 0 }, ["tool"]]], c: "pad", when: () => !L.TOOLS[c.tool][2], cam: [33, 40, 46] },
    { n: "Back", g: [["back", [0, 20, 52, 48, 1.5], { hair: 11, hat: 0, suit: 0 }, ["back"]]], c: "backc", when: () => c.back && !L.BACK[c.back][3], cam: [25.5, 36, 68], back: true },
    { n: "Friend", g: [["pal", [0, 43, 17, 25, 3]]], cam: [14, 54, 34] },
    { n: "Magic", g: [["magic", [-6, -4, 64, 74, 1.25]]], cam: [25.5, 33, 80] },
    { n: "Dance", g: [["move", [-6, -4, 64, 74, 1.25]]], cam: [25.5, 31, 88], dance: true }
  ];
  let c = null, start = "", tab = 0, back = false, o = null, raf = 0, t = 0, last = 0, hop = -9, cheer = 0, flash = null, bits = [], room = null, cam = null, W = 0, H = 0, d = 1, lastThumb = 0, spin = 0, wide = false;   // wide: step back and show the whole outfit
  const cv = $("ccv"), g = cv.getContext("2d"), code = () => A.encode(c), shown = () => A.encode({ ...c, ...(wide ? 0 : TABS[tab].off) });

  /* ---- a vanity mirror to stand in front of. Kept plain and dark so the person stands out ---- */
  const RX = -90, RY = -44;                              // where the room's top left corner is, in character pixels
  function build() {
    const b = cv.parentNode.getBoundingClientRect(); d = Math.min(3, devicePixelRatio || 1); W = cv.width = Math.round(b.width * d); H = cv.height = Math.round(b.height * d); cv.style.width = b.width + "px"; cv.style.height = b.height + "px"; if (room) return;
    room = document.createElement("canvas"); room.width = 232; room.height = 170; const x = room.getContext("2d"), R = (v, a, b, w, h) => { x.fillStyle = v; x.fillRect(a - RX, b - RY, w, h); }, E = (v, cx, cy, rx, ry) => { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2)); R(v, Math.round(cx - w), cy + j, w * 2, 1); } };
    R("#101b4b", RX, RY, 232, 170); for (let i = RX; i < 142; i += 13) R("#142258", i, RY, 6, 110);
    R("#0a1238", RX, 62, 232, 3); R("#3b2a3f", RX, 65, 232, 70); for (let j = 71; j < 130; j += 6) R("#32233a", RX, j, 232, 1);
    // frame, glass, bulbs
    R("#0a0f2b", -15, -31, 81, 95); R("#a9793a", -14, -30, 79, 93); R("#d9ab55", -14, -30, 79, 2); R("#7d5628", -14, 61, 79, 2); R("#0a0f2b", -8, -24, 67, 86); R("#24408c", -7, -23, 65, 84);
    E("#2b4b9f", 25, 22, 31, 42); E("#3357b3", 25, 26, 25, 36); for (const q of [0, 6]) for (let j = 0; j < 30; j++) R("#ffffff14", -4 + j / 2 + q | 0, 6 - j, q ? 2 : 3, 1);
    for (let j = -24; j < 60; j += 12) for (const a of [-13, 60]) { R("#f3cf7a55", a - 1, j - 1, 6, 6); R("#fff0b8", a, j, 4, 4); R("#ffffff", a, j, 2, 2); } for (let a = 0; a < 52; a += 12) { R("#f3cf7a55", a - 1, -30, 6, 6); R("#fff0b8", a, -29, 4, 4); R("#ffffff", a, -29, 2, 2); }
    // curtains either side and a rug
    for (const [a, w] of [[-90, 58], [84, 58]]) { for (let i = 0; i < w; i++) R(["#1c2f78", "#223a8f", "#1c2f78", "#16255f", "#111c4c"][(i / 3 | 0) % 5], a + i, RY, 1, 106); R("#b8833a", a, 58, w, 3); }
    E("#0a0f2b", 25, 68, 40, 8); E("#d9ab55", 25, 67, 39, 7); E("#24408f", 25, 67, 36, 5);
  }
  const target = () => { const [x, y, h] = wide ? [25.5, 32, cheer > 0 ? 88 : 74] : TABS[tab].cam, z = Math.max(1, Math.floor(Math.min(H / h, W / 60 * (h < 50 ? 1.35 : 1)))); return { x, y, z }; };
  function frame(now) {
    raf = 0; if ($("closet").hidden) return; const dt = Math.min(.1, (now - last) / 1000 || 0); if (now - last < 24) { raf = requestAnimationFrame(frame); return; } last = now; t += dt; if (cheer > 0) cheer -= dt; if (todo.length) work(9);
    const T = target(), T1 = TABS[tab]; if (!cam || still.matches) cam = T; else { const k = Math.min(1, dt * 9); for (const q of ["x", "y", "z"]) cam[q] += (T[q] - cam[q]) * k; if (Math.abs(cam.z - T.z) < .15) cam = T; }
    const z = cam.z, ax = Math.round(W / 2 - cam.x * z), ay = Math.round(H / 2 - cam.y * z); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = "#0a0f2b"; g.fillRect(0, 0, W, H); g.setTransform(z, 0, 0, z, ax, ay); g.drawImage(room, RX, RY);
    const k = shown(), h = t - hop, dance = !still.matches && (cheer > 0 || T1.dance) ? A.dance(c.move, t) : null, pose = cheer > 0 && still.matches ? "c" : back ? "b" : "f", dy = still.matches ? 0 : h < .3 ? -Math.round(Math.sin(h / .3 * Math.PI) * 3) : Math.sin(t * 2.6) > .3 ? -1 : 0, pal = A.pal(c.pal);
    g.fillStyle = "#07103488"; g.fillRect(12, 65, 28, 3); if (!still.matches) A.magic(g, c.magic, 25.5, 66, t, 1, false); if (pal) g.drawImage(pal, 0, Math.sin(t * 3) > .5 ? -1 : 0);
    if (dance) { g.save(); g.translate(26 + dance.x, 42 + dance.y); g.rotate(dance.r * Math.PI / 2); g.scale(dance.sx * dance.k, dance.k); g.drawImage(A.sprite(k, dance.pose), -26, -42 - (dance.k - 1) * 12); g.restore(); }
    else { g.drawImage(A.sprite(k, pose), 0, dy); if (flash && t - flash.t < .45 && flash.back === back) { g.globalAlpha = 1 - (t - flash.t) / .45; g.drawImage(flash.c, 0, dy); g.globalAlpha = 1; } }
    if (!still.matches) A.magic(g, c.magic, 25.5, 66, t, 1, true);
    for (let i = bits.length; i--;) { const b = bits[i]; b.l -= dt; b.y += b.v * dt; b.v += 60 * dt; b.x += b.u * dt; if (b.l < 0) { bits.splice(i, 1); continue; } g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
    if (now - lastThumb > 90 && !still.matches && ["Magic", "Dance"].includes(T1.n)) { lastThumb = now; live(); }
    raf = requestAnimationFrame(frame);
  }
  const pop = (x, y) => bits.push({ x, y, u: (Math.random() - .5) * 40, v: -14 - Math.random() * 26, l: .4 + Math.random() * .4, s: 1 + (Math.random() > .6), c: ["#f3cf7a", "#fff", "#59b4ee", "#ef8fb4"][bits.length % 4] });
  // light up exactly the pixels that are different from before
  function changed(a, b) {
    if (a === b) return; const p = back ? "b" : "f", q = [a, b].map(k => A.sprite(k, p).getContext("2d").getImageData(0, 0, A.W, A.H)), m = document.createElement("canvas"), hit = []; m.width = A.W; m.height = A.H; const x = m.getContext("2d"), out = x.createImageData(A.W, A.H);
    for (let i = 0; i < out.data.length; i += 4) if (q[0].data[i] !== q[1].data[i] || q[0].data[i + 1] !== q[1].data[i + 1] || q[0].data[i + 2] !== q[1].data[i + 2] || q[0].data[i + 3] !== q[1].data[i + 3]) { if (q[1].data[i + 3]) { out.data[i] = out.data[i + 1] = 255; out.data[i + 2] = 235; out.data[i + 3] = 255; } hit.push(i / 4); }
    x.putImageData(out, 0, 0); flash = { c: m, t, back }; hop = t; if (!still.matches) for (let i = 0; i < Math.min(22, hit.length); i++) { const n = hit[Math.random() * hit.length | 0]; pop(n % A.W, n / A.W | 0); }
  }

  /* ---- what you can pick ---- */
  const icons = {};
  function icon(i) {                                     // a little picture of what each tab holds
    if (icons[i]) return icons[i]; const base = { skin: 2, hair: 1, hairc: 9, hat: 7, hatc: 4, top: 14, topc: 6, bot: 6, botc: 1, shoe: 6, pad: 6, kicks: 1, tool: 0, mouth: 2, look: 4, back: 4, backc: 8, suit: 0 }, n = TABS[i].n;
    let s = { Skin: () => A.item(A.encode({ ...base, hat: 0, hair: 12, look: 0, mouth: 1 }), "f", ["skin", "look", "mouth"], { kicks: 0 }, 1), Hair: ["hair", { hat: 0 }], Eyes: ["look"], Mouth: ["mouth"], Hat: ["hat"], Suit: () => A.sprite(A.encode({ ...base, suit: 1, hat: 0, mouth: 1, look: 0 }), "f"), Top: ["top"], Legs: ["bot", { kicks: 9 }], Shoes: ["kicks", { bot: 0 }], Paddle: ["tool", { hair: 11, hat: 0, back: 0 }], Back: ["back"], Friend: () => A.pal(3), Magic: () => { const m = document.createElement("canvas"); m.width = 26; m.height = 24; const q = m.getContext("2d"); q.fillStyle = "#ffe66b"; [[12, 1, 3, 22], [2, 11, 22, 3], [9, 8, 9, 9]].forEach(r => q.fillRect(...r)); q.fillStyle = "#fff"; q.fillRect(12, 9, 3, 7); q.fillRect(10, 11, 7, 3); return m; }, Dance: () => A.sprite(A.encode({ ...base, hat: 0, look: 0, back: 0 }), "c") }[n];
    if (Array.isArray(s)) { const [slot, more] = s; s = A.item(A.encode({ ...base, ...more }), slot === "back" ? "b" : "f", [slot], slot === "back" ? { hair: 0 } : 0, 1); } else s = s();
    const q = s.getContext("2d").getImageData(0, 0, s.width, s.height).data; let a = 99, b = 99, e = 0, f = 0; for (let y = 0; y < (n === "Skin" ? 40 : s.height); y++) for (let x = 0; x < s.width; x++) if (q[(y * s.width + x) * 4 + 3]) { a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); }
    const m = document.createElement("canvas"); m.width = e - a + 1; m.height = f - b + 1; m.getContext("2d").drawImage(s, -a, -b); return icons[i] = m.toDataURL();
  }
  function draw(keep) {
    const T = TABS[tab], y = $("cgrid").scrollTop, colors = T.c && (!T.when || T.when());
    if (!$("ctabs").children.length) $("ctabs").innerHTML = TABS.map((q, i) => `<button role="tab" id="ct-${i}" data-ctab="${i}"><span><img src="${icon(i)}" alt=""></span>${q.n}</button>`).join("");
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
    const s = A.sprite(code(), "f"); each((b, k, i, [, v]) => { const x = b.firstChild.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, v[2], v[3]); x.translate(-v[0], -v[1]); if (k === "magic") { A.magic(x, i, 25.5, 66, t, 1, false); x.globalAlpha = .55; x.drawImage(s, 0, 0); x.globalAlpha = 1; A.magic(x, i, 25.5, 66, t, 1, true); return; } const m = A.dance(i, t); x.translate(26 + m.x, 42 + m.y); x.rotate(m.r * Math.PI / 2); x.scale(m.sx * m.k * .8, m.k * .8); x.drawImage(A.sprite(code(), m.pose), -26, -34); });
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
  function go(i, focus) { tab = i; wide = false; back = !!TABS[i].back; flash = null; draw(); $("cgrid").scrollTop = 0; const b = $("ct-" + i); b.scrollIntoView({ block: "nearest", inline: "center", behavior: still.matches ? "auto" : "smooth" }); if (focus) b.focus({ preventScroll: true }); const s = $("ccol").querySelector("[aria-pressed=true]"); if (s) s.scrollIntoView({ block: "nearest", inline: "center" }); }
  function open(opts) {
    o = opts; c = { ...A.choices(o.code) }; start = o.fresh ? "" : code(); cheer = 0; bits = []; cam = null; $("cname").textContent = o.name + "'s closet"; $("csave").disabled = false; $("closet").hidden = false; $("cgrid").dataset.k = ""; go(0); build(); if (!raf) raf = requestAnimationFrame(frame);
  }
  const close = () => { $("closet").hidden = true; o = null; clearTimeout(spin); };
  function shuffle(n) {                                  // like a slot machine: a few quick outfits, then the real one
    wide = true; back = false; const was = code(); c = A.surprise(); if (n > 0) { hop = t; spin = setTimeout(() => o && shuffle(n - 1), 55 + (7 - n) * 14); return; } changed(was, code()); if (!still.matches) for (let i = 0; i < 30; i++) pop(8 + Math.random() * 36, 10 + Math.random() * 50); draw(true); $("cwhat").textContent = "Ta-da!";
  }
  $("closet").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || b.disabled || !o) return; const q = b.dataset;
    if (q.ctab) go(+q.ctab, true);
    else if (q.cset) { const [k, i] = q.cset.split(":"); set(k, +i, b); }
    else if (b.id === "cturn") { back = !back; flash = null; hop = t; }
    else if (b.id === "crand") { clearTimeout(spin); shuffle(still.matches ? 0 : 7); }
    else if (b.id === "cx") { if (start && code() !== start) o.leave(close); else close(); }
    else if (b.id === "csave") { b.disabled = true; clearTimeout(spin); const w = o; if (await w.save(code())) { back = false; wide = true; cheer = 1.3; $("cwhat").textContent = "Looking good!"; for (let i = 0; i < 40 && !still.matches; i++) pop(6 + Math.random() * 40, 10 + Math.random() * 50); setTimeout(() => o === w && close(), still.matches ? 0 : 1200); } else b.disabled = false; }
  });
  $("ctabs").addEventListener("keydown", e => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (s) { e.preventDefault(); go((tab + s + TABS.length) % TABS.length, true); } });
  addEventListener("resize", () => { if (o) build(); });
  root.CLOSET = { open, isOpen: () => !!o };
})(self);

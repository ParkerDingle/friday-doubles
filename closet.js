/* The closet: where someone builds their own player. First your player and a few choices, then one page per choice.
   The camera moves in on whatever is being changed, and the part that changed lights up.
   CLOSET.open({code, name, mine, fresh, save(code) -> Promise<bool>, leave(go)}) */
(function (root) {
  const A = root.ART, L = A.LISTS, $ = i => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)"), OPT = Object.fromEntries(A.SLOTS);
  // thumbnails: x, y, width, height on the character, and how big each pixel is drawn
  const HEAD = [4, 0, 28, 27, 3], EYE = [9, 13, 18, 14, 4], FULL = [0, 0, 36, 46, 2];
  // cam: what the camera looks at (x, y) and how many character pixels tall the view is
  const LEAF = {
    Skin: { k: "skin", v: HEAD, skip: { hat: 0, suit: 0, eyes: 0 }, cam: [18, 23, 38], off: { hat: 0, suit: 0 } },
    Hair: { k: "hair", v: HEAD, skip: { hat: 0, suit: 0 }, only: ["hair"], c: "hairc", cam: [18, 18, 34], off: { hat: 0, suit: 0 } },
    Eyes: { k: "look", v: EYE, skip: { eyes: 0, hat: 0, suit: 0 }, cam: [18, 20, 22] },
    Mouth: { k: "mouth", v: EYE, skip: { beard: 0, hat: 0, suit: 0 }, cam: [18, 23, 23] },
    Glasses: { k: "eyes", v: EYE, skip: { hat: 0, suit: 0 }, cam: [18, 20, 22] },
    Beard: { k: "beard", v: [6, 16, 24, 23, 3], skip: { suit: 0 }, c: "hairc", when: () => c.beard > 0, cam: [18, 25, 28] },
    Marks: { k: "mark", v: EYE, skip: { beard: 0, hat: 0, suit: 0 }, cam: [18, 21, 22] },
    Hat: { k: "hat", v: HEAD, only: ["hat"], c: "hatc", when: () => c.hat && !L.HATS[c.hat][3], cam: [18, 14, 32] },
    Suits: { k: "suit", v: FULL, skip: { hat: 0, back: 0 }, c: "topc", when: () => c.suit && L.SUITS[c.suit][1].color, cam: [18, 22, 50] },
    Tops: { k: "top", v: [6, 23, 24, 16, 4], skip: { suit: 0 }, only: ["top"], c: "topc", cam: [18, 31, 25] },
    Legs: { k: "bot", v: [7, 32, 22, 14, 4], skip: { suit: 0, kicks: 9 }, only: ["bot"], c: "botc", cam: [18, 37, 20] },
    Shoes: { k: "kicks", v: [8, 34, 20, 12, 4], skip: { suit: 0, bot: 0 }, only: ["kicks"], c: "shoe", cam: [18, 38, 18] },
    Paddle: { k: "tool", v: [22, 14, 14, 25, 3], skip: { suit: 0, back: 0 }, only: ["tool"], c: "pad", when: () => !L.TOOLS[c.tool][2], cam: [23, 27, 30] },
    Back: { k: "back", v: [0, 11, 36, 34, 2], skip: { hair: 11, hat: 0, suit: 0 }, only: ["back"], c: "backc", when: () => c.back && !L.BACK[c.back][3], cam: [18, 24, 46], back: true },
    Friend: { k: "pal", v: [0, 29, 13, 17, 4], cam: [10, 36, 23] },
    Dance: { k: "move", v: [-2, -3, 40, 50, 2], cam: [18, 21, 58], live: true, dance: true },
    Effects: { k: "magic", v: [-2, -3, 40, 50, 2], cam: [18, 22, 54], live: true }
  };
  // the nine choices, and what is behind each one
  const PAGES = [["Skin", ["Skin"]], ["Hair", ["Hair"]], ["Face", ["Eyes", "Mouth", "Glasses", "Beard", "Marks"]], ["Hat", ["Hat"]], ["Clothes", ["Suits", "Tops", "Legs", "Shoes"]], ["Paddle", ["Paddle"]], ["Back", ["Back"]], ["Friend", ["Friend"]], ["Moves", ["Dance", "Effects"]]];
  let c = null, start = "", page = null, leaf = null, back = false, o = null, raf = 0, t = 0, last = 0, hop = -9, cheer = 0, flash = null, bits = [], room = null, cam = null, W = 0, H = 0, d = 1, lastThumb = 0, spin = 0;
  const cv = $("ccv"), g = cv.getContext("2d"), code = () => A.encode(c), shown = () => A.encode({ ...c, ...(leaf ? LEAF[leaf].off : 0) });

  function build() { const b = cv.parentNode.getBoundingClientRect(); d = Math.min(3, devicePixelRatio || 1); const w = Math.round(b.width * d), h = Math.round(b.height * d); if (w && h && (w !== W || h !== H)) { W = cv.width = w; H = cv.height = h; } }
  const target = () => { const [x, y, h] = leaf ? LEAF[leaf].cam : [18, 22, cheer > 0 ? 58 : 50], z = Math.max(1, Math.floor(Math.min(H / h, W / 40 * (h < 34 ? 1.35 : 1)))); return { x, y, z }; };
  function frame(now) {
    raf = 0; if ($("closet").hidden) return; const dt = Math.min(.1, (now - last) / 1000 || 0); if (now - last < 24) { raf = requestAnimationFrame(frame); return; } last = now; t += dt; if (cheer > 0) cheer -= dt; if (todo.length) work(9);
    build(); const T = target(), T1 = leaf ? LEAF[leaf] : {}; if (!cam || still.matches) cam = T; else { const k = Math.min(1, dt * 9); for (const q of ["x", "y", "z"]) cam[q] += (T[q] - cam[q]) * k; if (Math.abs(cam.z - T.z) < .15) cam = T; }
    const z = cam.z, ax = Math.round(W / 2 - cam.x * z), ay = Math.round(H / 2 - cam.y * z); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = "#2f63c8"; g.fillRect(0, 0, W, H); g.setTransform(z, 0, 0, z, ax, ay); g.fillStyle = "#2857b3"; g.fillRect(-200, 43, 440, 200);
    const k = shown(), h = t - hop, dance = !still.matches && (cheer > 0 || T1.dance) ? A.dance(c.move, t) : null, pose = cheer > 0 && still.matches ? "c" : back ? "b" : "f", dy = still.matches ? 0 : h < .3 ? -Math.round(Math.sin(h / .3 * Math.PI) * 3) : Math.sin(t * 2.6) > .3 ? -1 : 0, pal = A.pal(c.pal);
    g.fillStyle = "#07103488"; g.fillRect(8, 43, 20, 2); if (!still.matches) A.magic(g, c.magic, 18, 44, t, 1, false); if (pal) g.drawImage(pal, 0, Math.sin(t * 3) > .5 ? -1 : 0);
    if (dance) { g.save(); g.translate(18 + dance.x, 28 + dance.y); g.rotate(dance.r * Math.PI / 2); g.scale(dance.sx * dance.k, dance.k); g.drawImage(A.sprite(k, dance.pose), -18, -28 - (dance.k - 1) * 8); g.restore(); }
    else { g.drawImage(A.sprite(k, pose), 0, dy); if (flash && t - flash.t < .45 && flash.back === back) { g.globalAlpha = 1 - (t - flash.t) / .45; g.drawImage(flash.c, 0, dy); g.globalAlpha = 1; } }
    if (!still.matches) A.magic(g, c.magic, 18, 44, t, 1, true);
    for (let i = bits.length; i--;) { const b = bits[i]; b.l -= dt; b.y += b.v * dt; b.v += 40 * dt; b.x += b.u * dt; if (b.l < 0) { bits.splice(i, 1); continue; } g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
    if (now - lastThumb > 90 && !still.matches && T1.live) { lastThumb = now; live(); }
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
  const colors = () => { const T = leaf && LEAF[leaf]; return !!(T && T.c && (!T.when || T.when())); };
  function draw() {
    const T = leaf && LEAF[leaf], P = page != null && PAGES[page]; $("closet").classList.toggle("in", !!T); $("chome").hidden = !!T; $("cpage").hidden = !T; $("crand").hidden = $("csave").hidden = $("cx").hidden = !!T; $("cok").hidden = !T;
    if (!T) { $("cname").textContent = o.mine ? "Your player" : o.name; $("cwhat").textContent = ""; if (!$("chome").children.length) $("chome").innerHTML = PAGES.map(([n], i) => `<button data-cpage="${i}">${n}</button>`).join(""); return; }
    $("cname").textContent = P[0]; $("cseg").hidden = P[1].length < 2; $("cseg").innerHTML = P[1].map(n => `<button data-cleaf="${n}" aria-pressed="${n === leaf}">${n}</button>`).join("");
    $("ccol").hidden = !colors(); if (colors() && $("ccol").dataset.k !== T.c) { $("ccol").dataset.k = T.c; $("ccol").innerHTML = OPT[T.c].map((x, i) => `<button data-cset="${T.c}:${i}" aria-label="${x[0]}"><canvas width="12" height="12"></canvas></button>`).join(""); [...$("ccol").children].forEach((b, i) => { const q = b.firstChild.getContext("2d"), f = A.swatch(OPT[T.c][i]); for (let m = 0; m < 12; m++) for (let n = 0; n < 12; n++) { q.fillStyle = f(n + 12, m + 12, n / 11, m / 11); q.fillRect(n, m, 1, 1); } }); }
    if ($("cgrid").dataset.k !== leaf) { const v = T.v; $("cgrid").dataset.k = leaf; $("cgrid").innerHTML = OPT[T.k].map((x, i) => `<button data-cset="${T.k}:${i}" aria-label="${x[0]}">${i === 0 && /^No|^Clean/.test(x[0]) ? "None" : `<canvas width="${v[2]}" height="${v[3]}" style="width:${v[2] * v[4]}px;height:${v[3] * v[4]}px"></canvas>`}</button>`).join(""); }
    thumbs(); press();
  }
  const each = f => $("cgrid").querySelectorAll("[data-cset]").forEach(b => { const x = b.querySelector("canvas"); if (x) f(x.getContext("2d"), +b.dataset.cset.split(":")[1], LEAF[leaf]); });
  let todo = [];
  function thumbs() {                                    // each choice is drawn on your own character, with everything else faded. A few at a time, so taps stay quick
    todo = []; if (LEAF[leaf].live) return live();
    each((x, i, T) => todo.push(() => { const v = T.v; x.clearRect(0, 0, v[2], v[3]); if (T.k === "pal") { x.drawImage(A.pal(i), -v[0], -v[1]); return; } x.drawImage(A.item(A.encode({ ...c, ...T.skip, [T.k]: i }), T.back ? "b" : "f", T.only, 0), -v[0], -v[1]); }));
    work(14);
  }
  const work = ms => { const e = performance.now() + ms; while (todo.length && performance.now() < e) todo.shift()(); };
  function live() {
    const s = A.sprite(code(), "f"); each((x, i, T) => { const v = T.v; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, v[2], v[3]); x.translate(-v[0], -v[1]); if (T.k === "magic") { A.magic(x, i, 18, 44, t, 1, false); x.globalAlpha = .55; x.drawImage(s, 0, 0); x.globalAlpha = 1; A.magic(x, i, 18, 44, t, 1, true); return; } const m = A.dance(i, t); x.translate(18 + m.x, 28 + m.y); x.rotate(m.r * Math.PI / 2); x.scale(m.sx * m.k, m.k); x.drawImage(A.sprite(code(), m.pose), -18, -28 - (m.k - 1) * 8); });
  }
  function press() { document.querySelectorAll("#cpage [data-cset]").forEach(b => { const [k, i] = b.dataset.cset.split(":"); b.setAttribute("aria-pressed", c[k] === +i); }); const k = LEAF[leaf].k, x = OPT[k][c[k]][0]; $("cwhat").textContent = /^No|^Clean/.test(x) ? "None" : x; }
  function set(k, i, b) {
    const was = shown(), col = colors(), off = c.suit, wear = k === "top" || k === "bot"; if (c[k] === i && !(off && wear)) return; c[k] = i; if (wear && off) c.suit = 0;
    if (colors() !== col) draw(); else { if (k !== LEAF[leaf].k || off !== c.suit) thumbs(); press(); } changed(was, shown());
    if (b.closest("#ccol")) b.scrollIntoView({ block: "nearest", inline: "center", behavior: still.matches ? "auto" : "smooth" });
  }
  function go(p, l) { page = p; leaf = p == null ? null : l || PAGES[p][1][0]; back = !!(leaf && LEAF[leaf].back); flash = null; draw(); $("cgrid").scrollTop = 0; const s = $("ccol").querySelector("[aria-pressed=true]"); if (s) s.scrollIntoView({ block: "nearest", inline: "center" }); const q = $("cgrid").querySelector("[aria-pressed=true]"); if (q) q.scrollIntoView({ block: "nearest" }); }
  function open(opts) {
    o = opts; c = { ...A.choices(o.code) }; start = o.fresh ? "" : code(); cheer = 0; bits = []; cam = null; $("cx").textContent = o.fresh ? "Skip" : "Cancel"; $("csave").disabled = false; $("closet").hidden = false; $("cgrid").dataset.k = ""; go(null); if (!raf) raf = requestAnimationFrame(frame);
  }
  const close = () => { $("closet").hidden = true; o = null; clearTimeout(spin); };
  function shuffle(n) {                                  // like a slot machine: a few quick outfits, then the real one
    back = false; const was = code(); c = A.surprise(); if (n > 0) { hop = t; spin = setTimeout(() => o && shuffle(n - 1), 55 + (7 - n) * 14); return; } changed(was, code()); if (!still.matches) for (let i = 0; i < 30; i++) pop(5 + Math.random() * 26, 7 + Math.random() * 34);
  }
  $("closet").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || b.disabled || !o) return; const q = b.dataset;
    if (q.cpage) { clearTimeout(spin); go(+q.cpage); }
    else if (q.cleaf) go(page, q.cleaf);
    else if (q.cset) { const [k, i] = q.cset.split(":"); set(k, +i, b); }
    else if (b.id === "cok") go(null);
    else if (b.id === "crand") { clearTimeout(spin); shuffle(still.matches ? 0 : 7); }
    else if (b.id === "cx") { if (start && code() !== start) o.leave(close); else close(); }
    else if (b.id === "csave") { b.disabled = true; clearTimeout(spin); const w = o; if (await w.save(code())) { back = false; cheer = 1.1; for (let i = 0; i < 40 && !still.matches; i++) pop(4 + Math.random() * 28, 7 + Math.random() * 34); setTimeout(() => o === w && close(), still.matches ? 0 : 1000); } else b.disabled = false; }
  });
  cv.addEventListener("click", () => { back = !back; flash = null; hop = t; });
  root.CLOSET = { open, isOpen: () => !!o };
})(self);

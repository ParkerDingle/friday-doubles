/* The closet: a full screen where someone builds their own player. Every change shows on the character right away.
   CLOSET.open({code, name, save(code) -> Promise<bool>, leave(changed, go)}) */
(function (root) {
  const A = root.ART, L = A.LISTS, $ = i => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)");
  const TABS = [
    ["Skin", [["skin", "head"]]],
    ["Hair", [["hair", "head"], ["hairc", "dot"]]],
    ["Face", [["mouth", "head", "Mouth"], ["eyes", "head", "Glasses"], ["beard", "head", "Beard"]]],
    ["Hat", [["hat", "head"], ["hatc", "dot"]]],
    ["Top", [["top", "body"], ["topc", "dot"]]],
    ["Legs", [["bot", "legs"], ["botc", "dot"]]],
    ["Gear", [["shoe", "dot", "Shoes"], ["pad", "dot", "Paddle"]]]
  ];
  const CROP = { head: [18, 0], body: [13, 14], legs: [12, 17] };       // height and first row of each kind of thumbnail
  let c = null, start = "", tab = 0, back = false, o = null, raf = 0, t = 0, last = 0, hop = -9, cheer = 0, bits = [], room = null, Z = 6, W = 0, H = 0;
  const cv = $("ccv"), g = cv.getContext("2d"), list = k => A.SLOTS.find(s => s[0] === k)[1];

  /* ---- the wardrobe, drawn once per screen size ---- */
  function build() {
    const box = cv.parentNode.getBoundingClientRect(); Z = Math.max(4, Math.min(12, Math.floor(box.height / 35), Math.floor(box.width / 46))); W = Math.ceil(box.width / Z); H = Math.ceil(box.height / Z);
    cv.width = W; cv.height = H; cv.style.width = W * Z + "px"; cv.style.height = H * Z + "px";
    room = document.createElement("canvas"); room.width = W; room.height = H; const x = room.getContext("2d"), R = (v, a, b, w, h) => { x.fillStyle = v; x.fillRect(a, b, w, h); };
    const m = W >> 1, fl = H - 8, wide = Math.min(48, W - 12), l = m - (wide >> 1), top = Math.max(2, fl - 34);
    R("#16245f", 0, 0, W, H); for (let i = 0; i < W; i += 6) R("#1b2b6d", i, 0, 1, fl);
    R("#0f1a4a", 0, fl, W, 1); R("#5b3a2c", 0, fl + 1, W, H); for (let j = fl + 3; j < H; j += 3) R("#4b2e25", 0, j, W, 1); for (let i = 3; i < W; i += 11) R("#4b2e25", i, fl + 1, 1, 2), R("#4b2e25", i + 5, fl + 4, 1, 2);
    // frame, inside, rail
    R("#0b0f2b", l - 1, top - 1, wide + 2, fl - top + 3); R("#a56b3c", l, top, wide, fl - top + 1); R("#c98a50", l, top, wide, 1); R("#2a1a35", l + 2, top + 3, wide - 4, fl - top - 3); R("#37233f", l + 2, top + 3, wide - 4, 2); R("#7a4a2b", l + 2, fl - 1, wide - 4, 2);
    R("#d9b25f", l + 2, top + 6, wide - 4, 1);
    // shirts on hangers, either side of whoever is trying things on
    const hang = (a, col, dk) => { R("#8a92b8", a + 2, top + 7, 1, 1); R("#0b0f2b", a - 1, top + 8, 7, 12); R(col, a, top + 9, 5, 10); R(dk, a + 3, top + 9, 2, 10); R("#2a1a35", a + 2, top + 9, 1, 1); R("#0b0f2b", a, top + 13, 1, 0); };
    const side = Math.max(1, Math.floor(((wide - 4) / 2 - 8) / 6)), C = [6, 4, 2, 7, 1, 8, 3, 5]; for (let i = 0; i < side; i++) { const p = L.CLOTH[C[i]], q = L.CLOTH[C[i + 4]]; hang(l + 3 + i * 6, p[1], p[2]); hang(l + wide - 9 - i * 6, q[1], q[2]); }
    // shoes and a ball on the closet floor
    for (const [a, v] of [[l + 4, "#eef2ff"], [l + 8, "#eef2ff"], [l + wide - 12, "#dd4b4b"], [l + wide - 8, "#dd4b4b"]]) { R("#0b0f2b", a - 1, fl - 4, 5, 3); R(v, a, fl - 3, 3, 1); R(v, a, fl - 4, 2, 1); }
    // doors
    const dw = Math.min(7, l - 1); for (const [a, k] of [[l - dw - 1, 1], [l + wide + 1, -1]]) if (dw > 2) { R("#0b0f2b", a - 1, top + 1, dw + 2, fl - top + 2); R("#b97b45", a, top + 2, dw, fl - top); R("#8d5630", a + 1, top + 4, dw - 2, 12); R("#8d5630", a + 1, top + 18, dw - 2, Math.max(2, fl - top - 19)); R("#f2c14e", k > 0 ? a : a + dw - 1, top + 16, 1, 2); }
    // bulbs along the top and a round rug
    for (let i = 3; i < W; i += 7) { const y = top - 1 + Math.round(Math.sin(i * .5)); if (y < 0) continue; R("#f3cf7a44", i - 1, y - 1, 3, 4); R("#ffe9a8", i, y, 1, 2); }
    [[14, 0], [17, 1], [18, 2], [18, 3], [17, 4], [14, 5]].forEach(([w, y]) => R(y % 5 ? "#dfb65b" : "#0b0f2b", m - w, fl + 1 + y, w * 2, 1)); [[13, 1], [15, 2], [15, 3], [13, 4]].forEach(([w, y]) => R("#24408f", m - w, fl + 1 + y, w * 2, 1));
  }
  function frame(now) {
    raf = 0; if ($("closet").hidden) return; const dt = Math.min(.1, (now - last) / 1000 || 0); if (now - last < 30) { raf = requestAnimationFrame(frame); return; } last = now; t += dt; if (cheer > 0) cheer -= dt;
    g.drawImage(room, 0, 0); const m = W >> 1, foot = H - 3, pose = cheer > 0 ? "c" : back ? "b" : "f", h = t - hop, dy = still.matches ? 0 : cheer > 0 ? -Math.abs(Math.round(Math.sin(t * 9) * 3)) : h < .34 ? -Math.round(Math.sin(h / .34 * Math.PI) * 3) : Math.sin(t * 2.6) > .3 ? -1 : 0;
    g.fillStyle = "#07103477"; g.fillRect(m - 6, foot - 2, 12, 2); g.drawImage(A.sprite(A.encode(c), pose), m - 9, foot - 29 + dy);
    for (let i = bits.length; i--;) { const b = bits[i]; b.l -= dt; b.y += b.v * dt; b.v += 30 * dt; b.x += b.u * dt; if (b.l < 0) { bits.splice(i, 1); continue; } g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); }
    raf = requestAnimationFrame(frame);
  }
  function sparkle(n) { if (still.matches) return; for (let i = 0; i < n; i++) bits.push({ x: (W >> 1) + (Math.random() - .5) * 20, y: H - 6 - Math.random() * 24, u: (Math.random() - .5) * 14, v: -8 - Math.random() * 14, l: .5 + Math.random() * .4, c: ["#f3cf7a", "#fff", "#59b4ee", "#ef8fb4"][i % 4] }); }

  /* ---- what you can pick ---- */
  const uses = k => k !== "hatc" || c.hat && !L.HATS[c.hat][1].plain;
  function draw() {
    $("ctabs").innerHTML = TABS.map(([n], i) => `<button role="tab" id="ct-${i}" data-ctab="${i}" aria-selected="${i === tab}">${n}</button>`).join("");
    $("copts").innerHTML = TABS[tab][1].filter(([k]) => uses(k)).map(([k, kind, label]) => `<div class="grp ${k}">${label ? `<h3>${label}</h3>` : ""}<div class="cg ${kind}" role="group" aria-label="${label || (kind === "dot" ? "Color" : TABS[tab][0])}">${list(k).map((x, i) => `<button data-cset="${k}:${i}" aria-pressed="${c[k] === i}" aria-label="${x[0]}" title="${x[0]}">${kind === "dot" ? `<i style="background:${x[1]};box-shadow:inset 0 -5px 0 ${x[2]}"></i>` : `<canvas width="16" height="${CROP[kind][0]}"></canvas>`}</button>`).join("")}</div></div>`).join("");
    thumbs();
  }
  function thumbs() {                                    // each choice is drawn on your own character
    $("copts").querySelectorAll("[data-cset]").forEach(b => {
      const [k, i] = b.dataset.cset.split(":"), x = b.querySelector("canvas"); b.setAttribute("aria-pressed", c[k] === +i); if (!x) return;
      const kind = b.parentNode.classList[1], [h, y] = CROP[kind], v = { ...c, [k]: +i }; if (k === "hair" || k === "skin") v.hat = 0; const p = x.getContext("2d"); p.clearRect(0, 0, 16, h); p.drawImage(A.sprite(A.encode(v), "f"), -1, -y);
    });
  }
  function set(k, i) {
    if (c[k] === i) return; const had = uses("hatc"); c[k] = i; hop = t; back = k === "hair" && back; sparkle(8);
    if (uses("hatc") !== had) { draw(); $("copts").querySelector(`[data-cset="${k}:${i}"]`).focus({ preventScroll: true }); } else thumbs();
  }
  function open(opts) {
    o = opts; c = { ...A.choices(o.code) }; start = o.fresh ? "" : A.encode(c); tab = 0; back = false; cheer = 0; bits = []; $("cname").textContent = o.name + "'s closet"; $("csub").textContent = o.fresh ? "Make it yours. You can change it later." : ""; $("csave").disabled = false;
    $("closet").hidden = false; draw(); build(); $("copts").scrollTop = 0; if (!raf) raf = requestAnimationFrame(frame);
  }
  const close = () => { $("closet").hidden = true; o = null; };
  $("closet").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || b.disabled || !o) return; const d = b.dataset;
    if (d.ctab) { tab = +d.ctab; draw(); $("copts").scrollTop = 0; $("ct-" + tab).focus({ preventScroll: true }); }
    else if (d.cset) { const [k, i] = d.cset.split(":"); set(k, +i); }
    else if (b.id === "cturn") { back = !back; hop = t; }
    else if (b.id === "crand") { c = A.surprise(); hop = t; sparkle(24); draw(); $("crand").focus({ preventScroll: true }); }
    else if (b.id === "cx") { if (start && A.encode(c) !== start) o.leave(close); else close(); }
    else if (b.id === "csave") { b.disabled = true; const w = o; if (await w.save(A.encode(c))) { back = false; cheer = 1; sparkle(40); setTimeout(() => o === w && close(), still.matches ? 0 : 900); } else b.disabled = false; }
  });
  $("ctabs").addEventListener("keydown", e => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!s) return; tab = (tab + s + TABS.length) % TABS.length; draw(); $("ct-" + tab).focus(); });
  addEventListener("resize", () => { if (o) build(); });
  root.CLOSET = { open, isOpen: () => !!o };
})(self);

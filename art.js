/* Pixel people, painted from parts. A look is a short code, "c:" and one number per slot in SLOTS, saved with the player.
   The app never picks for anyone: until someone visits the closet they are a plain gray figure.
   To add something new, put it at the END of its list. Saved codes count from the front. */
(function (root) {
  const W = 52, H = 68, OUT = "#0b0f2b";                 // parts are measured on this grid: feet on row 66, the middle at x = 25.5, room for hats above row 18
  const SC = 2 / 3, PW = 36, PH = 46, CX = 18, FOOT = 44;   // and drawn on this chunkier one, so people have the same size pixels as the court
  const toX = x => (x - 26) * SC + CX, toY = y => (y - 66) * SC + FOOT, atX = X => (X + .5 - CX) / SC + 25.5, atY = Y => (Y + .5 - FOOT) / SC + 65.5;

  /* ---- color ---- */
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mixed = {};
  const mix = (a, b, k) => { const id = a + b + k; if (mixed[id]) return mixed[id]; const p = rgb(a), q = rgb(b); return mixed[id] = "#" + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
  const M3 = c => [c, mix(c, "#0a1040", .32), mix(c, "#ffffff", .38)];
  const rnd = (x, y) => { let v = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967296; };
  const blob = (x, y, s) => { const a = x / s, b = y / s, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, l = (p, q, k) => p + (q - p) * k; return l(l(rnd(i, j), rnd(i + 1, j), f), l(rnd(i, j + 1), rnd(i + 1, j + 1), f), g); };
  const BOW = ["#ef5350", "#f59a45", "#f6d155", "#6cc46a", "#4a90e6", "#9a7be0"];
  const FAB = {                                          // patterns: x and y on the character, u and v across the piece of clothing
    Rainbow: (x, y) => BOW[(y >> 1) % 6],
    Camo: (x, y) => { const n = blob(x, y, 3); return n > .62 ? "#3f5a34" : n > .42 ? "#6f8a4a" : "#a9a56a"; },
    Leopard: (x, y) => ["##..", "#o#.", ".##.", "...."][y & 3][(x + ((y >> 2) & 1) * 2) & 3].replace("#", "#4a2a18").replace("o", "#b9762f").replace(/^\.$/, "#eab565"),
    Galaxy: (x, y) => rnd(x, y) > .93 ? "#ffffff" : blob(x, y, 5) > .58 ? "#a14fd0" : blob(x + 40, y, 4) > .55 ? "#3b57c9" : "#241a5c",
    Flames: (x, y, u, v) => { const t = v + [.2, .08, 0, .1, .22, .05][x % 6]; return t > .9 ? "#ffe66b" : t > .68 ? "#ff9d3b" : t > .46 ? "#e8442f" : "#26263c"; },
    Checkers: (x, y) => ((x / 3 | 0) + (y / 3 | 0)) & 1 ? "#f4f6ff" : "#26263c",
    Plaid: (x, y) => x % 6 === 0 || y % 6 === 0 ? "#5f1a26" : x % 6 === 3 || y % 6 === 3 ? "#f2c14e" : "#cc3f46",
    "Solid gold": (x, y) => (x + y) % 11 < 2 ? "#fff6c4" : (x + y) % 11 < 4 ? "#ffdf73" : "#eab43c",
    "Tie-dye": (x, y, u, v) => BOW[Math.floor(Math.hypot(u - .5, v - .5) * 9 + Math.atan2(v - .5, u - .5) * 1.9 + 12) % 6],
    Watermelon: (x, y, u, v) => v > .9 ? "#3f9a4c" : v > .8 ? "#d9f2b0" : (x % 5 === 1 && y % 5 === 2) || (x % 5 === 3 && y % 5 === 4) ? "#3a1420" : "#f2627a",
    "Polka dots": (x, y) => { const a = (x + (y / 5 | 0) % 2 * 3) % 6; return a < 2 && y % 5 < 2 ? "#ffffff" : "#e56aa0"; },
    "Cow print": (x, y) => blob(x + 9, y, 4.2) > .55 ? "#26263c" : "#f4f6ff"
  };
  const CLOTH = [["Navy", "#2b479e"], ["Blue", "#4a90e6"], ["Teal", "#4fbda6"], ["Green", "#7cb544"], ["Gold", "#f2c14e"], ["Orange", "#ef8a45"], ["Red", "#dd4b4b"], ["Pink", "#ef8fb4"], ["Purple", "#9a7be0"], ["White", "#eef2ff"], ["Gray", "#8490ad"], ["Black", "#3a3f5c"], ...Object.keys(FAB).map(n => [n, n])];
  const HAIRC = [["Black", "#2b2640"], ["Dark brown", "#55331f"], ["Brown", "#8a552b"], ["Light brown", "#b07b43"], ["Blond", "#e6b654"], ["Platinum", "#f0e4bf"], ["Red", "#b84a30"], ["Gray", "#979db3"], ["Blue", "#3f78d8"], ["Pink", "#e878ae"], ["Green", "#4fa75d"], ["Purple", "#7f56c9"],
    ["Rainbow", (x, y) => BOW[(x / 4 | 0) % 6]], ["Fire", (x, y, u, v) => v < .3 ? "#ffe66b" : v < .6 ? "#ff9d3b" : "#e8442f"], ["Cotton candy", (x, y, u) => u < .5 ? "#f59ac4" : "#7cc4f5"], ["Mermaid", (x, y, u, v) => v < .35 ? "#58d6c0" : v < .7 ? "#4a90e6" : "#9a5fe0"], ["Skunk", (x) => x > 22 && x < 29 ? "#f4f6ff" : "#26263c"], ["Toxic", (x, y) => rnd(x, y) > .9 ? "#f6ff8a" : "#8be03a"]];
  const SKIN = [["Porcelain", "#ffe0c8"], ["Peach", "#ffcda4"], ["Honey", "#efb98a"], ["Tan", "#d99a68"], ["Bronze", "#b97a48"], ["Brown", "#935a36"], ["Deep brown", "#6f4128"], ["Ebony", "#52301f"], ["Stone", "#a9b1c8"],
    ["Alien", "#86cf5a"], ["Frost", "#7cc8f2"], ["Grape", "#a886e8"], ["Bubblegum", "#f79ac0"], ["Lava", (x, y) => blob(x, y, 3) > .6 ? "#ff8a3b" : "#4a2430"], ["Golden", FAB["Solid gold"]], ["Robot", (x, y) => x % 7 === 3 && y % 7 === 3 ? "#5d6884" : "#b7c2d8"], ["Ghost", "#eaf3ff"]];
  const matOf = c => typeof c === "function" ? wrap(c) : FAB[c] ? wrap(FAB[c]) : M3(c), wrap = f => (x, y, k, u, v, X, Y) => { const c = Object.values(FAB).includes(f) ? f(X, Y, u, v) : f(Math.round(x), Math.round(y), u, v); return k === 1 ? mix(c, "#0a1040", .28) : c; };
  const swatch = c => { const v = c[1], f = typeof v === "function" ? v : FAB[v]; return f || (() => v); };

  /* ---- shapes: each one answers "is this pixel inside?" and knows its own box, so only that box is checked ---- */
  const box = (f, a, b, c, d) => { f.b = [Math.max(0, Math.floor(a)), Math.max(0, Math.floor(b)), Math.min(W - 1, Math.ceil(c)), Math.min(H - 1, Math.ceil(d))]; return f; }, B = f => f.b || [0, 0, W - 1, H - 1];
  const el = (cx, cy, rx, ry) => box((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, cx - rx, cy - ry, cx + rx, cy + ry);
  const rr = (X, Y, w, h, r = 0) => box((x, y) => { if (x < X || y < Y || x >= X + w || y >= Y + h) return false; const a = Math.max(X + r - x - .5, x + .5 - (X + w - r), 0), b = Math.max(Y + r - y - .5, y + .5 - (Y + h - r), 0); return a * a + b * b <= r * r + .3; }, X, Y, X + w, Y + h);
  const pg = (...p) => box((x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y + .01) !== (e > y + .01) && x < (d - a) * (y + .01 - b) / (e - b) + a) c = !c; } return c; }, Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1])));
  const ln = (a, b, c, d, r) => { const vx = c - a, vy = d - b, q = vx * vx + vy * vy || 1; return box((x, y) => { const t = Math.max(0, Math.min(1, ((x - a) * vx + (y - b) * vy) / q)), m = x - a - vx * t, n = y - b - vy * t; return m * m + n * n <= r * r; }, Math.min(a, c) - r, Math.min(b, d) - r, Math.max(a, c) + r, Math.max(b, d) + r); };
  const un = (...m) => { const q = m.map(B), f = (x, y) => { for (let i = 0; i < m.length; i++) { const b = q[i]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && m[i](x, y)) return true; } return false; }; f.b = [Math.min(...q.map(b => b[0])), Math.min(...q.map(b => b[1])), Math.max(...q.map(b => b[2])), Math.max(...q.map(b => b[3]))]; return f; };
  const cut = (a, ...m) => { const f = (x, y) => a(x, y) && !m.some(g => g(x, y)); f.b = B(a); return f; }, both = (a, b) => { const p = B(a), q = B(b), f = (x, y) => a(x, y) && b(x, y); f.b = [Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.min(p[2], q[2]), Math.min(p[3], q[3])]; return f; };
  const mir = m => { const b = B(m), f = (x, y) => m(51 - x, y); f.b = [51 - b[2], b[1], 51 - b[0], b[3]]; return f; }, two = m => un(m, mir(m));
  const bm = (cx, cy, rows, ch = "#") => { const X = Math.round(toX(cx + .5) - rows[0].length / 2), Y = Math.round(toY(cy + .5) - rows.length / 2), f = (x, y) => { const r = rows[y - Y]; return !!r && r[x - X] === ch; }; f.px = [X, Y, X + rows[0].length - 1, Y + rows.length - 1]; return f; };
  const over = v => box((x, y) => y <= v, 0, 0, W, v), under = v => box((x, y) => y >= v, 0, v, W, H);

  /* ---- the painter: every part gets its own outline and shading ---- */
  function painter() {
    const C = new Array(PW * PH).fill(null), O = new Array(PW * PH).fill(""); let own = "";
    const part = (m, mat, o = {}) => {
      const K = new Uint8Array(PW * PH), cells = [], q = m.px || B(m).map((v, i) => m.px ? v : i % 2 ? toY(v + (i > 1 ? 1 : 0)) : toX(v + (i > 1 ? 1 : 0))), a0 = Math.max(0, Math.floor(q[0])), b0 = Math.max(0, Math.floor(q[1])), a1 = Math.min(PW - 1, Math.ceil(q[2])), b1 = Math.min(PH - 1, Math.ceil(q[3])); let x0 = PW, x1 = 0, y0 = PH, y1 = 0;
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) {
        let on; if (m.px) on = m(x, y); else { const X = atX(x), Y = atY(y); on = m(X - .38, Y - .38) + m(X + .38, Y - .38) + m(X - .38, Y + .38) + m(X + .38, Y + .38) > 1; }
        if (on) { K[y * PW + x] = 1; cells.push(x, y); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (!cells.length) return; const fn = typeof mat === "function", ink = o.ink || OUT, w = x1 - x0 + 1, sw = o.flat ? 0 : w > 11 ? 2 : w > 3 ? 1 : 0, off = (x, y) => x >= PW || !K[y * PW + x];
      if (o.line !== false) for (let i = 0; i < cells.length; i += 2) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cells[i] + a, y = cells[i + 1] + b; if (x < 0 || y < 0 || x >= PW || y >= PH || K[y * PW + x]) continue; const n = y * PW + x; C[n] = C[n] ? ink : OUT; O[n] = own; }
      for (let i = 0; i < cells.length; i += 2) {
        const x = cells[i], y = cells[i + 1]; let k = 0; for (let a = 1; a <= sw; a++) if (off(x + a, y)) k = 1;
        C[y * PW + x] = fn ? mat(atX(x), atY(y), k, (x - x0) / Math.max(1, w - 1), (y - y0) / Math.max(1, y1 - y0), x, y) : mat[k] || mat[0]; O[y * PW + x] = own;
      }
    };
    const put = (c, x, y) => { if (x < 0 || y < 0 || x >= PW || y >= PH) return; const n = y * PW + x; if (c.length > 7) { if (C[n]) C[n] = mix(C[n], c.slice(0, 7), parseInt(c.slice(7), 16) / 255); return; } C[n] = c; O[n] = own; };
    const dot = (c, ...r) => { if (/^#ffffff..$/.test(c)) return; r.forEach(([x, y, w = 1, h = 1]) => { const a = Math.round(toX(x)), b = Math.round(toY(y)), e = Math.max(a + 1, Math.round(toX(x + w))), f = Math.max(b + 1, Math.round(toY(y + h))); for (let j = b; j < f; j++) for (let i = a; i < e; i++) put(c, i, j); }); };   // no glints: flat color only
    const art = (cx, cy, rows, pal) => { const X = Math.round(toX(cx + .5) - rows[0].length / 2), Y = Math.round(toY(cy + .5) - rows.length / 2); rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) put(pal[ch], X + i, Y + j); })); };
    return { C, O, part, dot, art, own: k => { own = k; } };
  }

  /* ---- hair: bk hangs behind the body, f is the front of the head, b is the back of it ---- */
  const DOME = rr(13, 16, 26, 24, 11), HEAD = rr(14, 18, 24, 21, 9), curl = pts => un(...pts.map(([x, y, r]) => el(x, y, r, r)));
  const FRINGE = (...v) => both(DOME, (x, y) => y <= v[Math.max(0, Math.min(v.length - 1, Math.floor((x - 13) / 26 * v.length)))]);
  const SIDES = two(rr(13, 22, 3, 8, 1)), SHORTF = un(FRINGE(25, 24, 23, 24, 25, 23, 24, 25), SIDES), SHORTB = both(DOME, over(34));
  const chain = (x, y, n, step, r) => un(...Array.from({ length: n }, (_, i) => el(x, y + i * step, r, r * .8)));
  const AFRO = curl([[25.5, 14, 9], [15, 17, 7], [36, 17, 7], [11, 25, 6], [40, 25, 6], [12, 32, 4.5], [39, 32, 4.5], [20, 11, 6], [31, 11, 6]]), LOCF = two(un(rr(10, 22, 3, 22, 1), rr(14, 22, 2, 16, 1))), FACEH = el(25.5, 32, 10, 9.5);
  const HAIR = [
    ["Short", { f: SHORTF, b: SHORTB }],
    ["Long", { bk: rr(10, 20, 32, 29, 8), f: un(FRINGE(27, 25, 24, 23, 23, 24, 25, 27), two(rr(11, 23, 4, 22, 2))), b: rr(11, 16, 30, 33, 10) }],
    ["Ponytail", { bk: un(el(42, 24, 5, 8), el(43, 32, 3, 6)), f: un(FRINGE(26, 24, 23, 23, 24, 25, 26, 27), SIDES), b: both(DOME, over(33)), b2: un(el(25.5, 33, 5, 7), el(25.5, 41, 3.5, 6)), tie: [22, 26, 8, 2] }],
    ["Bun", { top: el(25.5, 12, 6.5, 5.5), f: un(FRINGE(26, 24, 22, 22, 22, 22, 24, 26), SIDES), b: SHORTB }],
    ["Curls", { f: cut(AFRO, FACEH), b: un(AFRO, el(25.5, 27, 14, 11)), curly: true }],
    ["Swoop", { f: un(FRINGE(29, 28, 27, 25, 23, 21, 21, 23), pg([12, 20], [18, 12], [34, 11], [41, 17], [36, 20], [20, 22]), mir(rr(13, 22, 3, 7, 1))), b: un(SHORTB, pg([12, 20], [18, 12], [34, 11], [41, 17], [36, 20])) }],
    ["Bob", { bk: rr(9, 20, 34, 20, 6), f: un(both(DOME, over(25)), two(rr(9, 21, 7, 18, 3))), b: rr(9, 16, 34, 24, 9) }],
    ["Braids", { f: un(FRINGE(26, 24, 23, 22, 22, 23, 24, 26), SIDES), b: SHORTB, ropes: two(chain(10, 34, 6, 3.6, 2.7)), ties: [[8, 54, 5, 2], [39, 54, 5, 2]] }],
    ["Locs", { bk: two(un(rr(8, 24, 3, 22, 1), rr(12, 26, 3, 24, 1))), f: un(FRINGE(25, 24, 23, 23, 23, 23, 24, 25), LOCF), b: un(DOME, ...[10, 14, 18, 22, 26, 30, 34, 38].map((x, i) => rr(x, 24, 3, 22 + i % 2 * 3, 1))), strands: true }],
    ["Spikes", { f: un(both(DOME, over(24)), pg([12, 24], [8, 14], [16, 17], [15, 6], [22, 14], [26, 3], [30, 14], [37, 6], [36, 17], [44, 14], [40, 24])), b: un(SHORTB, pg([12, 24], [8, 14], [16, 17], [15, 6], [22, 14], [26, 3], [30, 14], [37, 6], [36, 17], [44, 14], [40, 24])) }],
    ["Mohawk", { f: pg([22, 25], [20, 12], [23, 13], [22, 4], [26, 8], [29, 3], [29, 12], [32, 11], [30, 25]), b: un(pg([20, 26], [20, 12], [23, 13], [22, 4], [26, 8], [29, 3], [29, 12], [32, 11], [31, 26]), rr(22, 22, 8, 15, 3)) }],
    ["Buzz cut", { f: both(HEAD, un(over(23), two(rr(13, 18, 3, 10)))), b: both(HEAD, over(33)), low: true }],
    ["Bald", { shine: true }],
    ["Pigtails", { bk: two(un(el(7, 30, 5, 7), el(6, 38, 3, 5))), f: un(FRINGE(26, 24, 23, 21, 21, 23, 24, 26), SIDES), b: SHORTB, ties: [[10, 25, 3, 4], [39, 25, 3, 4]] }],
    ["Space buns", { top: two(el(15, 13, 6, 5.5)), f: un(FRINGE(26, 24, 22, 21, 21, 22, 24, 26), SIDES), b: SHORTB }],
    ["Mullet", { bk: pg([13, 30], [38, 30], [41, 48], [36, 45], [32, 50], [26, 46], [20, 50], [16, 45], [10, 48]), f: un(both(DOME, over(24)), two(rr(12, 21, 4, 12, 2))), b: un(SHORTB, pg([13, 30], [38, 30], [41, 48], [36, 45], [32, 50], [26, 46], [20, 50], [16, 45], [10, 48])) }],
    ["Pompadour", { f: un(both(DOME, over(23)), el(25.5, 14, 14, 8), SIDES), b: un(SHORTB, el(25.5, 14, 13, 7)) }],
    ["Bowl cut", { f: both(rr(12, 15, 28, 24, 11), over(28)), b: both(rr(12, 15, 28, 24, 11), over(33)) }],
    ["Flame", { f: un(FRINGE(26, 24, 23, 24, 24, 23, 24, 26), pg([13, 25], [10, 14], [16, 17], [17, 7], [22, 13], [24, 0], [31, 10], [35, 4], [35, 14], [42, 9], [39, 25])), b: un(SHORTB, pg([13, 25], [10, 14], [16, 17], [17, 7], [22, 13], [24, 0], [31, 10], [35, 4], [35, 14], [42, 9], [39, 25])) }],
    ["Side shave", { bk: rr(8, 22, 9, 26, 4), f: un(both(DOME, (x, y) => x < 30 && y < 27 - (x - 13) * .35), rr(9, 20, 6, 27, 3)), b: un(both(DOME, (x, y) => x > 20 && y < 35), rr(36, 20, 7, 28, 3)), stubble: true }],
    ["Puffs", { top: two(curl([[10, 17, 7], [6, 21, 5], [13, 11, 5], [7, 14, 5]])), f: un(FRINGE(24, 23, 22, 21, 21, 22, 23, 24), SIDES), b: SHORTB, curly: true }],
    ["Floor length", { bk: un(rr(7, 20, 38, 40, 10), rr(5, 50, 42, 15, 6)), f: un(FRINGE(28, 26, 24, 22, 22, 24, 26, 28), two(rr(9, 23, 5, 36, 2))), b: un(rr(9, 16, 34, 40, 11), rr(5, 48, 42, 17, 6)) }]
  ];

  /* ---- hats: p paints, m is the chosen color, F is true from the front ---- */
  const CAPD = both(rr(12, 12, 28, 26, 12), over(23)), GOLD = M3("#f2c14e"), SNOW = M3("#eef2ff"), STEEL = M3("#a7b1c9"), DARK = M3("#3a3f5c"), RED = M3("#dd4b4b"), LEAF = M3("#5aa845"), WOOD = M3("#a56b3c"), PINK = M3("#f59ac4");
  const HATS = [
    ["No hat", null],
    ["Cap", (p, m, F) => { p.part(CAPD, m); p.part(el(25.5, 11.5, 1.6, 1.2), m); if (F) { p.part(rr(10, 21, 32, 5, 2), m); p.part(el(25.5, 17, 3.4, 3), SNOW, { flat: 1 }); p.dot("#f2c14e", [24, 16, 4, 2]); } else p.dot(OUT, [20, 21, 12, 1], [21, 20, 10, 1]); }, "top"],
    ["Backwards cap", (p, m, F) => { p.part(CAPD, m); if (F) { p.part(both(rr(20, 17, 12, 10, 5), over(23)), M3("#0f1740"), { flat: 1 }); p.dot("#f2c14e", [22, 22, 8, 1]); } else p.part(rr(11, 22, 30, 7, 3), m); }, "top"],
    ["Visor", (p, m, F) => { p.part(both(rr(12, 17, 28, 20, 10), (x, y) => y > 18 && y < 24), m); if (F) p.part(rr(9, 22, 34, 5, 2), m); }],
    ["Headband", (p, m, F) => { p.part(both(rr(12, 16, 28, 24, 11), (x, y) => y > 20 && y < 25), m); if (!F) p.part(un(ln(14, 24, 8, 30, 1.4), ln(14, 23, 6, 25, 1.4)), m); }],
    ["Beanie", (p, m) => { p.part(both(rr(12, 9, 28, 30, 13), over(24)), m); p.part(rr(11, 20, 30, 6, 2), m); for (let x = 13; x < 40; x += 3) p.dot(OUT + "55", [x, 21, 1, 4]); p.part(el(25.5, 7, 4.4, 4), SNOW); }, "top"],
    ["Bucket hat", (p, m) => { p.part(both(rr(14, 10, 24, 20, 7), over(20)), m); p.part(pg([14, 18], [37, 18], [45, 27], [6, 27]), m); p.dot("#ffffff88", [15, 18, 22, 1]); }, "top"],
    ["Cowboy hat", (p, m) => { p.part(un(el(19.5, 11, 7, 8), el(31.5, 11, 7, 8), rr(14, 11, 24, 10, 2)), m); p.part(rr(13, 17, 26, 3), GOLD, { flat: 1 }); p.part(un(rr(5, 20, 42, 4, 2), el(5, 18, 4, 4), el(46, 18, 4, 4)), m); p.dot("#ffffff", [24, 17, 4, 3]); }, "top"],
    ["Head scarf", (p, m, F) => { p.part(rr(15, 34, 22, 12, 5), m); if (F) { p.part(cut(rr(11, 14, 30, 28, 13), el(25.5, 30.5, 10, 9)), m); } else p.part(rr(11, 14, 30, 28, 13), m); }, "all"],
    ["Pickle hat", p => { p.part(both(el(25.5, 18, 11, 19), over(23)), M3("#7dbb46")); p.dot("#4f8630", [22, 6, 2, 2], [28, 9, 2, 2], [20, 13, 2, 2], [26, 15, 2, 2], [31, 17, 2, 2], [17, 19, 2, 2], [23, 20, 2, 2]); p.dot("#c4ea8e", [20, 8, 1, 5]); p.part(rr(12, 21, 28, 5, 2), M3("#5f9c38")); }, "top", 1],
    ["Crown", p => { p.part(pg([13, 24], [11, 8], [18, 15], [25.5, 5], [33, 15], [40, 8], [38, 24]), GOLD); p.dot("#ff5c6c", [24, 16, 3, 3]); p.dot("#59b4ee", [16, 17, 2, 3], [33, 17, 2, 3]); p.dot("#fff6c4", [12, 8], [25, 5], [39, 8]); p.part(rr(13, 21, 26, 4, 1), GOLD); }, 0, 1],
    ["Wizard hat", (p, m) => { p.part(pg([13, 24], [21, 9], [30, 1], [37, 4], [31, 9], [38, 24]), m); p.part(rr(5, 21, 42, 5, 2), m); p.dot("#ffe66b", [21, 15, 3, 1], [22, 14, 1, 3], [30, 11, 1, 1], [31, 18, 3, 1], [32, 17, 1, 3], [27, 7, 1, 1]); }, "top"],
    ["Viking helmet", p => { p.part(two(pg([14, 20], [5, 17], [2, 6], [6, 3], [8, 11], [16, 14])), SNOW); p.part(both(rr(12, 11, 28, 28, 13), over(23)), STEEL); p.part(rr(12, 20, 28, 5, 1), GOLD); p.part(rr(23, 11, 6, 17, 1), GOLD); p.dot("#7a5a22", [15, 22, 2, 1], [20, 22, 2, 1], [30, 22, 2, 1], [35, 22, 2, 1]); }, "top", 1],
    ["Propeller cap", (p, m, F) => { [[12, 19, "#ef5350"], [19, 26, "#f6d155"], [26, 33, "#4a90e6"], [33, 40, "#6cc46a"]].forEach(([a, b, c]) => p.part(both(CAPD, (x) => x >= a && x < b), M3(c), { flat: 1 })); p.part(rr(25, 6, 2, 6), STEEL); p.part(un(el(18, 5.5, 7, 2.2), el(33, 5.5, 7, 2.2)), RED); if (F) p.part(rr(11, 21, 30, 5, 2), M3("#ef5350")); }, "top", 1],
    ["Chef hat", p => { p.part(curl([[15, 9, 7], [25.5, 6, 8], [36, 9, 7], [21, 12, 6], [31, 12, 6]]), SNOW); p.part(rr(13, 14, 26, 11, 2), SNOW); for (const x of [18, 23, 28, 33]) p.dot("#b7c2e6", [x, 17, 1, 6]); }, "top", 1],
    ["Bunny ears", (p, m) => { p.part(un(el(17.5, 10, 4.6, 9), pg([29, 20], [29, 5], [32, 1], [37, 2], [45, 8], [46, 13], [42, 14], [36, 9], [37, 20])), m); p.dot("#f59ac4", [17, 4, 2, 12], [32, 5, 2, 13]); p.part(both(rr(12, 16, 28, 24, 11), (x, y) => y > 17 && y < 21), DARK); }],
    ["Cat ears", (p, m) => { p.part(two(pg([12, 24], [11, 6], [24, 16])), m); p.dot("#f59ac4", [14, 13, 3, 6], [35, 13, 3, 6], [15, 11, 1, 2], [36, 11, 1, 2]); }],
    ["Frog hat", (p, m, F) => { const g = M3("#7cc24a"); p.part(both(rr(11, 12, 30, 28, 13), over(25)), g); p.part(two(el(16, 10, 6, 6)), g); if (F) { p.part(two(el(16, 9.5, 3.4, 3.6)), SNOW, { flat: 1 }); p.dot(OUT, [15, 8, 3, 4], [34, 8, 3, 4]); p.dot("#3f7a28", [20, 19, 12, 1], [18, 18, 2, 1], [32, 18, 2, 1]); p.dot("#f59ac4", [14, 20, 3, 2], [35, 20, 3, 2]); } }, "top", 1],
    ["Shark hat", (p, m, F) => { const s = M3("#6f8fb8"); p.part(pg([20, 13], [27, -1], [33, 13]), s); p.part(both(rr(10, 9, 32, 34, 14), over(26)), s); if (F) { p.dot("#ffffff", [14, 16, 3, 3], [35, 16, 3, 3]); p.dot(OUT, [15, 17, 2, 2], [35, 17, 2, 2]); p.part(pg([12, 24], [39, 24], [39, 25], [37, 29], [34, 25], [31, 29], [28, 25], [25.5, 29], [23, 25], [20, 29], [17, 25], [14, 29], [12, 25]), SNOW, { flat: 1 }); } }, "top", 1],
    ["Party hat", (p, m) => { p.part(pg([16, 21], [25.5, 0], [35, 21]), m); p.dot("#ffffff", [22, 14, 2, 2], [28, 16, 2, 2], [25, 9, 2, 2], [19, 18, 2, 2]); p.part(curl([[25.5, 1.5, 2.6]]), GOLD); p.part(two(el(18, 20.5, 4, 1.8)), GOLD); }],
    ["Top hat", (p, m) => { p.part(rr(14, -1, 24, 23, 2), m); p.part(rr(14, 15, 24, 4), RED, { flat: 1 }); p.part(rr(7, 20, 38, 4, 2), m); }, "top"],
    ["Halo", p => { p.part(cut(el(25.5, 7, 13, 4.4), el(25.5, 7, 9, 2)), M3("#ffe66b")); }, 0, 1],
    ["Devil horns", p => { p.part(two(pg([13, 20], [9, 13], [10, 3], [13, 9], [20, 16])), RED); }, 0, 1],
    ["Space helmet", (p, m, F) => { p.part(cut(el(25.5, 27, 18, 18), F ? el(25.5, 28, 14, 12) : el(0, 0, 1, 1)), SNOW); if (F) { p.dot("#ffffffaa", [15, 20, 2, 5], [17, 18, 3, 2]); p.dot("#59b4ee33", [13, 24, 25, 12]); } p.part(two(rr(4, 24, 5, 8, 2)), M3("#ef8a45")); p.part(rr(34, 4, 2, 8), STEEL); p.part(el(35, 3, 2.2, 2.2), RED); }, 0, 1],
    ["Flower crown", p => { p.part(both(rr(12, 16, 28, 24, 11), (x, y) => y > 18 && y < 23), LEAF); [[14, 21, "#ef8fb4"], [20, 18, "#f6d155"], [26, 17, "#ffffff"], [32, 18, "#9a7be0"], [38, 21, "#ef5350"]].forEach(([x, y, c]) => { p.part(un(el(x - 1.6, y, 2, 2), el(x + 1.6, y, 2, 2), el(x, y - 1.6, 2, 2), el(x, y + 1.6, 2, 2)), M3(c), { flat: 1 }); p.dot("#ffb63b", [x - 1, y - 1, 2, 2]); }); }, 0, 1],
    ["Pirate hat", (p, m) => { p.part(pg([4, 22], [12, 9], [25.5, 3], [39, 9], [47, 22], [36, 19], [25.5, 22], [15, 19]), m); p.dot("#f4f6ff", [23, 9, 6, 4], [24, 13, 4, 2]); p.dot(OUT, [24, 10, 1, 2], [27, 10, 1, 2]); p.dot("#f4f6ff", [21, 15, 2, 1], [29, 15, 2, 1], [23, 16, 6, 1]); p.part(both(rr(12, 16, 28, 24, 11), (x, y) => y > 20 && y < 25), m); }, "top"],
    ["Traffic cone", p => { p.part(pg([15, 21], [23, -1], [28, -1], [36, 21]), M3("#f5813a")); p.part(both(pg([15, 21], [23, -1], [28, -1], [36, 21]), (x, y) => y > 6 && y < 12), SNOW, { line: false }); p.part(rr(8, 20, 35, 5, 1), M3("#f5813a")); }, "top", 1],
    ["Mushroom", (p, m) => { p.part(both(el(25.5, 21, 20, 19), over(23)), m); p.part(un(el(16, 12, 3.6, 3), el(28, 7, 4.4, 3), el(37, 15, 3.6, 3), el(24, 17, 3, 2.4)), SNOW, { flat: 1 }); p.part(rr(11, 22, 30, 4, 2), M3("#ffe9c9")); }, "top"],
    ["Rubber duck", p => { p.part(un(el(24, 14, 10, 6), pg([30, 10], [37, 6], [36, 15])), M3("#ffd93b")); p.part(el(18, 6, 6, 6), M3("#ffd93b")); p.part(rr(8, 6, 6, 3, 1), M3("#ff8c3b")); p.dot(OUT, [16, 4, 2, 2]); }, 0, 1],
    ["Unicorn horn", (p, m) => { p.part(pg([22, 21], [25.5, -1], [30, 21]), m); p.dot("#ffffff99", [23, 17, 6, 1], [24, 12, 4, 1], [25, 7, 2, 1]); }],
    ["Peach hat", p => { p.part(un(both(el(19.5, 15, 10, 11), over(24)), both(el(31.5, 15, 10, 11), over(24))), (x, y, k, u, v) => k === 1 ? "#d9603f" : u > .55 && v > .2 ? "#f58a5a" : "#ffb27a"); p.dot("#d9603f", [25, 6, 1, 14]); p.part(pg([26, 5], [34, -1], [38, 3], [31, 7]), LEAF); p.part(rr(24, 0, 2, 6), WOOD); }, "top", 1],
    ["Eagle hat", (p, m, F) => { p.part(both(rr(11, 10, 30, 32, 13), over(25)), SNOW); p.part(pg([16, 13], [12, 7], [20, 9], [22, 4], [27, 8], [33, 4], [32, 10], [39, 8], [35, 14]), SNOW); if (F) { p.dot(OUT, [16, 17, 4, 3], [32, 17, 4, 3], [15, 15, 5, 1], [32, 15, 5, 1]); p.dot("#ffffff", [17, 17, 1, 1], [34, 17, 1, 1]); p.part(pg([20, 20], [31, 20], [28, 27], [25.5, 31], [23, 27]), M3("#ffb63b")); } }, "top", 1]
  ];

  /* ---- clothes ---- */
  const T = rr(17, 38, 18, 16, 4), TW = rr(16, 38, 20, 17, 4);
  const HEART = [".#.#.", "#####", ".###.", "..#.."], STAR = ["..#..", "#####", ".###.", ".#.#."];
  const TEXT = ["###.#.#.###", "#.#.#.#..#.", "#.#.#.#..#.", "###.###..#."];
  // sleeve: 0 none, 1 short, 2 long. d paints details on top of the shirt
  const TOPS = [
    ["Tee", 1], ["Tank top", 0], ["Long sleeve", 2],
    ["Stripes", 1, (p, m, a) => { for (const y of [41, 45, 49]) p.part(both(T, (x, j) => j >= y && j < y + 2), a, { line: false, flat: 1 }); }],
    ["Baseball tee", 2, (p, m, a, F) => { if (F) p.dot(a[0], [25, 40, 1, 1], [25, 43, 1, 1], [25, 46, 1, 1]); }, "alt"],
    ["Polo", 1, (p, m, a, F) => { p.part(pg([20, 37], [31, 37], [30, 41], [21, 41]), a, { flat: 1 }); if (F) p.dot(a[1], [25, 41, 2, 5]); }],
    ["Hoodie", 2, (p, m, a, F) => { if (F) { p.part(pg([18, 37], [33, 37], [30, 43], [21, 43]), m); p.dot("#ffffff", [22, 42, 1, 5], [28, 42, 1, 5]); p.part(pg([20, 48], [31, 48], [33, 53], [18, 53]), m); } else p.part(rr(18, 37, 15, 9, 5), m); }],
    ["Heart", 1, (p, m, a, F) => F && p.part(bm(25.5, 45, HEART), M3("#ff5c7a"), { flat: 1, line: false })],
    ["Pickleball", 1, (p, m, a, F) => { if (F) { p.part(el(25.5, 45.5, 5, 5), M3("#e9f86a")); p.dot("#8fa02c", [23, 43, 2, 2], [27, 43, 2, 2], [25, 46, 2, 2], [22, 47, 1, 1], [29, 47, 1, 1]); } }],
    ["Hawaiian", 1, (p, m, a, F) => { [[18, 41, "#ff7aa8"], [29, 40, "#ffe66b"], [23, 47, "#ffe66b"], [30, 48, "#ff7aa8"], [18, 50, "#ffffff"], [25, 42, "#ffffff"]].forEach(([x, y, c]) => p.art(x + 1, y + 1, ["cc", "cc"], { c })); if (F) { p.dot(OUT, [25, 39, 1, 15]); p.part(two(pg([20, 37], [25, 37], [24, 42])), m, { flat: 1 }); } }],
    ["Varsity jacket", 2, (p, m, a, F) => { p.dot("#f2c14e", [18, 52, 16, 1]); if (F) { p.dot(OUT, [25, 38, 1, 16]); p.art(21, 44, ["##", "#.", "##"], { "#": "#ffffff" }); p.dot("#f2c14e", [28, 43, 1, 1], [28, 47, 1, 1]); } else p.part(bm(25.5, 46, STAR), M3("#f2c14e"), { flat: 1, line: false }); }, "white"],
    ["Jersey 11", 1, (p, m, a) => { p.dot(a[0], [17, 40, 1, 13], [33, 40, 1, 13]); p.art(25.5, 46, [".#..#", "##.##", ".#..#", ".#..#", ".#..#"], { "#": a[0] }); }],
    ["Overshirt", 2, (p, m, a, F) => { if (F) { p.part(pg([22, 37], [30, 37], [29, 54], [23, 54]), SNOW); p.dot("#b7c2e6", [25, 41, 1, 12]); } p.dot("#ffffff66", [18, 44, 3, 1], [31, 44, 3, 1]); }],
    ["Puffer vest", 0, (p, m, a, F) => { for (const y of [38, 42, 46, 50]) p.part(rr(15, y, 22, 4, 2), m); if (F) p.dot(OUT, [25, 38, 1, 16]); }, "tee"],
    ["Smiley", 1, (p, m, a, F) => { if (F) { p.part(el(25.5, 45.5, 5, 5), M3("#ffd93b")); p.dot(OUT, [23, 43, 1, 2], [27, 43, 1, 2], [22, 47, 1, 1], [28, 47, 1, 1], [23, 48, 5, 1]); } }],
    ["Lightning", 1, (p, m, a, F) => p.part(pg([27, 39], [21, 47], [25, 47], [23, 53], [31, 44], [27, 44], [30, 39]), M3("#ffe66b"))],
    ["Peach", 1, (p, m, a, F) => { if (F) { p.part(un(el(23.5, 46.5, 3.6, 4.4), el(27.5, 46.5, 3.6, 4.4)), M3("#ff9d6b")); p.dot("#d9603f", [25, 44, 1, 5]); p.part(pg([26, 42], [31, 39], [31, 43]), LEAF, { flat: 1 }); } }],
    ["OUT! tee", 1, (p, m, a) => p.art(25.5, 45, TEXT, { "#": a[0] }), "late"],
    ["Leather jacket", 2, (p, m, a, F) => { if (F) { p.part(pg([21, 37], [30, 37], [26, 47]), SNOW); p.part(two(pg([17, 38], [22, 38], [25, 46], [19, 44])), m); p.dot("#cfd6ea", [26, 47, 1, 7], [19, 48, 3, 1], [30, 48, 3, 1]); } else p.art(25.5, 45, ["#..#..#", ".#.#.#.", "..###..", "...#..."], { "#": "#f59a45" }); }],
    ["Ugly sweater", 2, (p, m, a) => { for (const y of [39, 52]) p.art(25.5, y, ["#.#.#.#.#."], { "#": a[0] }); p.part(pg([25.5, 41], [30, 49], [21, 49]), LEAF, { flat: 1 }); p.dot("#ffe66b", [25, 41, 2, 1]); p.dot("#ff5c6c", [24, 46], [27, 47], [25, 44]); p.dot("#ffffff", [19, 44], [32, 43], [18, 47], [32, 48]); }],
    ["Crop top", 1, null, "crop"]
  ];
  // len: how far down the leg it goes, 0 to 11. d paints details
  const BOTS = [
    ["Shorts", 5], ["Long shorts", 8], ["Skirt", 0, (p, m) => { p.part(pg([17, 51], [34, 51], [38, 60], [13, 60]), m); for (const x of [18, 23, 28, 33]) p.dot(OUT + "55", [x, 54, 1, 6]); }], ["Pants", 11],
    ["Tutu", 0, (p, m) => { p.part(un(...[13, 18, 23, 28, 33, 38].map(x => el(x, 57, 4, 3.4))), m); p.part(un(...[15, 20.5, 25.5, 30.5, 36].map(x => el(x, 54, 4, 3))), m); p.part(rr(17, 50, 18, 3, 1), m); }],
    ["Ripped jeans", 11, (p, m, L) => { p.dot(L[0], [19, 55, 4, 1], [20, 58, 4, 1], [28, 57, 4, 1]); p.dot("#ffffff88", [19, 56, 4, 1], [28, 58, 4, 1]); }],
    ["Track pants", 11, (p) => p.dot("#ffffff", [17, 53, 1, 8], [19, 53, 1, 8], [32, 53, 1, 8], [34, 53, 1, 8])],
    ["Bell bottoms", 11, (p, m) => p.part(two(pg([18, 55], [24, 55], [25, 63], [14, 63])), m)],
    ["Heart boxers", 5, p => { for (const [x, y] of [[18, 53], [22, 56], [28, 53], [32, 56]]) p.dot("#ff5c7a", [x, y, 2, 2]); }],
    ["Cargo shorts", 8, (p, m) => p.part(two(rr(14, 55, 5, 5, 1)), m)]
  ];
  // shoes, drawn once per foot. x is the left edge of the foot, y its sole, s is -1 for the left foot
  const KICKS = [
    ["Sneakers", (p, m, x, y, s) => { p.part(rr(x, y - 5, 10, 5, 2), m); p.part(rr(x, y - 1, 10, 2), SNOW, { flat: 1 }); p.dot("#ffffff", [x + 3, y - 4, 3, 1]); }],
    ["High tops", (p, m, x, y, s) => { p.part(un(rr(x + (s < 0 ? 1 : 1), y - 10, 8, 9, 1), rr(x, y - 5, 10, 5, 2)), m); p.part(rr(x, y - 1, 10, 2), SNOW, { flat: 1 }); p.dot("#ffffff", [x + 3, y - 8, 4, 1], [x + 3, y - 6, 4, 1], [x + 3, y - 4, 4, 1]); }],
    ["Clogs", (p, m, x, y) => { p.part(rr(x - 1, y - 6, 12, 7, 3), m); p.dot(OUT + "99", [x + 2, y - 4], [x + 5, y - 4], [x + 8, y - 4], [x + 3, y - 2], [x + 6, y - 2]); }],
    ["Cowboy boots", (p, m, x, y, s) => { p.part(un(rr(x + 1, y - 13, 8, 12, 1), rr(x, y - 5, 10, 5, 2)), m); p.part(rr(x, y - 1, 10, 2), M3("#5b3a2c"), { flat: 1 }); p.dot("#ffe66b", [x + 4, y - 10, 2, 4]); }],
    ["Rain boots", (p, m, x, y) => { p.part(un(rr(x, y - 12, 9, 11, 2), rr(x - 1, y - 6, 12, 7, 3)), m); p.dot("#ffffff88", [x + 1, y - 10, 1, 5]); }],
    ["Socks and slides", (p, m, x, y) => { p.part(rr(x + 1, y - 9, 8, 9, 2), SNOW); p.dot("#dd4b4b", [x + 2, y - 8, 6, 1]); p.part(rr(x - 1, y - 5, 12, 3, 1), m); p.part(rr(x - 1, y - 1, 12, 2), m, { flat: 1 }); }],
    ["Bunny slippers", (p, m, x, y) => { p.part(un(el(x + 2.5, y - 8, 1.6, 4), el(x + 7, y - 8, 1.6, 4)), PINK); p.part(rr(x - 1, y - 6, 12, 7, 3), m); p.dot(OUT, [x + 2, y - 4], [x + 7, y - 4]); p.dot("#ff7aa8", [x + 4, y - 3, 2, 1]); }],
    ["Roller skates", (p, m, x, y) => { p.part(un(rr(x + 1, y - 12, 8, 9, 1), rr(x, y - 7, 10, 4, 1)), m); p.dot("#ffffff", [x + 3, y - 10, 4, 1], [x + 3, y - 8, 4, 1]); p.part(un(el(x + 2, y - 1, 1.9, 1.9), el(x + 7.6, y - 1, 1.9, 1.9)), M3("#ffe66b")); }],
    ["Rocket boots", (p, m, x, y) => { p.part(pg([x + 2, y - 2], [x + 8, y - 2], [x + 5, y + 3]), M3("#ff9d3b"), { flat: 1 }); p.dot("#ffe66b", [x + 4, y - 1, 2, 2]); p.part(un(rr(x + 1, y - 11, 8, 8, 2), rr(x, y - 6, 10, 4, 1)), STEEL); p.part(rr(x, y - 8, 10, 2), m, { flat: 1 }); }],
    ["Barefoot", (p, m, x, y, s, L) => { p.part(rr(x, y - 4, 10, 5, 2), L); p.dot(mix(typeof L === "function" ? "#8490ad" : L[1], OUT, .3), [x + 2, y - 1], [x + 4, y - 1], [x + 6, y - 1]); }],
    ["Flippers", (p, m, x, y, s) => { p.part(rr(x + 1, y - 7, 8, 6, 2), m); p.part(pg([x + 1, y - 4], [x + 9, y - 4], [x + 13, y + 1], [x - 3, y + 1]), m); }]
  ];

  /* ---- paddles, or something like one. hx, hy is the hand and it sticks up from there ---- */
  const grip = (p, x, y) => p.part(rr(x - 1, y - 6, 3, 9, 1), DARK, { flat: 1 });
  const TOOLS = [
    ["Paddle", (p, m, x, y) => { grip(p, x, y); p.part(rr(x - 5, y - 19, 11, 14, 4), m); p.dot("#ffffff66", [x - 3, y - 17, 1, 8]); }],
    ["Big round", (p, m, x, y) => { grip(p, x, y); p.part(el(x + .5, y - 12, 7, 7.4), m); p.part(el(x + .5, y - 12, 3, 3), GOLD, { flat: 1 }); }],
    ["Frying pan", (p, m, x, y) => { p.part(rr(x - 1, y - 7, 3, 10, 1), WOOD, { flat: 1 }); p.part(el(x + .5, y - 12, 6.6, 6.6), DARK); p.part(el(x + .5, y - 12, 4.4, 4.2), SNOW, { flat: 1 }); p.dot("#ffb63b", [x - 1, y - 14, 4, 4]); }, 1],
    ["Pizza slice", (p, m, x, y) => { p.part(pg([x, y + 1], [x - 7, y - 16], [x + 8, y - 16]), M3("#ffcf5a")); p.part(rr(x - 7, y - 20, 16, 5, 2), M3("#d18a45")); p.dot("#d9413b", [x - 3, y - 13, 3, 3], [x + 2, y - 12, 3, 3], [x - 1, y - 7, 3, 3]); }, 1],
    ["Guitar", (p, m, x, y) => { p.part(rr(x - 1, y - 22, 3, 14), WOOD); p.part(rr(x - 2, y - 24, 5, 4, 1), DARK); p.part(un(el(x + .5, y - 8, 4.6, 4), el(x + .5, y - 2, 6, 5)), m); p.dot(OUT, [x - 1, y - 6, 3, 3]); p.dot("#ffffffaa", [x, y - 20, 1, 20]); }],
    ["Fish", (p, m, x, y) => { p.part(pg([x - 4, y + 3], [x + 5, y + 3], [x + .5, y - 4]), m); p.part(el(x + .5, y - 11, 5, 9), m); p.dot("#ffffff", [x - 2, y - 17, 3, 3]); p.dot(OUT, [x - 1, y - 16, 1, 1], [x - 2, y - 12, 1, 4]); p.dot("#ffffff66", [x + 1, y - 10, 2, 1], [x, y - 7, 2, 1]); }],
    ["Baguette", (p, m, x, y) => { p.part(ln(x - 1, y + 2, x + 3, y - 20, 3), M3("#d9994f")); for (let i = 0; i < 4; i++) p.dot("#f7d9a0", [x - 1 + i, y - 3 - i * 5, 3, 2]); }, 1],
    ["Lollipop", (p, m, x, y) => { p.part(rr(x, y - 8, 2, 11), SNOW, { flat: 1 }); p.part(el(x + 1, y - 13, 7, 7), (a, b, k) => { const t = Math.floor(Math.hypot(a - x - 1, b - y + 13) * .8 + Math.atan2(b - y + 13, a - x - 1) * .95 + 9) % 2, c = Array.isArray(m) ? m[0] : m(a, b, 0, .5, .5); return t ? "#ffffff" : c; }); }],
    ["Magic wand", (p, m, x, y) => { p.part(ln(x, y + 2, x + 1, y - 12, 1.3), DARK, { flat: 1 }); p.part(pg([x + 1, y - 24], [x + 3.4, y - 18], [x + 9, y - 17], [x + 4.6, y - 13], [x + 6, y - 7], [x + 1, y - 11], [x - 4, y - 7], [x - 2.6, y - 13], [x - 7, y - 17], [x - 1.4, y - 18]), m); }],
    ["Cactus", (p, m, x, y) => { const g = M3("#5fae52"); p.part(un(rr(x - 2, y - 20, 6, 20, 3), rr(x - 7, y - 14, 4, 7, 2), rr(x - 5, y - 10, 5, 3, 1), rr(x + 5, y - 17, 4, 8, 2), rr(x + 2, y - 12, 5, 3, 1)), g); p.dot("#d9f2b0", [x, y - 17], [x + 1, y - 12], [x - 1, y - 7], [x + 6, y - 15]); p.part(el(x + 1, y - 21, 2.6, 2), PINK, { flat: 1 }); p.part(rr(x - 4, y - 2, 10, 6, 1), M3("#d9764a")); }, 1],
    ["Fly swatter", (p, m, x, y) => { p.part(rr(x, y - 10, 2, 13), STEEL, { flat: 1 }); p.part(rr(x - 5, y - 22, 12, 13, 2), m); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) p.dot(OUT + "88", [x - 3 + i * 2.5 | 0, y - 20 + j * 3, 1, 1]); }],
    ["Foam finger", (p, m, x, y) => { p.part(un(rr(x - 6, y - 11, 13, 13, 3), rr(x - 4, y - 24, 6, 16, 3), rr(x + 5, y - 9, 5, 6, 2)), m); p.dot("#ffffff", [x - 1, y - 8, 2, 7], [x - 2, y - 7, 1, 1]); }],
    ["Popsicle", (p, m, x, y) => { p.part(rr(x - 1, y - 5, 3, 9, 1), M3("#e6c48a"), { flat: 1 }); p.part(rr(x - 5, y - 21, 11, 17, 5), m); p.dot("#ffffff88", [x - 3, y - 17, 1, 9], [x + 1, y - 17, 1, 9]); }],
    ["Tennis racket", (p, m, x, y) => { grip(p, x, y); p.part(cut(el(x + .5, y - 14, 6.6, 8), el(x + .5, y - 14, 4.4, 5.8)), m); for (let i = -4; i <= 4; i += 2) p.dot("#eef2ff", [x + i, y - 18, 1, 9]); for (let i = -18; i <= -10; i += 2) p.dot("#eef2ff", [x - 3, y + i, 8, 1]); }]
  ];

  /* ---- things you wear on your back ---- */
  const FLAP = pg([15, 40], [36, 40], [44, 63], [36, 61], [30, 64], [22, 61], [15, 64], [7, 62]);
  const BACK = [
    ["Nothing", null],
    ["Cape", (p, m, F) => { p.part(FLAP, m); if (!F) p.part(bm(25.5, 50, STAR), M3("#ffe66b"), { flat: 1, line: false }); }, (p, m) => { p.part(un(rr(16, 37, 19, 3, 1)), m); p.dot("#ffe66b", [24, 38, 3, 3]); }],
    ["Angel wings", p => p.part(two(un(el(11, 38, 8, 5), el(6, 43, 6, 6), el(8, 49, 5, 6), el(12, 46, 6, 6))), SNOW), null, 1],
    ["Bat wings", (p, m) => p.part(two(pg([20, 42], [13, 32], [1, 28], [4, 38], [0, 46], [7, 45], [9, 53], [13, 48], [20, 52])), m)],
    ["Butterfly wings", (p, m) => { p.part(two(un(el(9, 36, 8.5, 9), el(11, 50, 7, 7))), m); p.dot("#ffffffaa", [5, 33, 4, 4], [43, 33, 4, 4], [9, 50, 3, 3], [40, 50, 3, 3]); }],
    ["Backpack", (p, m, F) => { p.part(rr(14, 39, 23, 17, 5), m); if (!F) { p.part(rr(19, 46, 13, 8, 2), m); p.dot("#ffe66b", [25, 48, 2, 3]); } }, (p, m) => p.part(two(rr(18, 38, 3, 12, 1)), m)],
    ["Jetpack", (p, m, F) => { p.part(two(F ? pg([7, 56], [15, 56], [11, 66]) : pg([13, 56], [21, 56], [17, 66])), M3("#ff9d3b"), { flat: 1 }); p.part(two(rr(F ? 6 : 12, 37, 10, 19, 4)), m); if (!F) p.part(rr(21, 41, 10, 8, 1), STEEL); p.part(two(rr(F ? 7 : 13, 54, 8, 3)), DARK); }, p => p.part(two(rr(18, 38, 3, 12, 1)), DARK)],
    ["Balloons", p => { p.dot("#d5dcf5", [9, 24, 1, 20], [10, 40, 6, 1]); [[9, 13, "#ef5350"], [4, 21, "#f6d155"], [13, 23, "#4a90e6"]].forEach(([x, y, c]) => p.part(el(x, y, 4.6, 5.6), M3(c))); }, null, 1],
    ["Turtle shell", (p, m, F) => { p.part(el(25.5, 47, F ? 20 : 16, F ? 12 : 11), LEAF); if (!F) { p.part(un(el(25.5, 47, 5, 4), el(16, 45, 3, 3), el(35, 45, 3, 3), el(21, 53, 3, 2.4), el(30, 53, 3, 2.4)), M3("#3f7a28"), { flat: 1 }); } }, null, 1],
    ["Dragon tail", (p, m) => { p.part(un(ln(28, 54, 40, 60, 4), ln(40, 60, 46, 52, 3), pg([43, 52], [47, 44], [50, 53])), m); }]
  ];

  /* ---- whole outfits. hood covers hair, face and all; the face still shows through ---- */
  const FACE = el(25.5, 30.5, 10.5, 9.5), HOOD = cut(rr(11, 14, 30, 28, 13), FACE);
  const body = (p, m, G) => { p.part(TW, m); G.legs(p, m, 11); };
  const SUITS = [
    ["No suit", null],
    ["Pickle suit", { arm: "#7dbb46", p: (p, m, F) => { const g = M3("#7dbb46"); p.part(F ? cut(el(25.5, 34, 16.5, 27), FACE) : el(25.5, 34, 16.5, 27), g); p.dot("#4f8630", [19, 12, 3, 2], [30, 14, 3, 2], [14, 44, 2, 3], [22, 45, 3, 2], [31, 43, 3, 2], [26, 50, 3, 2], [18, 51, 3, 2], [34, 50, 2, 3], [24, 57, 3, 2]); if (!F) p.dot("#4f8630", [20, 22, 3, 2], [30, 26, 3, 2], [23, 33, 3, 2]); p.dot("#c4ea8e", [14, 24, 1, 10], [15, 20, 1, 4]); }, hood: 1 }],
    ["Banana suit", { arm: "#ffd93b", p: (p, m, F) => { const y = M3("#ffd93b"), b = pg([22, 4], [30, 4], [32, 13], [41, 24], [42, 44], [37, 58], [14, 58], [9, 44], [10, 24], [19, 13]); p.part(F ? cut(b, FACE) : b, y); p.part(rr(22, 1, 8, 6, 1), M3("#6b4a22")); p.dot("#d9a51f", [15, 42, 1, 14], [36, 42, 1, 14], [25, 42, 1, 15]); }, hood: 1 }],
    ["Dinosaur", { arm: 0, p: (p, m, F, G) => { p.part(un(ln(30, 56, 44, 62, 4.4)), m); body(p, m, G); if (F) p.part(el(25.5, 48, 6, 7), M3("#fff0c4"), { flat: 1 }); p.part(F ? HOOD : rr(11, 14, 30, 28, 13), m); p.part(un(pg([20, 15], [23, 7], [26, 15]), pg([26, 15], [29, 7], [32, 15])), M3("#ffb63b")); if (!F) for (const y of [20, 27, 34, 42, 49]) p.part(pg([22, y + 5], [25.5, y - 2], [29, y + 5]), M3("#ffb63b")); if (F) { p.part(pg([14, 21], [37, 21], [35, 25], [32, 22], [29, 25], [26, 22], [22, 25], [19, 22], [16, 25]), SNOW, { flat: 1 }); p.dot(OUT, [17, 16, 2, 3], [32, 16, 2, 3]); } }, hood: 1, color: 1 }],
    ["Shark", { arm: "#6f8fb8", p: (p, m, F, G) => { const s = M3("#6f8fb8"); body(p, s, G); if (F) p.part(el(25.5, 47, 6.5, 8), SNOW, { flat: 1 }); else p.part(pg([20, 50], [25.5, 38], [32, 50]), s); p.part(pg([21, 15], [27, 1], [32, 15]), s); p.part(F ? HOOD : rr(11, 14, 30, 28, 13), s); if (F) { p.part(pg([14, 22], [37, 22], [35, 26], [32, 23], [29, 26], [26, 23], [22, 26], [19, 23], [16, 26]), SNOW, { flat: 1 }); p.dot(OUT, [15, 17, 3, 3], [33, 17, 3, 3]); } }, hood: 1 }],
    ["Astronaut", { arm: "#eef2ff", p: (p, m, F, G) => { body(p, SNOW, G); p.part(rr(17, 36, 18, 4, 2), STEEL); if (F) { p.part(rr(20, 43, 12, 8, 1), M3("#c9d2e8")); p.dot("#ef5350", [22, 45, 2, 2]); p.dot("#6cc46a", [25, 45, 2, 2]); p.dot("#4a90e6", [28, 45, 2, 2]); p.dot("#5d6884", [22, 48, 8, 1]); } else p.part(rr(18, 40, 16, 13, 2), M3("#c9d2e8")); p.dot("#ef8a45", [17, 52, 18, 1]); } }],
    ["Knight", { arm: "#a7b1c9", p: (p, m, F, G) => { body(p, STEEL, G); p.part(two(el(16, 41, 5, 4)), STEEL); p.part(pg([20, 41], [31, 41], [31, 48], [25.5, 54], [20, 48]), m); p.dot("#ffffff", [25, 43, 2, 8], [22, 45, 8, 2]); }, color: 1 }],
    ["Ninja", { arm: "#3a3f5c", p: (p, m, F, G) => { body(p, DARK, G); p.part(pg([18, 38], [33, 38], [25.5, 47]), M3("#22253a"), { flat: 1 }); p.part(rr(16, 49, 20, 4, 1), m); p.part(F ? cut(rr(12, 15, 28, 25, 12), rr(14, 26, 24, 8, 3)) : rr(12, 15, 28, 25, 12), DARK); p.part(both(rr(12, 15, 28, 25, 12), (x, y) => y > 21 && y < 25), m); if (!F) p.part(un(ln(26, 24, 18, 32, 1.6), ln(26, 24, 22, 35, 1.6)), m); }, hood: 1, mask: 1, color: 1 }],
    ["Superhero", { arm: 0, p: (p, m, F, G) => { body(p, m, G); p.part(pg([17, 51], [34, 51], [32, 57], [26, 58], [19, 57]), GOLD); p.part(rr(17, 49, 18, 3), GOLD, { flat: 1 }); if (F) { p.part(pg([25.5, 39], [32, 43], [25.5, 50], [19, 43]), GOLD); p.dot("#dd4b4b", [24, 42, 3, 4], [23, 43, 5, 1]); } }, color: 1 }],
    ["Hot dog", { arm: "#c9563c", p: (p, m, F) => { p.part(two(rr(8, 20, 12, 40, 6)), M3("#e6a957")); p.part(F ? cut(rr(14, 10, 24, 50, 12), FACE) : rr(14, 10, 24, 50, 12), M3("#d9603f")); for (let i = 0; i < 5; i++) p.part(ln(i % 2 ? 31 : 20, 42 + i * 3.4, i % 2 ? 20 : 31, 45.4 + i * 3.4, 1.1), M3("#ffd93b"), { flat: 1, line: false }); }, hood: 1 }],
    ["Tuxedo", { arm: "#3a3f5c", p: (p, m, F, G) => { body(p, DARK, G); if (F) { p.part(pg([20, 37], [31, 37], [27, 50], [24, 50]), SNOW); p.dot("#26263c", [25, 43, 1, 1], [25, 46, 1, 1]); p.part(un(pg([25.5, 40], [19, 37], [19, 43]), pg([25.5, 40], [32, 37], [32, 43])), m); p.dot("#dd4b4b", [30, 44, 2, 2]); } }, color: 1 }],
    ["Overalls", { arm: 0, p: (p, m, F, G) => { const d = M3("#4568b0"); p.part(T, m); G.legs(p, d, 11); p.part(rr(18, 43, 16, 12, 2), d); p.part(two(rr(18, 38, 3, 6)), d, { flat: 1 }); p.dot("#ffe66b", [19, 43, 2, 2], [31, 43, 2, 2]); if (F) p.part(rr(22, 46, 8, 5, 1), d); }, color: 1, tee: 1 }],
    ["Bumblebee", { arm: "#3a3f5c", p: (p, m, F, G) => { p.part(two(el(8, 42, 7, 5)), M3("#d5ecff")); p.part(el(25.5, 47, 12, 11), M3("#ffd93b")); for (const y of [40, 46, 52]) p.part(both(el(25.5, 47, 12, 11), (x, j) => j >= y && j < y + 3), DARK, { line: false }); p.part(un(ln(20, 17, 15, 7, 1), ln(31, 17, 36, 7, 1), el(15, 6, 2.6, 2.6), el(36, 6, 2.6, 2.6)), DARK, { flat: 1 }); } }],
    ["Skeleton", { arm: "#26263c", p: (p, m, F, G) => { body(p, M3("#26263c"), G); p.dot("#f4f6ff", [25, 40, 2, 13], [20, 41, 12, 1], [20, 44, 12, 1], [21, 47, 10, 1], [21, 52, 10, 2], [20, 55, 3, 6], [29, 55, 3, 6]); } }],
    ["Karate gi", { arm: "#eef2ff", p: (p, m, F, G) => { body(p, SNOW, G); if (F) p.part(un(ln(20, 38, 29, 50, 1.2), ln(31, 38, 22, 50, 1.2)), M3("#b7c2e6"), { flat: 1, line: false }); p.part(rr(16, 48, 20, 4, 1), m); p.part(un(ln(25, 51, 21, 58, 1.4), ln(26, 51, 30, 57, 1.4)), m); }, color: 1 }],
    ["Chicken", { arm: "#eef2ff", p: (p, m, F) => { p.part(un(el(25.5, 47, 14, 11), two(pg([14, 44], [6, 50], [11, 54]))), SNOW); for (const [x, y] of [[18, 45], [24, 48], [31, 45], [20, 52], [29, 53]]) p.dot("#b7c2e6", [x, y, 3, 1], [x + 1, y + 1, 1, 1]); p.part(curl([[21, 12, 3.4], [26, 10, 3.8], [31, 12, 3.4]]), RED); p.part(F ? HOOD : rr(11, 14, 30, 28, 13), SNOW); }, hood: 1, legs: "#ffb63b" }],
    ["Robot", { arm: "#a7b1c9", p: (p, m, F, G) => { G.legs(p, STEEL, 11); p.part(rr(14, 38, 24, 17, 2), m); if (F) { p.part(rr(18, 41, 16, 7, 1), M3("#122046"), { flat: 1 }); p.dot("#7dff9a", [19, 45, 2, 1], [21, 43, 2, 1], [23, 46, 2, 1], [25, 42, 2, 1], [27, 45, 2, 1], [29, 44, 4, 1]); p.dot("#ef5350", [18, 50, 3, 3]); p.dot("#ffe66b", [23, 50, 3, 3]); p.dot("#6cc46a", [28, 50, 3, 3]); } }, color: 1 }]
  ];

  /* ---- faces ---- */
  const eyes = (p, f) => { f(19, 1); f(30, -1); };
  const LOOKS = [
    ["Dots", p => eyes(p, x => { p.dot(OUT, [x, 28, 3, 5]); p.dot("#ffffff", [x, 28, 1, 2]); })],
    ["Big eyes", p => eyes(p, x => { p.part(el(x + 1, 30, 3.4, 4), SNOW, { flat: 1, ink: OUT }); p.dot(OUT, [x, 29, 3, 4]); p.dot("#ffffff", [x, 29, 1, 1]); })],
    ["Sleepy", p => eyes(p, x => { p.dot(OUT, [x - 1, 30, 5, 1], [x, 31, 3, 2]); })],
    ["Wink", p => { p.dot(OUT, [19, 28, 3, 5], [29, 30, 5, 1], [28, 31, 1, 1], [34, 31, 1, 1]); p.dot("#ffffff", [19, 28, 1, 2]); }],
    ["Star eyes", p => eyes(p, x => p.art(x + 1, 30, ["o#o", "###", "#o#"], { "#": "#ffe14a", o: "#8a5a12" }))],
    ["Heart eyes", p => eyes(p, x => p.art(x + 1, 30, ["#.#", "###", ".#."], { "#": "#f0284e" }))],
    ["Fierce", p => eyes(p, (x, s) => { p.dot(OUT, [x, 29, 3, 4], [x + (s > 0 ? -2 : 1), 25, 4, 2], [x + (s > 0 ? 1 : -1), 27, 3, 1]); p.dot("#ff5c5c", [x + 1, 30, 1, 1]); })],
    ["Dizzy", p => eyes(p, x => p.art(x + 1, 30, ["#.#", ".#.", "#.#"], { "#": OUT }))],
    ["Lashes", p => eyes(p, (x, s) => { p.dot(OUT, [x, 28, 3, 5], [x - 1, 27, 5, 1], [s > 0 ? x - 2 : x + 4, 26, 1, 1], [s > 0 ? x - 2 : x + 4, 28, 1, 1]); p.dot("#ffffff", [x, 29, 1, 2]); })],
    ["Money eyes", p => eyes(p, x => p.art(x + 1, 30, ["###", "#..", "###", "..#", "###"], { "#": "#1f7a32" }))]
  ];
  const TEETH = "#ffffff", LIP = "#8a2b3a";
  const MOUTH = [
    ["Calm", p => p.dot(OUT, [23, 36, 6, 1])], ["Smile", p => p.dot(OUT, [21, 34], [22, 35, 2, 1], [24, 36, 4, 1], [28, 35, 2, 1], [30, 34])],
    ["Grin", p => { p.part(both(el(25.5, 33, 5.6, 5), under(34)), M3(TEETH), { flat: 1, ink: OUT }); p.dot("#b7c2e6", [25, 34, 1, 3]); }], ["Game face", p => p.dot(OUT, [21, 36, 9, 1], [20, 37], [30, 37])], ["Surprised", p => p.part(el(25.5, 35.5, 2.4, 2.4), M3(LIP), { flat: 1, ink: OUT })],
    ["Tongue out", p => { p.dot(OUT, [21, 34], [22, 35, 8, 1], [30, 34]); p.part(rr(25, 35, 4, 5, 2), M3("#ff7aa0"), { flat: 1, ink: "#a83a5c" }); }], ["Fangs", p => { p.dot(OUT, [21, 34, 10, 1]); p.dot(TEETH, [22, 35, 2, 2], [28, 35, 2, 2], [22, 37], [29, 37]); }], ["Smirk", p => p.dot(OUT, [23, 36, 5, 1], [28, 35, 2, 1], [30, 34])],
    ["Gold tooth", p => { p.part(both(el(25.5, 33, 5.6, 5), under(34)), M3(TEETH), { flat: 1, ink: OUT }); p.dot("#ffc93b", [26, 34, 2, 3]); }], ["Kiss", p => p.dot("#e0405e", [24, 35, 2, 1], [25, 36, 2, 1], [24, 37, 2, 1])], ["Bubble gum", p => { p.part(el(27, 36, 5, 4.6), M3("#ff9ac8")); p.dot("#ffffff", [24, 34, 2, 2]); }]
  ];
  const lens = (p, mk, c, o) => { p.part(two(mk), c, o || {}); p.dot(OUT, [24, 29, 4, 1]); };
  const EYES = [
    ["No glasses", null], ["Glasses", p => { p.part(two(cut(rr(16, 26, 8, 8, 2), rr(17, 27, 6, 6, 1))), M3("#26263c"), { line: false, flat: 1 }); p.dot("#ffffff55", [17, 27, 2, 3], [29, 27, 2, 3]); p.dot("#26263c", [24, 29, 4, 1], [13, 29, 3, 1], [36, 29, 3, 1]); }],
    ["Shades", p => { lens(p, rr(16, 27, 8, 6, 2), M3("#22253a")); p.dot("#8fa0e0", [17, 28, 2, 1], [28, 28, 2, 1]); p.dot(OUT, [13, 28, 3, 1], [36, 28, 3, 1]); }],
    ["Star shades", p => { const s = pg([20, 23], [22, 28], [26, 28], [23, 31], [24, 36], [20, 33], [15, 36], [16, 31], [13, 28], [18, 28]); p.part(two(s), M3("#ff5c9a")); p.dot("#ffffffaa", [18, 28, 2, 1], [31, 28, 2, 1]); }],
    ["Heart shades", p => { p.part(two(un(el(17.5, 28, 2.8, 2.8), el(22, 28, 2.8, 2.8), pg([14, 29], [25, 29], [20, 35]))), M3("#ef3f5a")); p.dot("#ffffffaa", [16, 27, 2, 1], [29, 27, 2, 1]); }],
    ["3D glasses", p => { p.part(rr(14, 26, 24, 8, 1), SNOW, { flat: 1 }); p.dot("#ef3f4a", [16, 28, 8, 5]); p.dot("#3f8af0", [28, 28, 8, 5]); }],
    ["Monocle", p => { p.part(cut(el(31.5, 30, 5, 5), el(31.5, 30, 3.6, 3.6)), GOLD, { flat: 1 }); p.dot("#f2c14e", [35, 35], [36, 37], [36, 39], [35, 41]); p.dot("#ffffff66", [30, 27, 2, 2]); }],
    ["Ski goggles", p => { p.part(rr(13, 25, 26, 10, 4), SNOW); p.part(rr(15, 27, 22, 6, 3), (x, y) => x < 21 ? "#ffb63b" : x < 28 ? "#ff7a5c" : "#c95fd0", { flat: 1 }); p.dot("#ffffffcc", [17, 28, 4, 1], [17, 29, 2, 1]); }],
    ["Eye patch", p => { p.part(ln(13, 24, 38, 27, .8), M3("#22253a"), { flat: 1, line: false }); p.part(rr(28, 26, 8, 8, 3), M3("#22253a")); }],
    ["Pixel shades", p => { p.art(25.5, 29.5, ["#################", ".#w####..#w####..".slice(0, 17), "..####....####...".slice(0, 17)], { "#": "#15172b", w: "#ffffff" }); }],
    ["Disguise", (p, m, L) => { p.part(two(cut(rr(15, 26, 9, 8, 3), rr(17, 28, 5, 4, 1))), M3("#26263c"), { line: false, flat: 1 }); p.dot("#26263c", [24, 28, 4, 1]); p.dot("#4a2b1f", [16, 23, 7, 2], [29, 23, 7, 2]); p.part(el(25.5, 33, 3, 3.6), M3("#f7b48c")); p.part(two(pg([26, 36], [19, 35], [17, 39], [22, 38])), M3("#4a2b1f")); }]
  ];
  const BEARD = [
    ["Clean shaven", null], ["Mustache", (p, m) => p.part(two(pg([26, 33], [20, 33], [18, 36], [22, 36], [26, 35])), m)], ["Goatee", (p, m) => p.part(un(rr(23, 37, 6, 5, 2)), m)],
    ["Full beard", (p, m) => p.part(cut(both(rr(13, 18, 26, 24, 10), un(under(33), two(rr(13, 29, 3, 6)))), rr(22, 34, 8, 4, 2)), m)], ["Handlebar", (p, m) => p.part(two(un(pg([26, 33], [18, 33], [17, 36], [26, 36]), ln(17, 34, 13, 31, 1.3), el(13, 29.6, 1.4, 1.4))), m)],
    ["Wizard beard", (p, m) => p.part(cut(pg([14, 31], [37, 31], [36, 42], [31, 52], [26, 60], [20, 52], [15, 42]), rr(21, 30, 10, 7, 3)), m)], ["Braided beard", (p, m) => { p.part(cut(both(rr(13, 18, 26, 24, 10), under(33)), rr(22, 34, 8, 4, 2)), m); p.part(chain(25.5, 43, 4, 3.4, 2.8), m); p.dot("#f2c14e", [23, 53, 6, 2]); }]
  ];
  const MARK = [
    ["Nothing", null], ["Blush", p => p.dot("#ff7a8a88", [15, 33, 4, 2], [33, 33, 4, 2])], ["Freckles", (p, L) => p.dot("#00000040", [16, 33], [18, 34], [20, 33], [31, 33], [33, 34], [35, 33])], ["Bandage", p => { p.part(ln(31, 24, 36, 27, 1.5), M3("#ffe0b8"), { flat: 1 }); }],
    ["Team stripes", p => { for (const x of [15, 32]) p.dot("#24408f", [x, 33, 5, 1]), p.dot("#f2c14e", [x, 34, 5, 1]), p.dot("#24408f", [x, 35, 5, 1]); }], ["Clown nose", p => { p.part(el(25.5, 32.5, 2.6, 2.6), RED); p.dot("#ffffff", [24, 31]); }], ["Whiskers", p => p.dot(OUT, [12, 32, 5, 1], [12, 34, 5, 1], [35, 32, 5, 1], [35, 34, 5, 1], [25, 32, 2, 1])], ["Star sticker", p => p.part(bm(34, 33, STAR), M3("#ffe66b"), { flat: 1, line: false })]
  ];

  /* ---- friends who come along. They stand at your left, feet on row 66 ---- */
  const PALS = [
    ["Nobody", null],
    ["Black dog", p => p.art(7, 58, ["..ooooooo..", ".okkkkkkko.", "okkkkkkkkko", "okkykkkykko", "ookkkkkkkoo", ".okkkokkko.", ".okkrrrkko.", "..orrrrro..", "o.okkykkko.", "okokkkkkko.", ".okkkokkkko", ".okkkokkkko", "..ooo.ooo.."], { o: OUT, k: "#3d4160", y: "#ffd23f", r: "#ff6b8a" })],
    ["Orange cat", p => { const c = M3("#f0994a"); p.part(un(ln(2, 63, 1, 55, 1.2), el(7, 62, 4.6, 4)), c); p.part(un(el(8, 55, 5, 4.4), pg([3, 54], [3, 48], [7, 51]), pg([9, 51], [13, 48], [13, 54])), c); p.dot(OUT, [6, 54, 1, 2], [10, 54, 1, 2]); p.dot("#ff7aa0", [8, 56]); p.dot("#b8632a", [7, 51, 1, 2], [9, 51, 1, 2]); }],
    ["Duck", p => { const y = M3("#ffd93b"); p.part(un(el(6, 61, 5.6, 4), pg([0, 57], [3, 62], [1, 62])), y); p.part(el(9, 55, 4, 4), y); p.part(rr(12, 55, 4, 2, 1), M3("#ff8c3b"), { flat: 1 }); p.dot(OUT, [10, 53, 1, 2]); p.dot("#ff8c3b", [4, 65, 3, 1], [8, 65, 3, 1]); }],
    ["Slime", p => { p.part(both(el(7, 62, 7, 9), over(66)), M3("#6fdc8c")); p.dot("#d8ffe2", [4, 56, 2, 2]); p.dot(OUT, [4, 60, 2, 2], [9, 60, 2, 2], [6, 63, 3, 1]); }],
    ["Ghost", p => { p.part(pg([1, 62], [1, 54], [4, 49], [10, 49], [13, 54], [13, 62], [11, 60], [9, 63], [7, 60], [5, 63], [3, 60]), M3("#eaf3ff")); p.dot(OUT, [4, 54, 2, 3], [9, 54, 2, 3], [7, 58, 1, 1]); p.dot("#ffb0c4", [2, 57, 2, 1], [11, 57, 2, 1]); }],
    ["Frog", p => { const g = M3("#6cc24a"); p.part(un(el(7, 62, 7, 4.4), el(3, 57, 2.8, 2.8), el(11, 57, 2.8, 2.8)), g); p.dot("#ffffff", [2, 56, 2, 2], [10, 56, 2, 2]); p.dot(OUT, [3, 56, 1, 2], [11, 56, 1, 2], [4, 62, 7, 1]); }],
    ["Mini robot", p => { p.part(rr(6, 47, 2, 5), STEEL, { flat: 1 }); p.dot("#ff5c5c", [6, 46, 2, 2]); p.part(rr(1, 51, 12, 8, 2), STEEL); p.dot("#122046", [3, 53, 8, 4]); p.dot("#7dff9a", [4, 54, 2, 2], [8, 54, 2, 2]); p.part(rr(3, 60, 8, 5, 1), M3("#4a90e6")); p.dot(OUT, [3, 66, 3, 1], [8, 66, 3, 1]); }],
    ["Baby pickle", p => { p.part(el(7, 58, 5, 8.6), M3("#7dbb46")); p.dot("#4f8630", [4, 54, 1, 1], [9, 52, 1, 1], [10, 61, 1, 1], [4, 62, 1, 1]); p.dot(OUT, [5, 56, 1, 2], [8, 56, 1, 2], [6, 59, 2, 1]); p.dot("#ff9ab0", [3, 58, 1, 1], [10, 58, 1, 1]); }],
    ["Baby eagle", p => { p.part(el(7, 61, 5.6, 5), M3("#6b4a32")); p.part(el(7, 54, 4.6, 4.4), SNOW); p.dot(OUT, [5, 53, 1, 2], [9, 53, 1, 2]); p.part(pg([5, 55], [10, 55], [7.5, 59]), M3("#ffb63b"), { flat: 1 }); p.dot("#ffb63b", [4, 65, 3, 1], [8, 65, 3, 1]); }],
    ["Penguin", p => { p.part(el(7, 58, 5.6, 8), DARK); p.part(el(7, 60, 3.6, 5.4), SNOW, { flat: 1 }); p.dot("#ffffff", [4, 53, 2, 2], [8, 53, 2, 2]); p.dot(OUT, [5, 53, 1, 2], [8, 53, 1, 2]); p.dot("#ffb63b", [6, 55, 3, 1], [7, 56, 1, 1], [3, 65, 3, 1], [8, 65, 3, 1]); }],
    ["Tiny dragon", p => { const d = M3("#c95fd0"); p.part(pg([4, 58], [-1, 50], [6, 54]), M3("#ffb63b")); p.part(un(el(7, 61, 5, 5), ln(3, 64, 0, 61, 1.4)), d); p.part(un(el(9, 53, 4.6, 4), pg([6, 51], [6, 46], [9, 50]), pg([10, 50], [13, 46], [13, 52])), d); p.dot("#ffe66b", [7, 52, 2, 2], [11, 52, 2, 2]); p.dot(OUT, [8, 52, 1, 2], [11, 52, 1, 2]); p.dot("#ffe0ff", [6, 60, 3, 5]); }],
    ["Pet rock", p => { p.part(pg([1, 66], [0, 60], [4, 55], [10, 54], [14, 60], [14, 66]), M3("#8f97ad")); p.part(un(el(5, 60, 2.4, 2.6), el(10, 60, 2.4, 2.6)), SNOW, { flat: 1 }); p.dot(OUT, [5, 60, 2, 2], [9, 60, 2, 2]); }]
  ];
  const MAGIC = ["Nothing", "Sparkles", "Hearts", "On fire", "Bubbles", "Storm cloud", "Rainbow", "Music", "Confetti", "Snow", "Fireflies", "Stink"].map(n => [n]);
  const MOVES = ["Jump", "Spin", "Backflip", "Shimmy", "Go giant", "Wiggle", "Floss"].map(n => [n]);

  // every choice in a look, in the order it is saved. New slots go on the end
  const SLOTS = [["skin", SKIN], ["hair", HAIR], ["hairc", HAIRC], ["hat", HATS], ["hatc", CLOTH], ["top", TOPS], ["topc", CLOTH], ["bot", BOTS], ["botc", CLOTH], ["shoe", CLOTH], ["pad", CLOTH], ["mouth", MOUTH], ["eyes", EYES], ["beard", BEARD],
    ["look", LOOKS], ["mark", MARK], ["kicks", KICKS], ["tool", TOOLS], ["back", BACK], ["backc", CLOTH], ["pal", PALS], ["magic", MAGIC], ["move", MOVES], ["suit", SUITS]];
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; }
  const encode = c => "c:" + SLOTS.map(([k]) => c[k] | 0).join(".");
  const BLANK = "c:8.12.0.0.4.0.9.0.10.9.10.0.0.0";
  function choices(code, wild) {                             // a code (or any id) to {skin: 3, hair: 1, ...}, always inside the lists
    const s = String(code), out = {};
    if (s.startsWith("c:")) { const v = s.slice(2).split("."); SLOTS.forEach(([k, l], i) => { const n = parseInt(v[i], 10); out[k] = n >= 0 && n < l.length ? n : 0; }); return out; }
    const r = (k, n) => hash(s + "/" + k) % n, odds = (k, pct) => r(k + "?", 100) < pct, len = k => SLOTS.find(x => x[0] === k)[1].length;
    SLOTS.forEach(([k, l]) => { out[k] = r(k, l.length); }); const col = k => odds(k + "f", wild ? 28 : 8) ? r(k, 24) : r(k, 12);
    for (const k of ["topc", "botc", "hatc", "shoe", "pad", "backc"]) out[k] = col(k);
    out.skin = odds("alien", wild ? 12 : 4) ? 9 + r("skin", 8) : r("skin", 8); out.hairc = odds("dye", wild ? 30 : 12) ? 8 + r("hairc", 10) : r("hairc", 8);
    const rare = wild ? { hat: 62, eyes: 35, beard: 18, mark: 25, back: 30, pal: 35, magic: 25, suit: 16, tool: 55, kicks: 60, look: 55 } : { hat: 34, eyes: 14, beard: 12, mark: 0, back: 5, pal: 0, magic: 0, suit: 8, tool: 15, kicks: 25, look: 10 }; for (const k in rare) if (!odds(k, rare[k])) out[k] = 0;
    if (out.botc === out.topc) out.botc = (out.topc + 5) % 12; if (out.hatc === out.topc) out.hatc = (out.topc + 7) % 12;
    return out;
  }
  const surprise = () => choices("r" + Math.random(), true), looks = {}, look = code => looks[code] || (looks[code] = choices(code));

  /* ---- putting a person together ---- */
  // pose: f, b, c (cheer), w0, w1 (walking, facing us), x0, x1 (walking away)
  function paint(code, pose, skip) {
    const k = { ...look(code), ...skip }, F = !(pose === "b" || pose[0] === "x"), up = pose === "c", step = /\d/.test(pose) ? +pose[1] : -1, p = painter();
    const L = matOf(SKIN[k.skin][1]), hm = matOf(HAIRC[k.hairc][1]), cloth = i => matOf(CLOTH[i][1]), hair = HAIR[k.hair][1], hat = HATS[k.hat], hid = hat[2], suit = SUITS[k.suit][1], top = TOPS[k.top], bot = BOTS[k.bot], back = BACK[k.back];
    const tm = cloth(k.topc), light = [4, 9, 17, 19, 23].includes(k.topc), alt = light ? M3("#2b479e") : SNOW, lift = [step === 0 ? 4 : 0, step === 1 ? 4 : 0], swing = step < 0 ? 0 : step ? 1.5 : -1.5;
    const legs = (p, m, len) => [0, 1].forEach(i => { const x = i ? 27 : 17, h = Math.min(len + 1, 11 - lift[i]); p.part(un(rr(x, 53, 8, h, 1), rr(17, 51, 18, 4, 1)), m); }), G = { legs };
    // arms: shoulder to hand. s is 0 on the left of the picture
    const hold = F ? 1 : 0, arm = s => { const a = s ? 37 : 14, out = up ? 7 : s === hold && k.tool >= 0 ? 4 : 2, hx = s ? 37 + out : 14 - out, hy = up ? 31 : (s === hold ? 48 : 50) + (s ? swing : -swing); return { a, hx, hy }; };
    const drawArm = s => {
      const { a, hx, hy } = arm(s), sc = suit && suit.arm ? M3(suit.arm) : tm, sl = suit ? (suit.tee ? 1 : 2) : top[1], own = suit ? "suit" : "top", m = suit ? sc : top[3] === "alt" ? alt : top[3] === "white" ? SNOW : top[3] === "tee" ? SNOW : sc, len = suit ? sl : top[3] === "tee" ? 1 : sl;
      p.own("skin"); p.part(ln(a, 42, hx, hy, 2.5), L);
      if (len) { p.own(own); const t = len === 1 ? .42 : .8; p.part(ln(a, 41.5, a + (hx - a) * t, 41.5 + (hy - 41.5) * t, 3), m); }
      if (s === hold && k.tool >= 0) { p.own("tool"); TOOLS[k.tool][1](p, cloth(k.pad), Math.round(hx + (up ? 0 : s ? 2 : -3)), Math.round(hy)); }
      p.own("skin"); p.part(el(hx, hy + 1, 2.9, 2.7), L);
    };
    const paintBack = () => { if (back[1]) { p.own("back"); back[1](p, cloth(k.backc), F); } };
    if (F) paintBack();
    if (hair.bk && F && hid !== "all" && !(suit && suit.hood)) { p.own("hair"); p.part(hair.bk, hm); }
    // legs and shoes
    [0, 1].forEach(i => { const x = i ? 27 : 18; p.own("skin"); p.part(rr(x, 52, 7, 12 - lift[i], 1), suit && suit.legs ? M3(suit.legs) : L); });
    const feet = () => [0, 1].forEach(i => { p.own("kicks"); KICKS[k.kicks][1](p, cloth(k.shoe), i ? 27 : 15, 66 - lift[i], i ? 1 : -1, L); });
    const tall = [1, 3, 4, 7, 8].includes(k.kicks); if (!tall) feet();
    if (!suit) { p.own("bot"); const bm2 = cloth(k.botc); if (bot[1]) legs(p, bm2, bot[1]); else p.part(rr(17, 51, 18, 3, 1), bm2); if (bot[2]) bot[2](p, bm2, Array.isArray(L) ? L : ["#c9d2e8"]); }
    if (tall) feet();
    // body
    if (suit) { drawArm(1 - hold); drawArm(hold); p.own("suit"); suit.p(p, cloth(k.topc), F, G); }
    else {
      if (top[3] === "crop") { p.own("skin"); p.part(rr(18, 40, 16, 13, 2), L); }
      p.own("top"); p.part(top[3] === "crop" ? rr(17, 38, 18, 9, 4) : top[3] === "tee" ? T : top[1] === 0 ? cut(T, two(rr(16, 38, 3, 5)), rr(23, 37, 6, 4, 2)) : T, top[3] === "tee" ? SNOW : tm); if (top[1] === 0 && top[3] !== "tee") { p.own("skin"); p.part(both(rr(23, 37, 6, 4, 2), T), L, { flat: 1 }); p.own("top"); }
      if (top[2] && top[3] !== "late") top[2](p, tm, alt, F); drawArm(1 - hold); drawArm(hold); if (top[3] === "late") { p.own("top"); top[2](p, tm, alt, F); }
    }
    if (F && back[2]) { p.own("back"); back[2](p, cloth(k.backc)); }
    if (!F) paintBack();
    // head
    const inHood = suit && suit.hood;
    if (inHood) { if (F) { p.own("skin"); p.part(suit.mask ? rr(14, 26, 24, 8, 3) : FACE, L, { flat: suit.mask }); } }
    else {
      if (hair.ropes && hid !== "all") { p.own("hair"); p.part(hair.ropes, hm); }
      if (hair.top && hid !== "all" && !hid) { p.own("hair"); p.part(hair.top, hm); }
      p.own("skin"); p.part(two(el(13.4, 30, 2.6, 3)), L); p.part(HEAD, L);
      if (hair.stubble) p.part(both(HEAD, over(26)), hm, { line: false, flat: 1 });
    }
    if (F) {
      if (k.mark) { p.own("mark"); MARK[k.mark][1](p, L); }
      if (!(suit && suit.mask)) { p.own("mouth"); MOUTH[k.mouth][1](p); }
      if (k.beard && !(suit && suit.mask)) { p.own("beard"); BEARD[k.beard][1](p, hm); if (k.beard > 2) { p.own("mouth"); MOUTH[k.mouth][1](p); } }
      p.own("look"); LOOKS[k.look][1](p);
    }
    if (!inHood && hid !== "all") {
      p.own("hair"); const m = F ? hair.f : hair.b, clip = hid === "top" ? under(22) : () => true;
      if (m) p.part(both(m, clip), hm, hair.low ? { line: false } : {}); if (!F && hair.b2) p.part(hair.b2, hm);
      if (!F && hair.tie) p.dot("#f2c14e", hair.tie); if (hair.ties) p.dot("#f2c14e", ...hair.ties);
      if (hair.shine && !hid) p.dot("#ffffff66", [18, 21, 4, 1], [17, 22, 2, 2]);
      if (hair.curly && m) for (let y = 8; y < 34; y += 4) for (let x = 6 + y % 8 / 2; x < 46; x += 5) if (m(x | 0, y) && m((x | 0) + 1, y + 1) && clip(x, y)) p.dot("#ffffff30", [x | 0, y, 2, 1]);
      if (hair.strands && !F) for (let x = 13; x < 40; x += 4) p.dot(OUT + "66", [x, 26, 1, 18]);
    }
    if (F && k.eyes) { p.own("eyes"); EYES[k.eyes][1](p, cloth(k.hatc), L); }
    if (hat[1] && !(suit && suit.mask && hid === "all")) { p.own("hat"); hat[1](p, cloth(k.hatc), F); }
    return p;
  }
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function lay(p, only, alone) {                       // only: the slot to show in color. The rest fades into a dim figure, or disappears with alone
    const c = canvas(PW, PH), g = c.getContext("2d");
    p.C.forEach((v, i) => { if (!v) return; const off = only && !only.includes(p.O[i]); if (off && alone) return; g.fillStyle = off ? v === OUT ? "#3a539f" : "#4a66b8" : v; g.fillRect(i % PW, i / PW | 0, 1, 1); });
    return c;
  }
  const memo = {}, sprite = (code, pose) => memo[code + "|" + pose] || (memo[code + "|" + pose] = lay(paint(code, pose)));
  const item = (code, pose, only, skip, alone) => lay(paint(code, pose, skip), only, alone);
  const pals = {}, pal = i => { if (!PALS[i] || !PALS[i][1]) return null; if (pals[i]) return pals[i]; const p = painter(); PALS[i][1](p); return pals[i] = lay(p); };
  const urls = {};
  function face(code) {                                // head and shoulders, for lists
    if (urls[code]) return urls[code]; const k = look(code), c = canvas(27, 27), tall = [9, 11, 14, 15, 17, 18, 19, 20, 26, 27, 28].includes(k.hat) || [1, 2].includes(k.suit) ? 1 : 6; c.getContext("2d").drawImage(sprite(code, "f"), -5, -tall); return urls[code] = c.toDataURL();
  }
  const full = {};
  function whole(code, pose) {                         // everything, friend included, trimmed at the top
    const id = code + pose; if (full[id]) return full[id]; const p = pal(look(code).pal), a = canvas(PW, PH), g = a.getContext("2d"); g.drawImage(sprite(code, pose), 0, 0); if (p) g.drawImage(p, 0, 0);
    const d = g.getImageData(0, 0, PW, PH).data; let y = 0; while (y < 9 && !d.subarray(y * PW * 4, (y + 1) * PW * 4).some((v, i) => i % 4 === 3 && v)) y++; const c = canvas(PW, PH - y); c.getContext("2d").drawImage(a, 0, -y); return full[id] = c.toDataURL();
  }

  /* ---- moving parts ---- */
  // how someone celebrates: offsets in character pixels, r in quarter turns
  function dance(i, t) {
    const n = MOVES[i] ? MOVES[i][0] : "Jump", s = Math.sin, o = { pose: "c", x: 0, y: 0, r: 0, sx: 1, k: 1 };
    if (n === "Spin") { const a = t * 1.6 % 1; o.pose = ["c", "c", "b", "b"][a * 4 | 0]; o.sx = Math.max(.25, Math.abs(Math.cos(a * Math.PI * 2))); o.y = -2; }
    else if (n === "Backflip") { const a = t * .9 % 1; if (a < .6) { o.r = -a / .6 * 4; o.y = -Math.sin(a / .6 * Math.PI) * 26; } }
    else if (n === "Shimmy") { o.x = Math.round(s(t * 9) * 5); o.pose = s(t * 9) > 0 ? "w0" : "w1"; }
    else if (n === "Go giant") { o.k = 1 + .35 * Math.abs(s(t * 2.4)); }
    else if (n === "Wiggle") { o.sx = 1 + .16 * s(t * 11); o.k = 1 - .07 * s(t * 11); }
    else if (n === "Floss") { o.pose = Math.floor(t * 6) % 2 ? "c" : "f"; o.x = Math.floor(t * 6) % 2 ? 3 : -3; }
    else o.y = -Math.abs(s(t * 7)) * 8;
    o.x = Math.round(o.x * SC); o.y = Math.round(o.y * SC); return o;
  }
  // glows, weather and other trouble. x, y is where the feet are, u is the size of one character pixel, front is false for the part behind them
  function magic(g, i, x, y, t, u, front) {
    const n = MAGIC[i] ? MAGIC[i][0] : "", Z = v => Math.round(v * SC), R = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x + Z(a) * u, y + Z(b) * u, Math.max(1, Z(w)) * u, Math.max(1, Z(h)) * u); }, f = v => v - Math.floor(v), Q = (rows, a, b, c) => rows.forEach((r, j) => [...r].forEach((ch, q) => { if (ch === "#") { g.fillStyle = c; g.fillRect(x + (Z(a) + q) * u, y + (Z(b) + j) * u, u, u); } }));
    if (n === "Rainbow" && !front) { BOW.forEach((c, j) => { const r = 31 - j * 2.4; for (let a = 0; a <= 26; a++) { const q = Math.PI * a / 26; R(c, Math.round(Math.cos(q) * r) - 1, -14 - Math.round(Math.sin(q) * r), 3, 3); } }); }
    else if (n === "On fire" && !front) for (let j = 0; j < 9; j++) { const h = 16 + 12 * Math.abs(Math.sin(t * 7 + j * 1.9)) + (j % 2) * 8, a = -22 + j * 5; R("#e8442f", a, -h, 5, h); R("#ff9d3b", a + 1, -h * .72, 4, h * .72); R("#ffe66b", a + 2, -h * .4, 2, h * .4); }
    else if (n === "Storm cloud" && front) { const c = "#8f9bbd", d = "#5d6884", b = -64 + Math.round(Math.sin(t * 2)); R(d, -13, b + 3, 26, 6); R(c, -11, b, 9, 7); R(c, -4, b - 4, 11, 10); R(c, 5, b, 8, 7); for (let j = 0; j < 7; j++) R("#59b4ee", -12 + j * 4, b + 10 + f(t * 1.6 + j * .37) * 26, 1, 4); if (f(t * .5) > .9) Q([".#", "##", "#."], -1, b + 9, "#ffe66b"); }
    else if (front) for (let j = 0; j < 8; j++) {
      const p = f(t * .45 + j * .131 * 3), a = Math.round(Math.sin(j * 2.4) * 22 + Math.sin(t * 2 + j) * 2), b = Math.round(-4 - p * 52);
      if (n === "Sparkles") { const s = f(t * .9 + j * .37), X = Math.round(Math.sin(j * 5.1) * 23), Y = -6 - (j * 17 % 48); if (s < .5) Q(s < .3 ? ["..#..", "..#..", "##.##", "..#..", "..#.."] : [".#.", "#.#", ".#."], X - 2, Y - 2, "#ffe66b"); }
      else if (n === "Hearts" && j < 6) Q(["#.#", "###", ".#."], a, b, j % 2 ? "#ff5c7a" : "#ffa9c4");
      else if (n === "Bubbles") { Q(j % 2 ? [".##.", "#..#", "#..#", ".##."] : [".#.", "#.#", ".#."], a, b, "#bfe6ff"); }
      else if (n === "Music" && j < 6) Q([".##", ".#.", "##."], a, b, BOW[j]);
      else if (n === "Confetti") R(BOW[j % 6], a, Math.round(-58 + p * 56), 2, 2), R(BOW[(j + 3) % 6], -a, Math.round(-58 + f(p + .5) * 56), 2, 3);
      else if (n === "Snow") R("#ffffff", a, Math.round(-60 + p * 58), 2, 2), R("#d5ecff", -a + 3, Math.round(-60 + f(p + .4) * 58));
      else if (n === "Fireflies") { const X = Math.sin(t * .9 + j * 2.1) * 24, Y = -26 + Math.cos(t * 1.1 + j * 1.7) * 22, s = Math.sin(t * 4 + j) > 0; R(s ? "#f4ff8a" : "#8a9440", Math.round(X), Math.round(Y), 2, 2); }
      else if (n === "Stink" && j < 4) for (let q = 0; q < 8; q++) R("#9ccf4a", -16 + j * 10 + Math.round(Math.sin(q * .9 + t * 5) * 2), -46 - q * 2 + Math.round(Math.sin(t * 2) * 2), 1, 2);
    }
  }
  root.ART = { W: PW, H: PH, CX, FOOT, sprite, item, pal, face, whole, look, choices, encode, BLANK, surprise, hash, dance, magic, swatch, SLOTS, LISTS: { SKIN, HAIR, HAIRC, HATS, TOPS, BOTS, CLOTH, MOUTH, EYES, BEARD, LOOKS, MARK, KICKS, TOOLS, BACK, PALS, MAGIC, MOVES, SUITS } };
})(self);

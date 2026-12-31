/* Pixel people. Every player gets a character built from their id (or a look they pick), drawn once and cached.
   Letters: o outline, h hair, H hair light, s skin, S skin shade, e eye, t shirt, T shirt shade, p shorts, P shorts shade, w shoe, k paddle, K paddle edge, b band/cap, B cap shade */
(function (root) {
  const W = 18, H = 25;
  const HEAD_F = [
    "......oooooo......",
    "....oohhhhhhoo....",
    "...ohhHHhhhhhho...",
    "...ohHhhhhhhhho...",
    "..ohhhhhhhhhhhho..",
    "..ohhssssssssSho..",
    "..ohsssssssssSho..",
    "..oosesssssesSoo..",
    "..ossesssssessSo..",
    "...ossssssssSSo...",
    "...oosssttsSSoo..."];
  const BODY_F = [
    ".....oosssSoo.....",
    "...oottttttTToo...",
    "..osttttttttTTso..",
    "..osottttttTTosoKK",
    "..osottttttTTosKkk",
    "..oSottttttTToSKkk",
    "...ooppppppPPooKkk",
    "....opppppPPPo..oo",
    "....oppoooPPPo....",
    "....osso..oSSo....",
    "....osso..oSSo....",
    "....owwo..owwo....",
    "...oowwo..owwoo...",
    "...ooooo..ooooo..."];
  const HEAD_B = [
    "......oooooo......",
    "....oohhhhhhoo....",
    "...ohhHHhhhhhho...",
    "...ohHhhhhhhhho...",
    "..ohhHhhhhhhhhho..",
    "..ohhhhhhhhhhhho..",
    "..ohhhhhhhhhhhho..",
    "..oohhhhhhhhhhoo..",
    "..osohhhhhhhhoSo..",
    "...oohhhhhhhhoo...",
    "....oosssssSoo...."];
  const BODY_B = [
    ".....oosssSoo.....",
    "...oottttttTToo...",
    "..osttttttttTTso..",
    "KKosottttttTToso..",
    "kkKsottttttTToso..",
    "kkKSottttttTToSo..",
    "kkKooppppppPPoo...",
    "oo..opppppPPPo....",
    "....oppoooPPPo....",
    "....osso..oSSo....",
    "....osso..oSSo....",
    "....owwo..owwo....",
    "...oowwo..owwoo...",
    "...ooooo..ooooo..."];
  // walking legs: replaces the last six rows of the body
  const LEGS = [[
    "....oppoooPPPo....", "....osso..oSSo....", "....osso..owwo....", "....owwo..oooo....", "...oowwo..........", "...ooooo.........."], [
    "....oppoooPPPo....", "....osso..oSSo....", "....owwo..oSSo....", "....oooo..owwo....", "..........owwoo...", "..........ooooo..."]];
  // arms up, for the winners
  const CHEER = [
    "ooo..oosssSoo..ooo", "osso.ottttTTo.osso", ".ossottttttTTosso.", "..oottttttttTToo..", "....ottttttTTo....", "....ottttttTTo...."];
  // extra pixels on top of the short hair: [x, y, letter] runs as rows
  const HAIR = {
    short: [], crop: "crop",
    long: { f: [[2, 5, "h"], [2, 6, "h"], [1, 7, "oh"], [1, 8, "oh"], [1, 9, "ohh"], [1, 10, "ohh"], [1, 11, "ohh"], [2, 12, "oo"], [15, 7, "ho"], [15, 8, "ho"], [14, 9, "hho"], [14, 10, "hho"], [14, 11, "hho"], [14, 12, "oo"]], b: [[2, 8, "ohhhhhhhhhhhho"], [2, 9, "ohhhhhhhhhhhho"], [2, 10, "ohhHhhhhhhhhho"], [2, 11, "ohhHhhhhhhhhho"], [3, 12, "ohhhhhhhhhho"], [4, 13, "oohhhhhhoo"]] },
    pony: { f: [[14, 2, "oo"], [14, 3, "hho"], [15, 4, "hho"], [15, 5, "Hho"], [15, 6, "hho"], [15, 7, "oho"], [16, 8, "o"]], b: [[7, 5, "bbbb"], [7, 6, "ohho"], [7, 7, "oHho"], [7, 8, "oHho"], [7, 9, "ohho"], [7, 10, "ohho"], [7, 11, "ohho"], [8, 12, "oo"]] },
    bun: { f: [[7, -3, "oooo"], [6, -2, "ohHhho"], [6, -1, "ohhhho"], [6, 0, "ohhhho"]], b: [[7, -3, "oooo"], [6, -2, "ohHhho"], [6, -1, "ohhhho"], [6, 0, "ohhhho"]] },
    curls: { f: [[5, -2, "oo.oo.oo"], [3, -1, "oohhohhohhoo"], [2, 0, "ohhHhhhHhhhhho"], [1, 1, "ohHhhhhhhhhHhhho"], [1, 2, "ohhhHhhhhHhhhhho"], [1, 3, "ohHhhhhhhhhhHhho"], [1, 4, "ohhhhhhhhhhhhhho"], [1, 5, "ohhh"], [13, 5, "hhho"], [1, 6, "ohh"], [14, 6, "hho"], [1, 7, "oo"], [15, 7, "oo"]], b: [[5, -2, "oo.oo.oo"], [3, -1, "oohhohhohhoo"], [2, 0, "ohhHhhhHhhhhho"], [1, 1, "ohHhhhhhhhhHhhho"], [1, 2, "ohhhHhhhhHhhhhho"], [1, 3, "ohHhhhhhhhhhHhho"], [1, 4, "ohhhhHhhhhhhhhho"], [1, 5, "ohHhhhhhhHhhhhho"], [1, 6, "ohhhhhhhhhhhhhho"], [2, 7, "ohhhhhhhhhhhho"]] },
    cap: { f: [[6, 0, "oooooo"], [4, 1, "oobbbbbboo"], [3, 2, "obbbbbbbbbbo"], [3, 3, "obbbbbbbBBBo"], [2, 4, "oBBBBBBBBBBBBo"], [1, 5, "oooooooooooooooo"]], b: [[6, 0, "oooooo"], [4, 1, "oobbbbbboo"], [3, 2, "obbbbbbbbbbo"], [3, 3, "obbbbbbbBBBo"], [2, 4, "oBBBBBBBBBBBBo"], [2, 5, "ohhhhhhhhhhhho"]] },
    band: { f: [[2, 4, "obbbbbbbbbbbBo"]], b: [[2, 4, "obbbbbbbbbbbBo"], [1, 5, "bb"], [0, 6, "bb"]] }
  };
  const STYLES = ["short", "long", "pony", "bun", "curls", "cap", "band", "short"];
  const SKIN = [["#ffd9b8", "#e8ab86"], ["#f3bf95", "#d08f68"], ["#d99a68", "#b0723f"], ["#b1713f", "#87502a"], ["#8a5230", "#64381f"], ["#63391f", "#442413"]];
  const HAIRC = [["#2a2037", "#4c3d62"], ["#4a2b1f", "#734633"], ["#7b4a26", "#a86c3a"], ["#c98d3e", "#eabb66"], ["#1b1b2e", "#3a3b5c"], ["#a8432e", "#d56a45"], ["#e4d3a2", "#fff2cc"]];
  const SHIRT = [["#f2c14e", "#c78f2b"], ["#e9eeff", "#b3bfe6"], ["#e8745a", "#b84c3c"], ["#5fc3a6", "#37907b"], ["#9a7be0", "#6d51b3"], ["#59b4ee", "#2f82c4"], ["#ef8fb4", "#c25f8a"], ["#a6d05a", "#74993a"], ["#1b2f7a", "#0e1c52"]];
  const SHORT = [["#1a2458", "#101742"], ["#33364f", "#212338"], ["#e4e9ff", "#aab6e0"], ["#5a3f6b", "#3e2a4d"]];
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; }
  function look(seed) {
    const h = hash(seed), pick = (a, k) => a[Math.floor(h / k) % a.length], shirt = pick(SHIRT, 311);
    let band = pick(SHIRT, 9973); if (band === shirt) band = SHIRT[(SHIRT.indexOf(shirt) + 1) % SHIRT.length];
    return { style: pick(STYLES, 1), skin: pick(SKIN, 13), hair: pick(HAIRC, 71), shirt, shorts: pick(SHORT, 2903), band, pad: pick(SHIRT, 40009) };
  }
  const memo = {};
  function sprite(seed, pose) {                        // pose: f, b, c (cheer), w0, w1 (walking, facing us), x0, x1 (walking away)
    const key = seed + "|" + pose; if (memo[key]) return memo[key];
    const k = look(seed), back = pose === "b" || pose[0] === "x", c = document.createElement("canvas"); c.width = W; c.height = H + 4;
    const g = c.getContext("2d"), col = { o: "#0b0f2b", h: k.hair[0], H: k.hair[1], s: k.skin[0], S: k.skin[1], e: "#171334", t: k.shirt[0], T: k.shirt[1], p: k.shorts[0], P: k.shorts[1], w: "#ffffff", k: k.pad[0], K: k.pad[1], b: k.band[0], B: k.band[1] };
    const put = (row, x, y) => { for (let i = 0; i < row.length; i++) { const v = col[row[i]]; if (v) { g.fillStyle = v; g.fillRect(x + i, y + 4, 1, 1); } } };
    let body = (back ? BODY_B : BODY_F).slice();
    if (pose === "c") body = [...CHEER, ...body.slice(6).map(r => r.replace(/[kK]/g, ".").replace(/oo$/, ".."))];
    if (/\d/.test(pose)) body.splice(8, 6, ...LEGS[+pose[1]]);
    body.forEach((r, i) => put(r, 0, 11 + i));
    (back ? HEAD_B : HEAD_F).forEach((r, i) => put(r.replace("tt", "eS"), 0, i));
    const hs = HAIR[k.style]; if (hs && hs.f) (back ? hs.b : hs.f).forEach(([x, y, r]) => put(r, x, y));
    if (pose === "c") { g.fillStyle = col.K; g.fillRect(14, 11, 4, 1); g.fillStyle = col.k; g.fillRect(14, 7, 4, 4); g.fillStyle = col.o; g.fillRect(13, 7, 1, 4); }
    return memo[key] = c;
  }
  const urls = {};
  function face(seed) {                                // head and shoulders, for lists
    if (urls[seed]) return urls[seed]; const s = sprite(seed, "f"), c = document.createElement("canvas"); c.width = 18; c.height = 18; c.getContext("2d").drawImage(s, 0, -1); return urls[seed] = c.toDataURL();
  }
  const full = {};
  function whole(seed, pose) { const k = seed + pose; return full[k] || (full[k] = sprite(seed, pose).toDataURL()); }
  root.ART = { W, H: H + 4, sprite, face, whole, look, hash };
})(self);

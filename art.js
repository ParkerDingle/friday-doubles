/* Pixel people. A look is a short code, "c:" and one number per slot in SLOTS, saved with the player.
   The app never picks for anyone: until someone visits the closet they are a plain gray figure.
   To add clothes, put them at the END of a list. Saved codes count from the front.
   Letters: o outline, h hair, H hair light, s skin, S skin shade, e eye, t shirt, T shirt shade, a shirt detail, p shorts, P shorts shade,
   w shoe, k paddle, K paddle edge, b hat, B hat shade, W white, y ball, Y ball hole, n pickle, N pickle shade, Z shine, z shine on shades */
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
  // extra pixels on top of the short hair, as rows of [x, y, letters]. f is the front, b is the back
  const mir = l => l.flatMap(([x, y, r]) => [[x, y, r], [18 - x - r.length, y, [...r].reverse().join("")]]);
  const LONG_B = [[2, 8, "ohhhhhhhhhhhho"], [2, 9, "ohhhhhhhhhhhho"], [2, 10, "ohhHhhhhhhhhho"], [2, 11, "ohhHhhhhhhhhho"], [3, 12, "ohhhhhhhhhho"], [4, 13, "oohhhhhhoo"]];
  const PUFF = [[7, -3, "oooo"], [6, -2, "ohHhho"], [6, -1, "ohhhho"], [6, 0, "ohhhho"]];
  const LOCS = mir([[1, 4, "oh"], [0, 5, "ohoh"], [0, 6, "oHoh"], [0, 7, "ohoh"], [0, 8, "ohoH"], [0, 9, "ohoh"], [0, 10, "oHoh"], [0, 11, "ohoo"], [1, 12, "o"]]);
  const BRAID = mir([[2, 6, "h"], [2, 7, "h"], [1, 8, "oho"], [1, 9, "oHo"], [0, 10, "oho"], [0, 11, "ohHo"], [0, 12, "oho"], [0, 13, "oao"], [0, 14, "oho"], [1, 15, "o"]]);
  const SPIKE = [[4, -3, "o..o..o..o"], [3, -2, "oho.ohoohoho"], [3, -1, "ohhohHhohhho"], [3, 0, "ohhhHhhhhhho"], [3, 1, "ohhhhhhhhhho"]];
  const HAWK = [[7, -4, "oooo"], [6, -3, "ohHhho"], [6, -2, "ohHhho"], [6, -1, "ohhhho"], [6, 0, "ohHhho"], [6, 1, "ohhhho"], [7, 2, "hhhh"], [7, 3, "hHhh"]];
  const HAIR = [
    ["Short", { f: [], b: [] }],
    ["Long", { f: [[2, 5, "h"], [2, 6, "h"], [1, 7, "oh"], [1, 8, "oh"], [1, 9, "ohh"], [1, 10, "ohh"], [1, 11, "ohh"], [2, 12, "oo"], [15, 7, "ho"], [15, 8, "ho"], [14, 9, "hho"], [14, 10, "hho"], [14, 11, "hho"], [14, 12, "oo"]], b: LONG_B }],
    ["Ponytail", { f: [[14, 2, "oo"], [14, 3, "hho"], [15, 4, "hho"], [15, 5, "Hho"], [15, 6, "hho"], [15, 7, "oho"], [16, 8, "o"]], b: [[7, 5, "aaaa"], [7, 6, "ohho"], [7, 7, "oHho"], [7, 8, "oHho"], [7, 9, "ohho"], [7, 10, "ohho"], [7, 11, "ohho"], [8, 12, "oo"]] }],
    ["Bun", { f: PUFF, b: PUFF }],
    ["Curls", { f: [[5, -2, "oo.oo.oo"], [3, -1, "oohhohhohhoo"], [2, 0, "ohhHhhhHhhhhho"], [1, 1, "ohHhhhhhhhhHhhho"], [1, 2, "ohhhHhhhhHhhhhho"], [1, 3, "ohHhhhhhhhhhHhho"], [1, 4, "ohhhhhhhhhhhhhho"], [1, 5, "ohhh"], [13, 5, "hhho"], [1, 6, "ohh"], [14, 6, "hho"], [1, 7, "oo"], [15, 7, "oo"]], b: [[5, -2, "oo.oo.oo"], [3, -1, "oohhohhohhoo"], [2, 0, "ohhHhhhHhhhhho"], [1, 1, "ohHhhhhhhhhHhhho"], [1, 2, "ohhhHhhhhHhhhhho"], [1, 3, "ohHhhhhhhhhhHhho"], [1, 4, "ohhhhHhhhhhhhhho"], [1, 5, "ohHhhhhhhHhhhhho"], [1, 6, "ohhhhhhhhhhhhhho"], [2, 7, "ohhhhhhhhhhhho"]] }],
    ["Swoop", { f: [[4, -1, "oooooo"], [3, 0, "ohhhHHhhoo"], [4, 5, "hhhhhhhh"], [4, 6, "hhhhhh"], [3, 7, "h"]], b: [[4, -1, "oooooo"], [3, 0, "ohhhHHhhoo"]] }],
    ["Bob", { f: [[2, 5, "h"], [1, 6, "ohh"], [1, 7, "oh"], [1, 8, "oh"], [1, 9, "ohh"], [2, 10, "oo"], [15, 5, "h"], [14, 6, "hho"], [15, 7, "ho"], [15, 8, "ho"], [14, 9, "hho"], [14, 10, "oo"], [4, 5, "hhhhhhhhhh"]], b: [[1, 6, "ohhhhhhhhhhhhhho"], [1, 7, "ohhhhhhhhhhhhhho"], [1, 8, "ohhhhhhhhhhhhhho"], [1, 9, "ohhhhhhhhhhhhhho"], [2, 10, "oooooooooooooo"]] }],
    ["Braids", { f: BRAID, b: BRAID }],
    ["Locs", { f: LOCS, b: [...LOCS, [3, 7, "hohhohhohhoh"], [3, 8, "hohhohhohhoh"], [3, 9, "hohhohhohhoh"], [3, 10, "hohhohhohhoh"], [4, 11, "ohoohoohoo"]] }],
    ["Spikes", { f: SPIKE, b: SPIKE }],
    ["Mohawk", { bald: true, f: HAWK, b: [...HAWK, [7, 4, "hHhh"], [7, 5, "hhhh"], [7, 6, "hhhh"], [8, 7, "hh"]] }],
    ["Buzz cut", { buzz: true, f: [], b: [] }],
    ["Bald", { bald: true, f: [[6, 2, "ZZ"], [5, 3, "Z"]], b: [[6, 2, "ZZ"], [5, 3, "Z"]] }]
  ];
  const DOME = [[6, 0, "oooooo"], [4, 1, "oobbbbbboo"], [3, 2, "obbbbbbbbbbo"], [3, 3, "obbbbbbbBBBo"]];
  const BUCKET = [[5, -1, "oooooooo"], [4, 0, "obbbbbbbbo"], [4, 1, "obbbbbbbBo"], [3, 2, "obbbbbbbbBBo"], [3, 3, "oBBBBBBBBBBo"], [1, 4, "obbbbbbbbbbbbbBo"], [0, 5, "obbbbbbbbbbbbbbBBo"], [0, 6, "ooo"], [15, 6, "ooo"]];
  const COWBOY = [[4, -3, "ooo....ooo"], [4, -2, "obbooooBBo"], [4, -1, "obbbbbbBBo"], [4, 0, "obbbbbbBBo"], [4, 1, "obbbbbbBBo"], [3, 2, "obbbbbbbbBBo"], [3, 3, "oaaaaaaaaaao"], [0, 3, "oo"], [16, 3, "oo"], [0, 4, "obbbbbbbbbbbbbbBBo"], [1, 5, "oooooooooooooooo"]];
  const PICKLE = [[7, -4, "oooo"], [6, -3, "onnnNo"], [5, -2, "onZnnnNo"], [5, -1, "onnnNnNo"], [4, 0, "onZnnnnnNo"], [4, 1, "onnnnNnnNo"], [3, 2, "onnNnnnnnNNo"], [3, 3, "onnnnnnNnnNo"], [2, 4, "onnnnNnnnnnNNo"], [2, 5, "oNNNNNNNNNNNNo"]];
  // cover: true hides the hair under it, "all" hides every bit of hair
  const HATS = [
    ["No hat", { f: [], b: [] }],
    ["Cap", { cover: true, f: [...DOME, [2, 4, "oBBBBBBBBBBBBo"], [1, 5, "oooooooooooooooo"]], b: [...DOME, [2, 4, "oBBBBhhhhBBBBo"], [2, 5, "ohhhBBBBBBhhho"]] }],
    ["Backwards cap", { cover: true, f: [...DOME, [2, 4, "oBBBBhhhhBBBBo"], [2, 5, "oBBBBBBBBBBBBo"]], b: [...DOME, [2, 4, "obbbbbbbbbbBBo"], [2, 5, "oBBBBBBBBBBBBo"], [3, 6, "oBBBBBBBBBBo"], [4, 7, "oooooooooo"]] }],
    ["Visor", { f: [[2, 3, "obbbbbbbbbbBBo"], [1, 4, "oBBBBBBBBBBBBBBo"], [1, 5, "oooooooooooooooo"]], b: [[2, 4, "obbbbbbbbbbBBo"]] }],
    ["Headband", { f: [[2, 4, "obbbbbbbbbbbBo"]], b: [[2, 4, "obbbbbbbbbbbBo"], [1, 5, "bb"], [0, 6, "bb"]] }],
    ["Beanie", { cover: true, f: [[8, -4, "oo"], [7, -3, "oWWo"], [7, -2, "oWWo"], [6, -1, "oooooo"], [4, 0, "oobbbbbboo"], [3, 1, "obbbbbbbbBBo"], [3, 2, "obbbbbbbbBBo"], [2, 3, "oBbBbBbBbBbBBo"], [2, 4, "oBbBbBbBbBbBBo"], [2, 5, "oooooooooooooo"]], b: [[8, -4, "oo"], [7, -3, "oWWo"], [7, -2, "oWWo"], [6, -1, "oooooo"], [4, 0, "oobbbbbboo"], [3, 1, "obbbbbbbbBBo"], [3, 2, "obbbbbbbbBBo"], [2, 3, "oBbBbBbBbBbBBo"], [2, 4, "oBbBbBbBbBbBBo"], [2, 5, "oooooooooooooo"]] }],
    ["Bucket hat", { cover: true, f: BUCKET, b: BUCKET }],
    ["Cowboy hat", { cover: true, f: COWBOY, b: COWBOY }],
    ["Head scarf", { cover: "all", f: [[6, 0, "oooooo"], [4, 1, "oobbbbbboo"], [3, 2, "obbbbbbbbbbo"], [2, 3, "obbbbbbbbbbbBo"], [2, 4, "obbBBBBBBBBbBo"], [1, 5, "obbB"], [13, 5, "BbBo"], [1, 6, "obB"], [14, 6, "bBo"], [1, 7, "obB"], [14, 7, "bBo"], [1, 8, "obB"], [14, 8, "bBo"], [1, 9, "obbB"], [13, 9, "BbBo"], [2, 10, "obbB"], [12, 10, "BbBo"], [3, 11, "obbbBBBBbbBo"], [3, 12, "obbbbbbbbbBo"], [4, 13, "obbbbbbbBo"], [5, 14, "oooooooo"]], b: [[6, 0, "oooooo"], [4, 1, "oobbbbbboo"], [3, 2, "obbbbbbbbbbo"], [2, 3, "obbbbbbbbbbbBo"], [2, 4, "obbbbbbbbbbbBo"], [1, 5, "obbbbbbbbbbbbbBo"], [1, 6, "obbbbbbbbbbbbbBo"], [1, 7, "obbbbbbbbbbbbbBo"], [1, 8, "obbbbbbbbbbbbBBo"], [1, 9, "obbbbbBBBBbbbBBo"], [2, 10, "obbbbbbbbbbbBo"], [3, 11, "obbbbbbbbbBo"], [3, 12, "obbbbbbbbbBo"], [4, 13, "oBBBBBBBBo"], [5, 14, "oooooooo"]] }],
    ["Pickle hat", { cover: true, plain: true, f: PICKLE, b: PICKLE }]
  ];
  const TOPS = ["Tee", "Tank top", "Long sleeve", "Stripes", "Baseball tee", "Polo", "Hoodie", "Heart", "Pickleball"].map(n => [n]);
  const BOTS = ["Shorts", "Long shorts", "Skirt", "Pants"].map(n => [n]);
  const MOUTH = [["Calm", [[7, 10, "eee"]]], ["Smile", [[7, 9, "e"], [8, 10, "ee"], [10, 9, "e"]]], ["Grin", [[6, 9, "eWWWWe"], [7, 10, "eeee"]]], ["Game face", [[4, 5, "ee"], [6, 6, "e"], [11, 5, "ee"], [10, 6, "e"], [7, 10, "eeee"]]], ["Surprised", [[8, 9, "ee"], [8, 10, "ee"]]]];
  const EYES = [["No glasses", []], ["Glasses", [[4, 6, "ooo"], [10, 6, "ooo"], [3, 7, "o"], [4, 7, "W"], [6, 7, "W"], [7, 7, "ooo"], [10, 7, "W"], [12, 7, "Wo"], [4, 8, "W"], [6, 8, "W"], [10, 8, "W"], [12, 8, "W"], [4, 9, "ooo"], [10, 9, "ooo"]]], ["Shades", [[3, 7, "oozooooozooo"], [4, 8, "oooo"], [10, 8, "oooo"]]]];
  const BEARD = [["Clean shaven", []], ["Mustache", [[6, 9, "hhhhhh"], [6, 10, "h"], [11, 10, "h"]]], ["Goatee", [[7, 9, "hhhh"], [7, 10, "h"], [10, 10, "h"], [7, 11, "ohho"]]], ["Full beard", [[4, 8, "h"], [13, 8, "h"], [4, 9, "hhhhhhhhhh"], [5, 10, "hhh"], [10, 10, "hhh"], [5, 11, "ohhhhhho"]]]];
  const SKIN = [["Porcelain", "#ffe3cc", "#edb898"], ["Peach", "#ffd0a8", "#e5a67d"], ["Honey", "#efb98a", "#cb8c60"], ["Tan", "#d99a68", "#b0723f"], ["Bronze", "#b97a48", "#8d5630"], ["Brown", "#935a36", "#6b3d22"], ["Deep brown", "#6f4128", "#4d2a18"], ["Ebony", "#4d2c1e", "#331b12"], ["Stone", "#a9b1c8", "#7f88a6"]];
  const HAIRC = [["Black", "#1f1b2e", "#433c5f"], ["Dark brown", "#4a2b1f", "#734633"], ["Brown", "#7b4a26", "#a86c3a"], ["Light brown", "#a8743f", "#cf9a5c"], ["Blond", "#d9a94b", "#f5d37d"], ["Platinum", "#e9dcb4", "#fff6d8"], ["Red", "#a8432e", "#d56a45"], ["Gray", "#8d93a8", "#c0c6d8"], ["Blue", "#3f78d8", "#7fb0f5"], ["Pink", "#e272a8", "#ffa9cf"], ["Green", "#4f9e5b", "#8ad08a"], ["Purple", "#7f56c9", "#b08cf0"]];
  const CLOTH = [["Navy", "#1f3684", "#122259"], ["Blue", "#4a90e6", "#2c67b5"], ["Teal", "#4fbda6", "#2f8a78"], ["Green", "#7cb544", "#558229"], ["Gold", "#f2c14e", "#c78f2b"], ["Orange", "#ef8a45", "#bc6126"], ["Red", "#dd4b4b", "#a52f36"], ["Pink", "#ef8fb4", "#c25f8a"], ["Purple", "#9a7be0", "#6d51b3"], ["White", "#eef2ff", "#b7c2e6"], ["Gray", "#8490ad", "#5d6884"], ["Black", "#30344d", "#1c1f33"]];
  // every choice in a look, in the order it is saved. Never reorder these
  const SLOTS = [["skin", SKIN], ["hair", HAIR], ["hairc", HAIRC], ["hat", HATS], ["hatc", CLOTH], ["top", TOPS], ["topc", CLOTH], ["bot", BOTS], ["botc", CLOTH], ["shoe", CLOTH], ["pad", CLOTH], ["mouth", MOUTH], ["eyes", EYES], ["beard", BEARD]];
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; }
  const encode = c => "c:" + SLOTS.map(([k]) => c[k] | 0).join(".");
  const BLANK = "c:8.12.0.0.4.0.9.0.10.9.10.0.0.0";
  function choices(code) {                             // a code (or any id) to {skin: 3, hair: 1, ...}, always inside the lists
    const s = String(code), out = {};
    if (s.startsWith("c:")) { const v = s.slice(2).split("."); SLOTS.forEach(([k, l], i) => { const n = parseInt(v[i], 10); out[k] = n >= 0 && n < l.length ? n : 0; }); return out; }
    const r = (k, n) => hash(s + "/" + k) % n, odds = (k, pct) => r(k + "?", 100) < pct;
    SLOTS.forEach(([k, l]) => { out[k] = r(k, l.length); }); out.skin = r("skin", 8);
    out.hairc = r("hairc", odds("dye", 8) ? 12 : 8); if (out.skin > 4 && out.hairc > 1 && !odds("dye", 25)) out.hairc = r("hairc", 2);
    if (!odds("hat", 38)) out.hat = 0; else out.hat = 1 + r("hat", 6); if (!odds("eyes", 18)) out.eyes = 0; if (!odds("beard", 14)) out.beard = 0;
    out.mouth = r("mouth", 3); out.shoe = [9, 9, 11, 6, 1, 4][r("shoe", 6)]; if (out.botc === out.topc) out.botc = out.topc === 0 ? 9 : 0; if (out.hatc === out.topc) out.hatc = (out.topc + 5) % 12;
    return out;
  }
  const surprise = () => { const c = choices("r" + Math.random()); if (Math.random() < .12) c.hat = 9; return c; };
  const looks = {};
  const look = code => looks[code] || (looks[code] = choices(code));
  const memo = {};
  function sprite(code, pose) {                        // pose: f, b, c (cheer), w0, w1 (walking, facing us), x0, x1 (walking away)
    const key = code + "|" + pose; if (memo[key]) return memo[key];
    const k = look(code), back = pose === "b" || pose[0] === "x", cheer = pose === "c", c = document.createElement("canvas"); c.width = W; c.height = H + 4;
    const g = c.getContext("2d"), G = Array.from({ length: H + 4 }, () => Array(W).fill(".")), hair = HAIR[k.hair][1], hat = HATS[k.hat][1], top = TOPS[k.top][0], bot = BOTS[k.bot][0];
    const put = (row, x, y) => { for (let i = 0; i < row.length; i++) if (row[i] !== "." && G[y + 4] && x + i >= 0 && x + i < W) G[y + 4][x + i] = row[i]; };
    // body
    let body = (back ? BODY_B : BODY_F).slice();
    if (cheer) body = [...CHEER, ...body.slice(6).map(r => r.replace(/[kK]/g, ".").replace(/oo$/, ".."))];
    if (/\d/.test(pose)) body.splice(8, 6, ...LEGS[+pose[1]]);
    const sleeve = ["Long sleeve", "Baseball tee", "Hoodie"].includes(top), acc = top === "Baseball tee";
    body = body.map((r, i) => [...r].map((v, x) => {
      const edge = x <= 4 || x >= 13;
      if ("tT".includes(v)) {
        if (top === "Stripes" && i % 2) return "a";
        if (top === "Tank top" && (cheer ? i === 3 && edge : i <= 2 && (x <= 5 || x >= 12))) return v === "t" ? "s" : "S";
        if (acc && edge) return "a";
        if (top === "Polo" && (i === 1 && x > 5 && x < 12 || !back && i === 2 && (x === 8 || x === 9))) return "a";
        if (top === "Hoodie" && (back ? (i === 1 || i === 2) && x > 5 && x < 12 : i === 5 && x > 5 && x < 12)) return "T";
        if (top === "Hoodie" && !back && (i === 2 || i === 3) && (x === 7 || x === 10)) return "W";
        if (top === "Heart" && !back && (i === 2 && (x === 7 || x === 10) || i === 3 && x > 6 && x < 11 || i === 4 && (x === 8 || x === 9))) return "a";
        if (top === "Pickleball" && !back && ((i === 2 || i === 5) && (x === 8 || x === 9) || (i === 3 || i === 4) && x > 6 && x < 11)) return i === 3 && x === 8 || i === 4 && x === 10 ? "Y" : "y";
      }
      if ("sS".includes(v)) {
        if (sleeve && (cheer ? i === 2 : i > 1 && i < 5) && (x < 4 || x > 13)) return acc ? "a" : v === "s" ? "t" : "T";
        if (i > 8 && (bot === "Pants" || bot === "Long shorts" && i === 9)) return v === "s" ? "p" : "P";
      }
      return v;
    }).join(""));
    body.forEach((r, i) => put(r, 0, 11 + i));
    if (bot === "Skirt") { put("oppPppPppPPo", 3, 18); put("oppPppPppPPo", 3, 19); put("o", 3, 20); put("oo", 8, 20); put("o", 14, 20); }
    // head: hair, then face, then hat
    const bare = hair.bald || hat.cover === "all";
    (back ? HEAD_B : HEAD_F).forEach((r, i) => put(bare ? r.replace(/[hH]/g, "s") : hair.buzz ? (back ? i > 6 : i > 3) ? r.replace(/[hH]/g, "s") : r.replace(/H/g, "h") : r, 0, i));
    if (!back) { put("ss", 8, 10); MOUTH[k.mouth][1].forEach(([x, y, r]) => put(r, x, y)); if (BEARD[k.beard][1].length) { BEARD[k.beard][1].forEach(([x, y, r]) => put(r, x, y)); put("ee", 8, 10); } }
    if (hat.cover !== "all") (back ? hair.b : hair.f).forEach(([x, y, r]) => (!hat.cover || y > 4) && put(r, x, y));
    if (!back) EYES[k.eyes][1].forEach(([x, y, r]) => put(r, x, y));
    (back ? hat.b : hat.f).forEach(([x, y, r]) => put(r, x, y));
    if (cheer) { put("KKKK", 14, 11); for (let y = 7; y < 11; y++) put("okkkk", 13, y); }
    const light = i => [4, 9].includes(i), top2 = CLOTH[k.topc], col = { o: "#0b0f2b", h: HAIRC[k.hairc][1], H: HAIRC[k.hairc][2], s: SKIN[k.skin][1], S: SKIN[k.skin][2], e: "#171334", t: top2[1], T: top2[2], a: light(k.topc) ? "#1f3684" : "#f4f6ff", p: CLOTH[k.botc][1], P: CLOTH[k.botc][2], w: CLOTH[k.shoe][1], k: CLOTH[k.pad][1], K: CLOTH[k.pad][2], b: CLOTH[k.hatc][1], B: CLOTH[k.hatc][2], W: "#ffffff", y: "#f4ff8a", Y: "#a9b83a", n: "#7dbb46", N: "#4f8630", Z: "#ffffff66", z: "#7f8fd0" };
    G.forEach((r, y) => r.forEach((v, x) => { if (!col[v]) return; if (v === "Z") { g.fillStyle = hat.plain ? col.n : bare ? col.s : col.h; g.fillRect(x, y, 1, 1); } g.fillStyle = col[v]; g.fillRect(x, y, 1, 1); }));
    return memo[key] = c;
  }
  const urls = {};
  function face(code) {                                // head and shoulders, for lists
    if (urls[code]) return urls[code]; const s = sprite(code, "f"), c = document.createElement("canvas"); c.width = 18; c.height = 18; c.getContext("2d").drawImage(s, 0, -1); return urls[code] = c.toDataURL();
  }
  const full = {};
  function whole(code, pose) { const k = code + pose; return full[k] || (full[k] = sprite(code, pose).toDataURL()); }
  // ten by eleven people for the map
  const MINI = [["..oooooo..", ".ohhhhhho.", "ohhHhhhhho", "ohssssssho", "ossessesso", ".osssssso.", "..otttTo..", ".sottttTs.", "..oppPPo..", "..owoowo.."], ["..oooooo..", ".ohhhhhho.", "ohhHhhhhho", "ohssssssho", "ossessesso", ".osssssso.", "..otttTo..", ".sottttTs.", "..oppPPo..", "..owooo..."], ["..oooooo..", ".ohhhhhho.", "ohhHhhhhho", "ohssssssho", "ossessesso", ".osssssso.", "..otttTo..", ".sottttTs.", "..oppPPo..", "...ooowo.."]];
  const minis = {};
  function mini(code, f) {
    const key = code + "|" + f; if (minis[key]) return minis[key];
    const k = look(code), c = document.createElement("canvas"); c.width = 10; c.height = 11; const x = c.getContext("2d"), R = (v, a, b, w, h) => { x.fillStyle = v; x.fillRect(a, b, w, h); };
    const hair = HAIR[k.hair][0], hat = HATS[k.hat], hid = hat[1].cover, skin = SKIN[k.skin], hc = HAIR[k.hair][1].bald || hid === "all" ? [0, skin[1], skin[1]] : HAIRC[k.hairc], hb = hat[1].plain ? "#7dbb46" : CLOTH[k.hatc][1];
    const col = { o: "#0b0f2b", h: hc[1], H: hc[2], s: skin[1], e: "#171334", t: CLOTH[k.topc][1], T: CLOTH[k.topc][2], p: CLOTH[k.botc][1], P: CLOTH[k.botc][2], w: CLOTH[k.shoe][1] };
    MINI[f].forEach((r, j) => { for (let i = 0; i < 10; i++) { let v = col[r[i]]; if (!v) continue; if (k.hat && "hH".includes(r[i]) && (hid === "all" || (hid ? j < 3 : j === 2))) v = hb; R(v, i, j + 1, 1, 1); } });
    if (!hid) { if (["Bun", "Curls", "Spikes", "Mohawk"].includes(hair)) { R("#0b0f2b", 3, 0, 4, 1); R(HAIRC[k.hairc][1], 4, 0, 2, 2); } }
    if (hid !== "all" && ["Long", "Bob", "Braids", "Locs", "Curls"].includes(hair)) { R(HAIRC[k.hairc][1], 0, 5, 1, 2); R(HAIRC[k.hairc][1], 9, 5, 1, 2); }
    if (hat[1].plain) { R("#0b0f2b", 3, 0, 4, 1); R(hb, 4, 0, 2, 2); } if (["Cap", "Visor", "Bucket hat", "Cowboy hat"].includes(hat[0])) R("#0b0f2b", 1, 4, 8, 1); if (["Bucket hat", "Cowboy hat"].includes(hat[0])) R(hb, 0, 3, 10, 1);
    if (hid === "all") { R(hb, 1, 6, 8, 1); }
    if (k.eyes === 2) R("#0b0f2b", 2, 5, 6, 1);
    return minis[key] = c;
  }
  root.ART = { W, H: H + 4, sprite, face, whole, mini, look, choices, encode, BLANK, surprise, hash, SLOTS, LISTS: { SKIN, HAIR, HAIRC, HATS, TOPS, BOTS, CLOTH, MOUTH, EYES, BEARD } };
})(self);

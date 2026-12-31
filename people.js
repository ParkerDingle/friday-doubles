/* Draws the people. Any <canvas class="pp" data-c="look code"> on the page gets a little character in it.
   The page decides where it goes and how big it is, so nothing here depends on the screen.
   data-m: "idle" (default), "win" for their dance, "still" for no movement. data-p: pose, f or b */
(function (root) {
  const A = root.ART, still = matchMedia("(prefers-reduced-motion:reduce)"), GW = 44, GH = 54, X = 22, Y = 51;
  let list = [], raf = 0, last = 0, t = 0;
  function one(c) {
    const g = c.getContext("2d"), code = c.dataset.c, L = A.look(code), m = still.matches ? "still" : c.dataset.m || "idle", ph = A.hash(code) % 7, pal = A.pal(L.pal), move = m !== "still";
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, GW, GH); g.imageSmoothingEnabled = false; g.fillStyle = "#07103444"; g.fillRect(X - 9, Y - 1, 18, 2);
    if (L.magic && move) A.magic(g, L.magic, X, Y, t + ph, 1, false); if (pal) g.drawImage(pal, X - A.CX, Y - A.FOOT);
    if (m === "win") { const d = A.dance(L.move, t + ph * .3); g.save(); g.translate(X + d.x, Y + d.y - 16); g.rotate(d.r * Math.PI / 2); g.scale(d.sx * d.k, d.k); g.drawImage(A.sprite(code, d.pose), -A.CX, 16 - A.FOOT - (d.k - 1) * 8); g.restore(); }
    else g.drawImage(A.sprite(code, c.dataset.p || "f"), X - A.CX, Y - A.FOOT - (move && Math.sin(t * 2.6 + ph * 1.7) > .3 ? 1 : 0));
    if (L.magic && move) A.magic(g, L.magic, X, Y, t + ph, 1, true);
  }
  function frame(now) {
    raf = 0; if (document.hidden || !list.length) return; if (now - last > 55) { t += Math.min(.2, (now - last) / 1000); last = now; list = list.filter(c => c.isConnected); list.forEach(c => { if (c.dataset.m !== "still" && c.offsetWidth) one(c); }); }
    raf = requestAnimationFrame(frame);
  }
  function scan() { list = [...document.querySelectorAll("canvas.pp")]; list.forEach(c => { if (c.width !== GW || c.height !== GH) { c.width = GW; c.height = GH; } one(c); }); if (!raf) raf = requestAnimationFrame(frame); }
  document.addEventListener("visibilitychange", () => { if (!raf) raf = requestAnimationFrame(frame); });
  root.PEOPLE = { scan };
})(self);

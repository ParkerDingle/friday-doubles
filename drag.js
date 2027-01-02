/* Picking someone up and dropping them somewhere. With a mouse, just drag. On a phone, hold for a moment first,
   so a swipe still scrolls. Anything with data-man can be picked up, and dropped on anything with data-man or data-spot.
     DRAG.on(box, drop)   box is what scrolls, drop(who, where) gets the two values
     DRAG.busy()          true while someone is in the air, so the screen knows not to redraw */
(function (root) {
  let man = null, ghost = null, over = null, hold = 0, sx = 0, sy = 0, px = 0, py = 0, box = null, drop = null, edge = 0, quiet = 0;
  const spot = e => e.dataset.man || e.dataset.spot;
  function under() { const e = document.elementFromPoint(px, py), t = e && e.closest && e.closest("[data-man],[data-spot]"); return t && t !== man && box.contains(t) ? t : null; }
  function aim(t) { if (t === over) return; if (over) over.classList.remove("target"); over = t; if (over) over.classList.add("target"); }
  function place() { ghost.style.transform = `translate(${px - ghost.offsetWidth / 2}px,${py - ghost.offsetHeight - 10}px)`; aim(under()); }
  function roll() {                                      // near the top or bottom edge, scroll that way
    if (!ghost) return; const r = box.getBoundingClientRect(), up = r.top + 56 - py, down = py - r.bottom + 56;
    if (up > 0) box.scrollTop -= Math.min(12, up / 4); else if (down > 0) box.scrollTop += Math.min(12, down / 4);
    if (up > 0 || down > 0) aim(under()); edge = requestAnimationFrame(roll);
  }
  function lift() {
    hold = 0; if (!man || !man.isConnected) { man = null; return; }
    const w = man.offsetWidth; ghost = man.cloneNode(true); ghost.removeAttribute("data-man"); ghost.classList.add("ghost"); ghost.style.width = w + "px"; document.body.append(ghost);
    man.classList.add("lifted"); navigator.vibrate && navigator.vibrate(15); place(); edge = requestAnimationFrame(roll);
  }
  function end(ok) {
    clearTimeout(hold); hold = 0; cancelAnimationFrame(edge); const a = man, b = over, up = !!ghost;
    if (ghost) { ghost.remove(); ghost = null; quiet = Date.now(); a.classList.remove("lifted"); } aim(null); man = null;
    if (up) drop(ok && b ? spot(a) : null, ok && b ? spot(b) : null);
  }
  const start = (e, x, y) => { const t = e.target.closest && e.target.closest("[data-man]"); if (!t || ghost) return false; man = t; sx = px = x; sy = py = y; return true; };
  function on(el, f) {
    box = el; drop = f;
    el.addEventListener("touchstart", e => { if (e.touches.length > 1) { end(false); return; } const t = e.touches[0]; if (start(e, t.clientX, t.clientY)) { clearTimeout(hold); hold = setTimeout(lift, 180); } }, { passive: true });
    el.addEventListener("touchmove", e => {
      const t = e.touches[0]; if (!man) return; px = t.clientX; py = t.clientY;
      if (ghost) { e.preventDefault(); place(); } else if (Math.hypot(px - sx, py - sy) > 9) { clearTimeout(hold); hold = 0; man = null; }      // they're scrolling
    }, { passive: false });
    el.addEventListener("touchend", e => { if (ghost) { e.preventDefault(); end(true); } else { clearTimeout(hold); hold = 0; man = null; } });
    el.addEventListener("touchcancel", () => end(false));
    el.addEventListener("mousedown", e => { if (e.button === 0) start(e, e.clientX, e.clientY); });
    document.addEventListener("mousemove", e => { if (!man || hold) return; px = e.clientX; py = e.clientY; if (ghost) place(); else if (!e.buttons) man = null; else if (Math.hypot(px - sx, py - sy) > 5) lift(); });
    document.addEventListener("mouseup", () => { if (man) { if (ghost) end(true); else man = null; } });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && ghost) end(false); });
    el.addEventListener("contextmenu", e => { if (e.target.closest("[data-man]")) e.preventDefault(); });
    // letting go of the mouse also counts as a click, and that click isn't a tap on anyone
    document.addEventListener("click", e => { if (Date.now() - quiet < 80 && box.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  root.DRAG = { on, busy: () => !!ghost };
})(typeof self !== "undefined" ? self : this);

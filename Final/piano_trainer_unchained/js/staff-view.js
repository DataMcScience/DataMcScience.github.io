/* Mode de lecture 2 : grille lettrée. Une portée (clé de sol + clé de fa) ; chaque note est
   remplacée par sa lettre (Do… ou C…). Le temps défile de droite à gauche vers la ligne de lecture.
   Dépend de cascade-view.js (le canvas) et notes.js. */
(function (PT) {
  "use strict";
  var EN = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  var STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];       // position diatonique dans l’octave
  var UNIT = 8, Y33 = 166, TOP = 53, BOT = 17;           // 1 unité = une demi-ligne de portée ; la portée est centrée dans le canvas (300 px), Fa6 compris
  var LINES = [25, 27, 29, 31, 33, 37, 39, 41, 43, 45];  // lignes basse (25–33) et sol (37–45)

  function dia(n) { return Math.floor(n / 12) * 7 + STEP[n % 12]; }
  function y(d) { return Y33 - (d - 33) * UNIT; }
  function letter(n, lang) { return lang === "en" ? EN[n % 12] : PT.Notes.name(n).replace(/\d+$/, ""); }

  function draw(S, lang) {
    var g = PT.Cascade.size(), ctx = g.ctx, W = g.W, H = g.H, css = getComputedStyle(document.documentElement);
    var ink = css.getPropertyValue("--ink"), muted = css.getPropertyValue("--muted"), paper = css.getPropertyValue("--paper");
    var col = { todo: css.getPropertyValue("--low").trim(), hit: css.getPropertyValue("--on").trim(), miss: css.getPropertyValue("--high").trim() };
    var nowX = W * 0.18, span = W - nowX;
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = muted; ctx.lineWidth = 1;
    LINES.forEach(function (d) { ctx.beginPath(); ctx.moveTo(8, y(d)); ctx.lineTo(W - 8, y(d)); ctx.stroke(); });
    ctx.fillStyle = muted; ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(lang === "en" ? "G" : "Sol", 12, y(41)); ctx.fillText(lang === "en" ? "F" : "Fa", 12, y(29));
    ctx.fillStyle = ink; ctx.fillRect(nowX - 1, y(TOP - 1), 2, y(BOT + 1) - y(TOP - 1));
    if (!S) return;

    var look = S.beat * 4;
    S.notes.forEach(function (n) {
      var d = dia(n.pitch); if (d < BOT - 2 || d > TOP + 2) return;
      var x0 = nowX + (n.time - S.t) / look * span, x1 = nowX + (n.time + n.dur - S.t) / look * span;
      if (x1 < 0 || x0 > W) return;
      var yy = y(d), r = 13;
      ctx.strokeStyle = muted; ctx.lineWidth = 1;
      var l;
      if (d > 45) for (l = 47; l <= d; l += 2) { ctx.beginPath(); ctx.moveTo(x0 - r - 4, y(l)); ctx.lineTo(x0 + r + 4, y(l)); ctx.stroke(); }
      if (d < 25) for (l = 23; l >= d; l -= 2) { ctx.beginPath(); ctx.moveTo(x0 - r - 4, y(l)); ctx.lineTo(x0 + r + 4, y(l)); ctx.stroke(); }
      if (d === 35) { ctx.beginPath(); ctx.moveTo(x0 - r - 4, y(35)); ctx.lineTo(x0 + r + 4, y(35)); ctx.stroke(); }
      ctx.globalAlpha = n.state === "miss" ? 0.45 : 1;
      ctx.fillStyle = col[n.state];
      ctx.globalAlpha *= 0.35; ctx.fillRect(x0, yy - 3, Math.max(x1 - x0, 0), 6);   // durée de la note
      ctx.globalAlpha = n.state === "miss" ? 0.45 : 1;
      ctx.beginPath(); ctx.arc(x0, yy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = paper; ctx.font = "700 11px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(letter(n.pitch, lang), x0, yy + 1); ctx.globalAlpha = 1;
      var lab = PT.Session.nuanceOf(n);          // nuance visée sous la note
      if (lab) { ctx.fillStyle = ink; ctx.font = "italic 700 12px Georgia, serif"; ctx.fillText(lab, x0, yy + r + 9); }
    });
    if (S.t < 0) {
      ctx.fillStyle = ink; ctx.font = "600 56px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(String(Math.ceil(-S.t / S.beat)), W / 2, H / 2);
    }
  }

  // dia, y, LINES, TOP, BOT sont partagés avec score-view.js (même géométrie de portée)
  PT.Staff = { draw: draw, dia: dia, y: y, LINES: LINES, TOP: TOP, BOT: BOT, UNIT: UNIT };
})(window.PT = window.PT || {});

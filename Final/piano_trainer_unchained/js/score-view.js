/* Mode de lecture 3 : partition réelle. Grande portée (clé de sol + clé de fa, mesure 4/4) ;
   têtes de notes pleines ou creuses, hampes, crochets, points, dièses, lignes supplémentaires, barres de mesure.
   Le temps défile de droite à gauche vers la ligne de lecture, comme la grille lettrée.
   Dépend de staff-view.js (géométrie de portée partagée) et cascade-view.js (le canvas). */
(function (PT) {
  "use strict";
  var SHARP = { 1: true, 3: true, 6: true, 8: true, 10: true };   // classes de notes qui prennent un dièse
  var RX = 11, RY = 7.5, STEM = 56, CLIP_X = 84;                  // tête, longueur de hampe, début de la zone des notes
  // Valeurs de note reconnues (en temps) : forme dessinée
  var VALUES = [
    { b: 0.25, hollow: false, stem: true,  flags: 2, dot: false },
    { b: 0.5,  hollow: false, stem: true,  flags: 1, dot: false },
    { b: 0.75, hollow: false, stem: true,  flags: 1, dot: true  },
    { b: 1,    hollow: false, stem: true,  flags: 0, dot: false },
    { b: 1.5,  hollow: false, stem: true,  flags: 0, dot: true  },
    { b: 2,    hollow: true,  stem: true,  flags: 0, dot: false },
    { b: 3,    hollow: true,  stem: true,  flags: 0, dot: true  },
    { b: 4,    hollow: true,  stem: false, flags: 0, dot: false }
  ];

  function shape(beats) {          // valeur de note la plus proche de la durée réelle
    var best = VALUES[0], i;
    for (i = 1; i < VALUES.length; i++) if (Math.abs(VALUES[i].b - beats) < Math.abs(best.b - beats)) best = VALUES[i];
    return best;
  }

  /* ----- dessins fixes ----- */
  function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  function gClef(ctx, x, yg) {     // yg = ligne de sol (2e ligne en partant du bas)
    ctx.beginPath();
    ctx.moveTo(x - 9, yg + 30);
    ctx.bezierCurveTo(x - 7, yg + 40, x + 5, yg + 40, x + 5, yg + 30);
    ctx.bezierCurveTo(x + 5, yg + 10, x + 1, yg - 20, x + 5, yg - 44);
    ctx.bezierCurveTo(x + 7, yg - 56, x + 17, yg - 54, x + 15, yg - 42);
    ctx.bezierCurveTo(x + 13, yg - 28, x - 3, yg - 22, x - 7, yg - 6);
    ctx.bezierCurveTo(x - 11, yg + 12, x + 5, yg + 22, x + 14, yg + 10);
    ctx.bezierCurveTo(x + 20, yg - 2, x + 10, yg - 14, x, yg - 8);
    ctx.bezierCurveTo(x - 7, yg - 4, x - 5, yg + 6, x + 3, yg + 6);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 9, yg + 30, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  function fClef(ctx, x, yf) {     // yf = ligne de fa (2e ligne en partant du haut)
    ctx.beginPath(); ctx.arc(x, yf, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 5, yf - 3);
    ctx.bezierCurveTo(x + 2, yf - 16, x + 20, yf - 10, x + 17, yf + 8);
    ctx.bezierCurveTo(x + 14, yf + 24, x + 2, yf + 34, x - 12, yf + 44);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 25, yf - 8, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 25, yf + 8, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  function sharp(ctx, x, y) {
    ctx.lineWidth = 1.6;
    line(ctx, x - 2.5, y - 10, x - 2.5, y + 11); line(ctx, x + 2.5, y - 11, x + 2.5, y + 10);
    ctx.lineWidth = 3.2;
    line(ctx, x - 6, y - 2.5, x + 6, y - 5.5); line(ctx, x - 6, y + 5.5, x + 6, y + 2.5);
  }
  function flag(ctx, x, y, up, k) {   // crochet au bout de la hampe
    var dir = up ? 1 : -1, i, yy;
    for (i = 0; i < k; i++) {
      yy = y + (up ? 1 : -1) * i * 9;
      ctx.beginPath(); ctx.moveTo(x, yy);
      ctx.bezierCurveTo(x + 1, yy + dir * 12, x + 15, yy + dir * 14, x + 12, yy + dir * 28);
      ctx.stroke();
    }
  }

  /* ----- groupes : notes jouées en même temps = un accord, une seule hampe ----- */
  function groups(notes) {
    var out = [], g = null;
    notes.forEach(function (n) {
      if (g && Math.abs(n.time - g.time) < 1) g.notes.push(n);
      else { g = { time: n.time, notes: [n] }; out.push(g); }
    });
    return out;
  }

  function draw(S, lang) {
    var gm = PT.Cascade.size(), ctx = gm.ctx, W = gm.W, H = gm.H, css = getComputedStyle(document.documentElement);
    var ink = css.getPropertyValue("--ink").trim(), muted = css.getPropertyValue("--muted").trim(), card = css.getPropertyValue("--card").trim();
    var col = { todo: ink, hit: css.getPropertyValue("--on").trim(), miss: css.getPropertyValue("--high").trim() };
    var y = PT.Staff.y, dia = PT.Staff.dia, nowX = W * 0.18, span = W - nowX;
    ctx.clearRect(0, 0, W, H);

    /* portées, accolade, mesure, clés */
    ctx.strokeStyle = muted; ctx.lineWidth = 1;
    PT.Staff.LINES.forEach(function (d) { line(ctx, 8, y(d), W - 8, y(d)); });
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2; line(ctx, 8, y(45), 8, y(25));
    ctx.lineWidth = 3; ctx.lineCap = "round"; gClef(ctx, 30, y(39)); fClef(ctx, 22, y(31)); ctx.lineCap = "butt";
    ctx.font = "700 30px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var metre = S && S.drill && S.drill.metre ? S.drill.metre : [4, 4];   // chiffrage de la mesure (défaut 4/4)
    [[43, metre[0]], [39, metre[1]], [31, metre[0]], [27, metre[1]]].forEach(function (p) { ctx.fillText(String(p[1]), 70, y(p[0])); });
    ctx.fillStyle = ink; ctx.fillRect(nowX - 1, y(PT.Staff.TOP - 1), 2, y(PT.Staff.BOT + 1) - y(PT.Staff.TOP - 1));      // ligne de lecture
    if (!S) return;

    var look = S.beat * 4, bar = S.beat * metre[0] * 4 / metre[1], off = S.beat * (S.drill.anacrouse || 0);   // mesure en temps (noire) ; levée avant la première barre
    function X(t) { return nowX + (t - S.t) / look * span; }

    ctx.save(); ctx.beginPath(); ctx.rect(CLIP_X, 0, W - CLIP_X, H); ctx.clip();

    /* barres de mesure (4 temps) */
    ctx.strokeStyle = muted; ctx.lineWidth = 1.5;
    var k0 = Math.floor((S.t - off - nowX / span * look) / bar), k1 = Math.ceil((S.t - off + (W - nowX) / span * look) / bar), k;
    for (k = k0; k <= k1; k++) { var tb = off + k * bar; if (tb > 1) line(ctx, X(tb), y(45), X(tb), y(25)); }

    /* notes ; la nuance visée s’écrit sous la portée, au premier groupe puis à chaque changement (comme sur une partition) */
    var lastNu = null, shown = false;
    groups(S.notes).forEach(function (g) {
      var nu = PT.Session.nuanceOf(g.notes[0]), changed = nu && nu !== lastNu; if (nu) lastNu = nu;
      var x0 = X(g.time), ns = g.notes.filter(function (n) { var d = dia(n.pitch); return d >= PT.Staff.BOT - 2 && d <= PT.Staff.TOP + 2; });
      if (!ns.length || x0 < CLIP_X + 2 * RX + 4 || x0 > W + 40) return;
      ns.sort(function (a, b) { return a.pitch - b.pitch; });
      var showNu = nu && (changed || !shown); if (nu) shown = true;     // aussi sur la première note visible, pour toujours savoir ce qui est visé

      var shortest = ns.reduce(function (m, n) { return Math.min(m, n.dur); }, Infinity), sh = shape(shortest / S.beat);
      var avg = ns.reduce(function (s, n) { return s + dia(n.pitch); }, 0) / ns.length;
      var up = avg < (avg >= 35 ? 41 : 29);                       // hampe vers le haut sous la ligne du milieu de la portée
      var state = ns.every(function (n) { return n.state === "hit"; }) ? "hit" : ns.some(function (n) { return n.state === "miss"; }) ? "miss" : "todo";
      var alpha = state === "miss" ? 0.45 : 1;

      if (showNu) {
        ctx.globalAlpha = alpha; ctx.fillStyle = col[state]; ctx.font = "italic 700 18px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.textAlign = "left"; ctx.fillText(nu, x0 + 10, y(19)); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.globalAlpha = 1;
      }

      /* lignes supplémentaires et têtes */
      var xs = [], prevD = -99, prevShift = false;
      ns.forEach(function (n) {
        var d = dia(n.pitch), yy = y(d), l;
        var shift = (d - prevD === 1 && !prevShift); prevD = d; prevShift = shift;
        var hx = x0 + (shift ? 2 * RX - 2 : 0); xs.push(hx);
        ctx.strokeStyle = muted; ctx.lineWidth = 1.5;
        if (d > 45) for (l = 47; l <= d; l += 2) line(ctx, hx - RX - 5, y(l), hx + RX + 5, y(l));
        if (d < 25) for (l = 23; l >= d; l -= 2) line(ctx, hx - RX - 5, y(l), hx + RX + 5, y(l));
        if (d === 35) line(ctx, hx - RX - 5, y(35), hx + RX + 5, y(35));
        ctx.globalAlpha = alpha; ctx.strokeStyle = col[n.state]; ctx.fillStyle = col[n.state];
        var h = shape(n.dur / S.beat).hollow;
        ctx.beginPath(); ctx.ellipse(hx, yy, RX, RY, -0.35, 0, Math.PI * 2);
        if (h) { ctx.fillStyle = card; ctx.fill(); ctx.lineWidth = 2.6; ctx.stroke(); } else ctx.fill();
        if (SHARP[n.pitch % 12]) { ctx.strokeStyle = col[n.state]; sharp(ctx, hx - RX - 11, yy); }
        if (sh.dot) { ctx.fillStyle = col[n.state]; ctx.beginPath(); ctx.arc(hx + RX + 7, yy - (d % 2 ? UNIT_HALF() : 0), 2.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      });

      /* hampe + crochets */
      if (sh.stem) {
        var yLo = y(dia(ns[0].pitch)), yHi = y(dia(ns[ns.length - 1].pitch)), sx = up ? x0 + RX - 1 : x0 - RX + 1;
        if (xs.some(function (x) { return x > x0; })) sx = up ? x0 + 2 * RX - 3 : sx;
        var yTop = up ? yHi - STEM : yHi, yBot = up ? yLo : yLo + STEM;
        ctx.globalAlpha = alpha; ctx.strokeStyle = col[state]; ctx.lineWidth = 2;
        line(ctx, sx, yTop, sx, yBot);
        if (sh.flags) { ctx.lineWidth = 2.6; flag(ctx, sx, up ? yTop : yBot, up, sh.flags); }
        ctx.globalAlpha = 1;
      }
    });
    ctx.restore();

    if (S.t < 0) {
      ctx.fillStyle = ink; ctx.font = "600 56px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.fillText(String(Math.ceil(-S.t / S.beat)), W / 2, H / 2);
    }
  }
  function UNIT_HALF() { return PT.Staff.UNIT; }   // le point d’une note sur une ligne se place dans l’espace au-dessus

  PT.Score = { draw: draw };
})(window.PT = window.PT || {});

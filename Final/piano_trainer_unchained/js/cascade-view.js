/* Mode de lecture 1 : cascade. Les notes tombent au-dessus des touches du clavier.
   Dépend de keyboard-view.js (positions des touches). */
(function (PT) {
  "use strict";
  var canvas, ctx, W = 0, H = 300;   // 300 px : de quoi montrer deux octaves au-dessus du Do central (jusqu’au Fa6) sur la portée

  function init(c) {
    canvas = c; ctx = c.getContext("2d");
    window.addEventListener("resize", resize);
    resize();
  }
  function resize() {
    var r = window.devicePixelRatio || 1;
    W = canvas.parentElement.clientWidth;
    canvas.width = W * r; canvas.height = H * r;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }

  function draw(S) {
    var css = getComputedStyle(document.documentElement);
    var col = { todo: css.getPropertyValue("--low"), hit: css.getPropertyValue("--on"), miss: css.getPropertyValue("--high") };
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = css.getPropertyValue("--line"); ctx.fillRect(0, H - 2, W, 2);
    if (!S) return;
    var look = S.beat * 4;
    S.notes.forEach(function (n) {
      var g = PT.KeyboardView.geometry(n.pitch); if (!g) return;
      var yB = H - ((n.time - S.t) / look) * H, yT = H - ((n.time + n.dur - S.t) / look) * H;
      if (yB < 0 || yT > H) return;
      var top = Math.max(yT, 0), bot = Math.min(yB, H - 2);
      ctx.globalAlpha = n.state === "miss" ? 0.45 : 1;
      ctx.fillStyle = col[n.state].trim();
      ctx.beginPath();
      ctx.roundRect(g.left / 100 * W + 1, top, Math.max(g.width / 100 * W - 2, 4), Math.max(bot - top - 2, 2), 4);
      ctx.fill(); ctx.globalAlpha = 1;
      var lab = PT.Session.nuanceOf(n);          // nuance visée, écrite sur la barre (ou juste au-dessus si la barre est courte)
      if (lab && bot - top >= 4) {
        var inside = bot - top >= 18;
        ctx.font = "700 11px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = inside ? css.getPropertyValue("--paper") : css.getPropertyValue("--ink");
        ctx.fillText(lab, (g.left + g.width / 2) / 100 * W, inside ? bot - 9 : Math.max(top - 8, 7));
      }
    });
    ctx.textBaseline = "alphabetic";
    if (S.t < 0) {
      ctx.fillStyle = css.getPropertyValue("--ink"); ctx.font = "600 56px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(String(Math.ceil(-S.t / S.beat)), W / 2, H / 2);
    }
  }

  PT.Cascade = { init: init, draw: draw, resize: resize, size: function () { return { ctx: ctx, W: W, H: H }; } };
})(window.PT = window.PT || {});

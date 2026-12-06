/* Écran des statistiques (bas de l’accueil) : lit l’historique (pt.history) et dessine deux graphiques en canvas.
   Période fixe : 30 derniers jours. Filtre par exercice ou morceau : champ de recherche + liste groupée (picker.js).
   Dépend de store.js et picker.js. */
(function (PT) {
  "use strict";
  var DAYS = 30, H = 170, DAY_MS = 86400000;
  var root, combo, practiced = {}, summary, empty, charts, cvJ, cvR, legend, filter = "all";
  var SERIES = {
    notes:  { label: "Notes justes (%)",     css: "--on",   shape: "circle" },
    inten:  { label: "Intensité juste (%)",  css: "--low",  shape: "square" },
    rythme: { label: "Écart de rythme (ms)", css: "--high", shape: "triangle" }
  };

  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  function dayStart(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); }
  function mean(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : null; }

  // Séances de la période (30 jours glissants), filtrées par exercice
  function sessions() {
    var h = PT.Store.get("history", []), from = dayStart(Date.now()) - (DAYS - 1) * DAY_MS;
    return h.filter(function (r) { return r && r.date && dayStart(r.date) >= from && (filter === "all" || r.drill === filter); });
  }

  // Une valeur par jour (moyenne des séances du jour) pour chaque courbe
  function perDay(list) {
    var days = {};
    list.forEach(function (r) {
      var k = dayStart(r.date), d = days[k] = days[k] || { notes: [], inten: [], rythme: [] };
      if (r.total) d.notes.push(r.hit / r.total * 100);
      if (r.intTotal) d.inten.push(r.intOk / r.intTotal * 100);
      if (r.avgErrMs !== null && r.avgErrMs !== undefined) d.rythme.push(r.avgErrMs);
    });
    return Object.keys(days).map(Number).sort().map(function (k) {
      return { t: k, notes: mean(days[k].notes), inten: mean(days[k].inten), rythme: mean(days[k].rythme) };
    });
  }

  // Tout ce qui peut être choisi : exercices du catalogue et morceaux composés. « Pratiqué » = au moins une séance terminée, à n’importe quelle date.
  function choices() {
    practiced = {};
    PT.Store.get("history", []).forEach(function (r) { if (r && r.drill) practiced[r.drill] = true; });
    return PT.Catalogue.concat(PT.Store.get("compositions", []));
  }

  function setup(cv, w) {
    var r = window.devicePixelRatio || 1, ctx = cv.getContext("2d");
    cv.width = w * r; cv.height = H * r; cv.style.height = H + "px";   // largeur : 100 % par le CSS (le canvas peut rétrécir)
    ctx.setTransform(r, 0, 0, r, 0, 0); return ctx;
  }
  function marker(ctx, shape, x, y) {
    ctx.beginPath();
    if (shape === "circle") ctx.arc(x, y, 4, 0, Math.PI * 2);
    else if (shape === "square") ctx.rect(x - 3.5, y - 3.5, 7, 7);
    else { ctx.moveTo(x, y - 5); ctx.lineTo(x + 4.5, y + 3.5); ctx.lineTo(x - 4.5, y + 3.5); ctx.closePath(); }
    ctx.fill();
  }
  function niceMax(v) { var s = [50, 100, 150, 200, 300, 500, 1000]; for (var i = 0; i < s.length; i++) if (v <= s[i]) return s[i]; return Math.ceil(v / 500) * 500; }

  // Dessine un graphique : keys = courbes à tracer ; yMax fixe (%) ou calculé (ms)
  function drawChart(cv, pts, keys, yMax, unit) {
    var W = cv.parentElement.clientWidth; if (!W) return;
    var ctx = setup(cv, W), css = getComputedStyle(document.documentElement);
    var ink = css.getPropertyValue("--ink").trim(), muted = css.getPropertyValue("--muted").trim(), line = css.getPropertyValue("--line").trim();
    var L = 58, R = 12, T = 10, B = 24, w = W - L - R, h = H - T - B;
    var t0 = dayStart(Date.now()) - (DAYS - 1) * DAY_MS;
    function X(t) { return L + (t - t0) / ((DAYS - 1) * DAY_MS) * w; }
    function Y(v) { return T + h - v / yMax * h; }
    ctx.font = "12px Segoe UI, sans-serif"; ctx.lineWidth = 1;
    // grille et axe vertical (5 graduations)
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (var i = 0; i <= 4; i++) {
      var v = yMax / 4 * i, y = Y(v);
      ctx.strokeStyle = line; ctx.beginPath(); ctx.moveTo(L, y + .5); ctx.lineTo(W - R, y + .5); ctx.stroke();
      ctx.fillStyle = muted; ctx.fillText(Math.round(v) + unit, L - 6, y);
    }
    // axe horizontal : début, milieu, fin de période
    ctx.textBaseline = "alphabetic";
    [0, 15, 29].forEach(function (d) {
      var t = t0 + d * DAY_MS, x = X(t);
      ctx.textAlign = d === 0 ? "left" : d === 29 ? "right" : "center";
      ctx.fillStyle = muted; ctx.fillText(new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }), x, H - 6);
    });
    // courbes
    keys.forEach(function (k) {
      var s = SERIES[k], col = css.getPropertyValue(s.css).trim(), p = pts.filter(function (d) { return d[k] !== null; });
      if (!p.length) return;
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2; ctx.beginPath();
      p.forEach(function (d, i) { var x = X(d.t), y = Y(Math.min(d[k], yMax)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.stroke();
      p.forEach(function (d) { marker(ctx, s.shape, X(d.t), Y(Math.min(d[k], yMax))); });
    });
    ctx.fillStyle = ink;
  }

  function refresh() {
    if (!root) return;
    combo.sync();
    var all = PT.Store.get("history", []), list = sessions(), pts = perDay(list);
    var has = list.length > 0;
    charts.hidden = !has; empty.hidden = has; summary.hidden = !has; legend.hidden = !has;
    if (!has) {
      empty.textContent = all.length ? "Aucune séance terminée sur les 30 derniers jours pour cet exercice."
                                     : "Aucune séance terminée pour l’instant. Termine un exercice pour voir ta progression ici.";
      return;
    }
    var hit = 0, tot = 0, iOk = 0, iTot = 0, errs = [];
    list.forEach(function (r) {
      hit += r.hit || 0; tot += r.total || 0; iOk += r.intOk || 0; iTot += r.intTotal || 0;
      if (r.avgErrMs !== null && r.avgErrMs !== undefined) errs.push(r.avgErrMs);
    });
    var parts = [list.length + (list.length > 1 ? " séances" : " séance") + " sur 30 jours"];
    if (tot) parts.push("notes justes : " + Math.round(hit / tot * 100) + " %");
    if (iTot) parts.push("intensité juste : " + Math.round(iOk / iTot * 100) + " %");
    if (errs.length) parts.push("écart de rythme moyen : " + Math.round(mean(errs)) + " ms");
    summary.textContent = parts.join(" · ");
    // les courbes sans donnée sont retirées de la légende
    Array.prototype.forEach.call(legend.children, function (li) {
      var k = li.dataset.k; li.hidden = !pts.some(function (d) { return d[k] !== null; });
    });
    var rMax = niceMax(pts.reduce(function (m, d) { return d.rythme === null ? m : Math.max(m, d.rythme); }, 0));
    var hasR = pts.some(function (d) { return d.rythme !== null; }), hasJ = pts.some(function (d) { return d.notes !== null || d.inten !== null; });
    cvJ.hidden = !hasJ; cvR.hidden = !hasR; cvJ.previousElementSibling.hidden = !hasJ; cvR.previousElementSibling.hidden = !hasR;
    if (hasJ) drawChart(cvJ, pts, ["notes", "inten"], 100, " %");
    if (hasR) drawChart(cvR, pts, ["rythme"], rMax, " ms");
    cvJ.setAttribute("aria-label", "Courbes de justesse des notes et d’intensité sur 30 jours. " + summary.textContent);
    cvR.setAttribute("aria-label", "Courbe d’écart de rythme en millisecondes sur 30 jours.");
  }

  function init(section) {
    root = section; summary = root.querySelector("#stats-summary");
    empty = root.querySelector("#stats-empty"); charts = root.querySelector("#stats-charts");
    cvJ = root.querySelector("#stats-cv-justesse"); cvR = root.querySelector("#stats-cv-rythme"); legend = root.querySelector("#stats-legend");
    Object.keys(SERIES).forEach(function (k) {
      var li = el("li", "", "legend__item"); li.dataset.k = k;
      var sw = el("span", "", "legend__sw legend__sw--" + SERIES[k].shape); sw.style.color = "var(" + SERIES[k].css + ")"; sw.setAttribute("aria-hidden", "true");
      li.appendChild(sw); li.appendChild(document.createTextNode(SERIES[k].label)); legend.appendChild(li);
    });
    combo = PT.Picker.combo({
      input: root.querySelector("#stats-search"), panel: root.querySelector("#stats-panel"), allLabel: "Tous les exercices",
      items: choices, selected: function () { return filter; },
      isDisabled: function (d) { return !practiced[d.id]; },
      onDisabled: function (d) { return "« " + d.titre + " » n’a jamais été pratiqué : il n’y a pas encore de statistiques."; },
      pick: function (d) { filter = d ? d.id : "all"; refresh(); }
    });
    window.addEventListener("resize", function () { if (!root.closest("[hidden]")) refresh(); });
    if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (!root.closest("[hidden]")) refresh(); });
  }

  PT.Stats = { init: init, refresh: refresh, focusSearch: function (opts) { if (combo) combo.focus(opts); } };
})(window.PT = window.PT || {});

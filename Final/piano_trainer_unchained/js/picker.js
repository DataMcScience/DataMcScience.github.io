/* Choix d'un exercice ou d'un morceau, partagé par la liste Entraînement/Morceaux, l'assistant de raccourcis et les statistiques.
   - groups()  : liste groupée par thème, avec familles repliables (et thèmes repliables si demandé) ;
   - search()  : recherche sans accents ni majuscules, mots dans n'importe quel ordre ;
   - combo()   : champ de recherche + panneau déroulant (statistiques).
   Dépend de rien (les éléments à choisir sont passés en paramètre). */
(function (PT) {
  "use strict";

  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  function norm(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function pretty(s) { s = String(s).replace(/_/g, " "); return s.charAt(0).toUpperCase() + s.slice(1); }
  function byName(a, b) { return String(a).localeCompare(String(b), "fr", { numeric: true, sensitivity: "base" }); }
  function label(d) { return (d.niveau ? "Niveau " + d.niveau + " · " : "") + d.titre + (d.auteur ? " — " + d.auteur : ""); }

  /* ---------- Recherche : tous les mots doivent se retrouver dans thème, famille, niveau ou titre ---------- */
  function search(items, q) {
    var words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var out = [];
    items.forEach(function (d) {
      var hay = norm([d.titre, pretty(d.theme), d.famille || "", d.niveau ? "niveau " + d.niveau : "", PT.Library ? PT.Library.tags(d) : (d.auteur || "")].join(" "));
      var t = norm(d.titre), score = 0;
      for (var i = 0; i < words.length; i++) {
        if (hay.indexOf(words[i]) < 0) return;
        score += t.indexOf(words[i]) === 0 ? 0 : t.indexOf(words[i]) > 0 ? 1 : 2;   // titre avant thème ou famille
      }
      out.push({ d: d, score: score });
    });
    out.sort(function (a, b) { return a.score - b.score || byName(a.d.titre, b.d.titre); });
    return out.map(function (x) { return x.d; });
  }

  /* ---------- Liste groupée ----------
     o.makeNode(d)  : élément à afficher pour un élément du catalogue (obligatoire)
     o.fold         : true = chaque thème est repliable (sinon un titre h2)
     o.sortName     : true = tri par nom (sinon ordre du catalogue)
     o.open         : objet qui retient les groupes dépliés (clé « thème » ou « thème|famille »)
     o.count        : true = nombre d'éléments dans le titre d'un groupe repliable */
  function details(summaryText, key, open, cls) {
    var det = el("details", "", cls), sum = el("summary", summaryText), list = el("div", "", "fam__list");
    det.appendChild(sum); det.appendChild(list);
    if (open) {
      det.open = !!open[key];
      det.addEventListener("toggle", function () { open[key] = det.open; });
    }
    return { det: det, sum: sum, list: list };
  }
  // Liste à plat dans l'ordre d'affichage de la liste Entraînement (thèmes dans l'ordre d'apparition, familles regroupées à la place de leur premier exercice)
  function order(items) {
    var themes = [], by = {}, out = [];
    items.forEach(function (d) { if (!by[d.theme]) { by[d.theme] = []; themes.push(d.theme); } by[d.theme].push(d); });
    themes.forEach(function (th) {
      var entries = [], fams = {};
      by[th].forEach(function (d) {
        if (d.famille) { if (!fams[d.famille]) { fams[d.famille] = []; entries.push(fams[d.famille]); } fams[d.famille].push(d); } else entries.push([d]);
      });
      entries.forEach(function (e) { e.forEach(function (d) { out.push(d); }); });
    });
    return out;
  }
  function groups(box, items, o) {
    var themes = [], by = {};
    items.forEach(function (d) { if (!by[d.theme]) { by[d.theme] = []; themes.push(d.theme); } by[d.theme].push(d); });
    themes.forEach(function (th) {
      var entries = [], fams = {};
      by[th].forEach(function (d) {
        if (d.famille) {
          if (!fams[d.famille]) { fams[d.famille] = { name: d.famille, items: [] }; entries.push(fams[d.famille]); }
          fams[d.famille].items.push(d);
        } else entries.push({ name: d.titre, item: d });
      });
      if (o.sortName) {
        entries.sort(function (a, b) { return byName(a.name, b.name); });
        Object.keys(fams).forEach(function (k) { fams[k].items.sort(function (a, b) { return byName(a.titre, b.titre); }); });
      }
      var host, head;
      if (o.fold) {
        var t = details(pretty(th) + " (" + by[th].length + ")", th, o.open, "fam fam--theme");
        t.det.id = "theme-" + th; box.appendChild(t.det); host = t.list;
      } else {
        head = el("h2", pretty(th)); head.id = "theme-" + th; box.appendChild(head); host = box;
      }
      entries.forEach(function (e) {
        if (e.item) { host.appendChild(o.makeNode(e.item)); return; }
        var f = details(e.name + " (" + e.items.length + ")", th + "|" + e.name, o.open, "fam");
        e.items.forEach(function (d) { f.list.appendChild(o.makeNode(d)); });
        host.appendChild(f.det);
      });
    });
  }

  /* ---------- Champ de recherche + panneau déroulant ----------
     cfg : { input, panel, items() -> liste, selected() -> id ou "all", pick(d | null), isDisabled(d), onDisabled(d) -> message,
             allLabel, makeLabel(d) }
     Clic sur le champ : le panneau montre la liste groupée (thèmes repliables, tri par nom).
     Frappe : le panneau montre les résultats ; Entrée valide le premier (ou celui choisi aux flèches). */
  function combo(cfg) {
    var input = cfg.input, panel = cfg.panel, open = {}, results = [], active = -1, items = [];

    function selectedItem() {
      var id = cfg.selected(); if (id === "all") return null;
      return cfg.items().filter(function (d) { return d.id === id; })[0] || null;
    }
    function syncText() { var s = selectedItem(); input.value = s ? s.titre : ""; input.placeholder = cfg.allLabel; }
    function isOpen() { return !panel.hidden; }
    function close() { panel.hidden = true; input.setAttribute("aria-expanded", "false"); active = -1; input.removeAttribute("aria-activedescendant"); }
    function choose(d) { cfg.pick(d); close(); syncText(); input.blur(); }

    function node(d, flat) {
      var b = el("button", "", "item" + (flat ? " item--flat" : "")); b.type = "button"; b.tabIndex = -1; b.dataset.id = d.id;
      b.textContent = (flat ? pretty(d.theme) + " · " : "") + label(d);
      if (cfg.isDisabled(d)) { b.setAttribute("aria-disabled", "true"); b.classList.add("is-never"); b.appendChild(el("span", " · jamais pratiqué", "item__tag")); }
      b.addEventListener("click", function () {
        if (cfg.isDisabled(d)) { say(cfg.onDisabled(d)); return; }
        choose(d);
      });
      return b;
    }
    var status;
    function say(t) { if (status) { status.textContent = t; status.hidden = !t; } }

    function build() {
      var q = input.value.trim(), hasSel = selectedItem();
      if (hasSel && q === hasSel.titre) q = "";     // le champ affiche la sélection : pas de recherche
      items = cfg.items(); panel.innerHTML = ""; results = []; active = -1;
      status = el("p", "", "combo__status"); status.hidden = true; status.setAttribute("role", "status"); panel.appendChild(status);
      var all = el("button", cfg.allLabel, "item combo__all"); all.type = "button"; all.tabIndex = -1;
      all.addEventListener("click", function () { choose(null); }); panel.appendChild(all);
      if (!q) { groups(panel, items, { fold: true, sortName: true, open: open, makeNode: function (d) { return node(d, false); } }); return; }
      results = search(items, q);
      results = results.filter(function (d) { return !cfg.isDisabled(d); }).concat(results.filter(cfg.isDisabled));   // les éléments déjà pratiqués d’abord
      if (!results.length) { panel.appendChild(el("p", "Aucun résultat pour « " + q + " ».", "muted")); return; }
      var list = el("div", "", "combo__results"); list.setAttribute("role", "listbox");
      results.forEach(function (d, i) { var b = node(d, true); b.id = "combo-opt-" + i; b.setAttribute("role", "option"); list.appendChild(b); });
      panel.appendChild(list); mark(0);
    }
    function mark(i) {
      var opts = panel.querySelectorAll(".combo__results .item");
      if (!opts.length) return;
      active = (i + opts.length) % opts.length;
      Array.prototype.forEach.call(opts, function (b, k) { b.classList.toggle("is-active", k === active); });
      input.setAttribute("aria-activedescendant", opts[active].id);
      opts[active].scrollIntoView({ block: "nearest" });
    }
    function show() { build(); panel.hidden = false; input.setAttribute("aria-expanded", "true"); }

    input.setAttribute("role", "combobox"); input.setAttribute("aria-autocomplete", "list"); input.setAttribute("aria-expanded", "false");
    input.autocomplete = "off";
    input.addEventListener("click", function () { if (!isOpen()) { input.select(); show(); } });
    input.addEventListener("input", show);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!isOpen()) show();
        if (results.length) mark(active + (e.key === "ArrowDown" ? 1 : -1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (!isOpen()) { show(); return; }
        var d = results[active >= 0 ? active : 0];
        if (!d) return;
        if (cfg.isDisabled(d)) say(cfg.onDisabled(d)); else choose(d);
      } else if (e.key === "Escape") { e.preventDefault(); close(); syncText(); input.blur(); }
    });
    input.addEventListener("blur", function () { setTimeout(function () { if (document.activeElement !== input && !panel.contains(document.activeElement)) { close(); syncText(); } }, 120); });
    panel.addEventListener("mousedown", function (e) { e.preventDefault(); });          // garde le focus dans le champ
    document.addEventListener("mousedown", function (e) { if (isOpen() && e.target !== input && !panel.contains(e.target)) { close(); syncText(); } });

    syncText();
    return { sync: syncText, close: close, focus: function (opts) { input.focus(opts); input.select(); } };
  }

  PT.Picker = { details: details, order: order, norm: norm, search: search, groups: groups, combo: combo, label: label, pretty: pretty };
})(window.PT = window.PT || {});

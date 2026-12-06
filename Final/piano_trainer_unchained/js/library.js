/* Bibliothèque de morceaux (page Morceaux) : regroupement par époque, auteur ou style, tri par nom ou niveau, recherche.
   Les compositions de l'utilisateur sont toujours en haut. Dépend de picker.js (liste repliable, recherche) et du catalogue. */
(function (PT) {
  "use strict";
  // Listes fermées. Ordre = ordre d'affichage des groupes pour « époque ».
  var EPOQUES = [
    { id: "traditionnel", nom: "Traditionnel", dates: "toutes époques" },
    { id: "baroque", nom: "Baroque", dates: "1600–1750" },
    { id: "classique", nom: "Classique", dates: "1750–1820" },
    { id: "romantique", nom: "Romantique", dates: "1820–1890" },
    { id: "impressionniste", nom: "Impressionniste", dates: "1890–1920" },
    { id: "moderne", nom: "Moderne", dates: "1920–1970" },
    { id: "contemporain", nom: "Contemporain", dates: "depuis 1970" }
  ];
  var STYLES = [
    { id: "chanson", nom: "Chanson et comptine" }, { id: "danse", nom: "Danse" }, { id: "prelude", nom: "Prélude et étude" },
    { id: "piece", nom: "Pièce et thème d’œuvre" }, { id: "jazz", nom: "Jazz et ragtime" }, { id: "variete", nom: "Variété et musique de film" }
  ];
  var BY = { epoque: "Époque", auteur: "Auteur", style: "Style" };
  var TRI = { nom: "Nom", niveau: "Niveau" };

  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function epoqueName(d) { var e = find(EPOQUES, d.epoque); return e ? e.nom : ""; }
  function styleName(d) { var s = find(STYLES, d.style); return s ? s.nom : ""; }
  function byName(a, b) { return String(a).localeCompare(String(b), "fr", { numeric: true, sensitivity: "base" }); }
  function tags(d) { return [d.auteur || "", d.annee || "", epoqueName(d), styleName(d)].join(" "); }   // lu par la recherche (picker.js)

  // Clé, titre et rang d'un groupe pour un morceau
  function groupOf(d, by) {
    if (by === "auteur") { var a = d.auteur || "Auteur inconnu"; return { key: a, title: a, rank: 0 }; }
    if (by === "style") { var s = find(STYLES, d.style); return { key: s ? s.id : "autre", title: s ? s.nom : "Autres", rank: s ? STYLES.indexOf(s) : 99 }; }
    var e = find(EPOQUES, d.epoque);
    return { key: e ? e.id : "autre", title: e ? e.nom + " (" + e.dates + ")" : "Autres", rank: e ? EPOQUES.indexOf(e) : 99 };
  }
  function sortItems(list, tri) {
    list.sort(function (a, b) {
      if (tri === "niveau" && (a.niveau || 9) !== (b.niveau || 9)) return (a.niveau || 9) - (b.niveau || 9);
      return byName(a.titre, b.titre);
    });
  }
  // Texte d'un morceau : « Niveau 2 · Titre » + tempo de départ + ce qui n'est pas déjà dit par le titre du groupe (auteur, année, époque, style)
  function detail(d, by) {
    var p = [];
    if (d.tempo && String(d.id).indexOf("compo-") !== 0) p.push("♩\u00a0=\u00a0" + Math.round(d.tempo));   // tempo de départ, comme noté en tête d'une partition
    if (by !== "auteur" && d.auteur) p.push(d.auteur);
    if (d.annee) p.push(d.annee);
    if (by !== "epoque" && epoqueName(d)) p.push(epoqueName(d));
    if (by !== "style" && styleName(d)) p.push(styleName(d));
    return p.join(" · ");
  }

  /* o : { items (morceaux), compos (compositions), by, tri, query, open, makeNode(d, ctx) } */
  function render(box, o) {
    var by = o.by, tri = o.tri, open = o.open;
    function section(title, key, defOpen, list, ctx) {
      var det = el("details", "", "fam fam--theme"), sum = el("summary", title), host = el("div", "", "fam__list");
      det.appendChild(sum); det.appendChild(host);
      det.open = open[key] === undefined ? defOpen : open[key];
      det.addEventListener("toggle", function () { open[key] = det.open; });
      list.forEach(function (d) { host.appendChild(o.makeNode(d, ctx)); });
      box.appendChild(det);
    }
    var q = (o.query || "").trim(), ctx = { by: by };
    if (q) {
      var all = PT.Picker.search(o.compos.concat(o.items), q);
      var c = all.filter(function (d) { return o.compos.indexOf(d) >= 0; }), p = all.filter(function (d) { return o.compos.indexOf(d) < 0; });
      if (!all.length) { box.appendChild(el("p", "Aucun morceau pour « " + q + " ».", "muted")); return; }
      var host = el("div", "", "fam__list"); host.setAttribute("role", "list");
      c.concat(p).forEach(function (d) { host.appendChild(o.makeNode(d, { by: "flat" })); });
      box.appendChild(host); return;
    }
    if (o.compos.length) {   // toujours en haut, les plus récentes d'abord (une composition n'a ni auteur ni niveau)
      var cs = o.compos.slice().reverse();
      section("Mes compositions (" + cs.length + ")", "compos", true, cs, { by: "compo" });
    }
    var groups = {}, order = [];
    o.items.forEach(function (d) {
      var g = groupOf(d, by);
      if (!groups[g.key]) { groups[g.key] = { title: g.title, rank: g.rank, items: [] }; order.push(g.key); }
      groups[g.key].items.push(d);
    });
    order.sort(function (a, b) { return groups[a].rank - groups[b].rank || byName(groups[a].title, groups[b].title); });
    var openAll = o.items.length <= 40;
    order.forEach(function (k) {
      var g = groups[k]; sortItems(g.items, tri);
      section(g.title + " (" + g.items.length + ")", by + "|" + k, openAll, g.items, ctx);
    });
    if (!o.items.length && !o.compos.length) box.appendChild(el("p", "Aucun morceau pour l’instant. Clique sur « Ajouter une partition » pour en choisir un dans la sélection de morceaux libres de droits, ou sur « Composer » pour enregistrer le tien.", "muted"));
  }

  /* Barre de réglages : recherche, regrouper par, trier par. cfg : { search, by, tri } (éléments), onChange(), clés de sauvegarde pt.morceauxGroupe et pt.morceauxTri */
  function state() {
    var by = PT.Store.get("morceauxGroupe", "epoque"), tri = PT.Store.get("morceauxTri", "nom");
    return { by: BY[by] ? by : "epoque", tri: TRI[tri] ? tri : "nom" };
  }
  function fill(sel, map, value) {
    sel.innerHTML = "";
    Object.keys(map).forEach(function (k) { var o = el("option", map[k]); o.value = k; sel.appendChild(o); });
    sel.value = value;
  }
  function bar(cfg) {
    var st = state();
    fill(cfg.by, BY, st.by); fill(cfg.tri, TRI, st.tri);
    cfg.by.addEventListener("change", function () { PT.Store.set("morceauxGroupe", cfg.by.value); this.blur(); cfg.onChange(); });
    cfg.tri.addEventListener("change", function () { PT.Store.set("morceauxTri", cfg.tri.value); this.blur(); cfg.onChange(); });
    cfg.search.addEventListener("input", cfg.onChange);
    cfg.search.addEventListener("keydown", function (e) { if (e.key === "Escape") { cfg.search.value = ""; cfg.onChange(); cfg.search.blur(); } });
  }

  PT.Library = { EPOQUES: EPOQUES, STYLES: STYLES, render: render, bar: bar, state: state, detail: detail, tags: tags,
                 epoqueName: epoqueName, styleName: styleName };
})(window.PT = window.PT || {});

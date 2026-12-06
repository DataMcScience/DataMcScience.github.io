/* Navigation au piano : suites de notes -> cibles. Logique seule (pas de DOM). Dépend de store.js et du catalogue.
   Une suite = 4 à 12 notes (numéros MIDI, sans rythme ni intensité). Une pause de 2 s remet la saisie à zéro.
   Cible : { type: "nav", nav } | { type: "theme", theme } | { type: "item", id }.
   Sauvegarde : pt.shortcuts = { custom: [ { id, kind, target, titre, notes } ], overrides: { <id d’un défaut>: notes } } */
(function (PT) {
  "use strict";
  var MIN = 4, MAX = 12, PAUSE = 2000;

  // Raccourcis par défaut : uniquement vers les dossiers. Leur suite peut être remplacée (override), pas leur cible.
  var DEFAULTS = [
    { id: "def-piano",        kind: "dossier", target: { type: "nav", nav: "piano" },        notes: [72, 67, 64, 60] },
    { id: "def-entrainement", kind: "dossier", target: { type: "nav", nav: "entrainement" }, notes: [72, 71, 69, 67, 65, 64, 62, 60] },
    { id: "def-morceaux",     kind: "dossier", target: { type: "nav", nav: "morceaux" },     notes: [60, 64, 67, 72] }
  ];
  var NAV_LABEL = { piano: "Accueil", entrainement: "Entraînement", morceaux: "Morceaux" };

  function data() {
    var d = PT.Store.get("shortcuts", null) || {};
    return { custom: Array.isArray(d.custom) ? d.custom : [], overrides: d.overrides && typeof d.overrides === "object" ? d.overrides : {} };
  }
  function save(d) { PT.Store.set("shortcuts", d); }

  function allItems() { return PT.Catalogue.concat(PT.Store.get("compositions", [])); }
  function findItem(id) { return allItems().filter(function (d) { return d.id === id; })[0] || null; }
  function isMusic(d) { return d.theme === "morceaux_complets"; }
  function themes() {   // thèmes d’exercices présents dans le catalogue
    var t = [];
    PT.Catalogue.forEach(function (d) { if (!isMusic(d) && t.indexOf(d.theme) < 0) t.push(d.theme); });
    return t;
  }
  function pretty(s) { s = String(s).replace(/_/g, " "); return s.charAt(0).toUpperCase() + s.slice(1); }

  function tkey(t) { return t.type + ":" + (t.type === "nav" ? t.nav : t.type === "theme" ? t.theme : t.id); }
  function exists(sc) {
    var t = sc.target;
    if (t.type === "nav") return !!NAV_LABEL[t.nav];
    if (t.type === "theme") return themes().indexOf(t.theme) >= 0;
    return !!findItem(t.id);
  }
  function label(sc) {
    var t = sc.target;
    if (t.type === "nav") return NAV_LABEL[t.nav] || "?";
    if (t.type === "theme") return "Dossier : " + pretty(t.theme);
    var d = findItem(t.id), name = d ? d.titre : (sc.titre || "?");
    return (sc.kind === "morceau" ? "Morceau : " : "Exercice : ") + name;
  }
  // Espace où la suite est valable : les dossiers partout, un morceau dans Morceaux, un exercice dans Entraînement
  function scope(sc) { return sc.kind === "morceau" ? "morceaux" : sc.kind === "exercice" ? "entrainement" : "any"; }

  function all() {
    var d = data();
    var base = DEFAULTS.map(function (x) {
      var ov = d.overrides[x.id];
      return { id: x.id, kind: x.kind, target: x.target, notes: Array.isArray(ov) ? ov.slice() : x.notes.slice(), isDefault: true, overridden: Array.isArray(ov) };
    });
    var custom = d.custom.filter(function (c) { return c && c.target && Array.isArray(c.notes); })
      .map(function (c) { return { id: c.id, kind: c.kind, target: c.target, titre: c.titre, notes: c.notes.slice(), isDefault: false, overridden: false }; });
    return base.concat(custom);
  }
  function active(space) {   // suites utilisables dans cet espace (cible encore existante)
    return all().filter(function (sc) { return exists(sc) && (scope(sc) === "any" || scope(sc) === space); });
  }
  function startsWith(seq, prefix) {
    if (prefix.length > seq.length) return false;
    for (var i = 0; i < prefix.length; i++) if (seq[i] !== prefix[i]) return false;
    return true;
  }
  // Une suite est refusée si elle est identique à une autre, ou si l’une commence comme l’autre (ambiguïté).
  function conflict(notes, ignoreId) {
    var list = all().filter(function (sc) { return sc.id !== ignoreId && exists(sc); });
    for (var i = 0; i < list.length; i++) {
      if (startsWith(list[i].notes, notes) || startsWith(notes, list[i].notes)) return list[i];
    }
    return null;
  }
  function findByTarget(target) {
    var k = tkey(target);
    return all().filter(function (sc) { return tkey(sc.target) === k; })[0] || null;
  }

  // Création / remplacement. replaceId : id du raccourci remplacé (ou null). Renvoie le raccourci enregistré.
  function put(kind, target, titre, notes, replaceId) {
    var d = data(), id = replaceId;
    if (id && id.indexOf("def-") === 0) d.overrides[id] = notes.slice();
    else if (id) { d.custom.forEach(function (c) { if (c.id === id) c.notes = notes.slice(); }); }
    else { id = "sc-" + Date.now(); d.custom.push({ id: id, kind: kind, target: target, titre: titre, notes: notes.slice() }); }
    save(d); return id;
  }
  function remove(id) {   // supprime un raccourci créé ; pour un défaut : rétablit la suite d’origine
    var d = data();
    delete d.overrides[id];
    d.custom = d.custom.filter(function (c) { return c.id !== id; });
    save(d);
  }

  /* Détecteur : reçoit chaque note jouée, garde la suite en cours. */
  var buf = [], lastT = -Infinity;
  function reset() { buf = []; lastT = -Infinity; }
  // Renvoie { match: sc } ou { progress: n, cands: [sc] } ou null
  function feed(note, now, space) {
    var list = active(space);
    if (now - lastT > PAUSE) buf = [];
    lastT = now;
    var tryBuf = buf.concat(note), cands = list.filter(function (sc) { return startsWith(sc.notes, tryBuf); });
    if (!cands.length) { tryBuf = [note]; cands = list.filter(function (sc) { return startsWith(sc.notes, tryBuf); }); }
    if (!cands.length) { buf = []; return null; }
    buf = tryBuf;
    for (var i = 0; i < cands.length; i++) if (cands[i].notes.length === buf.length) { buf = []; return { match: cands[i] }; }
    return { progress: buf.length, cands: cands };
  }

  PT.Shortcuts = {
    MIN: MIN, MAX: MAX, PAUSE: PAUSE, NAV_LABEL: NAV_LABEL,
    all: all, active: active, conflict: conflict, findByTarget: findByTarget, put: put, remove: remove,
    label: label, exists: exists, themes: themes, isMusic: isMusic, findItem: findItem, pretty: pretty,
    feed: feed, reset: reset
  };
})(window.PT = window.PT || {});

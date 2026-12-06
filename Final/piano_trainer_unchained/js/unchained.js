/* VERSION UNCHAINED : ajout de partitions personnelles (usage privé). Ce fichier n'existe pas dans la version publique.
   Principe : l'application ne télécharge rien. L'utilisateur renseigne la référence (titre, auteur, année…) et fournit le FICHIER de sa partition
   (MIDI .mid, MusicXML .musicxml / .xml / .mxl) obtenu légalement ; le fichier est converti en événements {pitch, start, dur, vel} (ms),
   comme un enregistrement « Composer », puis ajouté aux Morceaux avec sa fiche (auteur, époque, style, niveau).
   Sauvegarde : clé pt.imports = liste de morceaux { id: "import-…", store: "imports", theme: "morceaux_complets", titre, auteur, annee, epoque, style, niveau, tempo, events, fichier }.
   Chargé juste avant app.js. Dépend de store.js, library.js ; utilise PT.RowActions et l'événement pt:catalogue-change de app.js. */
(function (PT) {
  "use strict";
  var KEY = "imports", MAX_NOTES = 6000;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }

  /* ---------- Les morceaux importés vivent dans PT.Catalogue (les autres modules les voient donc tous) ---------- */
  function sync() {
    for (var i = PT.Catalogue.length - 1; i >= 0; i--) if (PT.Catalogue[i].store === KEY) PT.Catalogue.splice(i, 1);
    PT.Store.get(KEY, []).forEach(function (d) { d.store = KEY; d.theme = "morceaux_complets"; PT.Catalogue.push(d); });
  }
  sync();
  document.addEventListener("pt:catalogue-change", sync);   // enregistré avant l'écouteur d'app.js : la liste se redessine après la synchronisation

  /* ---------- Lecture d'un fichier MIDI (SMF 0 ou 1) ---------- */
  function parseMidi(buf) {
    var v = new DataView(buf), p = 0;
    function tag(at) { return String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3)); }
    if (buf.byteLength < 14 || tag(0) !== "MThd") throw new Error("Ce n’est pas un fichier MIDI.");
    var ntr = v.getUint16(10), div = v.getUint16(12);
    if (div & 0x8000) throw new Error("Ce fichier MIDI utilise un format de temps (SMPTE) non géré.");
    p = 8 + v.getUint32(4);
    var tempos = [], raw = [], tracks = 0;
    function vlq() { var n = 0, b; do { b = v.getUint8(p++); n = (n << 7) | (b & 0x7f); } while (b & 0x80); return n; }
    for (var t = 0; t < ntr && p + 8 <= buf.byteLength; t++) {
      if (tag(p) !== "MTrk") break;
      var end = p + 8 + v.getUint32(p + 4), tick = 0, run = 0, open = {}, had = false; p += 8;
      end = Math.min(end, buf.byteLength);
      while (p < end) {
        tick += vlq(); var b = v.getUint8(p);
        if (b === 0xff) {
          var type = v.getUint8(p + 1); p += 2; var l = vlq();
          if (type === 0x51 && l === 3) tempos.push({ tick: tick, us: (v.getUint8(p) << 16) | (v.getUint8(p + 1) << 8) | v.getUint8(p + 2) });
          p += l;
        } else if (b === 0xf0 || b === 0xf7) { p++; p += vlq(); }
        else {
          if (b & 0x80) { run = b; p++; }
          var ty = run & 0xf0, ch = run & 0x0f, a = v.getUint8(p++), c = (ty === 0xc0 || ty === 0xd0) ? 0 : v.getUint8(p++);
          if (ch === 9) continue;   // canal 10 = percussions
          var k = ch * 128 + a;
          if (ty === 0x90 && c > 0) { (open[k] = open[k] || []).push({ tick: tick, vel: c }); }
          else if (ty === 0x80 || (ty === 0x90 && c === 0)) {
            var o = open[k] && open[k].shift();
            if (o) { raw.push({ pitch: a, on: o.tick, off: tick, vel: o.vel }); had = true; }
          }
        }
      }
      if (had) tracks++;
      p = end;
    }
    tempos.sort(function (a, b) { return a.tick - b.tick; });
    var segs = [{ tick: 0, us: 500000, ms: 0 }];
    tempos.forEach(function (tp) {
      var last = segs[segs.length - 1];
      if (tp.tick === last.tick) { last.us = tp.us; return; }
      segs.push({ tick: tp.tick, us: tp.us, ms: last.ms + (tp.tick - last.tick) * last.us / div / 1000 });
    });
    function ms(tk) { var s = segs[0]; for (var i = 1; i < segs.length && segs[i].tick <= tk; i++) s = segs[i]; return s.ms + (tk - s.tick) * s.us / div / 1000; }
    var events = [];
    raw.forEach(function (r) {
      if (r.pitch < 21 || r.pitch > 108) return;
      var st = ms(r.on); events.push({ pitch: r.pitch, start: Math.round(st), dur: Math.max(Math.round(ms(r.off) - st), 30), vel: r.vel });
    });
    return { events: events, tempo: Math.round(60e6 / segs[0].us), tracks: tracks, tempoChanges: segs.length > 1, noTempo: tempos.length === 0 };
  }

  /* ---------- Lecture d'un MusicXML (partwise) ; .mxl = zip, ouvert avec DecompressionStream ---------- */
  var STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var DYN = { ppp: 8, pp: 13, p: 36, mp: 56, mf: 76, f: 96, ff: 117, fff: 124 };
  function kids(e, name) { return Array.prototype.filter.call(e.children, function (c) { return c.tagName === name; }); }
  function parseXml(text) {
    var doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.getElementsByTagName("parsererror").length) throw new Error("Fichier MusicXML illisible.");
    var root = doc.documentElement.tagName;
    if (root === "score-timewise") throw new Error("MusicXML « timewise » non géré : ré-exporter en « partwise ».");
    if (root !== "score-partwise") throw new Error("Ce n’est pas un fichier MusicXML.");
    var tempo = null, multi = false, evs = [], parts = kids(doc.documentElement, "part"), used = 0;
    function setTempo(t) { var x = parseFloat(t); if (!x) return; if (tempo === null) tempo = x; else if (Math.abs(x - tempo) > 0.5) multi = true; }
    parts.forEach(function (part) {
      var div = 1, pos = 0, last = 0, vel = 56, tied = {}, got = false;
      kids(part, "measure").forEach(function (me) {
        Array.prototype.forEach.call(me.children, function (e) {
          var tg = e.tagName;
          if (tg === "attributes") { var d = kids(e, "divisions")[0]; if (d) div = parseFloat(d.textContent) || div; }
          else if (tg === "direction") {
            var sd = e.getElementsByTagName("sound")[0]; if (sd && sd.getAttribute("tempo")) setTempo(sd.getAttribute("tempo"));
            var dy = e.getElementsByTagName("dynamics")[0]; if (dy && dy.children[0] && DYN[dy.children[0].tagName]) vel = DYN[dy.children[0].tagName];
          }
          else if (tg === "sound") { if (e.getAttribute("tempo")) setTempo(e.getAttribute("tempo")); }
          else if (tg === "backup") pos -= parseFloat(kids(e, "duration")[0].textContent) / div;
          else if (tg === "forward") pos += parseFloat(kids(e, "duration")[0].textContent) / div;
          else if (tg === "note") {
            if (kids(e, "grace").length) return;
            var chord = kids(e, "chord").length > 0, dn = kids(e, "duration")[0], q = dn ? parseFloat(dn.textContent) / div : 0, st = chord ? last : pos;
            if (!chord) { last = pos; st = pos; pos += q; }
            var pc = kids(e, "pitch")[0]; if (!pc || kids(e, "rest").length) return;
            var al = kids(pc, "alter")[0], midi = 12 * (parseInt(kids(pc, "octave")[0].textContent, 10) + 1) + STEP[kids(pc, "step")[0].textContent] + (al ? Math.round(parseFloat(al.textContent)) : 0);
            if (midi < 21 || midi > 108) return;
            var ties = kids(e, "tie").map(function (x) { return x.getAttribute("type"); });
            if (ties.indexOf("stop") >= 0 && tied[midi]) { tied[midi].dq += q; if (ties.indexOf("start") < 0) delete tied[midi]; return; }
            var ev = { pitch: midi, sq: st, dq: q, vel: vel }; evs.push(ev); got = true;
            if (ties.indexOf("start") >= 0) tied[midi] = ev;
          }
        });
      });
      if (got) used++;
    });
    var bpm = tempo || 100, k = 60000 / bpm;
    var events = evs.map(function (e) { return { pitch: e.pitch, start: Math.round(e.sq * k), dur: Math.max(Math.round(e.dq * k), 30), vel: e.vel }; });
    return { events: events, tempo: Math.round(bpm), tracks: used, tempoChanges: multi, noTempo: tempo === null };
  }
  function inflate(data) { return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function unzipMxl(buf) {
    if (typeof DecompressionStream === "undefined") return Promise.reject(new Error("Ce navigateur ne sait pas ouvrir les .mxl : exporte en .musicxml."));
    var u8 = new Uint8Array(buf), v = new DataView(buf), i = u8.length - 22;
    while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) return Promise.reject(new Error("Fichier .mxl illisible."));
    var n = v.getUint16(i + 10, true), off = v.getUint32(i + 16, true), files = {}, dec = new TextDecoder();
    for (var k = 0; k < n && v.getUint32(off, true) === 0x02014b50; k++) {
      var nl = v.getUint16(off + 28, true), el2 = v.getUint16(off + 30, true), cl = v.getUint16(off + 32, true);
      files[dec.decode(u8.subarray(off + 46, off + 46 + nl))] = { method: v.getUint16(off + 10, true), size: v.getUint32(off + 20, true), lho: v.getUint32(off + 42, true) };
      off += 46 + nl + el2 + cl;
    }
    function read(name) {
      var f = files[name]; if (!f) return Promise.reject(new Error("Fichier .mxl incomplet."));
      var s = f.lho + 30 + v.getUint16(f.lho + 26, true) + v.getUint16(f.lho + 28, true), data = u8.subarray(s, s + f.size);
      return f.method === 0 ? Promise.resolve(data) : inflate(data);
    }
    return read("META-INF/container.xml").then(function (c) {
      var m = /full-path="([^"]+)"/.exec(dec.decode(c)); if (!m) throw new Error("Fichier .mxl incomplet.");
      return read(m[1]);
    }).then(function (x) { return dec.decode(x); });
  }
  function readBuffer(name, buf) {   // name : nom du fichier (sert à reconnaître le format) ; buf : ArrayBuffer
    name = String(name).toLowerCase();
    return Promise.resolve().then(function () {
      if (/\.midi?$/.test(name)) return parseMidi(buf);
      if (/\.mxl$/.test(name)) return unzipMxl(buf).then(parseXml);
      if (/\.(musicxml|xml)$/.test(name)) return parseXml(new TextDecoder().decode(buf));
      throw new Error("Format non reconnu : utilise .mid, .musicxml, .xml ou .mxl.");
    }).then(function (r) {
      if (!r.events.length) throw new Error("Aucune note de piano trouvée dans ce fichier.");
      if (r.events.length > MAX_NOTES) throw new Error("Fichier trop long (" + r.events.length + " notes, maximum " + MAX_NOTES + ") : la sauvegarde du navigateur est limitée.");
      var vs = {}; r.events.forEach(function (e) { vs[e.vel] = 1; });
      r.flat = Object.keys(vs).length <= 3;   // nuances absentes ou uniformes dans le fichier : toutes ramenées à mp
      if (r.flat) r.events.forEach(function (e) { e.vel = 56; });
      r.events.sort(function (a, b) { return a.start - b.start || a.pitch - b.pitch; });
      return r;
    });
  }
  function readFile(file) { return file.arrayBuffer().then(function (buf) { return readBuffer(file.name, buf); }); }

  /* ---------- Fiche : époque proposée d'après l'année, niveau estimé d'après le contenu ---------- */
  function epoqueOf(y) { y = +y; if (!y) return "contemporain"; return y <= 1750 ? "baroque" : y <= 1820 ? "classique" : y <= 1890 ? "romantique" : y <= 1920 ? "impressionniste" : y <= 1970 ? "moderne" : "contemporain"; }
  function estimate(events) {   // estimation grossière sur 4 repères (étendue, notes simultanées, touches noires, vitesse) : à corriger à la main
    var lo = 127, hi = 0, black = {}, starts = [], i, poly = 1, run = 1;
    events.forEach(function (e) { lo = Math.min(lo, e.pitch); hi = Math.max(hi, e.pitch); if ({ 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 }[e.pitch % 12]) black[e.pitch % 12] = 1; });
    events.forEach(function (e, k) { if (k && e.start - events[k - 1].start <= 50) { run++; poly = Math.max(poly, run); } else run = 1; if (!k || e.start - events[k - 1].start > 50) starts.push(e.start); });
    var end = events.reduce(function (m, e) { return Math.max(m, e.start + e.dur); }, 1), perSec = starts.length / (end / 1000);
    function band(x, lim) { for (i = 0; i < lim.length; i++) if (x <= lim[i]) return i + 1; return 5; }
    var sc = [band(hi - lo, [7, 12, 24, 36]), band(poly, [1, 2, 3, 4]), band(Object.keys(black).length, [0, 1, 3, 5]), band(perSec, [1.2, 2, 3.5, 5.5])];
    return Math.min(5, Math.max(1, Math.round(sc.reduce(function (a, b) { return a + b; }, 0) / 4)));
  }

  /* ---------- Fenêtre « Ajouter une partition » ---------- */
  var dlg = null;
  function field(label, node, cls) { var l = el("label", "", "uc__f" + (cls ? " " + cls : "")); l.appendChild(el("span", label)); l.appendChild(node); return l; }
  function select(list, first) { var s = el("select"); if (first) { var o = el("option", first); o.value = ""; s.appendChild(o); } list.forEach(function (x) { var o = el("option", x.nom); o.value = x.id; s.appendChild(o); }); return s; }
  function openForm(edit) {
    if (dlg) dlg.remove();
    dlg = el("dialog", "", "uc"); dlg.setAttribute("aria-labelledby", "uc-title");
    var f = el("div", "", "uc__body"), parsed = null, msg = el("p", "", "uc__msg"); msg.setAttribute("role", "status");
    f.appendChild(el("h2", edit ? "Modifier la fiche" : "Ajouter une partition", "uc__h")); f.firstChild.id = "uc-title";
    f.appendChild(el("p", "Usage personnel. Choisis un morceau libre de droits dans la sélection, ou indique la référence toi-même, puis donne le fichier de ta partition (MIDI ou MusicXML) obtenu légalement. Il reste dans ce navigateur ; ne le partage pas.", "muted"));
    var titre = el("input"), auteur = el("input"), annee = el("input"), epoque = select(PT.Library.EPOQUES, "Automatique (d’après l’année)"), style = select(PT.Library.STYLES, "Non précisé"),
        niveau = el("select"), file = el("input"), links = el("p", "", "uc__links");
    titre.type = "text"; auteur.type = "text"; annee.type = "number"; annee.min = 1000; annee.max = 2100; titre.maxLength = auteur.maxLength = 120;
    titre.setAttribute("aria-required", "true"); file.type = "file"; file.accept = ".mid,.midi,.musicxml,.xml,.mxl";
    var o0 = el("option", "Estimé d’après le fichier"); o0.value = ""; niveau.appendChild(o0);
    [1, 2, 3, 4, 5].forEach(function (n) { var o = el("option", "Niveau " + n); o.value = n; niveau.appendChild(o); });
    var grid = el("div", "", "uc__grid");
    grid.appendChild(field("Titre", titre, "uc__wide")); grid.appendChild(field("Compositeur ou artiste", auteur)); grid.appendChild(field("Année", annee));
    grid.appendChild(field("Époque", epoque)); grid.appendChild(field("Style", style)); grid.appendChild(field("Niveau", niveau));
    var pickToken = 0, direct = el("p", "", "uc__links");
    function show(r, name) {   // fichier lu (choisi à la main ou récupéré) : résumé + nom proposé
      parsed = r; r.name = name;
      var last = r.events.reduce(function (m, e) { return Math.max(m, e.start + e.dur); }, 0), lo = Math.min.apply(null, r.events.map(function (e) { return e.pitch; })), hi = Math.max.apply(null, r.events.map(function (e) { return e.pitch; }));
      r.level = estimate(r.events);
      info.textContent = r.events.length + " notes, " + Math.floor(last / 60000) + " min " + Math.round(last / 1000 % 60) + " s, tempo ♩ = " + r.tempo + ", de " + PT.Notes.name(lo) + " à " + PT.Notes.name(hi) + ", " + r.tracks + " voix ou portée(s). Niveau estimé : " + r.level + "."
        + (r.flat ? " Nuances absentes ou uniformes dans le fichier : toutes ramenées à mp." : "") + (r.tempoChanges ? " Le tempo change dans le fichier : seul le tempo de départ sert de repère." : "")
        + (r.noTempo ? " Aucun tempo dans le fichier : " + r.tempo + " par défaut." : "");
      if (!titre.value) titre.value = name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      refreshLinks();
    }
    if (!edit && PT.Selection) {
      var sel = el("details", "", "uc__sel"), sq = el("input"), sl = el("div", "", "uc__sellist");
      sel.appendChild(el("summary", "Choisir dans la sélection (" + PT.Selection.list.length + " morceaux libres de droits, Pianovera)"));
      sq.type = "search"; sq.placeholder = "Filtrer : titre, compositeur, niveau…"; sq.setAttribute("aria-label", "Filtrer la sélection"); sl.setAttribute("role", "list");
      var norm = function (t) { return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
      var drawSel = function () {
        var words = norm(sq.value).split(/\s+/).filter(Boolean), have = PT.Store.get(KEY, []).map(function (x) { return norm(x.titre); }); sl.innerHTML = "";
        var shown = PT.Selection.list.filter(function (d) { var h = norm(d.titre + " " + d.auteur + " " + PT.Selection.CAT[d.cat] + " " + d.annee); return words.every(function (w) { return h.indexOf(w) >= 0; }); });
        shown.forEach(function (d) {
          var b = el("button", d.titre, "uc__selitem"); b.type = "button";
          b.appendChild(el("span", " — " + d.auteur + " · " + PT.Selection.CAT[d.cat] + (have.indexOf(norm(d.titre)) >= 0 ? " · déjà ajouté" : ""), "muted"));
          b.addEventListener("click", function () { pick(d); }); sl.appendChild(b);
        });
        if (!shown.length) sl.appendChild(el("p", "Aucun morceau pour « " + sq.value + " ».", "muted"));
      };
      var pick = function (d) {
        titre.value = d.titre; auteur.value = d.auteur; annee.value = d.annee; epoque.value = d.epoque; style.value = d.style; niveau.value = "";
        file.value = ""; parsed = null; msg.textContent = ""; refreshLinks(); sel.open = false;
        direct.innerHTML = "";
        [["Télécharger le .mid", d.midi], ["Page du morceau", d.page]].forEach(function (l) { var a = el("a", l[0]); a.href = l[1]; a.target = "_blank"; a.rel = "noopener noreferrer"; direct.appendChild(a); });
        var tok = ++pickToken; info.textContent = "Récupération du fichier…";
        fetch(d.midi, { credentials: "omit" }).then(function (r) { if (!r.ok) throw new Error("http"); return r.arrayBuffer(); })
          .then(function (buf) { return readBuffer(d.slug + ".mid", buf); })
          .then(function (r) { if (tok === pickToken) show(r, d.slug + ".mid"); })
          .catch(function () { if (tok === pickToken) info.textContent = "Récupération automatique impossible depuis cette page (le site n’autorise pas la lecture depuis un fichier local, ou pas de connexion). Télécharge le .mid avec le premier lien ci-dessus, puis choisis-le dans « Fichier de la partition »."; });
      };
      sq.addEventListener("input", drawSel); sel.addEventListener("toggle", function () { if (sel.open) { drawSel(); sq.focus(); } });
      sel.appendChild(sq); sel.appendChild(sl); f.appendChild(sel);
    }
    f.appendChild(grid);
    function refreshLinks() {
      var q = (titre.value + " " + auteur.value).trim(); links.innerHTML = "";
      var L = [["Pianovera : MIDI libres de droits", PT.Selection ? PT.Selection.SITE : "https://pianovera.com/en/midi/"]];
      if (q) L.push(["Chercher le fichier sur le web", "https://www.google.com/search?q=" + encodeURIComponent(q + " partition MIDI MusicXML")],
                    ["Chercher sur MuseScore.com", "https://musescore.com/sheetmusic?text=" + encodeURIComponent(q)]);
      L.forEach(function (l) {
        var a = el("a", l[0]); a.href = l[1]; a.target = "_blank"; a.rel = "noopener noreferrer"; links.appendChild(a);
      });
    }
    titre.addEventListener("input", refreshLinks); auteur.addEventListener("input", refreshLinks);
    f.appendChild(direct); f.appendChild(links);
    f.appendChild(field(edit ? "Remplacer le fichier (facultatif) : .mid, .musicxml, .mxl" : "Fichier de la partition : .mid, .musicxml, .xml ou .mxl", file, "uc__wide"));
    var info = el("p", "", "uc__info"); f.appendChild(info); f.appendChild(msg);
    var acts = el("div", "", "uc__acts"), ok = el("button", edit ? "Enregistrer" : "Ajouter aux morceaux"), no = el("button", "Annuler", "ghost");
    ok.type = no.type = "button"; acts.appendChild(ok); acts.appendChild(no); f.appendChild(acts);
    no.addEventListener("click", function () { dlg.close(); });
    file.addEventListener("change", function () {
      parsed = null; pickToken++; info.textContent = ""; msg.textContent = "";
      if (!file.files[0]) return;
      info.textContent = "Lecture du fichier…";
      readFile(file.files[0]).then(function (r) { show(r, file.files[0].name); })
        .catch(function (e) { info.textContent = ""; msg.textContent = e.message; file.value = ""; });
    });
    ok.addEventListener("click", function () {
      if (!titre.value.trim()) { msg.textContent = "Le titre est obligatoire."; titre.focus(); return; }
      if (!edit && !parsed) { msg.textContent = "Choisis le fichier de la partition."; return; }
      var base = edit ? Object.assign({}, edit) : { id: "import-" + Date.now(), store: KEY, theme: "morceaux_complets", source: "personnel" };
      base.titre = titre.value.trim(); base.auteur = auteur.value.trim() || "Auteur inconnu"; base.annee = annee.value ? +annee.value : "";
      base.epoque = epoque.value || epoqueOf(annee.value); base.style = style.value;
      if (parsed) { base.events = parsed.events; base.tempo = parsed.tempo; base.fichier = parsed.name; }
      base.niveau = niveau.value ? +niveau.value : parsed ? parsed.level : base.niveau || 3;
      var list = PT.Store.get(KEY, []);
      if (edit) list = list.map(function (x) { return x.id === base.id ? base : x; }); else list.push(base);
      PT.Store.set(KEY, list);
      if (PT.Store.get(KEY, []).length !== list.length) { msg.textContent = "Sauvegarde impossible : l’espace du navigateur est plein. Supprime un morceau importé."; return; }
      dlg.close(); document.dispatchEvent(new Event("pt:catalogue-change"));
    });
    dlg.addEventListener("close", function () { dlg.remove(); dlg = null; });
    dlg.appendChild(f); document.body.appendChild(dlg);
    if (edit) { titre.value = edit.titre; auteur.value = edit.auteur === "Auteur inconnu" ? "" : edit.auteur; annee.value = edit.annee || ""; epoque.value = edit.epoque || ""; style.value = edit.style || ""; niveau.value = edit.niveau || ""; refreshLinks(); }
    if (!edit) refreshLinks();   // le lien Pianovera est présent d'emblée
    dlg.showModal(); titre.focus();
  }

  /* ---------- Boutons ---------- */
  var add = el("button", "Ajouter une partition"); add.type = "button"; add.addEventListener("click", function () { openForm(null); });
  $("composer").appendChild(add);
  PT.RowActions = PT.RowActions || [];
  PT.RowActions.push(function (d) {   // « Modifier la fiche » sur les morceaux importés
    if (d.store !== KEY) return null;
    var b = el("button", "", "ghost iconbtn"); b.type = "button"; b.title = "Modifier la fiche (auteur, époque, style, niveau)"; b.setAttribute("aria-label", "Modifier la fiche");
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
    b.addEventListener("click", function () { openForm(d); }); return b;
  });
  document.title = "Piano Trainer (unchained)";
  PT.Unchained = { readBuffer: readBuffer, parseMidi: parseMidi, parseXml: parseXml, estimate: estimate, epoqueOf: epoqueOf };
})(window.PT = window.PT || {});

/* Assemble l’interface : navigation, MIDI, réglages, session. Dépend de tous les autres fichiers. */
(function (PT) {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var piano = false, current = null, nav = "piano", screen = "piano";
  var par = null;   // parcours débutant en cours : { palier, drill } ; null en dehors
  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }

  /* ---------- Réglages sauvegardés (niveau 0 = mesure désactivée) ---------- */
  var prefs = Object.assign({ speed: 100, rhythmLevel: 3, advance: "tempo", intLevel: 3, target: "partition" }, PT.Store.get("prefs2", {}));
  function refreshSliders() {
    $("speed-out").textContent = prefs.speed + " %";
    $("rhythm-out").textContent = prefs.rhythmLevel ? prefs.rhythmLevel + " / 5" : "désactivé";
    $("int-out").textContent = prefs.intLevel ? prefs.intLevel + " / 5" : "désactivé";
    $("advance").disabled = prefs.rhythmLevel === 0; $("target").disabled = prefs.intLevel === 0;
  }
  function savePrefs() {
    prefs.speed = +$("speed").value; prefs.rhythmLevel = +$("rhythm-level").value; prefs.advance = $("advance").value;
    prefs.intLevel = +$("int-level").value; prefs.target = $("target").value;
    PT.Store.set("prefs2", prefs); refreshSliders();
  }
  var o0 = el("option", "Partition"); o0.value = "partition"; $("target").appendChild(o0);
  PT.Velocity.LEVELS.forEach(function (lv) {
    var o = el("option", "Fixe : " + lv.id + " – " + lv.label); o.value = lv.id; $("target").appendChild(o);
    var h = el("option", lv.id + " – " + lv.label); h.value = lv.id; $("h-target").appendChild(h);
  });
  $("speed").value = prefs.speed; $("rhythm-level").value = prefs.rhythmLevel; $("advance").value = prefs.advance;
  $("int-level").value = prefs.intLevel; $("target").value = prefs.target; refreshSliders();
  ["speed", "rhythm-level", "advance", "int-level", "target"].forEach(function (id) {
    $(id).addEventListener("input", savePrefs);
    $(id).addEventListener("change", function () { this.blur(); }); // rend le clavier aux raccourcis
  });

  /* ---------- Mode de lecture : icônes ---------- */
  function svg(inner) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' + inner + "</svg>";
  }
  var ICONS = {
    cascade: function () { return svg('<rect x="3" y="3" width="5" height="9" rx="1" stroke="none"/><rect x="10" y="9" width="5" height="9" rx="1" stroke="none"/><rect x="17" y="5" width="4" height="7" rx="1" stroke="none"/>'); },
    "lettres-fr": function () { return svg('<text x="12" y="16" text-anchor="middle" font-size="9" font-weight="700" font-family="Segoe UI, sans-serif" stroke="none">Do4</text>'); },
    "lettres-en": function () { return svg('<text x="12" y="16" text-anchor="middle" font-size="9" font-weight="700" font-family="Segoe UI, sans-serif" stroke="none">C4</text>'); },
    partition: function () { return svg('<g stroke-width="1"><line x1="2" y1="3" x2="22" y2="3"/><line x1="2" y1="5.5" x2="22" y2="5.5"/><line x1="2" y1="8" x2="22" y2="8"/><line x1="2" y1="10.5" x2="22" y2="10.5"/><line x1="2" y1="13" x2="22" y2="13"/><line x1="5.5" y1="17.5" x2="14.5" y2="17.5"/></g><ellipse cx="10" cy="17.5" rx="3.6" ry="2.6" transform="rotate(-20 10 17.5)" stroke="none"/><line x1="13" y1="16.7" x2="13" y2="4.5" stroke-width="1.6"/>'); }
  };
  var MODES = [{ id: "cascade", nom: "Cascade", ok: true }, { id: "lettres-fr", nom: "Grille lettrée (Do, Ré…)", ok: true }, { id: "lettres-en", nom: "Grille lettrée (C, D…)", ok: true },
               { id: "partition", nom: "Partition réelle", ok: true }];
  var mode = PT.Store.get("viewMode", "cascade");
  if (!MODES.some(function (x) { return x.id === mode; })) mode = "cascade";
  function showMode() {
    var m = MODES.filter(function (x) { return x.id === mode; })[0] || MODES[0];
    $("mode-btn").innerHTML = ICONS[m.id]() + '<span aria-hidden="true">▾</span>';
    $("mode-btn").setAttribute("aria-label", "Mode de lecture : " + m.nom); $("mode-btn").title = m.nom;
    $("notice").textContent = "Ce mode arrive bientôt : la cascade est affichée en attendant.";
    $("notice").hidden = m.ok || screen !== "session";
  }
  function toggleMenu(open) { $("mode-list").hidden = !open; $("mode-btn").setAttribute("aria-expanded", open); }
  MODES.forEach(function (m) {
    var li = el("li"); li.setAttribute("role", "option"); li.tabIndex = 0;
    li.innerHTML = ICONS[m.id]() + "<span>" + m.nom + (m.ok ? "" : " (bientôt)") + "</span>";
    function pick() { mode = m.id; if (!par) PT.Store.set("viewMode", mode); showMode(); toggleMenu(false); }   // pendant un parcours, le choix n’est pas mémorisé
    li.addEventListener("click", pick); li.addEventListener("keydown", function (e) { if (e.key === "Enter") pick(); });
    $("mode-list").appendChild(li);
  });
  $("mode-btn").addEventListener("click", function () { toggleMenu($("mode-list").hidden); });

  /* ---------- Accueil : panneau de test ---------- */
  var track = $("vel-track");
  PT.Velocity.LEVELS.forEach(function (lv) {
    var s = el("div", lv.id, "seg"); s.dataset.level = lv.id; s.style.flexGrow = lv.max - lv.min + 1; track.appendChild(s);
  });
  var marker = el("div", "", "marker"); marker.hidden = true; track.appendChild(marker);
  $("h-target").addEventListener("change", function () {
    var v = this.value; Array.prototype.forEach.call(track.querySelectorAll(".seg"), function (s) { s.classList.toggle("is-target", s.dataset.level === v); });
    this.blur();
  });
  var HV = { low: ["Trop doux : appuie un peu plus fort.", "verdict--low"], ok: ["Juste.", "verdict--ok"], high: ["Trop fort : allège l’appui.", "verdict--high"] };
  function homeNote(e) {
    var lv = PT.Velocity.levelOf(e.velocity), v = $("verdict"), j = PT.Velocity.judge(e.velocity, $("h-target").value);
    $("note-name").textContent = PT.Notes.name(e.note); $("note-midi").textContent = "note MIDI " + e.note;
    $("vel-value").textContent = e.velocity; $("vel-level").textContent = lv.label; $("lag").textContent = e.lag.toFixed(1);
    marker.hidden = false; marker.style.left = (e.velocity / 127 * 100) + "%";
    v.textContent = j ? HV[j][0] : "Choisis une intensité visée pour obtenir un verdict."; v.className = "verdict " + (j ? HV[j][1] : "");
    var li = el("li", PT.Notes.name(e.note) + "  ·  intensité " + e.velocity + " (" + lv.id + ")");
    $("log").insertBefore(li, $("log").firstChild);
    while ($("log").children.length > 12) $("log").removeChild($("log").lastChild);
  }

  /* ---------- Navigation ---------- */
  function title(s) { s = s.replace(/_/g, " "); return s.charAt(0).toUpperCase() + s.slice(1); }
  function render() {
    ["piano", "list", "session", "settings"].forEach(function (id) { $("screen-" + id).hidden = id !== screen; });
    Array.prototype.forEach.call(document.querySelectorAll(".nav__item"), function (b) {
      var a = b.dataset.nav === nav; b.classList.toggle("is-active", a);
      if (a) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    toggleMenu(false);
    $("composer").hidden = !(screen === "list" && nav === "morceaux");
    $("levels").hidden = !(screen === "list" && nav === "entrainement");
    $("libbar").hidden = !(screen === "list" && nav === "morceaux");
    $("parcours").hidden = !(screen === "list" && nav === "entrainement");
    $("cascade").hidden = screen !== "session"; $("hud").hidden = screen === "piano";
    document.body.dataset.screen = screen;   // le CSS en tire le comportement du clavier (stage)
    showMode(); if (screen === "session") PT.Cascade.resize();
    applyParcours();
    if (screen === "piano") { PT.Stats.refresh(); PT.Stats.focusSearch({ preventScroll: true }); }   // graphiques à jour, curseur dans la recherche
  }
  function go(n, s) {
    cancelRecord(); wizReset(); PT.Session.stop(); clearSugg(); if (s !== "session") endParcours(); nav = n; screen = s; refreshButtons();
    if (s === "list") renderList(); if (s === "settings") renderSettings(); render();
  }
  /* ---------- Compositions : renommer, supprimer, exporter ---------- */
  var IC = {
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    del: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>'
  };
  function iconBtn(kind, label, fn) {
    var b = el("button", "", "ghost iconbtn"); b.type = "button"; b.title = label; b.setAttribute("aria-label", label);
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[kind] + "</svg>";
    b.addEventListener("click", fn); return b;
  }
  function saveCompo(fn, key) {   // applique fn à la liste des compositions (ou d'une autre liste personnelle) puis la sauvegarde
    key = key || "compositions";
    var list = PT.Store.get(key, []); fn(list); PT.Store.set(key, list);
    document.dispatchEvent(new Event("pt:catalogue-change"));   // la liste se redessine (écouteur ci-dessous)
  }
  document.addEventListener("pt:catalogue-change", function () { if (screen === "list") renderList(); });
  function slug(t) { return (t || "composition").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "composition"; }
  function exportCompo(d) {
    var data = { format: "piano-trainer-composition", version: 1, titre: d.titre, tempo: d.tempo, events: d.events };
    var url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
    var a = document.createElement("a"); a.href = url; a.download = slug(d.titre) + ".json"; document.body.appendChild(a); a.click();
    document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function compoRow(d, titleBtn) {
    var row = el("div", "", "item-row");
    function normal() {
      row.innerHTML = ""; row.appendChild(titleBtn);
      row.appendChild(iconBtn("edit", "Renommer", rename));
      row.appendChild(iconBtn("send", "Exporter (fichier .json)", function () { exportCompo(d); }));
      row.appendChild(iconBtn("del", "Supprimer", confirmDel));
      (PT.RowActions || []).forEach(function (f) { var b = f(d); if (b) row.appendChild(b); });   // point d'extension : boutons ajoutés par d'autres fichiers
    }
    function rename() {
      row.innerHTML = "";
      var inp = el("input", "", "item-edit"); inp.type = "text"; inp.maxLength = 80; inp.value = d.titre; inp.setAttribute("aria-label", "Nom du morceau");
      var done = false;
      function commit(ok) {
        if (done) return; done = true;
        var t = inp.value.trim();
        if (ok && t && t !== d.titre) saveCompo(function (l) { l.forEach(function (x) { if (x.id === d.id) x.titre = t; }); }, d.store); else normal();
      }
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); commit(true); } else if (e.key === "Escape") { e.preventDefault(); commit(false); } });
      inp.addEventListener("blur", function () { commit(true); });
      row.appendChild(inp); inp.focus(); inp.select();
    }
    function confirmDel() {
      row.innerHTML = "";
      row.appendChild(el("span", "Supprimer « " + d.titre + " » ? Action définitive.", "msg"));
      var yes = el("button", "Supprimer"); yes.type = "button";
      yes.addEventListener("click", function () { saveCompo(function (l) { for (var i = l.length - 1; i >= 0; i--) if (l[i].id === d.id) l.splice(i, 1); }, d.store); });
      var no = el("button", "Annuler", "ghost"); no.type = "button"; no.addEventListener("click", normal);
      row.appendChild(yes); row.appendChild(no); no.focus();
    }
    normal(); return row;
  }

  /* ---------- Parcours débutant : mode de lecture imposé, clavier annoté, on attend la bonne note ---------- */
  function applyParcours() {
    var on = !!par && screen === "session", fs = document.querySelectorAll(".setup fieldset");
    PT.KeyboardView.annotate(on && par.palier.annote); if (!on) PT.KeyboardView.hint(null);
    Array.prototype.forEach.call(fs, function (f, i) { f.inert = on && i > 0; });   // rythme et intensité : non mesurés ici (la vitesse reste réglable)
    $("parcours-msg").hidden = !on;
    if (on) $("parcours-msg").textContent = par.palier.aide + " Ici on attend la bonne note, sans mesure du rythme ni de l’intensité. Étape validée à " + Math.round(PT.Parcours.SEUIL * 100) + " % de justesse.";
  }
  function endParcours() {
    if (!par) return;
    par = null; mode = PT.Store.get("viewMode", "cascade");   // retour au mode de lecture choisi par l’utilisateur
    if (!MODES.some(function (x) { return x.id === mode; })) mode = "cascade";
    applyParcours();
  }
  function openParcours(d, palier) {
    endParcours(); current = d; par = { palier: palier, drill: d }; mode = palier.mode;
    $("crumb").textContent = "Parcours débutant · " + palier.titre + " : " + d.titre; $("result").hidden = true; go("entrainement", "session");
  }

  function openItem(d, n) {
    endParcours(); current = d; $("crumb").textContent = title(d.theme) + " : " + d.titre; $("result").hidden = true; go(n, "session");
  }
  var openFam = {};   // groupes dépliés dans la liste, gardés en mémoire tant que la page est ouverte
  var libOpen = {};   // groupes dépliés de la bibliothèque, gardés tant que la page est ouverte
  function isUserItem(d) { return String(d.id).indexOf("compo-") === 0 || !!d.store; }   // compositions et morceaux personnels : renommer, exporter, supprimer
  function renderList() {
    var box = $("catalogue"); box.innerHTML = "";
    if (nav === "entrainement") PT.Parcours.render($("parcours"), openParcours);
    var compos = PT.Store.get("compositions", []);
    var items = PT.Catalogue.concat(compos).filter(function (d) { return (d.theme === "morceaux_complets") === (nav === "morceaux"); });
    if (nav === "morceaux") {   // bibliothèque : compositions en haut, puis groupes par époque, auteur ou style
      var st = PT.Library.state();
      PT.Library.render(box, { items: items.filter(function (d) { return compos.indexOf(d) < 0; }), compos: items.filter(function (d) { return compos.indexOf(d) >= 0; }),
        by: st.by, tri: st.tri, query: $("lib-search").value, open: libOpen, makeNode: function (d, ctx) {
          var b = el("button", PT.Picker.label({ niveau: d.niveau, titre: d.titre }), "item"); b.type = "button";
          var info = ctx.by === "compo" ? "" : PT.Library.detail(d, ctx.by);
          if (info) b.appendChild(el("span", "  " + info, "item__tag muted"));
          b.addEventListener("click", function () { openItem(d, nav); });
          return isUserItem(d) ? compoRow(d, b) : b;
        } });
      return;
    }
    if (!items.length) { box.appendChild(el("p", "Rien à afficher pour l’instant.", "muted")); return; }
    PT.Picker.groups(box, items, { fold: false, open: openFam, makeNode: function (d) {
      var b = el("button", PT.Picker.label(d), "item"); b.type = "button";
      b.addEventListener("click", function () { openItem(d, nav); });
      return isUserItem(d) ? compoRow(d, b) : b;
    } });
  }
  PT.Library.bar({ search: $("lib-search"), by: $("lib-by"), tri: $("lib-tri"), onChange: function () { if (screen === "list" && nav === "morceaux") renderList(); } });
  Array.prototype.forEach.call(document.querySelectorAll(".nav__item"), function (b) {
    b.addEventListener("click", function () { go(b.dataset.nav, b.dataset.nav === "piano" ? "piano" : "list"); });
  });
  $("btn-back").addEventListener("click", function () { go(nav, "list"); });
  $("btn-settings").addEventListener("click", function () { go("piano", "settings"); });
  $("btn-settings-back").addEventListener("click", function () { go("piano", "piano"); });

  PT.KeyboardView.build($("keyboard"));
  PT.Cascade.init($("cascade"));
  PT.Stats.init($("stats"));

  /* ---------- Session : démarrer / pause / arrêter ---------- */
  var VERDICT = { low: "trop doux", ok: "intensité juste", high: "trop fort" };
  function refreshButtons() {
    var S = PT.Session.get(), active = S && !S.done;
    $("btn-session").textContent = !active ? "Démarrer" : S.paused ? "Reprendre" : "Pause";
    $("btn-session").setAttribute("aria-disabled", String(!active && !piano));
    $("btn-stop").hidden = !active; if (piano) $("start-msg").textContent = "";
  }
  function toggle() {
    var S = PT.Session.get();
    if (S && !S.done) { PT.Session.pause(!S.paused); refreshButtons(); return; }
    if (!piano) { $("start-msg").textContent = "Le piano doit être branché pour démarrer la session."; return; }
    $("result").hidden = true; clearSugg(); PT.Session.start(current, par ? Object.assign({}, prefs, { rhythmLevel: 0, intLevel: 0 }) : prefs); refreshButtons();
  }
  function stop() { PT.Session.stop(); refreshButtons(); }
  $("btn-session").addEventListener("click", toggle);
  $("btn-stop").addEventListener("click", stop);

  /* Raccourcis : espace = démarrer / pause, retour arrière ou Échap = arrêter, Alt = afficher les raccourcis */
  function isField(e) { return /^(SELECT|TEXTAREA|INPUT)$/.test(e.target.tagName); }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Alt") { e.preventDefault(); document.body.classList.add("show-keys"); return; }
    // Page Piano : tout ce qui est tapé alimente la recherche d’exercice ou de morceau (statistiques)
    if (screen === "piano" && !isField(e) && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1
        && !(e.key === " " && /^(BUTTON|SUMMARY|A)$/.test(e.target.tagName))) { PT.Stats.focusSearch(); return; }
    if (screen === "list" && nav === "morceaux" && e.code === "Enter" && !isField(e)) { e.preventDefault(); if (!e.repeat) toggleRecord(); return; }
    if (screen !== "session" || isField(e)) return;
    if ((e.code === "ArrowRight" || e.code === "Enter") && sugg && !$("result").hidden) { e.preventDefault(); if (!e.repeat) goNext(); return; }
    if (e.code === "Space") { e.preventDefault(); if (!e.repeat) toggle(); }
    else if (e.code === "Backspace" || e.code === "Escape") { e.preventDefault(); stop(); }
  });
  document.addEventListener("keyup", function (e) {
    if (e.key === "Alt") { e.preventDefault(); document.body.classList.remove("show-keys"); }
    else if (e.code === "Space" && !isField(e)) e.preventDefault();
  });
  window.addEventListener("blur", function () { document.body.classList.remove("show-keys"); });

  function showResult(r) {
    var li = ["Notes justes : " + r.hit + " / " + r.total + (r.wrong ? " (" + r.wrong + " fausse(s))" : "")];
    if (r.intTotal) li.push("Intensité juste : " + r.intOk + " / " + r.intTotal + " (écart moyen " + r.avgDevInt + " points)");
    if (r.avgErrMs !== null) li.push("Écart moyen de rythme : " + r.avgErrMs + " ms");
    if (r.parcours) li.push(PT.Parcours.valide(r) ? "Étape validée (" + PT.Parcours.pct(r) + " % de justesse)."
                                                  : "Étape non validée : " + PT.Parcours.pct(r) + " % de justesse, " + Math.round(PT.Parcours.SEUIL * 100) + " % demandés. Réessaie.");
    $("result-list").innerHTML = ""; li.forEach(function (t) { $("result-list").appendChild(el("li", t)); });
    clearSugg();
    if (r.parcours) { if (PT.Parcours.valide(r)) suggestNext(r.parcours); }
    else if (PT.Parcours.ratio(r) >= PT.Parcours.SEUIL) suggestDrill(r);
    $("result").hidden = false;
  }

  /* Suggestion de l’étape suivante du parcours, quand l’étape vient d’être validée (≥ 90 %) : bouton ou touche Entrée */
  var sugg = null;   // étape suggérée : { palier, drill } ; null sinon
  function clearSugg() { sugg = null; var o = $("result").querySelector(".result__next"); if (o) o.remove(); }
  function suggestNext(pc) {
    var nx = PT.Parcours.suivante(pc), box = el("div", "", "result__next");
    if (!nx) { box.appendChild(el("p", "Parcours terminé : toutes les étapes sont faites.", "parcours__sum")); $("result").appendChild(box); return; }
    sugg = nx;
    box.appendChild(el("p", "Étape suivante : " + nx.palier.titre + " · " + nx.drill.titre, "parcours__sum"));
    var b = el("button", "Passer à l’étape suivante"); b.type = "button"; b.setAttribute("data-key", "Flèche droite");
    b.addEventListener("click", goNext);
    box.appendChild(b); $("result").appendChild(box);
  }
  // Exercice du catalogue (ni morceau ni composition) : l'exercice qui suit dans la liste Entraînement, même thème ; rien après le dernier
  function suggestDrill(r) {
    var d = current;
    if (!d || d.theme === "morceaux_complets" || String(d.id).indexOf("compo-") === 0) return;
    var list = PT.Picker.order(PT.Catalogue.filter(function (x) { return x.theme === d.theme; })), i = list.indexOf(d), nx = i >= 0 ? list[i + 1] : null;
    if (!nx) return;
    sugg = { drill: nx };
    var box = el("div", "", "result__next");
    box.appendChild(el("p", "Justesse de " + PT.Parcours.pct(r) + " % : exercice suivant : " + nx.titre, "parcours__sum"));
    var b = el("button", "Passer à l’exercice suivant"); b.type = "button"; b.setAttribute("data-key", "Flèche droite");
    b.addEventListener("click", goNext);
    box.appendChild(b); $("result").appendChild(box);
  }
  function goNext() { if (!sugg) return; if (sugg.palier) openParcours(sugg.drill, sugg.palier); else openItem(sugg.drill, "entrainement"); }


  /* ---------- Composer : enregistre les notes, début (appui) et fin (relâchement) ---------- */
  var rec = null, pending = null;
  function cmsg(t) { $("compose-msg").textContent = t; }
  function cancelRecord() { rec = null; pending = null; $("btn-compose").textContent = "Composer"; cmsg(""); $("compose-actions").hidden = true; }
  function recNote(e) {
    if (!rec) return;
    if (e.type === "on") {
      if (rec.t0 === null) rec.t0 = e.time;
      rec.open[e.note] = { pitch: e.note, start: Math.round(e.time - rec.t0), vel: e.velocity };
    } else if (rec.open[e.note]) {
      var o = rec.open[e.note]; o.dur = Math.max(Math.round(e.time - rec.t0) - o.start, 30);
      rec.events.push(o); delete rec.open[e.note];
    }
  }
  function toggleRecord() {
    if (!rec) {
      if (!piano) { cmsg("Le piano doit être branché pour composer."); return; }
      pending = null; $("compose-actions").hidden = true;
      rec = { t0: null, open: {}, events: [] }; $("btn-compose").textContent = "Terminer"; cmsg("Enregistrement : joue ta musique."); return;
    }
    var end = performance.now(), r = rec; rec = null; $("btn-compose").textContent = "Composer";
    Object.keys(r.open).forEach(function (k) { var o = r.open[k]; o.dur = Math.max(Math.round(end - r.t0) - o.start, 30); r.events.push(o); });
    if (!r.events.length) { cmsg("Aucune note enregistrée."); return; }
    r.events.sort(function (a, b) { return a.start - b.start; });
    pending = r.events;
    var last = pending.reduce(function (m, ev) { return Math.max(m, ev.start + ev.dur); }, 0);
    cmsg(pending.length + " notes, " + (last / 1000).toFixed(1) + " s."); $("compose-actions").hidden = false;
  }
  $("btn-compose").addEventListener("click", toggleRecord);
  $("btn-discard").addEventListener("click", cancelRecord);
  $("btn-save").addEventListener("click", function () {
    var list = PT.Store.get("compositions", []);
    list.push({ id: "compo-" + Date.now(), theme: "morceaux_complets", tempo: 60, events: pending,
                titre: "Composition du " + new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) });
    PT.Store.set("compositions", list); cancelRecord(); cmsg("Enregistré."); renderList();
  });

  /* ---------- Navigation au piano : suites de notes (v12) ---------- */
  var wizOpen = {};
  var SC = PT.Shortcuts, wiz = null, wizTimer = null, navTimer = null, scOk = "";
  function seqText(notes) { return notes.map(PT.Notes.name).join(" "); }
  function flash(text, ms) {   // message flottant pendant la saisie d’une suite
    var p = $("navseq"); p.textContent = text; p.hidden = false;
    clearTimeout(navTimer); navTimer = setTimeout(function () { p.hidden = true; }, ms || SC.PAUSE);
  }
  function applyTarget(sc) {
    var t = sc.target;
    if (t.type === "nav") go(t.nav, t.nav === "piano" ? "piano" : "list");
    else if (t.type === "theme") { go("entrainement", "list"); var h = $("theme-" + t.theme); if (h) h.scrollIntoView(); }
    else { var d = SC.findItem(t.id); if (d) openItem(d, SC.isMusic(d) ? "morceaux" : "entrainement"); }
  }
  function navNote(e) {   // aucune suite pendant une séance, un enregistrement ou les paramètres
    var S = PT.Session.get();
    if (rec || screen === "settings" || (S && !S.done)) { SC.reset(); return; }
    var r = SC.feed(e.note, e.time, nav);
    if (!r) return;
    if (r.match) { flash("Raccourci : " + SC.label(r.match), 1500); applyTarget(r.match); }
    else if (r.progress >= 2) flash("Navigation : " + r.progress + " notes reconnues" + (r.cands.length === 1 ? " → " + SC.label(r.cands[0]) : "…"));
  }

  function wizReset() { clearTimeout(wizTimer); wiz = null; SC.reset(); }
  function btn(text, fn, cls) { var b = el("button", text, cls); b.type = "button"; b.addEventListener("click", fn); return b; }
  function startRecord(sc, kind, target, titre) {   // sc : raccourci existant pour cette cible, ou null
    wiz = { step: "record", kind: kind, target: target, titre: titre, existing: sc, replaceId: sc ? sc.id : null, notes: [], msg: "", conflict: null };
    renderSettings();
  }
  function wizNote(e) {
    clearTimeout(wizTimer); wiz.notes.push(e.note);
    var live = $("sc-live"); if (live) live.textContent = seqText(wiz.notes);
    if (wiz.notes.length >= SC.MAX) wizEnd(); else wizTimer = setTimeout(wizEnd, SC.PAUSE);
  }
  function wizEnd() {
    clearTimeout(wizTimer); if (!wiz || wiz.step !== "record") return;
    var n = wiz.notes;
    if (n.length < SC.MIN) {
      wiz.msg = "Suite trop courte (" + n.length + " note" + (n.length > 1 ? "s" : "") + ") : " + SC.MIN + " notes au minimum. Joue-la de nouveau.";
      wiz.notes = []; renderSettings(); return;
    }
    wiz.conflict = SC.conflict(n, wiz.replaceId); wiz.step = "confirm"; renderSettings();
  }
  function itemChoices(music) {
    return PT.Catalogue.concat(PT.Store.get("compositions", [])).filter(function (d) { return SC.isMusic(d) === music; });
  }
  function renderSettings() {
    var box = $("sc-box"); box.innerHTML = "";
    if (!wiz) { settingsList(box); return; }
    var cancel = btn("Annuler", function () { wizReset(); renderSettings(); }, "ghost");
    if (wiz.step === "kind") {
      box.appendChild(el("h2", "Créer un raccourci : vers quoi ?"));
      var c = el("div", "", "sc__choices");
      c.appendChild(btn("Musique", function () { wiz = { step: "target", kind: "morceau" }; renderSettings(); }));
      c.appendChild(btn("Exercice", function () { wiz = { step: "target", kind: "exercice" }; renderSettings(); }));
      c.appendChild(btn("Général (dossiers)", function () { wiz = { step: "target", kind: "dossier" }; renderSettings(); }));
      box.appendChild(c); box.appendChild(cancel);
    } else if (wiz.step === "target") {
      var kind = wiz.kind;
      box.appendChild(el("h2", kind === "morceau" ? "Quelle musique ?" : kind === "exercice" ? "Quel exercice ?" : "Quel dossier ?"));
      function choice(list, text, target, titre) { list.appendChild(btn(text, function () { startRecord(SC.findByTarget(target), kind, target, titre); }, "item")); }
      if (kind === "dossier") {
        var list = el("div", "", "sc__choices");
        Object.keys(SC.NAV_LABEL).forEach(function (k) { choice(list, SC.NAV_LABEL[k], { type: "nav", nav: k }, SC.NAV_LABEL[k]); });
        SC.themes().forEach(function (t) { choice(list, "Dossier : " + SC.pretty(t), { type: "theme", theme: t }, SC.pretty(t)); });
        box.appendChild(list);
      } else {
        var items = itemChoices(kind === "morceau");
        if (!items.length) box.appendChild(el("p", kind === "morceau" ? "Aucun morceau disponible : enregistre-en un avec « Composer »." : "Aucun exercice disponible.", "muted"));
        else {
          var q = el("input", "", "searchbox"), res = el("div", "", "sc__results"), what = kind === "morceau" ? "un morceau" : "un exercice";
          q.type = "search"; q.placeholder = "Rechercher " + what + " (nom, thème, niveau)…"; q.setAttribute("aria-label", "Rechercher " + what); q.spellcheck = false;
          var pickItem = function (d) { var t = { type: "item", id: d.id }; startRecord(SC.findByTarget(t), kind, t, d.titre); };
          var draw = function () {
            res.innerHTML = ""; var t = q.value.trim();
            if (!t) { PT.Picker.groups(res, items, { fold: false, open: wizOpen, makeNode: function (d) { return btn(PT.Picker.label(d), function () { pickItem(d); }, "item"); } }); return; }
            var found = PT.Picker.search(items, t);
            if (!found.length) { res.appendChild(el("p", "Aucun résultat pour « " + t + " ».", "muted")); return; }
            found.forEach(function (d, i) { res.appendChild(btn(PT.Picker.pretty(d.theme) + " · " + PT.Picker.label(d), function () { pickItem(d); }, "item item--flat" + (i === 0 ? " is-active" : ""))); });
          };
          q.addEventListener("input", draw);
          q.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); var f = PT.Picker.search(items, q.value.trim()); if (f[0]) pickItem(f[0]); } });
          box.appendChild(q); box.appendChild(res); draw(); setTimeout(function () { q.focus(); }, 0);
        }
      }
      box.appendChild(btn("← Retour", function () { wiz = { step: "kind" }; renderSettings(); }, "ghost"));
    } else if (wiz.step === "record") {
      box.appendChild(el("h2", "Joue ta suite pour : " + SC.label({ kind: wiz.kind, target: wiz.target, titre: wiz.titre })));
      if (wiz.existing) box.appendChild(el("p", "Un raccourci existe déjà pour cette cible (" + seqText(wiz.existing.notes) + ") : la nouvelle suite le remplacera.", "sc__note"));
      box.appendChild(el("p", "Joue de " + SC.MIN + " à " + SC.MAX + " notes. La saisie se termine après une pause de 2 secondes, ou à " + SC.MAX + " notes. Seules les notes comptent.", "muted"));
      box.appendChild(el("p", piano ? "" : "Le piano doit être branché pour enregistrer une suite.", "sc__note sc__note--bad"));
      if (wiz.msg) box.appendChild(el("p", wiz.msg, "sc__note sc__note--bad"));
      var live = el("p", seqText(wiz.notes), "sc__live"); live.id = "sc-live"; box.appendChild(live);
      box.appendChild(cancel);
    } else {   // confirm
      box.appendChild(el("h2", "Cette suite te convient ?"));
      box.appendChild(el("p", seqText(wiz.notes), "sc__live"));
      var acts = el("div", "", "sc__acts");
      if (wiz.conflict) {
        box.appendChild(el("p", "Refusée : cette suite est identique à celle de « " + SC.label(wiz.conflict) + " » ou commence comme elle (ou l’inverse). Choisis-en une autre.", "sc__note sc__note--bad"));
      } else {
        acts.appendChild(btn("Confirmer", function () {
          SC.put(wiz.kind, wiz.target, wiz.titre, wiz.notes, wiz.replaceId);
          scOk = "Raccourci enregistré : " + SC.label({ kind: wiz.kind, target: wiz.target, titre: wiz.titre }) + "."; wizReset(); renderSettings();
        }));
      }
      acts.appendChild(btn("Recommencer", function () { wiz.step = "record"; wiz.notes = []; wiz.msg = ""; wiz.conflict = null; renderSettings(); }, "ghost"));
      acts.appendChild(cancel); box.appendChild(acts);
    }
  }
  function settingsList(box) {
    box.appendChild(el("h2", "Suites de notes"));
    box.appendChild(el("p", "Quand aucune séance n’est lancée, joue une suite de " + SC.MIN + " à " + SC.MAX + " notes pour aller directement quelque part. Seules les notes comptent (ni rythme, ni intensité). Une pause de 2 secondes remet la saisie à zéro. Les suites vers un morceau ou un exercice marchent depuis la liste Morceaux ou Entraînement.", "muted"));
    if (scOk) { box.appendChild(el("p", scOk, "sc__note")); scOk = ""; }
    SC.all().forEach(function (sc) {
      var row = el("div", "", "sc__row"), what = el("div", "", "sc__what"), acts = el("div", "", "sc__acts"), ok = SC.exists(sc);
      what.appendChild(el("strong", SC.label(sc)));
      what.appendChild(el("span", seqText(sc.notes) + (ok ? "" : " · cible supprimée"), "sc__seq"));
      row.appendChild(what); row.appendChild(acts);
      function normal() {
        acts.innerHTML = "";
        if (ok) acts.appendChild(btn("Modifier la suite", function () { startRecord(sc, sc.kind, sc.target, sc.titre); }, "ghost"));
        if (sc.isDefault) { if (sc.overridden) acts.appendChild(btn("Rétablir l’origine", function () { SC.remove(sc.id); renderSettings(); }, "ghost")); }
        else acts.appendChild(btn("Supprimer", function () {
          acts.innerHTML = ""; acts.appendChild(el("span", "Supprimer ce raccourci ?", "msg"));
          acts.appendChild(btn("Supprimer", function () { SC.remove(sc.id); renderSettings(); }));
          acts.appendChild(btn("Annuler", normal, "ghost"));
        }, "ghost"));
      }
      normal(); box.appendChild(row);
    });
    box.appendChild(btn("Créer un raccourci", function () { wiz = { step: "kind" }; renderSettings(); }));
  }

  /* ---------- Piano ---------- */
  PT.MidiInput.on("note", function (e) {
    recNote(e);
    if (e.type === "off") { PT.KeyboardView.release(e.note); PT.Session.release(e.note); return; }
    PT.KeyboardView.press(e.note, e.velocity); homeNote(e);
    var text = PT.Notes.name(e.note) + " · intensité " + e.velocity + " (" + PT.Velocity.levelOf(e.velocity).id + ")";
    var res = PT.Session.press(e);
    if (res && !res.ok) text += " · mauvaise note";
    else if (res && res.note.verdict) text += " · visé " + res.note.target + " · " + VERDICT[res.note.verdict];
    $("hud").textContent = text;
    if (screen === "settings") { if (wiz && wiz.step === "record") wizNote(e); } else navNote(e);
  });
  PT.MidiInput.on("pedal", function (e) { $("pedal").textContent = e.down ? "enfoncée" : "relevée"; });
  function setStatus(on, text) {
    $("status").className = "status " + (on ? "status--on" : "status--off"); $("status-text").textContent = text;
  }
  PT.MidiInput.on("devices", function (list) {
    var c = list.filter(function (d) { return d.state === "connected"; });
    piano = c.length > 0; refreshButtons();
    setStatus(piano, piano ? "Piano connecté" : "Piano déconnecté");
    $("devices").textContent = piano ? "Appareil : " + c.map(function (d) { return d.name; }).join(", ")
                                     : "Vérifie le câble USB et que le clavier est allumé.";
  });
  $("btn-start").addEventListener("click", function () {
    PT.MidiInput.start().then(function () { $("btn-start").textContent = "MIDI activé"; $("btn-start").disabled = true; })
    .catch(function (err) {
      setStatus(false, "MIDI indisponible");
      $("devices").textContent = err && err.message === "unsupported" ? "Ce navigateur ne gère pas le MIDI. Utilise Chrome ou Edge."
        : "Accès MIDI refusé. Autorise-le dans la fenêtre du navigateur, puis réessaie.";
    });
  });

  /* ---------- Métronome : tempo attendu et temps en cours (4 temps) ---------- */
  var metro = { dots: $("metro").querySelectorAll("i"), bpm: $("metro-bpm"), text: "", lit: -2, flash: false };
  function updateMetro(S) {
    var bpm = S ? Math.round(60000 / S.beat) : current && current.tempo ? Math.round(current.tempo * prefs.speed / 100) : 0;
    var text = bpm ? "♩ = " + bpm : "";
    if (text !== metro.text) { metro.text = text; metro.bpm.textContent = text; $("metro").setAttribute("aria-label", bpm ? "Tempo : " + bpm + " battements par minute" : ""); }
    var lit = -1, flash = false;   // pas de pulsation en pause, en attente de la bonne note ou hors séance
    if (S && !S.done && !S.paused && !S.waits) {
      lit = ((Math.floor(S.t / S.beat) % 4) + 4) % 4;
      flash = ((S.t % S.beat) + S.beat) % S.beat < Math.min(120, S.beat * 0.3);   // flash au début de chaque temps = instant où une note sur le temps est à jouer
    }
    if (lit === metro.lit && flash === metro.flash) return;
    metro.lit = lit; metro.flash = flash;
    Array.prototype.forEach.call(metro.dots, function (d, i) { d.classList.toggle("is-lit", i === lit); d.classList.toggle("is-flash", i === lit && flash); });
  }

  /* ---------- Écran éveillé pendant une séance (Screen Wake Lock) ----------
     Verrou demandé tant qu'une séance est lancée ; en pause, il est gardé AWAKE_PAUSE_MS (2 min) puis relâché, et redemandé à la reprise.
     Le navigateur le relâche seul quand l'onglet est masqué : il est redemandé au retour. Sans API (ancien navigateur) : rien ne se passe. */
  var AWAKE_PAUSE_MS = 120000, wake = { lock: null, busy: false, pausedAt: null, retryAt: 0 };
  function wantAwake(now) {
    var S = PT.Session.get();
    if (!S || S.done) { wake.pausedAt = null; return false; }
    if (!S.paused) { wake.pausedAt = null; return true; }
    if (wake.pausedAt === null) wake.pausedAt = now;
    return now - wake.pausedAt < AWAKE_PAUSE_MS;
  }
  function releaseAwake() { var l = wake.lock; wake.lock = null; if (l) l.release().catch(function () {}); }
  function syncAwake(now) {
    if (!navigator.wakeLock) return;
    var want = wantAwake(now) && document.visibilityState === "visible";
    if (!want) { releaseAwake(); return; }
    if (wake.lock || wake.busy || now < wake.retryAt) return;
    wake.busy = true;
    navigator.wakeLock.request("screen").then(function (l) {
      wake.busy = false; wake.lock = l;
      l.addEventListener("release", function () { if (wake.lock === l) wake.lock = null; });
      if (!wantAwake(performance.now())) releaseAwake();   // la séance s'est arrêtée pendant la demande
    }).catch(function () { wake.busy = false; wake.retryAt = now + 5000; });   // refus (économie d'énergie…) : nouvel essai dans 5 s
  }
  document.addEventListener("visibilitychange", function () { syncAwake(performance.now()); });

  /* ---------- Boucle d’animation ---------- */
  var last = performance.now();
  function frame(now) {
    var dt = now - last; last = now;
    var S = PT.Session.get();
    PT.Session.tick(dt);
    syncAwake(now);
    if (S && S.done && S.result) { if (par) S.result.parcours = { palier: par.palier.id, drill: par.drill.id }; PT.Store.addHistory(S.result); showResult(S.result); S.result = null; refreshButtons(); }
    if (screen === "session") updateMetro(PT.Session.get());
    if (screen === "session" && par && par.palier.annote) {   // marque sur le clavier la prochaine touche à jouer
      PT.KeyboardView.hint(PT.Session.pending());
    }
    if (screen === "session") (mode === "partition" ? PT.Score : mode.indexOf("lettres") === 0 ? PT.Staff : PT.Cascade).draw(PT.Session.get(), mode === "lettres-en" ? "en" : "fr");
    requestAnimationFrame(frame);
  }
  render(); refreshButtons(); requestAnimationFrame(frame);
})(window.PT = window.PT || {});

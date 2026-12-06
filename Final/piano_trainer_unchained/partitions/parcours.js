/* Parcours débutant (chantier D) : lire la musique par paliers, d'abord avec le nom des touches sur le clavier,
   puis sur la grille lettrée, puis sur la portée. Les mêmes leçons sont rejouées à chaque palier.
   Données seulement (paliers, leçons) + état d'avancement + affichage du bloc dans Entraînement.
   Dépend de catalogue.js et store.js (chargés avant). */
(function (PT) {
  "use strict";
  var SEUIL = 0.9;   // une étape est validée à 90 % de justesse ou plus (le rythme et l'intensité ne sont pas mesurés)

  // mode : mode de lecture imposé pendant l'étape (identifiant de app.js) ; annote : nom écrit sur les touches du clavier + prochaine touche marquée
  var PALIERS = [
    { id: "annote", titre: "Palier 1 · Clavier annoté", mode: "cascade", annote: true,
      aide: "Le nom de chaque touche blanche est écrit sur le clavier et la prochaine touche à jouer est marquée." },
    { id: "lettres", titre: "Palier 2 · Grille lettrée", mode: "lettres-fr", annote: false,
      aide: "Les notes sont placées sur la portée avec leur nom ; le clavier n’est plus annoté." },
    { id: "portee", titre: "Palier 3 · Portée", mode: "partition", annote: false,
      aide: "Les notes sont lues sur la partition réelle, sans nom écrit." }
  ];
  // Leçons : identifiants du catalogue, de la plus simple à la plus étendue
  var LECONS = ["lecture-do-re-mi-main-droite", "lecture-degres-conjoints", "lecture-do-re-mi-main-gauche", "lecture-cle-de-fa", "lecture-sauts-de-tierce"];

  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
  function drillOf(id) { for (var i = 0; i < PT.Catalogue.length; i++) if (PT.Catalogue[i].id === id) return PT.Catalogue[i]; return null; }
  // Justesse = notes justes / (notes à jouer + fausses notes) : en mode « en attente » toutes les notes finissent par être justes,
  // seules les fausses notes jouées en chemin font baisser le score ; au tempo, les notes manquées comptent aussi (v17)
  function ratio(r) { var n = r && r.total ? r.total + (r.wrong || 0) : 0; return n ? (r.hit || 0) / n : 0; }
  function pct(r) { return Math.round(ratio(r) * 100); }
  function valide(r) { return !!(r && r.parcours && r.total && ratio(r) >= SEUIL); }

  // Étapes validées : « palier|leçon » -> vrai (au moins une séance validée dans l'historique)
  function faites() {
    var out = {};
    PT.Store.get("history", []).forEach(function (r) { if (valide(r)) out[r.parcours.palier + "|" + r.parcours.drill] = true; });
    return out;
  }

  // Étape qui suit celle d'une séance (r.parcours = {palier, drill}) : même palier leçon suivante, puis palier suivant ; null après la dernière
  function suivante(pc) {
    var seq = [];
    PALIERS.forEach(function (p) { LECONS.forEach(function (id) { var d = drillOf(id); if (d) seq.push({ palier: p, drill: d }); }); });
    for (var i = 0; i < seq.length; i++) if (seq[i].palier.id === pc.palier && seq[i].drill.id === pc.drill) return seq[i + 1] || null;
    return null;
  }

  function render(box, open) {
    var done = faites(), total = 0, ok = 0, next = null;
    box.innerHTML = "";
    PALIERS.forEach(function (p) {
      LECONS.forEach(function (id) { if (!drillOf(id)) return; total++; if (done[p.id + "|" + id]) ok++; else if (!next) next = p.id + "|" + id; });
    });
    box.appendChild(el("h2", "Parcours débutant"));
    box.appendChild(el("p", "Les mêmes " + LECONS.length + " leçons en 3 paliers : clavier annoté, grille lettrée, portée. On attend la bonne note, sans mesure du rythme ni de l’intensité. Une étape est validée à " + Math.round(SEUIL * 100) + " % de justesse (notes justes parmi les notes jouées). Rien n’est verrouillé : tu peux commencer où tu veux.", "muted"));
    box.appendChild(el("p", ok + " / " + total + " étapes validées" + (next ? "" : " : parcours terminé."), "parcours__sum"));
    PALIERS.forEach(function (p) {
      var sec = el("div", "", "parcours__palier");
      sec.appendChild(el("h3", p.titre)); sec.appendChild(el("p", p.aide, "muted"));
      LECONS.forEach(function (id) {
        var d = drillOf(id); if (!d) return;
        var key = p.id + "|" + id, isDone = !!done[key], isNext = key === next;
        var b = el("button", "", "item parcours__step" + (isDone ? " is-done" : "") + (isNext ? " is-next" : "")); b.type = "button";
        b.appendChild(el("span", isDone ? "Validé" : isNext ? "À faire" : "À essayer", "parcours__badge"));
        b.appendChild(el("span", d.titre));
        b.addEventListener("click", function () { open(d, p); });
        sec.appendChild(b);
      });
      box.appendChild(sec);
    });
  }

  PT.Parcours = { PALIERS: PALIERS, LECONS: LECONS, SEUIL: SEUIL, render: render, ratio: ratio, suivante: suivante, valide: valide, pct: pct, drillOf: drillOf };
})(window.PT = window.PT || {});

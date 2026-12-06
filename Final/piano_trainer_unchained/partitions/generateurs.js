/* Générateurs d'exercices. Chargé AVANT catalogue.js, ne dépend de rien.
   Fournit PT.Gen :
   - petits outils pour écrire des exercices à la main (seq, zip, nuances, plage) ;
   - technique() : gammes et arpèges dans les 12 tonalités, niveau et tempo calculés par code.
   Notes produites : [note MIDI, durée en temps, nuance facultative]. 60 = Do4. */
(function (PT) {
  "use strict";

  /* ---------- Outils d'écriture à la main ---------- */
  function seq(pitches, dur) {                  // mêmes durées partout
    return pitches.map(function (p) { return [p, dur]; });
  }
  function zip(pitches, durs) {                 // une durée par note
    return pitches.map(function (p, i) { return [p, durs[i]]; });
  }
  function nuances(notes, list) {               // ajoute une nuance à chaque note : nuances(notes, ["p", "p", …])
    return notes.map(function (n, i) { return [n[0], n[1], list[i]]; });
  }
  function plage(a, b) {                        // toutes les notes de a à b (montée ou descente), bornes comprises
    var out = [], step = a <= b ? 1 : -1;
    for (var p = a; p !== b + step; p += step) out.push(p);
    return out;
  }
  function ligne(pitches, dur, last) {          // durée constante, dernière note plus longue
    return pitches.map(function (p, i) { return [p, i === pitches.length - 1 ? last : dur]; });
  }

  /* ---------- Gammes et arpèges, 12 tonalités ---------- */
  var SLUG = ["do", "reb", "re", "mib", "mi", "fa", "fas", "sol", "lab", "la", "sib", "si"];
  var NOM_MAJ = ["Do", "Ré♭", "Ré", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];
  var NOM_MIN = ["Do", "Do♯", "Ré", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "Si♭", "Si"];
  var MAJEUR = [0, 2, 4, 5, 7, 9, 11], HARMONIQUE = [0, 2, 3, 5, 7, 8, 11];
  var ARP_MAJ = [0, 4, 7], ARP_MIN = [0, 3, 7];
  var NOIRE = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };
  // Ordre des tonalités dans chaque famille (liste Entraînement et exercice suggéré à la fin d'une séance).
  // Valeurs = demi-tons au-dessus de Do. Chromatique : Do, Ré♭, Ré… Si. Autre choix possible, le cycle des quintes : [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]
  var ORDRE_TONALITES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var TEMPO = { 2: 66, 3: 80, 4: 96, 5: 112 };   // tempo selon le niveau (critères : voir PIANO_TRAINER_REFERENCE.md)

  function tonique(k) { return k <= 6 ? 60 + k : 48 + k; }   // toniques de Sol3 à Fa♯4 : montées de 2 octaves sans sortir de la portée
  function alterations(steps, k) {                           // nombre de touches noires dans la tonalité
    var seen = {};
    steps.forEach(function (s) { if (NOIRE[(k + s) % 12]) seen[(k + s) % 12] = 1; });
    return Object.keys(seen).length;
  }
  function base(acc) { return acc <= 1 ? 2 : acc <= 3 ? 3 : 4; }
  function montee(steps, octaves, t) {           // de la tonique à la tonique, `octaves` octaves plus haut
    var up = [];
    for (var o = 0; o < octaves; o++) steps.forEach(function (s) { up.push(t + s + 12 * o); });
    up.push(t + 12 * octaves);
    return up;
  }
  function allerRetour(up) { return up.concat(up.slice(0, -1).reverse()); }

  // Chaque famille : notes jouées (steps), tonalité qui fixe la difficulté (tonalite), durées, règle de niveau.
  // Totaux : 16 temps (gammes) ou 8 temps (arpèges), donc des mesures entières en 4/4.
  var FAMILLES = [
    { id: "gamme-majeure-1oct", nom: "Gammes majeures, 1 octave", steps: MAJEUR, tonalite: MAJEUR, oct: 1, dur: 1, fin: 2, noms: NOM_MAJ,
      titre: function (n) { return "Gamme de " + n + " majeur, 1 octave"; }, niveau: base },
    { id: "gamme-majeure-2oct", nom: "Gammes majeures, 2 octaves", steps: MAJEUR, tonalite: MAJEUR, oct: 2, dur: 0.5, fin: 2, noms: NOM_MAJ,
      titre: function (n) { return "Gamme de " + n + " majeur, 2 octaves"; }, niveau: function (a) { return a <= 3 ? 4 : 5; } },
    { id: "gamme-mineure-harmonique", nom: "Gammes mineures harmoniques, 1 octave", steps: HARMONIQUE, tonalite: HARMONIQUE, oct: 1, dur: 1, fin: 2, noms: NOM_MIN,
      titre: function (n) { return "Gamme de " + n + " mineur harmonique, 1 octave"; }, niveau: function (a) { return Math.min(5, base(a) + 1); } },
    { id: "arpege-majeur", nom: "Arpèges majeurs", steps: ARP_MAJ, tonalite: MAJEUR, oct: 1, dur: 1, fin: 2, noms: NOM_MAJ,
      titre: function (n) { return "Arpège de " + n + " majeur"; }, niveau: base },
    { id: "arpege-mineur", nom: "Arpèges mineurs", steps: ARP_MIN, tonalite: HARMONIQUE, oct: 1, dur: 1, fin: 2, noms: NOM_MIN,
      titre: function (n) { return "Arpège de " + n + " mineur"; }, niveau: base }
  ];

  function technique() {
    var out = [];
    FAMILLES.forEach(function (f) {
      var liste = [];
      ORDRE_TONALITES.forEach(function (k) {
        var niv = f.niveau(alterations(f.tonalite, k));
        liste.push({
          id: "technique-" + f.id + "-" + SLUG[k],      // sans niveau : l'identifiant reste stable si les critères changent
          theme: "technique", famille: f.nom, niveau: niv, tempo: TEMPO[niv],
          titre: f.titre(f.noms[k]),
          notes: ligne(allerRetour(montee(f.steps, f.oct, tonique(k))), f.dur, f.fin)
        });
      });
      liste.forEach(function (d) { out.push(d); });   // ordre des tonalités (ORDRE_TONALITES), pas du niveau : « l'exercice suivant » est la tonalité suivante
    });
    return out;
  }

  PT.Gen = { seq: seq, zip: zip, nuances: nuances, plage: plage, ligne: ligne, technique: technique, TEMPO: TEMPO };
})(window.PT = window.PT || {});

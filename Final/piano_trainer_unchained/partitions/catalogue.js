/* Catalogue des contenus. Une entrée = un exercice (drill) ou un morceau. Dépend de generateurs.js (chargé avant).
   Champs : id (stable, sans niveau pour les nouveaux), theme, niveau (1 à 5), tempo (battements par minute),
            titre, notes, famille (facultatif : regroupe les entrées dans la liste, sous un titre repliable).
   notes : liste de [note MIDI, durée en temps, nuance facultative], jouées à la suite. 60 = Do4.
   Durées reconnues par la partition réelle : 0,25 – 0,5 – 0,75 – 1 – 1,5 – 2 – 3 – 4 (mesure 4/4).
   Nuances : pp, p, mp, mf, f, ff (mp si absente).

   Critères des niveaux (aussi affichés dans la liste Entraînement et dans PIANO_TRAINER_REFERENCE.md) :
     1  tempo ≤ 60 ; une main, cinq notes voisines (Do à Sol), degrés conjoints, touches blanches ; noires, blanches, rondes.
     2  tempo 60–72 ; une main à la fois, jusqu'à l'octave, clé de sol ou de fa ; sauts de tierce ou de quarte ; 0 ou 1 altération ; croches.
     3  tempo 72–90 ; registres alternés (clés de sol et de fa) ; 2 ou 3 altérations ; noires pointées ; gammes mineures harmoniques faciles.
     4  tempo 90–110 ; deux octaves ; 4 ou 5 altérations ; doubles croches et syncopes ; sauts de sixte et d'octave.
     5  tempo ≥ 110 ; deux octaves partout ; rythmes mêlés ; nuances de pp à ff.
   Exercices de « toucher_nuances » : la difficulté est l'écart de nuance, donc le tempo reste bas.
   Thème « pedale » : pas encore, la séance ne mesure pas la pédale. */
(function (PT) {
  "use strict";
  var G = PT.Gen, seq = G.seq, zip = G.zip, nuances = G.nuances, plage = G.plage, ligne = G.ligne;

  /* ---------- Technique ---------- */
  var technique = [
    { id: "technique-n1-cinq-doigts",   // identifiant historique : ne pas changer (l'historique s'y réfère)
      theme: "technique", niveau: 1, tempo: 60,
      titre: "Cinq doigts : Do à Sol, montée et descente",
      notes: [[60,1],[62,1],[64,1],[65,1],[67,1],[65,1],[64,1],[62,1],[60,2]] },
    { id: "technique-cinq-doigts-main-gauche", theme: "technique", niveau: 2, tempo: 60,
      titre: "Cinq doigts, main gauche : Do à Sol",
      notes: ligne([48,50,52,53,55,53,52,50,48], 1, 4) },
    { id: "technique-tierces-brisees", theme: "technique", niveau: 2, tempo: 64,
      titre: "Tierces brisées, puis retour par degrés",
      notes: seq([60,64,62,65,64,67,65,69, 67,65,64,62], 1).concat([[60,4]]) },
    { id: "technique-motif-cinq-doigts-decale", theme: "technique", niveau: 3, tempo: 80,
      titre: "Motif à cinq doigts, décalé degré par degré",
      notes: seq([60,62,64,65,67,65,64,62,  62,64,65,67,69,67,65,64,  64,65,67,69,71,69,67,65,  65,67,69,71,72,71,69,67], 0.5).concat([[72,4]]) },
    { id: "technique-chromatique-1oct", theme: "technique", niveau: 4, tempo: 92,
      titre: "Gamme chromatique, 1 octave, montée et descente",
      notes: ligne(plage(60, 72).concat(plage(71, 60)), 0.5, 4) },
    { id: "technique-chromatique-2oct", theme: "technique", niveau: 5, tempo: 110,
      titre: "Gamme chromatique, 2 octaves, montée et descente",
      notes: ligne(plage(60, 84).concat(plage(83, 60)), 0.5, 4) }
  ];

  /* ---------- Accords : notes jouées ensemble, écrites [[notes de l'accord], durée]. En mode « en attente », l'ordre des notes de l'accord est libre. ---------- */
  var ACC = "Accords";
  var accords = [
    { id: "accords-deux-notes-main-droite", theme: "technique", famille: ACC, niveau: 2, tempo: 56,
      titre: "Deux notes ensemble : tierces, main droite",
      notes: [[[60,64],2],[[62,65],2],[[64,67],2],[[65,69],2],[[64,67],2],[[62,65],2],[[60,64],4]] },
    { id: "accords-triades-do-fa-sol", theme: "technique", famille: ACC, niveau: 2, tempo: 56,
      titre: "Triades en position fondamentale : Do, Fa, Sol, Do",
      notes: [[[60,64,67],2],[[65,69,72],2],[[67,71,74],2],[[60,64,67],4]] },
    { id: "accords-renversements-main-droite", theme: "technique", famille: ACC, niveau: 3, tempo: 72,
      titre: "Do, Fa, Sol, Do avec renversements, main droite",
      notes: [[[60,64,67],2],[[60,65,69],2],[[59,62,67],2],[[60,64,67],4]] },
    { id: "accords-main-gauche", theme: "technique", famille: ACC, niveau: 3, tempo: 72,
      titre: "Do, Fa, Sol, Do en accords, main gauche (clé de fa)",
      notes: [[[48,52,55],2],[[48,53,57],2],[[47,50,55],2],[[48,52,55],4]] },
    { id: "accords-deux-mains-basse-accord", theme: "technique", famille: ACC, niveau: 4, tempo: 84,
      titre: "Deux mains ensemble : basse à gauche, accord à droite",
      notes: [[[48,60,64,67],2],[[41,60,65,69],2],[[43,59,62,67],2],[[48,60,64,67],4]] },
    { id: "accords-grille-i-vi-iv-v", theme: "technique", famille: ACC, niveau: 5, tempo: 104,
      titre: "Grille Do, La mineur, Fa, Sol : deux mains, deux fois",
      notes: [[[48,60,64,67],1],[[45,60,64,69],1],[[41,60,65,69],1],[[43,59,62,67],1],
              [[48,60,64,67],1],[[45,60,64,69],1],[[41,60,65,69],1],[[43,59,62,67],1],[[48,60,64,67],4]] }
  ];

  /* ---------- Rythme (mélodies très simples : l'attention va au moment de chaque note) ---------- */
  var rythme = [
    { id: "rythme-pulsation", theme: "rythme", niveau: 1, tempo: 60,
      titre: "Pulsation : huit noires sur Do",
      notes: seq([60,60,60,60,60,60,60,60], 1) },
    { id: "rythme-noires-blanches", theme: "rythme", niveau: 1, tempo: 60,
      titre: "Noires et blanches",
      notes: zip([60,62,64,  64,62,60,  60,64,  60], [1,1,2,  1,1,2,  2,2,  4]) },
    { id: "rythme-croches", theme: "rythme", niveau: 2, tempo: 66,
      titre: "Croches régulières",
      notes: zip([60,62,64,65,67,  67,65,64,62,60,  60,64,62,65,64,67,65,62,  60],
                 [.5,.5,.5,.5,2,   .5,.5,.5,.5,2,    .5,.5,.5,.5,.5,.5,.5,.5,   4]) },
    { id: "rythme-pointees", theme: "rythme", niveau: 3, tempo: 80,
      titre: "Noires pointées et croches",
      notes: zip([60,62,64,65,  67,65,64,62,  60,64,67,64,  60],
                 [1.5,.5,1.5,.5,  1.5,.5,1.5,.5,  1.5,.5,1.5,.5,  4]) },
    { id: "rythme-doubles-croches", theme: "rythme", niveau: 4, tempo: 92,
      titre: "Groupes de quatre doubles croches",
      notes: zip([60,62,64,65,67,65,64,62,  64,65,67,69,71,69,67,65,  72,71,69,67,65,64,62,60,  60],
                 [.25,.25,.25,.25,1,.5,.5,1,  .25,.25,.25,.25,1,.5,.5,1,  .25,.25,.25,.25,1,.5,.5,1,  4]) },
    { id: "rythme-syncopes", theme: "rythme", niveau: 4, tempo: 92,
      titre: "Syncopes : croche, noire, croche",
      notes: zip([60,64,60,62,65,62,  64,67,64,65,69,65,  67,64,60,62,67,62,  60],
                 [.5,1,.5,.5,1,.5,    .5,1,.5,.5,1,.5,    .5,1,.5,.5,1,.5,    4]) },
    { id: "rythme-mixte", theme: "rythme", niveau: 5, tempo: 112,
      titre: "Rythmes mêlés : pointées, croches, doubles croches",
      notes: zip([60,62,64,65,67,69,71,  72,71,69,67,65,64,62,60,  64,67,72,67,65,69,72,69,  67,65,64,62,60],
                 [.75,.25,.5,.5,.5,.5,1,  1.5,.5,.25,.25,.25,.25,.5,.5,  .5,.5,.5,.5,.5,.5,.5,.5,  .75,.25,.75,.25,2]) }
  ];

  /* ---------- Lecture : on lit des notes de plus en plus éloignées, du Do–Sol de la clé de sol aux deux clés ---------- */
  var lecture = [
    { id: "lecture-do-re-mi-main-droite", theme: "lecture", famille: "Parcours débutant", niveau: 1, tempo: 50,
      titre: "Do, Ré, Mi : trois notes, main droite",
      notes: seq([60,62,64,62,  64,62,60,62,  60,62,64,62], 1).concat([[60,4]]) },
    { id: "lecture-do-re-mi-main-gauche", theme: "lecture", famille: "Parcours débutant", niveau: 1, tempo: 50,
      titre: "Do, Ré, Mi : trois notes, main gauche (clé de fa)",
      notes: seq([48,50,52,50,  52,50,48,50,  48,50,52,50], 1).concat([[48,4]]) },
    { id: "lecture-degres-conjoints", theme: "lecture", niveau: 1, tempo: 56,
      titre: "Degrés conjoints, de Do à Sol",
      notes: seq([60,62,64,62,  60,62,64,65,  67,65,64,62], 1).concat([[60,4]]) },
    { id: "lecture-sauts-de-tierce", theme: "lecture", niveau: 2, tempo: 60,
      titre: "Sauts de tierce, clé de sol",
      notes: seq([60,64,67,64,  62,65,69,65,  64,67,71,67], 1).concat([[60,4]]) },
    { id: "lecture-cle-de-fa", theme: "lecture", niveau: 2, tempo: 60,
      titre: "Clé de fa : degrés et tierces",
      notes: seq([48,50,52,50,  48,52,55,52,  55,53,52,50], 1).concat([[48,4]]) },
    { id: "lecture-deux-mains-en-alternance", theme: "lecture", niveau: 3, tempo: 72,
      titre: "Clé de sol puis clé de fa, en alternance",
      notes: seq([72,48,74,50,  76,52,77,53,  79,55,77,53], 1).concat([[72,2],[48,2]]) },
    { id: "lecture-quartes-quintes-octaves", theme: "lecture", niveau: 4, tempo: 92,
      titre: "Sauts de quarte, quinte, sixte et octave",
      notes: seq([60,65,60,67,  62,69,62,74,  64,72,64,76], 1).concat([[60,2],[72,2]]) },
    { id: "lecture-grande-etendue", theme: "lecture", niveau: 5, tempo: 110,
      titre: "Grande étendue, deux clés, notes altérées",
      notes: seq([60,61,60,64,67,66,67,72,  71,70,71,67,64,63,64,60,  48,49,48,52,55,54,55,60,  59,58,59,55,52,51,50,49], 0.5).concat([[48,4]]) }
  ];

  /* ---------- Toucher et nuances : une nuance écrite par note (suivie si l'intensité est réglée sur « Partition ») ---------- */
  var MELODIE = [60,62,64,65,  67,65,64,62,  64,65,67,65,  60];   // 12 noires + une ronde
  var DUREES = [1,1,1,1, 1,1,1,1, 1,1,1,1, 4];
  function toucher(id, niveau, tempo, titre, liste) {
    return { id: id, theme: "toucher_nuances", niveau: niveau, tempo: tempo, titre: titre, notes: nuances(zip(MELODIE, DUREES), liste) };
  }
  function fois(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
  var toucherNuances = [
    toucher("toucher-piano-regulier", 1, 60, "Piano régulier (p)", fois(13, "p")),
    toucher("toucher-forte-regulier", 1, 60, "Forte régulier (f)", fois(13, "f")),
    toucher("toucher-crescendo", 2, 60, "Crescendo : de p à f, par mesure",
      fois(4, "p").concat(fois(4, "mp"), fois(4, "mf"), ["f"])),
    toucher("toucher-decrescendo", 2, 60, "Decrescendo : de f à p, par mesure",
      fois(4, "f").concat(fois(4, "mf"), fois(4, "mp"), ["p"])),
    toucher("toucher-contrastes", 3, 72, "Contrastes : piano puis forte, par mesure",
      fois(4, "p").concat(fois(4, "f"), fois(4, "p"), ["f"])),
    toucher("toucher-accents", 4, 72, "Accent sur le premier temps de chaque mesure",
      ["f","p","p","p", "f","p","p","p", "f","p","p","p", "f"]),
    toucher("toucher-vague", 5, 72, "La vague : de pp à ff et retour",
      ["pp","pp","p","p","mp","mf","f","ff","f","mf","mp","p","pp"])
  ];

  PT.Catalogue = [].concat(technique, G.technique(), accords, rythme, lecture, toucherNuances);
})(window.PT = window.PT || {});

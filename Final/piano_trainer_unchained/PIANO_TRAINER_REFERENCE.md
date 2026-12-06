# Piano Trainer — document de référence

Ce document sert de base au projet : le concept, toutes les idées et envies exprimées, les décisions prises, le plan, et les notions abordées. À mettre à jour à chaque grande étape.

---

## 1. Concept

Un site web (HTML, CSS, JavaScript) qui tourne sur Windows et se connecte en direct au piano pour **vérifier la justesse du jeu** et **apprendre le piano par la pratique**, sans avoir besoin de savoir lire une partition au départ.

La justesse, c'est :
- **la bonne note** jouée (si une partition ou un exercice est prévu) ;
- **l'intensité de l'appui** (la nuance : doux, fort…) ;
- **le rythme** (le moment de l'appui par rapport au moment attendu).

Mode « révision de partition » : on choisit un exercice ou un morceau ; tant que la note exactement attendue n'a pas été jouée, le contenu n'avance pas (mode « en attente »). Le mode « au tempo » fait défiler les notes seules, et le joueur est mesuré.

L'application mesure la performance pendant une session et **historise les statistiques** pour suivre la progression dans le temps.

---

## 2. Matériel et environnement

- **Piano** : Casio Privia PX-S1000 (écrit d'abord « PX-1000 »).
- **Connexion** : câble USB-A vers USB-B (testé, fonctionne). Le port USB du piano envoie des messages MIDI à l'ordinateur.
- **Ordinateur** : portable Windows (Lenovo IdeaPad Slim i3). Ports : USB-C, et USB-A.
- **Navigateur** : Chrome ou Edge (obligatoire pour le MIDI).
- **Bluetooth** : écarté. Le Bluetooth intégré du PX-S1000 sert à l'audio (le son d'un appareil dans les haut-parleurs du piano). L'adaptateur Bluetooth MIDI de Casio (WU-BT10) n'est pas compatible avec ce modèle. Le MIDI en Bluetooth ajoute aussi un délai variable.
- **Exigence de départ** : le moins de latence possible entre l'appui et le signal.

---

## 3. Principe technique

**On capte le MIDI, pas le son.** Pour chaque touche, le piano envoie :
- le numéro de la note (exact, sans analyse audio) ;
- la vélocité de 1 à 127 (l'intensité de l'appui) ;
- le moment de l'appui et du relâchement ;
- les événements de pédale (pédale forte).

Analyser le son demanderait de la détection de hauteur, imprécise et mauvaise avec les accords.

**Choix techniques :**
- **Web MIDI API** : le site lit le piano directement, sans installation.
- **JavaScript sans framework**, scripts classiques (pas de modules) : la page marche en double-cliquant sur `index.html`.
- **Sauvegarde dans le navigateur** (`localStorage`) : préférences, mode de lecture, historique, compositions. Elle reste liée à un navigateur et un ordinateur.
- Le « délai interne du navigateur » affiché mesure seulement le traitement dans la page, pas le délai total entre le doigt et l'écran.

---

## 4. Arborescence actuelle

```
piano-trainer/
├── index.html              Page unique
├── css/style.css           Apparence (clair/sombre)
├── partitions/
│   ├── generateurs.js      Gammes et arpèges des 12 tonalités (niveau et tempo calculés) + outils d’écriture d’exercices (PT.Gen)
│   ├── catalogue.js        Index des contenus : thème, niveau (1–5), tempo, notes (écrits à la main + générés)
│   ├── parcours.js         Parcours débutant : 3 paliers, 5 leçons, avancement (lu dans l’historique), bloc affiché dans Entraînement (PT.Parcours)
│   ├── drills/             Réservé aux exercices, un dossier par thème (non utilisé : les exercices sont dans catalogue.js)
│   └── morceaux_complets/
│       └── morceaux.js     Les morceaux de la bibliothèque : 11 morceaux du domaine public, avec auteur, année, époque, style, niveau (chantier H). Absent de la copie « unchained » (section 15)
├── js/
│   ├── notes.js            Noms des notes, touches noires, plage 88 touches
│   ├── velocity.js         Intensité 1–127 -> nuances (pp…ff)
│   ├── store.js            Sauvegarde navigateur
│   ├── picker.js           Choix d’un exercice/morceau : liste groupée, recherche, champ + panneau
│   ├── library.js          Bibliothèque de morceaux (page Morceaux) : regroupement par époque, auteur ou style, tri, recherche, compositions en haut
│   ├── midi-input.js       Lecture du piano (Web MIDI)
│   ├── keyboard-view.js    Clavier 88 touches à l’écran + positions des touches
│   ├── cascade-view.js     Mode de lecture 1 : cascade (et canvas partagé)
│   ├── staff-view.js       Mode de lecture 2 : grille lettrée (fournit aussi la géométrie de portée partagée)
│   ├── score-view.js       Mode de lecture 3 : partition réelle
│   ├── stats-view.js       Écran des statistiques (accueil) : graphiques canvas lus dans l’historique
│   ├── shortcuts.js        Navigation au piano : suites de notes -> cibles (logique seule)
│   ├── session.js          Moteur de session : jugement des notes, résultat
│   └── app.js              Assemble tout
└── README.md
```

Ordre de chargement : generateurs → catalogue → morceaux → notes → velocity → store → parcours → picker → library → midi-input → keyboard-view → cascade-view → staff-view → score-view → stats-view → shortcuts → session → app.

Clés de sauvegarde : `pt.prefs2` (réglages), `pt.viewMode` (mode de lecture), `pt.history` (historique ; depuis la v16, une séance de parcours porte un champ `parcours: {palier, drill}`), `pt.compositions` (morceaux enregistrés), `pt.shortcuts` (suites de notes de navigation), `pt.morceauxGroupe` (regroupement de la page Morceaux : `epoque`, `auteur` ou `style`), `pt.morceauxTri` (`nom` ou `niveau`).

**Consigne pour tout le projet** : toujours être très clair sur la structure, les langages et l'arborescence des fichiers. Le mode d'emploi des discussions est dans `consignes.md`.

---

## 5. Organisation du contenu

- Dossier `partitions/` avec un **catalogue** (`catalogue.js`) qui recense tout : thème, niveau, tempo, notes, ce qui est mesuré.
- Sous-dossiers : `drills/` (exercices) et `morceaux_complets/`.
- **Thèmes des drills** (vision de professeur de conservatoire, axes mesurables par le logiciel) : technique (gammes, arpèges, accords, indépendance des mains), rythme, lecture (par paliers, du clavier annoté à la portée), toucher et nuances, pédale.
- **Niveaux de 1 à 5**, notés dans le catalogue et non dans le nom des fichiers. Critères écrits (v13), aussi affichés dans la liste Entraînement :

| Niveau | Tempo | Étendue et mains | Tonalités | Rythmes |
|---|---|---|---|---|
| 1 | ≤ 60 | une main, cinq notes voisines (Do à Sol), degrés conjoints | touches blanches | noires, blanches, rondes |
| 2 | 60–72 | une main à la fois, jusqu’à l’octave, clé de sol ou de fa ; sauts de tierce ou de quarte | 0 ou 1 altération | + croches |
| 3 | 72–90 | registres alternés (clés de sol et de fa) | 2 ou 3 altérations | + noires pointées ; gammes mineures harmoniques faciles |
| 4 | 90–110 | deux octaves ; sauts de sixte et d’octave | 4 ou 5 altérations | + doubles croches, syncopes |
| 5 | ≥ 110 | deux octaves partout | toutes (6 altérations comprises) | rythmes mêlés ; nuances de pp à ff |

  Exception : pour « toucher et nuances », la difficulté est l’écart de nuance, donc le tempo reste bas (60 à 72).
  Limite : la colonne « mains » est approchée par l’alternance des registres, car les notes simultanées (deux mains ensemble) viennent avec les accords (chantier E).
- **Niveau d’un morceau (v21)** : mêmes critères que ci-dessus, le plus exigeant compte ; une noire pointée isolée ne fait pas monter d’un niveau (ex. « Ode à la joie », niveau 2). Les silences n’existent pas dans le format : une note tenue absorbe le silence qui suit.
- **Noms de fichiers** sans accents ni espaces.
- **Format d'une note** : `[note MIDI, durée en temps, nuance facultative]` ; un accord s'écrit avec une liste de notes à la place de la note : `[[60,64,67], durée, nuance]` (v20). Un enregistrement libre utilise des événements `{pitch, start, dur, vel}` en millisecondes. **Champs d’un morceau (v21)** : `auteur`, `annee`, `epoque`, `style`, et facultatifs `metre: [3, 4]` (chiffrage, défaut 4/4 ; la partition réelle en tire les barres de mesure et les chiffres) et `anacrouse` (levée, en temps).
- Idée à terme : générer les exercices répétitifs (gammes dans 12 tonalités, etc.) par du code plutôt que de stocker un fichier par variante.
- **Catalogue (v13, v20 : 94 exercices)** : technique 72 (12 écrits dont, depuis la v20, la famille « Accords » de 6 exercices, niveaux 2 à 5 ; 60 générés — ci-dessous, le détail des 6 anciens écrits : cinq doigts main droite et gauche, tierces brisées, motif décalé, chromatique 1 et 2 octaves ; 60 générés), rythme 7, lecture 8 (dont 2 ajoutés en v16 pour le parcours, famille « Parcours débutant » : Do-Ré-Mi main droite et main gauche), toucher et nuances 7. Chaque thème couvre les niveaux 1 à 5. Le **thème « pédale » n’existe pas encore** : la séance ne mesure ni n’attend la pédale ; il viendra avec une mesure de la pédale. Les gammes et arpèges sont générés dans les 12 tonalités par `generateurs.js` (5 familles : gammes majeures 1 et 2 octaves, gammes mineures harmoniques, arpèges majeurs et mineurs). **Ordre (v19)** : dans chaque famille, les exercices sont rangés **par tonalité** (chromatique : Do, Ré♭, Ré, Mi♭, Mi, Fa, Fa♯, Sol, La♭, La, Si♭, Si ; mineures : Do, Do♯, Ré, Mi♭…), et non plus par niveau, pour que « l'exercice suivant » soit la tonalité qui suit ; le niveau reste affiché devant chaque titre. Après Si, la suggestion passe à la famille suivante (Do). Le cycle des quintes est possible en changeant une liste (`ORDRE_TONALITES`, `generateurs.js`). Le niveau d’une tonalité vient de son nombre de touches noires ; les toniques vont de Sol3 à Fa♯4. Identifiants des nouveaux exercices : sans niveau, pour rester stables si les critères évoluent.
- **Import de fichiers (MusicXML, MIDI)** : décision par défaut, **pas dans cette version** ; le catalogue s’écrit à la main ou par générateur. À rouvrir si l'envie d’importer des morceaux revient.
- **Droits d'auteur** : pour des morceaux, privilégier le domaine public (Bach, Beethoven, Satie, Burgmüller) ; les œuvres récentes sont réservées à un usage perso.
- Idée de départ abandonnée : fichiers préfixés par le niveau (`1_accords`) et thèmes comme coordination, dextérité, endurance, envergure. Les thèmes physiques (souplesse, endurance) ne sont pas mesurables par le logiciel.

---

## 6. Interface

### Navigation
- L'**en-tête** sert à la fois de titre et de menu : **Piano**, **Entraînement**, **Morceaux**. L'élément actif est en couleur forte, les autres en gris.
- **Piano** = page d'accueil (test de connexion : note jouée, barre d'intensité, intensité visée, pédale, délai, historique des touches). Elle reste la page d'accueil, et l'interface ne change qu'en la quittant.
- Entraînement et Morceaux ouvrent une liste, puis la séance. Dans Entraînement, un bloc repliable « Critères des niveaux 1 à 5 » précède la liste, et les entrées d’une même **famille** (ex. « Gammes majeures, 1 octave (12) ») sont rangées sous un titre repliable ; les familles ouvertes le restent pendant la visite. Un bandeau affiche « Catégorie : exercice ». On choisit d'abord l'exercice, puis on règle la session.
- Le bouton « Activer le MIDI » n'est que sur l'accueil. Le bouton **Paramètres** (raccourcis au piano, section 9) est aussi sur l'accueil.

### Indicateur de connexion du piano
Dans l'en-tête, toujours visible. Connecté : couleur « on » + icône de prise branchée. Non connecté : couleur « off » + icône de prise barrée. Le texte (« Piano connecté » / « Piano déconnecté ») s'ajoute à la couleur, pour ne pas dépendre de la couleur seule.

### Clavier et zone de lecture
- Le **clavier de 88 touches** est **toujours visible**, fixé en bas de l'écran, sur toutes les pages. Il illumine les touches jouées (bleu pour doux, rouge pour fort).
- Il ne doit jamais passer au-dessus des autres éléments de la page. Sur l'accueil, la page défile derrière lui jusqu'aux statistiques.
- La **zone de lecture** au-dessus du clavier a la même taille et le même emplacement, quel que soit le mode : 300 px de haut depuis la v14 (260 avant). La portée est centrée : deux octaves au-dessus du Do central tiennent, Fa6 compris.
- **Nuance visée** (v14), quand l'intensité est mesurée : cascade = écrite sur la barre ; grille lettrée = sous chaque note ; partition réelle = sous la portée, sur la première note visible puis à chaque changement, comme une nuance écrite.
- **Métronome** (v14), au centre de la ligne de boutons : tempo attendu (♩ = battements par minute, curseur de vitesse compris) et 4 points dont le temps en cours est en demi-teinte ; le premier est plus gros, pour se repérer sans la couleur. Depuis la v15, le point **flashe** (plein, agrandi, 120 ms) au début de chaque temps : c'est l'instant où une note sur le temps touche la ligne de lecture. Il pulse seulement quand le temps avance (pas en pause, pas en mode « en attente »). Il sert aussi de décompte : les 4 temps avant la première note.

### Les 3 modes de lecture
Le choix est mémorisé et reste accessible pendant une session, via un bouton à icône tout à droite de la ligne de boutons de la séance (la liste affiche icône + nom) :
1. **Cascade** (icône : trois rectangles décalés) : les notes tombent au-dessus des touches.
2. **Grille lettrée** (icône « Do4 » en notation française, « C4 » en anglaise) : portée avec clés de sol et de fa, chaque note remplacée par sa lettre ; le temps défile de droite à gauche vers une ligne de lecture.
3. **Partition réelle** (icône : portée de cinq lignes + Do central, tête traversée par sa ligne supplémentaire, hampe à droite) : **fait (v8)**. Grande portée, clés de sol et de fa dessinées en vectoriel, mesure 4/4, têtes pleines ou creuses, hampes, crochets, points, dièses, lignes supplémentaires, barres de mesure, accords simples (une hampe). Limites actuelles : pas de silences, de liaisons, de ligatures ni d’armures ; durée affichée = valeur de note la plus proche (approximative pour les enregistrements) ; testé en rendu automatique, pas encore avec le piano.

### Raccourcis
- **Espace** : démarrer, pause, reprendre.
- **Retour arrière** ou **Échap** : arrêter la session.
- **Entrée** (page Morceaux) : lancer ou terminer un enregistrement.
- Les raccourcis ne s'affichent pas sur les boutons : ils apparaissent en infobulle quand **Alt** est maintenu.

### Réglages de séance
Trois cartes de même hauteur, lignes et curseurs alignés : **Vitesse**, **Rythme**, **Intensité**. Chacune : titre à gauche, éventuellement une liste à droite, curseur en dessous. Depuis la v14 elles sont compactes (environ 5,3 rem ; le clavier fait 8 rem) : égaler la hauteur du clavier n'aurait rien libéré, la place gagnée sert à agrandir la zone de lecture.

---

### Parcours débutant (fait, v16 — chantier D)
Bloc en tête de la liste **Entraînement** (le menu reste à 3 éléments). Les **mêmes 5 leçons** sont lues en **3 paliers** :
1. **Clavier annoté** : mode cascade ; le nom de chaque touche blanche est écrit sur le clavier (le Do porte son octave : Do4) et la prochaine touche à jouer est marquée.
2. **Grille lettrée** : mode grille lettrée (notation française) ; clavier non annoté.
3. **Portée** : mode partition réelle, sans nom écrit.
- **Leçons** (identifiants du catalogue) : Do-Ré-Mi main droite, degrés conjoints Do à Sol, Do-Ré-Mi main gauche (clé de fa), clé de fa (degrés et tierces), sauts de tierce. 15 étapes en tout, ordre : palier 1 (5 leçons), puis palier 2, puis palier 3.
- **Pendant une étape** : le mode de lecture est imposé (le choix de l’utilisateur n’est ni modifié ni mémorisé, il revient en quittant l’étape) ; la séance **attend la bonne note** et ne mesure **ni le rythme ni l’intensité** (cartes Rythme et Intensité grisées) ; la vitesse reste réglable. Le changement de mode reste possible pendant l’étape, sans être mémorisé.
- **Validation** : une étape est **validée à 90 % de justesse ou plus** (au moins une séance). Depuis la v17 (seuil de 90 % validé à l'usage, y compris sur les petites séances), **justesse = notes justes ÷ (notes à jouer + fausses notes)** : en mode « en attente » toutes les notes finissent par être justes, donc l'ancien calcul (notes justes ÷ total) donnait toujours 100 %. Les anciennes séances sont relues avec ce calcul (leur nombre de fausses notes est dans l'historique). L’avancement est lu dans `pt.history` (aucune nouvelle clé) ; le bloc affiche « Validé », « À faire » (la première étape non validée, encadrée) ou « À essayer », et « n / 15 étapes validées ». **Rien n’est verrouillé** (valeur par défaut proposée : on peut commencer à n’importe quel palier).
- Les séances de parcours comptent dans les statistiques (notes justes ; pas de courbe de rythme ni d’intensité).
- **Étape suivante proposée (v17)** : à la fin d'une étape validée (≥ 90 % de justesse), la carte Résultat affiche « Étape suivante : palier · leçon » et un bouton « Passer à l’étape suivante » (touche **Flèche droite**, ou Entrée ; infobulle Alt). L'ordre est celui des 15 étapes (leçons d'un palier, puis palier suivant) ; la suggestion ne tient pas compte des étapes déjà validées plus loin. Après la dernière étape : « Parcours terminé ». Étape non validée : aucune suggestion, on réessaie. **Exercices du catalogue (v18)** : même règle (justesse ≥ 90 %, notes manquées au tempo comptées) ; la carte propose l'exercice qui suit dans la liste Entraînement (même thème, familles regroupées, `PT.Picker.order` ; dans une famille de gammes ou d'arpèges, la tonalité qui suit depuis la v19) ; rien après le dernier exercice du thème. **Morceaux et compositions : jamais de suggestion.**
- Pas encore : raccourci au piano vers le parcours, annotation des touches noires (les leçons n’en utilisent pas), notation anglaise sur le clavier annoté.

---

## 7. Session et mesures

- **Démarrage impossible sans piano branché** (message : « Le piano doit être branché pour démarrer la session. »).
- **Vitesse** : de 50 à 150 % du tempo écrit. Elle agit aussi sur la vitesse de chute ou de défilement.
- **Rythme** : curseur d'exigence de 0 à 5 (0 = non mesuré). Avancée « au tempo » (par défaut, les notes défilent seules) ou « en attente » (le temps s'arrête sur la note attendue).
  - Fenêtre de temps tolérée autour de la note, selon l'exigence 1 à 5 : ±400, 300, 200, 140, 90 ms.
  - Sans mesure du rythme, l'exercice attend toujours la bonne note.
- **Intensité** : curseur d'exigence de 0 à 5 (0 = non mesurée). Par défaut « Partition » : chaque note a sa nuance (mp si la partition n'en indique pas). On peut aussi imposer une nuance fixe.
  - L'intensité visée est un **nombre** : pp 13, p 36, mp 56, mf 76, f 96, ff 117.
  - L'exigence devient la **tolérance d'écart** : ±30, 22, 16, 11, 6 points selon l'exigence 1 à 5.
  - Verdicts : « trop doux », « intensité juste », « trop fort ».
- **Décompte** avant le début : 4 temps au tempo, 1 temps en attente.
- **Fin de session** : après la dernière note, elle attend le relâchement de la note ou la fin de son passage (au tempo).
- **Résultat** : notes justes sur le total, fausses notes, intensité juste (et écart moyen en points), écart moyen de rythme en ms.
- **Historique** : chaque session terminée est enregistrée (date, exercice, options, résultats).

---

## 8. Composer (page Morceaux)

Un bouton **Composer** (touche Entrée) enregistre la suite des notes avec leur début (appui), leur fin (relâchement) et leur intensité. On peut ensuite enregistrer l'enregistrement, qui apparaît dans la liste des morceaux et se joue comme les autres. Piano branché obligatoire. Absent de la page Entraînement.

**Gérer une composition (fait, v10)** : dans la liste Morceaux, chaque composition a trois boutons à icône : **renommer** (crayon, nom édité sur place), **exporter** (avion en papier) et **supprimer** (corbeille, confirmation avant effacement définitif). L'export télécharge un fichier `.json` (`{format: "piano-trainer-composition", version: 1, titre, tempo, events}`, événements `{pitch, start, dur, vel}` en ms). Les séances déjà enregistrées dans l'historique d'une composition supprimée restent dans les statistiques. Pas encore : import d'un fichier exporté, export MIDI.

---

## 9. Navigation au piano (fait, v12)

Quand aucune session n'est lancée, on navigue en **jouant une suite de notes** (4 à 12). Seules les notes comptent, pas le rythme ni l'intensité.
- **Valeurs tranchées (par défaut proposé, à confirmer à l'usage)** : remise à zéro après **2 s** de pause ; **4 à 12 notes** ; message flottant en haut de l'écran pendant la saisie (« Navigation : n notes reconnues → cible » dès la 2e note reconnue, « Raccourci : cible » à l'arrivée).
- **Désactivée** pendant une séance lancée, pendant l'enregistrement de « Composer » et dans la page Paramètres.
- **Par défaut : uniquement des raccourcis vers les dossiers**, valables depuis n'importe quel espace : Accueil = Do5 Sol4 Mi4 Do4 ; Entraînement = Do5 Si4 La4 Sol4 Fa4 Mi4 Ré4 Do4 (l'inverse de la gamme, comme demandé) ; Morceaux = Do4 Mi4 Sol4 Do5. Leur suite est modifiable, avec « Rétablir l'origine ».
- **Cibles possibles** : Accueil, Entraînement, Morceaux ; un dossier de thème (ouvre Entraînement et défile jusqu'au thème ; seuls les thèmes qui ont des exercices sont proposés, donc « rythme », « lecture » et « toucher nuances » sont proposés depuis la v13) ; un exercice (valable depuis Entraînement) ; un morceau ou une composition (valable depuis Morceaux).
- **Règle « deux suites ne commencent pas pareil »** : une suite est refusée si elle est identique à une autre, ou si l'une est le début de l'autre (sinon la plus courte se déclencherait toujours avant). Deux suites qui ne partagent que leur première note sont acceptées.
- **Parcours de création** : Accueil → bouton Paramètres → Créer un raccourci → Musique, Exercice ou Général (dossiers) → choix de la cible (le raccourci existant est signalé et sera remplacé) → jouer la suite (fin après 2 s de pause, ou automatiquement à 12 notes ; moins de 4 notes : on rejoue) → Confirmer ou Recommencer. « Modifier la suite » dans la liste suit le même chemin.
- Une composition supprimée laisse une suite orpheline : signalée « cible supprimée » dans la liste, ignorée pendant le jeu, supprimable.
- Format : `pt.shortcuts = { custom: [{ id, kind: "morceau"|"exercice"|"dossier", target: {type: "nav"|"theme"|"item", …}, titre, notes: [MIDI…] }], overrides: { "def-piano" | "def-entrainement" | "def-morceaux": [MIDI…] } }`.
- Pas encore : export/import des raccourcis, raccourci pour lancer directement la séance (démarrer), indication des notes sur le clavier à l'écran pendant la saisie.

---

## 10. Statistiques (fait, v9)

Un écran **tout en bas de la page d'accueil**, atteint en faisant défiler (d'où le clavier fixé). Il lit l'historique (`pt.history`) pour montrer la progression dans le temps.
- **Période** : 30 derniers jours glissants (fixe). **Filtre** (v14) : un champ de recherche, pas une liste déroulante. Clic = panneau groupé par thèmes repliables, tri par nom ; frappe = résultats (déjà pratiqués d'abord), flèches, Entrée = le premier. Sur la page Piano le curseur y est dès l'arrivée et toute touche tapée y va. Un exercice ou morceau **jamais pratiqué** reste affiché mais n'est pas sélectionnable (message au clic) ; « pratiqué » = au moins une séance dans `pt.history`, à n'importe quelle date. Le même composant sert à l'assistant de raccourcis.
- **Graphiques** (canvas, sans bibliothèque) : justesse (notes justes en %, intensité juste en %) et écart moyen de rythme en ms (plus bas = mieux). Un point par jour = moyenne des séances du jour. Chaque courbe a une couleur **et** une forme de point (rond, carré, triangle).
- Une ligne de résumé donne le nombre de séances et les moyennes de la période (notes et intensité : pondérées par le nombre de notes ; rythme : moyenne des séances).
- Courbe sans donnée (mesure désactivée pendant la séance) : non tracée. Historique vide : message d'invitation.
- Le filtre affiche le **nom actuel** de l'exercice (catalogue ou composition renommée) ; un morceau composé puis supprimé n'est plus sélectionnable, ses séances restent comptées dans « Tous les exercices ».
- **Sauvegarde des séances** : à la fin de chaque séance, un enregistrement est ajouté à `pt.history` dans le `localStorage` du navigateur (date ISO, identifiant et titre, options de rigueur, notes jouées et justes, fautes, intensité juste, écart moyen d'intensité et de rythme). Aucune limite de durée ni de nombre dans le code : l'historique reste tant que les données du site ne sont pas effacées dans le navigateur (en navigation privée : effacé à la fermeture). Il est propre à ce navigateur et à cette adresse de page, sans copie ailleurs. Un export de l'historique est une idée possible.

---

## 11. Plan

**Fait**
1. Connexion MIDI et page de test (câble validé).
2. Mode session : cascade, options de rythme et d'intensité, vitesse, fin de session, résultats, historique enregistré.
3. Navigation (Piano, Entraînement, Morceaux), indicateur de connexion, raccourcis avec infobulle Alt.
4. Composer (enregistrement de morceaux).
5. Grille lettrée (français et anglais).
6. Fusion « version 7 » (stage, clavier bas, cartes de réglages alignées), validée.
7. Partition réelle (mode 3, version 8).
8. Écran des statistiques en bas de l'accueil (version 9).
9. Renommer, exporter et supprimer une composition (version 10).
10. Navigation au piano par suites de notes, page Paramètres > raccourcis (version 12).
11. Vrai catalogue : 86 exercices sur 4 thèmes, niveaux 1 à 5 avec critères, gammes et arpèges générés dans les 12 tonalités, liste à familles repliables (version 13, chantier C).
12. Retours sur la V13 (version 14) : Fa6 visible (zone de lecture 300 px), nuance visée à l'écran, réglages compacts, métronome, recherche d'exercice (statistiques et assistant de raccourcis), exercices jamais pratiqués non sélectionnables.
13. Retour V14 (version 15) : métronome ressenti déphasé ; horloge vérifiée identique pour le métronome et les vues, point du métronome changé en flash au début du temps.

14. Parcours débutant (version 16, chantier D) : 3 paliers (clavier annoté, grille lettrée, portée), 5 leçons, validation à 90 %, 2 exercices ajoutés au catalogue. V15 (métronome) et V16 (parcours) validés avec le piano.
15. Version 17 : étape suivante proposée à la fin d'une étape de parcours validée à 90 % ; justesse recalculée (notes justes parmi les notes jouées).
16. Version 18 : suggestion de l'exercice suivant aussi hors parcours (exercices du catalogue, pas les morceaux), touche Flèche droite.
17. Version 19 : retour V18 (« l'exercice suivant est-il la tonalité qui suit ? » : non, les familles étaient triées par niveau) ; gammes et arpèges rangés par tonalité dans Entraînement, donc dans la suggestion.
18. Version 20 : accords en mode « en attente » (chantier E) : les notes d'un même accord sont acceptées dans n'importe quel ordre ; format `[[notes], durée]` dans les exercices ; accords des enregistrements libres reconnus (≤ 50 ms) ; 6 exercices d'accords ajoutés (famille « Accords »).

19. Version 21 : bibliothèque de morceaux (chantier H, passé avant G : la précision est jugée bien calibrée) : 11 morceaux du domaine public, page Morceaux regroupée par époque, auteur ou style, tri par nom ou niveau, recherche sur l’auteur, compositions toujours en haut ; partition réelle : mesures 3/4 et 3/8, levée.

20. Version 22 (copie « unchained » seulement, section 15) : retour d'essai de l'import MIDI (fonctionnel) ; les 11 morceaux simplifiés, trop courts, sont retirés et remplacés par une sélection de 75 morceaux libres de droits (Pianovera) dans la fenêtre « Ajouter une partition » ; tempo de départ affiché dans l'étiquette grise de chaque morceau ; écran maintenu éveillé pendant une séance, relâché après 2 min de pause.

**En cours**
- Version 22 (unchained) à valider avec le piano et le réseau : la récupération automatique du .mid depuis la sélection marche-t-elle depuis `index.html` ouvert en double-clic (sinon le lien « Télécharger le .mid » + le champ fichier prennent le relais) ? L'écran reste-t-il allumé pendant une longue séance (Chrome ou Edge sous Windows) ? Le niveau estimé des morceaux importés est-il cohérent ?
- Version 21 (version publique) à valider avec le piano : les 11 morceaux sont-ils justes à l’oreille (mélodies saisies de mémoire, voir section 14) ? Les niveaux annoncés conviennent-ils ? Le regroupement par défaut (époque) et le tri par nom conviennent-ils ? Les mesures 3/4 et 3/8 de la partition réelle sont-elles lisibles ?
- Version 20 à valider avec le piano : en « en attente », un accord se valide-t-il quelle que soit la façon de l'attaquer (notes jouées dans le désordre, presque ensemble) ? Les 6 exercices « Accords » sont-ils jouables aux niveaux annoncés ? En « au tempo », une note d'accord un peu décalée est-elle bien jugée ? Un morceau composé avec des accords s'affiche-t-il bien en accord ?

**Validé** : versions 19 (exercices rangés par tonalité), 8 (partition réelle), 9 (statistiques), 12 (navigation au piano), 13 (catalogue), 14 (nuances, métronome, recherche, Fa6), 15 (flash du métronome), 16 (parcours débutant), 17 (étape suivante, justesse) et 18 (suggestion de l'exercice suivant : seul l'ordre des exercices posait problème, corrigé en v19).

**À faire, dans l'ordre proposé**
1. Bibliothèque : plus de morceaux (aucun niveau 5, ni impressionniste, moderne ou jazz pour l’instant), section 14.
2. Partition réelle, suite (silences, ligatures, armures, nuances écrites) ; accords à deux mains avec une hampe par main ; thème « pédale ».
3. Tests sur le long terme : calibrage de l'intensité sur le toucher réel, réglage de la sensibilité du clavier (reporté : la précision est jugée bien calibrée).

---

## 12. Notions abordées

- **MIDI** : protocole qui transmet des événements de jeu (note enfoncée, relâchée, pédale), pas du son.
- **Note-on / note-off** : début et fin d'une note. Un note-on de vélocité 0 compte comme un note-off.
- **Vélocité** : de 1 à 127, la vitesse de l'appui, donc l'intensité. Maximum atteint au piano : 120.
- **Nuances** : pianissimo (pp) 1–25, piano (p) 26–45, mezzo piano (mp) 46–65, mezzo forte (mf) 66–85, forte (f) 86–105, fortissimo (ff) 106–127.
- **Numéro de note MIDI** : 60 = Do4 (Do central), 21 = La0, 108 = Do8 ; un piano de 88 touches va de 21 à 108.
- **Notation française et anglaise** : Do Ré Mi Fa Sol La Si = C D E F G A B. Dièse : ♯.
- **Portée, clés** : cinq lignes ; clé de sol (notes aiguës), clé de fa (notes graves) ; le Do central se place sur une ligne supplémentaire entre les deux portées.
- **Tempo** : battements par minute ; un « temps » dure 60 000 / tempo millisecondes.
- **Mode « au tempo » / « en attente »** : le temps défile seul ou s'arrête sur la note attendue.
- **Fenêtre de tolérance** : marge de temps (ms) ou d'intensité (points) acceptée autour de la valeur visée.
- **Legato / staccato** : durée de la note, mesurable à partir du relâchement.
- **Latence** : délai entre l'appui et le signal ; le câble USB est préférable au Bluetooth.
- **Web MIDI API, localStorage, canvas** : respectivement lecture du piano dans le navigateur, sauvegarde locale et dessin de la cascade et de la grille.
- **Domaine public** : œuvres libres de droits, adaptées à un morceau fourni avec l'application.

---

## 14. Bibliothèque de morceaux (chantier H, fait en v21)

Page **Morceaux** : une barre « Rechercher / Regrouper par / Trier par » au-dessus de la liste.
- **Regroupement** : **époque** (défaut ; groupes dans l’ordre chronologique), **auteur** ou **style** (groupes par ordre alphabétique). Choix mémorisé (`pt.morceauxGroupe`). Chaque morceau affiche, en gris, ce que le titre du groupe ne dit pas (auteur, année, époque, style).
- **Tri dans un groupe** : par **nom** (défaut) ou par **niveau** (puis nom), mémorisé (`pt.morceauxTri`).
- **Compositions de l’utilisateur toujours en haut**, dans « Mes compositions (n) », les plus récentes d’abord (une composition n’a ni auteur ni niveau, donc ni regroupement ni tri). Dans les résultats de recherche aussi, elles passent d’abord.
- **Recherche** : mots dans le désordre, sans accents, sur le titre, l’auteur, l’année, l’époque, le style et le niveau (« beethoven », « baroque », « danse », « niveau 3 »). La même recherche sert aux statistiques et à l’assistant de raccourcis, qui voient donc aussi les auteurs.
- **Listes fermées** (`js/library.js`) : époques = traditionnel, baroque (1600–1750), classique (1750–1820), romantique (1820–1890), impressionniste (1890–1920), moderne (1920–1970), contemporain (depuis 1970) ; styles = chanson et comptine, danse, prélude et étude, pièce et thème d’œuvre, jazz et ragtime, variété et musique de film. Un groupe vide n’est pas affiché ; un morceau sans valeur va dans « Autres ». Les groupes sont dépliés d’emblée jusqu’à 40 morceaux, repliés au-delà.
- **Contenu (v21, 11 morceaux, domaine public ou traditionnels, `partitions/morceaux_complets/morceaux.js`)** : niveau 1 : Mary avait un petit agneau, Au clair de la lune (début), Frère Jacques (début) ; niveau 2 : Ah ! vous dirai-je, maman, Ode à la joie (thème), Jingle Bells (refrain) ; niveau 3 : Menuet en sol (3/4), Greensleeves (3/4, avec levée), Canon en ré (thème et basse, deux mains) ; niveau 4 : Pour Élise (thème, 3/8, mélodie seule), Prélude BWV 846 (4 mesures, main droite). **Ce sont des extraits ou des arrangements simplifiés, saisis de mémoire : à vérifier à l’oreille** (octaves du prélude, fin du menuet, détails de Jingle Bells). Il n’y a pas encore de niveau 5, d’impressionniste, de moderne ni de jazz (Satie, Debussy, Joplin à ajouter une fois leurs notes vérifiées).
- **Copie « unchained »** : les 11 morceaux ci-dessus en ont été retirés en V22 (extraits trop courts pour s'entraîner) ; la bibliothèque se remplit par import de fichiers, avec une sélection de départ (section 15).
- **Ajouter un morceau** : une entrée dans `morceaux.js` (`m(id, niveau, tempo, titre, auteur, année, époque, style, notes, {metre, anacrouse})`). Il apparaît tout seul dans la bibliothèque, les statistiques et les raccourcis.
- **Décisions prises au lancement** (défauts, à confirmer à l’usage) : saisie à la main (pas d’import de fichier dans la version publique) ; 11 morceaux au départ ; époque et style en listes fermées séparées (l’époque dit « quand », le style dit « quoi ») ; regroupement par défaut = époque, tri par défaut = nom.
- **Limites** : la partition réelle dessine un accord à deux mains avec une seule hampe (Canon) ; pas de silences ; le métronome garde 4 points quelle que soit la mesure ; les morceaux sont en mélodie seule ou en deux voix très simples, pas encore à deux mains complètes.

---

## 13. Questions ouvertes

- Bibliothèque (v21) : les mélodies et les niveaux sont-ils justes à l’oreille et au doigt ? Quels morceaux ajouter ensuite (niveau 5, impressionniste, moderne, jazz) ? Faut-il un champ « favori » ou « à travailler » pour retrouver ses morceaux ?
- Parcours débutant : seuil de 90 % (calculé sur les notes jouées depuis la v17) et absence de verrouillage te conviennent-ils à l’usage ? Faut-il d’autres leçons (notes altérées, deux mains ensemble après le chantier E) ?

- Importer un fichier `.json` exporté depuis Morceaux, et/ou exporter en MIDI ? À regrouper avec la question suivante.
- Importer des morceaux : accepter un format de fichier (MusicXML, MIDI) ? Défaut retenu en v13 : non (voir section 5).
- Partition réelle, étapes suivantes : silences, ligatures, armures, nuances écrites ?
- Catalogue : les critères et les niveaux attribués te conviennent-ils à l'usage ? (premier retour attendu après des séances réelles)
- Accords (v20) : l'ordre libre en « en attente » convient-il ? Faut-il une tolérance maximale entre la première et la dernière note d'un accord au tempo (aujourd'hui chaque note a sa fenêtre) ?
- Pédale : quelle mesure (enfoncée au bon moment, relevée à temps) avant d'ouvrir un thème « pédale » ?
- Recherche : ajouter le même champ à la liste Entraînement/Morceaux ? Export de l'historique (fichier .json) pour le garder hors du navigateur ?
- Statistiques, suite possible : choix de la période (7 / 30 / 90 jours, tout) et détail par séance, si l'usage réel le demande.

---

## 15. Version « unchained » (copie personnelle, hors version publique)

Copie de la version publique (V21) avec l'ajout de partitions personnelles dans Morceaux : référence saisie (titre, auteur, année, époque, style, niveau) + fichier MIDI ou MusicXML fourni par l'utilisateur ; le logiciel ne télécharge rien (voir `UNCHAINED.md`). Nouvelle clé de sauvegarde : `pt.imports`. Nouveaux fichiers : `js/unchained.js`, `css/unchained.css`. Le zip s'appelle `piano_trainer_unchained.zip` ; à refaire à chaque version publique.

**Version 22 (unchained)**, d'après les retours d'essai :
- **Import MIDI testé : fonctionnel.**
- **Morceaux simplifiés retirés** : `partitions/morceaux_complets/morceaux.js` supprimé (et sa ligne dans `index.html`). Sans import, la page Morceaux affiche un message qui renvoie vers « Ajouter une partition ». Les historiques et raccourcis qui visaient ces morceaux restent signalés comme cible supprimée.
- **Sélection de morceaux libres de droits** : `js/selection.js` (nouveau, chargé avant `unchained.js`) = 75 références tirées de https://pianovera.com/en/midi/ (domaine public ou Creative Commons, fichiers du Mutopia Project ou CC0) : titre, auteur, année, époque, style, catégorie du site (débutant, intermédiaire, avancé), adresse de la page et du fichier `.mid`. Aucun fichier n'est embarqué. Dans la fenêtre « Ajouter une partition » : bloc repliable avec filtre ; choisir un morceau remplit la fiche (le niveau 1 à 5 reste « estimé d'après le fichier »), affiche les liens « Télécharger le .mid » et « Page du morceau », et **tente de récupérer le fichier tout seul** (`fetch`). Si le site ne l'autorise pas depuis une page locale ou sans connexion, un message l'indique : on télécharge le `.mid` avec le lien puis on le choisit dans le champ fichier. Le lien « Pianovera : MIDI libres de droits » est toujours dans la fenêtre, avec les recherches web et MuseScore.
- **Tempo dans l'étiquette** : chaque ligne de morceau (hors compositions) affiche « ♩ = tempo de départ » avant l'auteur (`PT.Library.detail`). Pour un fichier MIDI sans tempo, 120 est pris par défaut (signalé à l'import) ; MusicXML sans tempo : 100.
- **Écran éveillé** : `js/app.js` (`syncAwake`) demande le verrou d'écran (Screen Wake Lock API) tant qu'une séance est lancée ; en pause il est gardé 2 minutes (`AWAKE_PAUSE_MS`) puis relâché, redemandé à la reprise ; relâché à l'arrêt et à la fin de la séance ; redemandé au retour sur l'onglet (le navigateur le relâche quand l'onglet est masqué). Sans cette API, rien ne change.
- Fichiers touchés : `js/selection.js` (nouveau), `js/unchained.js`, `js/library.js`, `js/app.js`, `css/unchained.css`, `index.html`, `partitions/morceaux_complets/morceaux.js` (supprimé), les trois `.md`.

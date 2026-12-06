# Piano Trainer

Application web pour apprendre le piano en vérifiant en direct la justesse (bonne note, intensité, rythme).
Le piano est lu par MIDI (USB) : aucun son n’est analysé.

## Langages et technologies
- HTML, CSS, JavaScript (sans framework, sans installation, sans serveur)
- Web MIDI API (Chrome ou Edge sous Windows)
- Scripts classiques (pas de modules) : la page marche en double-cliquant sur `index.html`
- Sauvegarde dans le navigateur (localStorage) : réglages, mode de lecture, historique

## Arborescence
```
piano-trainer/
├── index.html              Page unique
├── css/style.css           Apparence (clair/sombre)
├── partitions/
│   ├── generateurs.js      Générateurs : gammes et arpèges dans les 12 tonalités + outils pour écrire des exercices (PT.Gen)
│   ├── catalogue.js        Index des contenus : thème, niveau (1–5), tempo, notes (exercices écrits à la main + générés)
│   ├── parcours.js         Parcours débutant : paliers, leçons, avancement, bloc affiché dans Entraînement (PT.Parcours)
│   ├── drills/             Réservé aux exercices, un dossier par thème (non utilisé : les exercices sont dans catalogue.js)
│   └── morceaux_complets/
│       └── morceaux.js     Morceaux de la bibliothèque (domaine public) : auteur, année, époque, style, niveau (absent de la copie « unchained » depuis la V22)
├── js/
│   ├── notes.js            Noms des notes, touches noires, plage 88 touches
│   ├── velocity.js         Intensité 1–127 -> nuances (pp…ff)
│   ├── store.js            Sauvegarde navigateur (réglages, mode, historique)
│   ├── picker.js           Choix d’un exercice/morceau : liste groupée, recherche, champ + panneau (listes, raccourcis, statistiques)
│   ├── library.js          Page Morceaux : regroupement (époque, auteur, style), tri (nom, niveau), recherche, compositions en haut
│   ├── midi-input.js       Lecture du piano (Web MIDI)
│   ├── keyboard-view.js    Clavier 88 touches à l’écran + positions des touches
│   ├── cascade-view.js     Mode de lecture 1 : cascade (et canvas partagé)
│   ├── staff-view.js       Mode de lecture 2 : grille lettrée (portée, notes en lettres) ; fournit la géométrie de portée partagée
│   ├── score-view.js       Mode de lecture 3 : partition réelle (clés, têtes, hampes, crochets, dièses, accords simples)
│   ├── stats-view.js       Écran des statistiques (accueil) : graphiques canvas lus dans l’historique
│   ├── shortcuts.js        Navigation au piano : suites de notes -> cibles (logique seule, sans DOM)
│   ├── session.js          Moteur de session : jugement des notes, résultat
│   └── app.js              Assemble tout
└── README.md
```
Ordre de chargement : generateurs -> catalogue -> morceaux -> notes -> velocity -> store -> parcours -> picker -> library -> midi-input -> keyboard-view -> cascade-view -> staff-view -> score-view -> stats-view -> shortcuts -> session -> app.

## Session
- Deux mesures, chacune avec un curseur d’exigence de 0 à 5 (0 = mesure désactivée) : rythme (avancée « au tempo » ou « en attente ») et intensité (par défaut « partition » : nuance écrite pour chaque note, mp si absente ; ou nuance fixe).
- Sans mesure du rythme, l’exercice attend toujours la bonne note.
- Commandes : espace = démarrer / pause / reprendre ; retour arrière ou Échap = arrêter ; Alt maintenu = affiche les raccourcis. Démarrage impossible sans piano branché.
- Navigation : en-tête = titre + menu (Piano, Entraînement, Morceaux). « Piano » est l’accueil (test de connexion) ; Entraînement et Morceaux ouvrent la liste, puis la séance. Le clavier à l’écran est toujours en bas de page, dans le flux (il ne passe jamais au-dessus des autres éléments) ; la cascade apparaît juste au-dessus pendant les séances. Sur l’accueil (page longue), il reste collé en bas de la fenêtre en défilant. Notes du catalogue : [note MIDI, durée en temps, nuance facultative]. Les exercices en famille sont rangés sous des titres repliables.
- Chaque session terminée est ajoutée à l’historique (`localStorage`, clé `pt.history`).

- Morceaux : « Composer » (touche Flèche droite ou Entrée) enregistre les notes jouées (début, durée, intensité). Les enregistrements sont sauvegardés dans le navigateur et jouables comme des morceaux (v10 : chaque composition a trois boutons à icône dans la liste : renommer (crayon ; Entrée valide, Échap annule), exporter (avion en papier : télécharge un fichier `.json`), supprimer (corbeille, avec confirmation). Les exercices du catalogue n’ont pas ces boutons).
- Fichier d’export : `{ format: "piano-trainer-composition", version: 1, titre, tempo, events: [{pitch, start, dur, vel}] }`.
- Réglage de vitesse (50–150 % du tempo écrit).

## Partition réelle (v8)
- Dessinée sur le canvas partagé, même zone que les autres modes. Mesure 4/4 fixe ; valeurs de note reconnues : double croche à ronde, avec point. Dièses seulement. Pas encore : silences, liaisons, ligatures, armures, nuances écrites.
- La durée affichée est la valeur de note la plus proche de la durée réelle (approximative pour les morceaux enregistrés avec « Composer »).

## Statistiques (v9)
- Bas de la page d’accueil, atteint en faisant défiler. Lit `pt.history` ; ne modifie rien.
- Période fixe : 30 derniers jours glissants. Filtre : un champ de recherche (voir v14).
- Deux graphiques en canvas (sans bibliothèque) : justesse (notes justes en %, intensité juste en %) et écart moyen de rythme (ms, plus bas = mieux). Un point par jour (moyenne des séances du jour). Courbes distinguées par la couleur ET la forme du point (rond, carré, triangle).
- Le filtre affiche le nom actuel de l’exercice (une composition renommée change aussi dans la liste) ; s’il a été supprimé, le nom noté dans l’historique est conservé.
- Une courbe sans donnée (rythme ou intensité désactivés pendant la séance) n’est pas tracée. Historique vide : message d’invitation.
- Redessiné à chaque retour sur l’accueil, au changement de filtre, au redimensionnement et au changement de thème clair/sombre.

## Version 15 : métronome en flash
- Retour V14 : métronome et passage de la note sur la ligne de lecture semblaient déphasés. Mesure automatique : le métronome et les vues (cascade, grille lettrée, partition) lisent la même horloge `S.t`, l'écart est d'une image (≈ 16 ms) ; aucun décalage de calcul trouvé. Le décalage ressenti venait de l'affichage : le point restait allumé tout le temps, avec une transition de 50 ms, donc le début du temps était peu visible.
- Correction : le point du temps en cours reste en demi-teinte, et **flashe** (plein, agrandi) pendant les 120 ms qui suivent le début de chaque temps, sans transition. Le flash coïncide avec l'instant où une note placée sur le temps touche la ligne de lecture.
- Fichiers touchés : `css/style.css` (`.is-lit`, `.is-flash`), `js/app.js` (`updateMetro`).

## Version 14 : lecture, métronome, recherche
- Zone de lecture de 300 px (au lieu de 260) : la portée est centrée, deux octaves au-dessus du Do central tiennent (jusqu’au Fa6). `Y33 = 166`, `TOP = 53`, `BOT = 17` dans `staff-view.js`.
- Réglages de séance compacts (≈ 5,3 rem de haut ; le clavier garde 8 rem).
- Nuance visée affichée si l’intensité est mesurée (`PT.Session.nuanceOf(note)`) : cascade = sur la barre, grille lettrée = sous la note, partition = sous la portée, sur la première note visible puis à chaque changement.
- Métronome dans la ligne de boutons, au centre : tempo en battements par minute (tient compte du curseur de vitesse) et 4 points, le temps en cours est allumé (le premier point est plus gros). Pas de pulsation en pause ni en mode « en attente ».
- `picker.js` : `groups()` (liste par thème, familles repliables), `search()` (sans accents, mots dans le désordre), `combo()` (champ + panneau).
- Statistiques : champ de recherche à la place de la liste déroulante ; clic = panneau groupé par thèmes repliables, tri par nom ; frappe = résultats (les éléments déjà pratiqués d’abord) ; flèches + Entrée ; Entrée choisit le premier. Un élément jamais pratiqué reste affiché mais n’est pas sélectionnable (message au clic). Pratiqué = au moins une séance dans `pt.history`, à n’importe quelle date.
- Page Piano : curseur dans la recherche à l’arrivée ; toute touche imprimable tapée ailleurs sur la page y va aussi.
- Assistant de raccourcis (Musique, Exercice) : champ de recherche actif d’emblée, liste groupée comme dans Entraînement, Entrée choisit le premier résultat.

## Navigation au piano (v12)
- Quand aucune séance n’est lancée, jouer une suite de 4 à 12 notes mène à une cible. Seules les notes comptent (pas de rythme, pas d’intensité). Une pause de 2 s remet la suite à zéro. Pendant la saisie, un message flottant en haut de l’écran indique le nombre de notes reconnues (et la cible quand elle est unique).
- Désactivée : pendant une séance lancée, pendant « Composer » (enregistrement en cours) et dans la page Paramètres.
- Suites par défaut (dossiers, valables partout) : Accueil = Do5 Sol4 Mi4 Do4 ; Entraînement = Do5 Si4 La4 Sol4 Fa4 Mi4 Ré4 Do4 ; Morceaux = Do4 Mi4 Sol4 Do5. Leur suite est modifiable (bouton « Rétablir l’origine » ensuite), leur cible non.
- Cibles : Accueil / Entraînement / Morceaux, dossier de thème (défile jusqu’au titre du thème), un exercice (valable depuis Entraînement), un morceau ou une composition (valable depuis Morceaux).
- Refus : suite de moins de 4 notes ; suite identique à une autre ou qui commence comme une autre (ou dont une autre commence comme elle). Une cible supprimée (composition effacée) est signalée dans la liste et sa suite est ignorée.
- Création : Accueil > bouton Paramètres > Créer un raccourci > Musique, Exercice ou Général (dossiers) > choix de la cible (le raccourci déjà existant est signalé et sera remplacé) > jouer la suite (fin après 2 s de pause, ou à 12 notes) > Confirmer ou Recommencer.
- Sauvegarde : clé `pt.shortcuts` = `{ custom: [{ id, kind, target, titre, notes }], overrides: { "def-…": notes } }`.

## Catalogue (v13)
- 88 exercices (v16) : technique 66 (6 écrits + 60 générés), rythme 7, lecture 8, toucher et nuances 7. Pas de thème « pédale » : la séance ne mesure pas la pédale. Chaque thème couvre les niveaux 1 à 5.
- `generateurs.js` (chargé avant `catalogue.js`) produit cinq familles dans les 12 tonalités : gammes majeures 1 octave, gammes majeures 2 octaves, gammes mineures harmoniques 1 octave, arpèges majeurs, arpèges mineurs. Niveau et tempo sont calculés : le niveau dépend du nombre de touches noires de la tonalité (0–1, 2–3, 4 et plus) et de l’étendue ; tempo 66, 80, 96, 112 pour les niveaux 2 à 5. Toniques de Sol3 à Fa♯4. Identifiants stables sans niveau (`technique-gamme-majeure-1oct-do`).
- Une entrée peut avoir un champ `famille` : la liste Entraînement la range alors sous un titre repliable « Nom (n) ». Les familles ouvertes restent ouvertes pendant la visite de la page.
- Critères des niveaux 1 à 5 : en tête de `catalogue.js`, dans la liste Entraînement (bloc « Critères des niveaux ») et dans PIANO_TRAINER_REFERENCE.md.
- Chaque exercice est 4/4 en mesures entières (sauf `technique-n1-cinq-doigts`, historique), durées parmi 0,25 – 0,5 – 0,75 – 1 – 1,5 – 2 – 3 – 4. Nuances écrites (pp à ff) suivies quand l’intensité est réglée sur « Partition ».
- Ajouter un exercice : une entrée dans `catalogue.js` (id en minuscules, chiffres et tirets). Un nouveau thème apparaît tout seul dans la liste et dans les dossiers des raccourcis.

## Version 16 : parcours débutant (chantier D)
- Bloc « Parcours débutant » en tête de la liste Entraînement : 5 leçons × 3 paliers (clavier annoté, grille lettrée, portée) = 15 étapes. Données et affichage dans `partitions/parcours.js` ; ouverture, mode imposé et validation dans `js/app.js` (`openParcours`, `endParcours`, `applyParcours`).
- Pendant une étape : mode de lecture du palier (non mémorisé, restauré en sortant), séance « en attente » sans mesure du rythme ni de l’intensité (`rhythmLevel` et `intLevel` forcés à 0 au démarrage), cartes Rythme et Intensité en `inert`.
- Palier 1 : `PT.KeyboardView.annotate(true)` affiche les noms (`.key__lab`) sur les touches blanches, `PT.KeyboardView.hint(note)` marque la prochaine touche (`.key--next`), mis à jour à chaque image dans `frame()`.
- Validation : séance avec `parcours: {palier, drill}` ajoutée à `pt.history` ; validée si notes justes / total ≥ 0,9. Aucune nouvelle clé de sauvegarde.
- Catalogue : 88 exercices (2 nouveaux dans « lecture », famille « Parcours débutant »).
- Fichiers touchés : `index.html`, `css/style.css`, `partitions/catalogue.js`, `partitions/parcours.js` (nouveau), `js/keyboard-view.js`, `js/app.js`.

## Version 17 : étape suivante du parcours
- À la fin d'une étape de parcours validée (justesse ≥ 90 %), la carte Résultat (`#result`) reçoit un bloc `.result__next` : titre de l'étape suivante + bouton « Passer à l'étape suivante » (touche Entrée). Après la dernière étape : « Parcours terminé ».
- `partitions/parcours.js` : `PT.Parcours.suivante({palier, drill})` renvoie `{palier, drill}` de l'étape suivante ou `null` ; `ratio`/`pct`/`valide` calculent désormais la justesse = `hit / (hit + wrong)` (avant : `hit / total`, toujours 100 % en mode « en attente »). Seuil : constante `SEUIL`.
- `js/app.js` : `showResult` (suggestion), `suggestNext`, `clearSugg`, `goNext` ; Entrée gérée dans le `keydown` de la séance. Aucune nouvelle clé de sauvegarde.
- Fichiers touchés : `partitions/parcours.js`, `js/app.js`, `css/style.css`.

## Version 18 : suggestion aussi pour les exercices
- Fin d'un exercice du catalogue avec justesse ≥ 90 % : la carte Résultat propose « Passer à l'exercice suivant » (suivant dans la liste Entraînement, même thème). Aucune suggestion pour les morceaux, les compositions ni après le dernier exercice d'un thème.
- Flèche droite (ou Entrée) active la suggestion affichée, parcours ou exercice (`keydown` de la séance dans `js/app.js` ; ignoré dans un champ de saisie).
- `js/picker.js` : `PT.Picker.order(items)` (ordre d'affichage à plat). `partitions/parcours.js` : `ratio` exposé, justesse = `hit / (total + wrong)`. `js/app.js` : `suggestDrill`, `goNext`.
- Fichiers touchés : `js/app.js`, `js/picker.js`, `partitions/parcours.js`.

## Version 19 : exercices rangés par tonalité
- Retour V18 : l'exercice suggéré après « Gamme de Do majeur » n'était pas la tonalité suivante, car les familles étaient triées par niveau. Elles sont maintenant triées par tonalité : Do, Ré♭, Ré, Mi♭, Mi, Fa, Fa♯, Sol, La♭, La, Si♭, Si (mineures : Do♯ et Sol♯ à la place de Ré♭ et La♭). Le niveau reste affiché devant le titre.
- `partitions/generateurs.js` : liste `ORDRE_TONALITES` (demi-tons au-dessus de Do) ; le tri par niveau est supprimé. Pour le cycle des quintes : `[0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]`. Les identifiants ne changent pas (l'historique et les raccourcis restent valables).
- Les listes à champ de recherche (statistiques, assistant de raccourcis) restent triées par nom.
- Fichier touché : `partitions/generateurs.js`.

## Version 20 : accords en mode « en attente » (chantier E)
- **Format** : dans un exercice, une note peut être un accord : `[[60, 64, 67], durée, nuance]` (les notes de l'accord partagent le même instant). Les exercices en notes simples ne changent pas.
- **En attente** : les notes d'un même accord (même instant) sont acceptées dans n'importe quel ordre ; l'accord est validé quand toutes ses notes sont jouées. Une note étrangère à l'accord, ou une note déjà jouée rejouée, compte comme fausse note. **Au tempo** : déjà valable (chaque note est jugée dans sa fenêtre), inchangé.
- **Enregistrements libres** (Composer) : des notes enfoncées à moins de 50 ms (`CHORD_MS`, `js/session.js`) forment un accord ; leurs débuts sont alignés sur le premier. Conséquence : un morceau composé avec des accords s'affiche maintenant avec une seule hampe et s'attend en ordre libre.
- **Fin de séance** : la séance se termine quand toutes les notes du dernier accord sont relâchées (au tempo : ou à la fin de l'accord).
- **Clavier annoté du parcours** : toutes les touches de l'accord en cours sont marquées (`PT.KeyboardView.hint` accepte une liste ; `PT.Session.pending()` donne les touches à jouer).
- **Catalogue : 94 exercices** (+6, famille « Accords » du thème technique, niveaux 2 à 5) : tierces à deux notes, triades Do-Fa-Sol-Do (position fondamentale, puis renversements), accords main gauche, basse + accord (deux mains ensemble), grille Do-La mineur-Fa-Sol.
- Fichiers touchés : `js/session.js`, `js/keyboard-view.js`, `js/app.js`, `partitions/catalogue.js`.
- Limites : en partition réelle, un accord à deux mains est dessiné avec une seule hampe qui traverse les deux portées ; pas de silences, donc les accords s'enchaînent sans pause ; le niveau 5 n'utilise pas encore de nuances par accord.

## Version 21 : bibliothèque de morceaux (chantier H)
- Page Morceaux : barre de recherche + « Regrouper par » (époque, auteur, style ; défaut époque) + « Trier par » (nom, niveau ; défaut nom). Choix mémorisés : `pt.morceauxGroupe`, `pt.morceauxTri`. Les compositions de l'utilisateur sont toujours en haut (« Mes compositions », récentes d'abord). La recherche porte aussi sur l'auteur, l'année, l'époque et le style (`PT.Picker.search`).
- `js/library.js` : listes fermées `EPOQUES` et `STYLES`, `render`, `bar`, `state`. `js/app.js` : `renderList` (branche Morceaux), `isUserItem`, `saveCompo(fn, clé)` qui envoie l'événement `pt:catalogue-change` (la liste se redessine), `PT.RowActions` (boutons ajoutés à la ligne d'un morceau personnel).
- `partitions/morceaux_complets/morceaux.js` : 11 morceaux du domaine public (niveaux 1 à 4), extraits ou arrangements simplifiés saisis à la main. Champs : `auteur`, `annee`, `epoque`, `style`, et facultatifs `metre` (chiffrage `[3, 4]`) et `anacrouse` (levée en temps).
- Partition réelle : le chiffrage (`metre`) et la levée (`anacrouse`) règlent les barres de mesure (3/4, 3/8…) ; sans eux, 4/4. Le métronome garde 4 points.
- Fichiers touchés : `index.html`, `css/style.css`, `js/app.js`, `js/picker.js`, `js/score-view.js`, `js/library.js` (nouveau), `partitions/morceaux_complets/morceaux.js` (nouveau).

## Version « unchained » (cette copie uniquement)
- Ajout de partitions personnelles (MIDI, MusicXML) dans Morceaux : voir `UNCHAINED.md`. Fichiers : `js/unchained.js`, `css/unchained.css` ; clé de sauvegarde `pt.imports`. Chargé juste avant `app.js`.

## Version 22 (copie « unchained »)
- Les 11 morceaux simplifiés de la V21 sont retirés (`morceaux.js` supprimé, ligne retirée d'`index.html`). Nouvel ordre de chargement : … → session → selection → unchained → app.
- `js/selection.js` (nouveau) : 75 références de morceaux libres de droits (source : https://pianovera.com/en/midi/) proposées dans la fenêtre « Ajouter une partition » ; le `.mid` est récupéré automatiquement si le site l'autorise, sinon téléchargé à la main.
- Page Morceaux : étiquette grise « ♩ = tempo de départ · auteur · année… » (`PT.Library.detail`) ; message d'accueil si la liste est vide.
- Séance : écran maintenu éveillé (`syncAwake` dans `js/app.js`), relâché après 2 minutes de pause. Aucune nouvelle clé de sauvegarde.
- Fichiers touchés : `js/selection.js`, `js/unchained.js`, `js/library.js`, `js/app.js`, `css/unchained.css`, `index.html`.

## À venir
Voir PIANO_TRAINER_REFERENCE.md, section Plan (dont : morceaux regroupés par auteur, style ou époque).

## Mise en page (v7)
- `body` est une colonne de hauteur minimale = fenêtre ; `main` prend la place restante et le `stage` (cascade + clavier, apparence de la v4) est poussé en bas.
- Accueil : `body[data-screen="piano"] .stage` est en `position: sticky; bottom: 0` ; ailleurs il reste dans le flux.
- Cartes de réglages : 3 colonnes de même hauteur, titre + liste à droite, curseur sur une ligne alignée.

# Piano Trainer « unchained » : version personnelle

Copie augmentée de la version publique (ici : **V21** + modifications de la V22 décrites plus bas). Elle ajoute une seule fonction : **ajouter ses propres partitions**, y compris récentes (non libres de droits), pour usage privé. Ne pas diffuser ce zip.

## Ce que ça fait (et ne fait pas)
- Page **Morceaux** > bouton **Ajouter une partition** : on renseigne la **référence** (titre, compositeur ou artiste, année, époque, style, niveau) et on donne le **fichier** de la partition : MIDI (`.mid`), MusicXML (`.musicxml`, `.xml`) ou MusicXML compressé (`.mxl`).
- Le fichier est converti en notes (début, durée, intensité) comme un enregistrement « Composer », puis le morceau rejoint la bibliothèque, avec son auteur, son époque et son style : regroupement, tri, recherche, séances, statistiques et raccourcis au piano marchent comme pour les autres.
- **Le logiciel ne cherche pas seul sur internet** : la page tourne en local, sans serveur, et les sites de partitions n'offrent pas de téléchargement automatique ; les œuvres récentes sont protégées. La fenêtre propose trois liens construits avec la référence saisie (Pianovera, recherche web, MuseScore.com) : on obtient le fichier soi-même, légalement (achat, export de ses propres transcriptions), puis on le dépose.
- **Sélection libre de droits (V22)** : la fenêtre contient aussi une liste de 75 morceaux du domaine public tirée de https://pianovera.com/en/midi/ (`js/selection.js`). Un clic remplit la fiche et tente de récupérer le `.mid` directement ; si le navigateur refuse (le site doit l'autoriser pour une page locale) ou sans connexion, un message le dit et les liens « Télécharger le .mid » et « Page du morceau » servent à le faire à la main.
- Une fois ajouté, un morceau peut être renommé, exporté (`.json`), supprimé, et sa fiche modifiée (bouton « i »).

## Ce qui est lu dans les fichiers
- **MIDI** : notes, durées, intensités, tempo de départ (les changements de tempo sont ignorés après le premier). Les percussions (canal 10) sont ignorées.
- **MusicXML** : hauteurs, durées, accords, notes liées, plusieurs voix et portées, nuances (pp à ff) et tempo de départ. Les reprises ne sont pas déroulées ; les notes d'agrément sont ignorées.
- **Nuances** : si le fichier n'en a pas (ou si elles sont toutes pareilles), toutes les notes sont ramenées à mp ; sinon elles servent de nuance visée quand l'intensité est mesurée.
- **Niveau estimé** (modifiable) : moyenne de quatre repères (étendue, notes simultanées, touches noires utilisées, vitesse). C'est une estimation grossière.
- Limites : 6000 notes par morceau (le navigateur ne garde qu'environ 5 Mo) ; l'affichage « partition réelle » arrondit les durées à la valeur de note la plus proche, sans silences ; un fichier issu d'un jeu humain (non quantifié) s'affiche approximativement.

## Sauvegarde
- Clé `pt.imports` (dans le navigateur, avec les autres clés `pt.`). Elle s'efface si les données du site sont effacées : exporter les morceaux qui comptent.

## Ce que cette copie change par rapport à la version publique
| Fichier | Rôle |
|---|---|
| `js/unchained.js` | nouveau : lecture MIDI / MusicXML / mxl, fenêtre, sélection, sauvegarde `pt.imports` ; chargé juste avant `app.js` |
| `js/selection.js` | nouveau (V22) : 75 références libres de droits (Pianovera) ; chargé juste avant `unchained.js` |
| `css/unchained.css` | nouveau : style de la fenêtre |
| `index.html` | titre, feuille de style, deux scripts ; ligne `morceaux.js` retirée (V22) |
| `partitions/morceaux_complets/morceaux.js` | supprimé (V22) : les 11 morceaux simplifiés étaient trop courts |
| `js/library.js` | V22 : tempo de départ dans l'étiquette de chaque morceau, message de liste vide |
| `js/app.js` | V22 : écran maintenu éveillé pendant une séance (`syncAwake`), relâché après 2 min de pause |
| `UNCHAINED.md` | ce fichier |

Points d'accroche déjà présents dans la version publique (sans effet sans ce fichier) : l'événement `pt:catalogue-change`, la liste `PT.RowActions`, le champ `store` d'un morceau personnel (`js/app.js`).

## Mettre à jour après une nouvelle version publique
Copier `js/unchained.js`, `js/selection.js`, `css/unchained.css`, `UNCHAINED.md` dans la nouvelle version, refaire les lignes d'`index.html` (titre, feuille de style, deux scripts), reporter les deux changements de la V22 si la version publique ne les a pas (`PT.Library.detail` et `syncAwake`), renommer en `piano_trainer_unchained.zip`.

## À tester avec le piano et de vrais fichiers
1. Un `.mid` et un `.musicxml` / `.mxl` de ton choix : le nombre de notes, le tempo et l'étendue annoncés sont-ils plausibles ?
2. Le morceau importé se joue-t-il en « en attente » (accords à deux mains compris) et au tempo ?
3. Le niveau estimé est-il raisonnable ? Les nuances du fichier sont-elles exigeantes (sinon régler l'intensité à 0) ?
4. Testé en rendu automatique avec des fichiers fabriqués (MIDI à 3 pistes, MusicXML à 2 voix avec liaison, .mxl) ; import MIDI confirmé par l'utilisateur sur de vrais fichiers.
5. Sélection (V22) : un clic sur un morceau récupère-t-il le `.mid` tout seul depuis `index.html` ouvert en double-clic ? Sinon, le téléchargement manuel via le lien marche-t-il ? Le tempo affiché dans la liste est-il celui attendu ?
6. Écran éveillé (V22) : lancer une longue séance, laisser l'ordinateur sans toucher : l'écran reste allumé ; après plus de 2 minutes de pause il peut se mettre en veille.

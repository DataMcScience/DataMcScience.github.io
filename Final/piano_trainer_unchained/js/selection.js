/* VERSION UNCHAINED : sélection de morceaux libres de droits proposée dans la fenêtre « Ajouter une partition ».
   Source : https://pianovera.com/en/midi/ (75 morceaux, domaine public ou Creative Commons, fichiers du Mutopia Project ou CC0).
   Ce fichier ne contient que des RÉFÉRENCES (titre, auteur, année, époque, style) et les adresses ; aucun fichier n'est embarqué.
   Entrée : [slug, titre, auteur, année, époque, style, catégorie du site (1 débutant, 2 intermédiaire, 3 avancé), adresse du .mid si elle sort du modèle].
   Page du morceau : https://pianovera.com/en/midi/<slug>/ ; fichier : https://pianovera.com/assets/partitions/<slug>/<slug>.mid
   Le niveau 1 à 5 n'est pas écrit ici : il est estimé d'après le fichier une fois importé (modifiable). Chargé avant unchained.js. */
(function (PT) {
  "use strict";
  var B = "Bach", BE = "Beethoven", CH = "Chopin", DE = "Debussy", GR = "Grieg", JO = "Joplin", MO = "Mozart", SA = "Satie", SC = "Schubert", SU = "Schumann";
  var A = [
    // Débutant (26)
    ["prelude-bwv-846", "Prélude en do majeur BWV 846", "J.-S. Bach", 1722, "baroque", "prelude", 1],
    ["burgmuller-candeur", "La Candeur, op. 100 n° 1", "Burgmüller", 1851, "romantique", "piece", 1],
    ["burgmuller-innocence", "Innocence, op. 100 n° 5", "Burgmüller", 1851, "romantique", "piece", 1],
    ["burgmuller-arabesque", "Arabesque, op. 100 n° 2", "Burgmüller", 1851, "romantique", "piece", 1],
    ["burgmuller-ballade", "Ballade, op. 100 n° 15", "Burgmüller", 1851, "romantique", "piece", 1],
    ["prelude-mi-mineur", "Prélude op. 28 n° 4 en mi mineur", "Chopin", 1839, "romantique", "prelude", 1],
    ["chopin-prelude-7", "Prélude op. 28 n° 7 en la majeur", "Chopin", 1839, "romantique", "prelude", 1],
    ["chopin-prelude-20", "Prélude op. 28 n° 20 en do mineur", "Chopin", 1839, "romantique", "prelude", 1],
    ["mort-d-ase", "La Mort d’Åse (Peer Gynt)", "Grieg", 1875, "romantique", "piece", 1],
    ["sonate-k331-theme", "Sonate K. 331 : thème (Andante grazioso)", "Mozart", 1783, "classique", "piece", 1],
    ["menuet-en-sol", "Menuet en sol majeur BWV Anh. 114", "Petzold (attr. Bach)", 1725, "baroque", "danse", 1],
    ["menuet-sol-mineur", "Menuet en sol mineur BWV Anh. 115", "Petzold (attr. Bach)", 1725, "baroque", "danse", 1],
    ["gymnopedie-1", "Gymnopédie n° 1", "Satie", 1888, "romantique", "piece", 1],
    ["gymnopedie-2", "Gymnopédie n° 2", "Satie", 1888, "romantique", "piece", 1],
    ["gymnopedie-3", "Gymnopédie n° 3", "Satie", 1888, "romantique", "piece", 1],
    ["gnossienne-1", "Gnossienne n° 1", "Satie", 1890, "impressionniste", "piece", 1],
    ["gnossienne-2", "Gnossienne n° 2 (CC BY-SA)", "Satie", 1890, "impressionniste", "piece", 1, "https://pianovera.com/midi/files/gnossienne-2.mid"],
    ["traumerei", "Rêverie (Träumerei)", "Schumann", 1838, "romantique", "piece", 1],
    ["kinderszenen-1", "Scènes d’enfants n° 1", "Schumann", 1838, "romantique", "piece", 1],
    ["gai-laboureur", "Le Joyeux Laboureur (Album pour la jeunesse n° 10)", "Schumann", 1848, "romantique", "piece", 1],
    ["cavalier-sauvage", "Le Cavalier sauvage (Album pour la jeunesse n° 8)", "Schumann", 1848, "romantique", "piece", 1],
    ["melodie-schumann", "Mélodie (Album pour la jeunesse n° 1)", "Schumann", 1848, "romantique", "piece", 1],
    ["beau-danube-bleu", "Le Beau Danube bleu (thème principal)", "J. Strauss II", 1866, "romantique", "danse", 1],
    ["marche-soldats-bois", "Marche des soldats de bois", "Tchaïkovski", 1878, "romantique", "piece", 1],
    ["vieille-chanson-francaise", "Vieille chanson française", "Tchaïkovski", 1878, "romantique", "chanson", 1],
    ["bach-musette", "Musette en ré majeur BWV Anh. 126", "Anonyme (Cahier d’Anna Magdalena)", 1725, "baroque", "danse", 1],
    // Intermédiaire (30)
    ["prelude-bwv-847", "Prélude en do mineur BWV 847", "J.-S. Bach", 1722, "baroque", "prelude", 2],
    ["bach-invention-1", "Invention n° 1 BWV 772", "J.-S. Bach", 1723, "baroque", "piece", 2],
    ["bach-invention-8", "Invention n° 8 BWV 779", "J.-S. Bach", 1723, "baroque", "piece", 2],
    ["sonate-op49-no2-menuet", "Sonate op. 49 n° 2 : Tempo di menuetto", "Beethoven", 1805, "classique", "danse", 2],
    ["sonate-pathetique-adagio", "Sonate « Pathétique » : Adagio cantabile", "Beethoven", 1799, "classique", "piece", 2],
    ["sonate-pathetique-rondo", "Sonate « Pathétique » : Rondo", "Beethoven", 1799, "classique", "piece", 2],
    ["sonate-clair-de-lune-1", "Sonate « Clair de lune » : 1er mouvement", "Beethoven", 1801, "classique", "piece", 2],
    ["fur-elise", "Pour Élise", "Beethoven", 1810, "classique", "piece", 2],
    ["brahms-valse-15", "Valse op. 39 n° 15", "Brahms", 1865, "romantique", "danse", 2],
    ["nocturne-op72-no1", "Nocturne op. 72 n° 1 en mi mineur", "Chopin", 1827, "romantique", "piece", 2],
    ["prelude-goutte-eau", "Prélude « Goutte d’eau » op. 28 n° 15", "Chopin", 1839, "romantique", "prelude", 2],
    ["chopin-prelude-6", "Prélude op. 28 n° 6 en si mineur", "Chopin", 1839, "romantique", "prelude", 2],
    ["arabesque-1-debussy", "Arabesque n° 1", "Debussy", 1891, "impressionniste", "piece", 2],
    ["arabesque-2-debussy", "Arabesque n° 2", "Debussy", 1891, "impressionniste", "piece", 2],
    ["clair-de-lune", "Clair de lune (Suite bergamasque)", "Debussy", 1890, "impressionniste", "piece", 2],
    ["antre-du-roi-de-la-montagne", "Dans l’antre du roi de la montagne", "Grieg", 1875, "romantique", "piece", 2],
    ["peacherine-rag", "Peacherine Rag", "Joplin", 1901, "impressionniste", "jazz", 2],
    ["the-entertainer", "The Entertainer", "Joplin", 1902, "impressionniste", "jazz", 2],
    ["elite-syncopations", "Elite Syncopations", "Joplin", 1902, "impressionniste", "jazz", 2],
    ["pineapple-rag", "Pineapple Rag", "Joplin", 1908, "impressionniste", "jazz", 2],
    ["solace-joplin", "Solace", "Joplin", 1909, "impressionniste", "jazz", 2],
    ["consolation-3", "Consolation n° 3 en ré bémol", "Liszt", 1850, "romantique", "piece", 2],
    ["mendelssohn-gondoliere-op30-no6", "Chanson du gondolier vénitien op. 30 n° 6", "Mendelssohn", 1830, "romantique", "piece", 2],
    ["mozart-fantaisie-re-mineur", "Fantaisie en ré mineur K. 397", "Mozart", 1782, "classique", "piece", 2],
    ["marche-turque", "Marche turque (Rondo alla turca)", "Mozart", 1783, "classique", "danse", 2],
    ["sonata-facile", "Sonate facile K. 545 : 1er mouvement", "Mozart", 1788, "classique", "piece", 2],
    ["sonata-facile-2", "Sonate facile K. 545 : 2e mouvement", "Mozart", 1788, "classique", "piece", 2],
    ["sonata-facile-3", "Sonate facile K. 545 : 3e mouvement", "Mozart", 1788, "classique", "piece", 2],
    ["gnossienne-3", "Gnossienne n° 3", "Satie", 1890, "impressionniste", "piece", 2],
    ["moment-musical-3", "Moment musical n° 3 en fa mineur", "Schubert", 1828, "romantique", "piece", 2],
    // Avancé (19)
    ["rondo-capriccio", "Rondo a capriccio op. 129 (Colère pour un sou perdu)", "Beethoven", 1795, "classique", "piece", 3],
    ["sonate-pathetique-1", "Sonate « Pathétique » : 1er mouvement", "Beethoven", 1799, "classique", "piece", 3],
    ["symphonie-5-beethoven", "Symphonie n° 5 : 1er mouvement (piano)", "Beethoven", 1808, "classique", "piece", 3],
    ["carmen-prelude", "Carmen : Prélude", "Bizet", 1875, "romantique", "piece", 3],
    ["brahms-intermezzo-op118-no2", "Intermezzo op. 118 n° 2 en la majeur", "Brahms", 1893, "romantique", "piece", 3],
    ["nocturne-op9-no2", "Nocturne op. 9 n° 2", "Chopin", 1832, "romantique", "piece", 3],
    ["nocturne-op9-no1", "Nocturne op. 9 n° 1 en si bémol mineur", "Chopin", 1832, "romantique", "piece", 3],
    ["fantaisie-impromptu", "Fantaisie-Impromptu op. 66", "Chopin", 1834, "romantique", "piece", 3],
    ["ballade-1-chopin", "Ballade n° 1 op. 23 en sol mineur", "Chopin", 1835, "romantique", "piece", 3],
    ["nocturne-op27-no2", "Nocturne op. 27 n° 2 en ré bémol", "Chopin", 1836, "romantique", "piece", 3],
    ["valse-minute", "Valse minute op. 64 n° 1", "Chopin", 1847, "romantique", "danse", 3],
    ["jour-de-noces-troldhaugen", "Jour de noces à Troldhaugen op. 65 n° 6", "Grieg", 1896, "romantique", "piece", 3],
    ["maple-leaf-rag", "Maple Leaf Rag", "Joplin", 1899, "impressionniste", "jazz", 3],
    ["magnetic-rag", "Magnetic Rag", "Joplin", 1914, "impressionniste", "jazz", 3],
    ["rachmaninov-prelude-do-diese-mineur", "Prélude en do dièse mineur op. 3 n° 2", "Rachmaninov", 1892, "impressionniste", "prelude", 3],
    ["rachmaninov-prelude-op23-no5", "Prélude en sol mineur op. 23 n° 5", "Rachmaninov", 1903, "impressionniste", "prelude", 3],
    ["marche-militaire", "Marche militaire n° 1", "Schubert", 1818, "classique", "danse", 3, "https://pianovera.com/midi/files/marche-militaire.mid"],
    ["impromptu-op90-3", "Impromptu op. 90 n° 3 en sol bémol", "Schubert", 1827, "romantique", "piece", 3],
    ["impromptu-op90-4", "Impromptu op. 90 n° 4 en la bémol", "Schubert", 1827, "romantique", "piece", 3]
  ];
  var CAT = { 1: "Débutant", 2: "Intermédiaire", 3: "Avancé" };
  PT.Selection = {
    CAT: CAT,
    SITE: "https://pianovera.com/en/midi/",
    list: A.map(function (r) {
      return { slug: r[0], titre: r[1], auteur: r[2], annee: r[3], epoque: r[4], style: r[5], cat: r[6],
               page: "https://pianovera.com/en/midi/" + r[0] + "/",
               midi: r[7] || "https://pianovera.com/assets/partitions/" + r[0] + "/" + r[0] + ".mid" };
    })
  };
})(window.PT = window.PT || {});

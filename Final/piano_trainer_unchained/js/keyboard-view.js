/* Clavier de 88 touches affiché à l’écran. Dépend de notes.js. */
(function (PT) {
  "use strict";
  var keys = {}, geo = {}, root = null, hinted = null;

  function build(container) {
    root = container;
    var whites = 0, total = 52, w = 100 / total;
    for (var n = PT.Notes.FIRST; n <= PT.Notes.LAST; n++) {
      var k = document.createElement("div");
      if (PT.Notes.isBlack(n)) {
        k.className = "key key--black";
        k.style.left = (whites * w - w * 0.3) + "%";
        k.style.width = (w * 0.6) + "%";
      } else {
        k.className = "key key--white";
        k.style.left = (whites * w) + "%";
        k.style.width = w + "%";
        var lab = document.createElement("span"); lab.className = "key__lab";   // nom de la touche, visible seulement quand le clavier est annoté
        lab.textContent = n % 12 === 0 ? PT.Notes.name(n) : PT.Notes.name(n).replace(/\d+$/, ""); k.appendChild(lab);
        whites++;
      }
      container.appendChild(k);
      geo[n] = { left: parseFloat(k.style.left), width: parseFloat(k.style.width) };
      keys[n] = k;
    }
  }

  // Bleu (doux) -> rouge (fort) selon l’intensité
  function press(n, velocity) {
    var k = keys[n]; if (!k) return;
    var t = velocity / 127;
    k.style.background = "hsl(" + Math.round(200 - t * 190) + " 70% " + Math.round(62 - t * 14) + "%)";
  }
  function release(n) {
    var k = keys[n]; if (k) k.style.background = "";
  }

  // Clavier annoté (parcours débutant) : noms sur les touches blanches, et une touche marquée comme « prochaine à jouer »
  function annotate(on) { if (root) root.classList.toggle("keyboard--annot", !!on); }
  function hint(list) {   // une touche, ou la liste des touches d'un accord
    var a = list === undefined || list === null ? [] : [].concat(list), id = a.join(",");
    if (id === hinted) return;
    (hinted ? hinted.split(",") : []).forEach(function (n) { if (keys[n]) keys[n].classList.remove("key--next"); });
    hinted = id;
    a.forEach(function (n) { if (keys[n]) keys[n].classList.add("key--next"); });
  }

  PT.KeyboardView = { build: build, press: press, release: release, annotate: annotate, hint: hint, geometry: function (n) { return geo[n]; } };
})(window.PT = window.PT || {});

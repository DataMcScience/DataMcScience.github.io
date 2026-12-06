/* Noms de notes et touches noires. Dépend de rien. */
(function (PT) {
  "use strict";
  var NAMES = ["Do", "Do♯", "Ré", "Ré♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
  var BLACK = { 1: true, 3: true, 6: true, 8: true, 10: true };

  PT.Notes = {
    FIRST: 21,  // La0, première touche d’un piano 88 touches
    LAST: 108,  // Do8, dernière touche
    // Convention : 60 = Do4 (Do central)
    name: function (n) { return NAMES[n % 12] + (Math.floor(n / 12) - 1); },
    isBlack: function (n) { return !!BLACK[n % 12]; }
  };
})(window.PT = window.PT || {});

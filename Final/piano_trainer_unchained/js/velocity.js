/* Intensité (vélocité MIDI 1–127) -> nuance musicale + verdict. Dépend de rien. */
(function (PT) {
  "use strict";
  var LEVELS = [
    { id: "pp", label: "pianissimo",  min: 1,   max: 25 },
    { id: "p",  label: "piano",       min: 26,  max: 45 },
    { id: "mp", label: "mezzo piano", min: 46,  max: 65 },
    { id: "mf", label: "mezzo forte", min: 66,  max: 85 },
    { id: "f",  label: "forte",       min: 86,  max: 105 },
    { id: "ff", label: "fortissimo",  min: 106, max: 127 }
  ];

  function levelOf(v) {
    for (var i = 0; i < LEVELS.length; i++) {
      if (v >= LEVELS[i].min && v <= LEVELS[i].max) return LEVELS[i];
    }
    return LEVELS[0];
  }

  // Renvoie "low" (trop doux), "ok" (juste) ou "high" (trop fort)
  function judge(v, targetId) {
    var t = null;
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === targetId) t = LEVELS[i];
    if (!t) return null;
    if (v < t.min) return "low";
    if (v > t.max) return "high";
    return "ok";
  }

  PT.Velocity = { LEVELS: LEVELS, levelOf: levelOf, judge: judge };
})(window.PT = window.PT || {});

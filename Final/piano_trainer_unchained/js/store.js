/* Sauvegarde dans le navigateur (localStorage) : préférences, mode de lecture, historique. */
(function (PT) {
  "use strict";
  function get(key, fallback) {
    try {
      var v = localStorage.getItem("pt." + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function set(key, value) {
    try { localStorage.setItem("pt." + key, JSON.stringify(value)); } catch (e) {}
  }
  function addHistory(entry) {
    var h = get("history", []);
    h.push(entry);
    set("history", h);
  }
  PT.Store = { get: get, set: set, addHistory: addHistory };
})(window.PT = window.PT || {});

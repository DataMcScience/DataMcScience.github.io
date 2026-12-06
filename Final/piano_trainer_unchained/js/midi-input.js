/* Lecture du piano via la Web MIDI API (Chrome / Edge). Dépend de rien.
   Événements émis :
     "note"    -> { type: "on"|"off", note, velocity, lag, time }
     "pedal"   -> { value, down }
     "devices" -> [ { id, name, state } ]                                   */
(function (PT) {
  "use strict";
  var access = null;
  var handlers = { note: [], pedal: [], devices: [] };

  function emit(type, payload) {
    handlers[type].forEach(function (fn) { fn(payload); });
  }

  function listInputs() {
    var list = [];
    if (access) access.inputs.forEach(function (i) {
      list.push({ id: i.id, name: i.name, state: i.state });
    });
    return list;
  }

  function onMessage(e) {
    var d = e.data;
    var status = d[0] & 0xf0;
    // Délai entre l’horodatage de l’événement et son traitement par la page
    var lag = performance.now() - e.timeStamp;

    if (status === 0x90 && d[2] > 0) {
      emit("note", { type: "on", note: d[1], velocity: d[2], lag: lag, time: e.timeStamp });
    } else if (status === 0x80 || (status === 0x90 && d[2] === 0)) {
      emit("note", { type: "off", note: d[1], velocity: 0, lag: lag, time: e.timeStamp });
    } else if (status === 0xb0 && d[1] === 64) {
      emit("pedal", { value: d[2], down: d[2] >= 64 });
    }
  }

  function bindInputs() {
    access.inputs.forEach(function (i) { i.onmidimessage = onMessage; });
    emit("devices", listInputs());
  }

  function start() {
    if (!navigator.requestMIDIAccess) {
      return Promise.reject(new Error("unsupported"));
    }
    return navigator.requestMIDIAccess({ sysex: false }).then(function (a) {
      access = a;
      access.onstatechange = bindInputs; // branchement / débranchement à chaud
      bindInputs();
    });
  }

  PT.MidiInput = {
    start: start,
    on: function (type, fn) { handlers[type].push(fn); }
  };
})(window.PT = window.PT || {});

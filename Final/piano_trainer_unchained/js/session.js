/* Moteur de session : suit l’exercice, juge chaque note, calcule le résultat. */
(function (PT) {
  "use strict";
  var TOL_INT   = [0, 30, 22, 16, 11, 6];        // écart d’intensité toléré (points de vélocité), exigence 1 -> 5
  var WINDOW_MS = [0, 400, 300, 200, 140, 90];   // fenêtre de temps autour de la note, exigence 1 -> 5
  var NUANCE = { pp: 13, p: 36, mp: 56, mf: 76, f: 96, ff: 117 }; // valeur visée pour chaque nuance
  var CHORD_MS = 50;   // enregistrement libre : des notes enfoncées à moins de 50 ms les unes des autres forment un accord
  var S = null;

  function next() {
    for (var i = 0; i < S.notes.length; i++) if (S.notes[i].state === "todo") return S.notes[i];
    return null;
  }
  // Accord en cours : la prochaine note à jouer et celles qui sont écrites au même instant (ordre libre)
  function group() {
    var nx = next(), g = [];
    if (!nx) return g;
    S.notes.forEach(function (n) { if (n.state === "todo" && Math.abs(n.time - nx.time) < 1) g.push(n); });
    return g;
  }
  // Dernier accord de l'exercice (une seule note dans le cas général)
  function lastGroup() {
    var t = S.notes[S.notes.length - 1].time;
    return S.notes.filter(function (n) { return Math.abs(n.time - t) < 1; });
  }
  // Intensité visée (nombre) : celle de la note dans la partition (mp par défaut), ou une nuance imposée
  function target(n) {
    if (S.o.target !== "partition") return NUANCE[S.o.target];
    return typeof n.nuance === "number" ? n.nuance : NUANCE[n.nuance || "mp"];
  }

  // o : { rhythmLevel 0-5 (0 = non mesuré), advance, intLevel 0-5 (0 = non mesurée), target }
  function start(drill, o) {
    // Vitesse : 100 = tempo écrit ; plus petit = notes plus lentes
    var scale = 100 / (o.speed || 100), beat = 60000 / drill.tempo * scale, at = 0, notes = [];
    function mk(pitch, time, dur, nuance) {
      return { pitch: pitch, time: time, dur: dur, nuance: nuance, state: "todo",
               vel: null, err: null, verdict: null, target: null, released: false };
    }
    if (drill.events) {   // enregistrement libre : début et durée en ms
      var evs = drill.events.slice().sort(function (a, b) { return a.start - b.start; }), t0 = null, prev = null;
      evs.forEach(function (ev) {
        if (t0 !== null && ev.start - prev <= CHORD_MS) ev = { pitch: ev.pitch, start: t0, dur: ev.dur, vel: ev.vel };   // même accord : même instant
        else t0 = ev.start;
        prev = ev.start; notes.push(mk(ev.pitch, ev.start * scale, ev.dur * scale, ev.vel));
      });
      notes.sort(function (a, b) { return a.time - b.time || a.pitch - b.pitch; });
    } else {              // exercice : suite de [note ou [notes d'un accord], durée en temps, nuance]
      drill.notes.forEach(function (n) {
        (Array.isArray(n[0]) ? n[0] : [n[0]]).forEach(function (p) { notes.push(mk(p, at * beat, n[1] * beat, n[2])); });
        at += n[1];
      });
    }
    var waits = o.rhythmLevel === 0 || o.advance === "wait";
    S = { drill: drill, o: o, notes: notes, beat: beat, waits: waits, paused: false, done: false, result: null,
          t: waits ? -beat : -4 * beat, wrong: 0, win: WINDOW_MS[o.rhythmLevel], tol: TOL_INT[o.intLevel] };
    return S;
  }

  function finish() {
    var hit = 0, iOk = 0, iTot = 0, errSum = 0, errN = 0, devSum = 0;
    S.notes.forEach(function (n) {
      if (n.state !== "hit") return;
      hit++;
      if (n.verdict) { iTot++; devSum += Math.abs(n.vel - n.target); if (n.verdict === "ok") iOk++; }
      if (n.err !== null) { errSum += Math.abs(n.err); errN++; }
    });
    S.done = true;
    S.result = {
      date: new Date().toISOString(), drill: S.drill.id, titre: S.drill.titre,
      options: { rhythmLevel: S.o.rhythmLevel, advance: S.waits ? "wait" : "tempo", intLevel: S.o.intLevel, target: S.o.target },
      total: S.notes.length, hit: hit, wrong: S.wrong, intOk: iOk, intTotal: iTot,
      avgDevInt: iTot ? Math.round(devSum / iTot) : null, avgErrMs: errN ? Math.round(errSum / errN) : null
    };
  }

  function tick(dt) {
    if (!S || S.done || S.paused) return;
    var nx = next();
    if (S.waits) {
      if (nx && S.t + dt > nx.time) S.t = nx.time; else S.t += dt;
    } else {
      S.t += dt;
      S.notes.forEach(function (n) { if (n.state === "todo" && S.t > n.time + S.win) n.state = "miss"; });
    }
    if (!next()) {
      // Fin : dernière note relâchée, ou fin de son passage si le temps défile seul
      var G = lastGroup(), hits = G.filter(function (n) { return n.state === "hit"; }), end = 0;
      G.forEach(function (n) { end = Math.max(end, n.time + n.dur); });
      if ((hits.length && hits.every(function (n) { return n.released; })) || (!S.waits && S.t >= end)) finish();
    }
  }

  // Une touche est enfoncée. Renvoie { ok, note } ou null si aucune session active.
  function press(e) {
    if (!S || S.done || S.paused) return null;
    var m = null, i, n;
    if (S.waits) {   // en attente : les notes d'un même accord sont acceptées dans n'importe quel ordre
      var g = group();
      for (i = 0; i < g.length; i++) if (g[i].pitch === e.note) { m = g[i]; break; }
    }
    else for (i = 0; i < S.notes.length; i++) {
      n = S.notes[i];
      if (n.state === "todo" && n.pitch === e.note && Math.abs(S.t - n.time) <= S.win) { m = n; break; }
    }
    if (!m) { S.wrong++; return { ok: false }; }
    m.state = "hit"; m.vel = e.velocity; m.err = S.waits ? null : S.t - m.time;
    if (S.o.intLevel > 0) {
      m.target = target(m);
      var d = e.velocity - m.target;
      m.verdict = d < -S.tol ? "low" : d > S.tol ? "high" : "ok";
    }
    return { ok: true, note: m };
  }

  function release(note) {
    if (!S || S.done) return;
    lastGroup().forEach(function (n) { if (n.state === "hit" && n.pitch === note) n.released = true; });
  }

  PT.Session = {
    start: start, tick: tick, press: press, release: release,
    pending: function () { return S && !S.done ? group().map(function (n) { return n.pitch; }) : []; },   // touches à jouer maintenant (accord compris)
    pause: function (b) { if (S) S.paused = b; },
    nuanceOf: function (n) { return S && S.o.intLevel > 0 ? PT.Velocity.levelOf(target(n)).id : null; },   // nuance visée (pp à ff), null si l’intensité n’est pas mesurée
    get: function () { return S; },
    stop: function () { S = null; }
  };
})(window.PT = window.PT || {});

/* Der Fahrtenschreiber: zeichnet einen Übergang auf und prüft ihn an fünf Punkten. */
(() => {
  'use strict';

  const { wrapped, trackGrid } = window.Studio;

  const SAMPLE_EVERY = 0.25; // Schläge
  const HAS_BASS = 0.3;
  const GONE = 0.04; // Lautstärke, ab der A als weg gilt
  const ARRIVED = 0.5;
  const LIMITS = { offset: 0.6, mud: 2, bassless: 8, swap: 4, late: 2 }; // Schläge

  function createTripRecorder(trip) {
    let ride = null; // laufende oder letzte Fahrt
    let lastBeat = 0;

    function begin() {
      const startBeat = trip.beatOf('a');
      lastBeat = startBeat;
      ride = {
        startBeat, offset: trip.partOffset(), samples: [], elapsed: 0, mud: 0, bassless: 0, swap: null, carrier: 'a', report: null,
      };
    }

    function takeSample({ levels }) {
      const beat = trip.beatOf('a');
      const passed = trip.isRunning('a') ? Math.max(0, wrapped(beat - lastBeat, trackGrid.totalBeats)) : 0;
      lastBeat = beat;
      ride.elapsed += passed;
      const bass = { a: trip.airOf('a') * levels.a, b: trip.airOf('b') * levels.b };
      const [hasA, hasB] = [bass.a > HAS_BASS, bass.b > HAS_BASS];
      if (hasA && hasB) ride.mud += passed;
      if (!hasA && !hasB) ride.bassless += passed;
      if (hasB && !hasA && ride.carrier === 'a') Object.assign(ride, { carrier: 'b', swap: trip.toEdge() });
      if (hasA && !hasB) ride.carrier = 'a';
      const last = ride.samples.at(-1);
      if (!last || ride.elapsed - last.beat >= SAMPLE_EVERY) ride.samples.push({ beat: ride.elapsed, levels: { ...levels }, bass });
      if (isOver(levels, hasB)) ride.report = judge();
    }

    /** Vorbei ist es, wenn nur noch B zu hören ist, spätestens wenn dabei lange der Bass fehlt. */
    function isOver(levels, hasB) {
      const isAlone = levels.a < GONE && levels.b > ARRIVED;
      return isAlone && (hasB || !trip.isRunning('a') || ride.bassless > LIMITS.bassless);
    }

    function judge() {
      const { offset, mud, bassless, swap, startBeat, elapsed } = ride;
      return [
        { label: 'Wagen an Wagen gestartet', isGood: Math.abs(offset) < LIMITS.offset, hint: 'Starte B genau, wenn bei A ein neuer Wagen beginnt.' },
        { label: 'Nie zwei Elefanten', isGood: mud <= LIMITS.mud, hint: 'Nimm bei B den Bass raus, bevor du ihn laut machst.' },
        { label: 'Nie lange ohne Bass', isGood: bassless <= LIMITS.bassless, hint: 'Gib B den Bass, sobald A ihn verliert.' },
        { label: 'Bass am Wagenanfang getauscht', isGood: swap !== null && Math.abs(swap) <= LIMITS.swap, hint: 'Tausch den Bass, wenn der neue Wagen beginnt.' },
        { label: 'A war rechtzeitig weg', isGood: startBeat + elapsed <= trackGrid.totalBeats + LIMITS.late, hint: 'Starte B gleich beim nächsten Wagen und blende A aus, bevor sein letzter vorbei ist.' },
      ];
    }

    /** In jedem Bild aufrufen. Eine Fahrt beginnt, sobald beide laufen, und endet, wenn nur noch B zu hören ist. */
    function update(heard) {
      const isPair = trip.isRunning('a') && trip.isRunning('b');
      if (isPair && !ride) begin();
      if (!ride || ride.report) return;
      if (!trip.isRunning('b')) ride = null; // B wurde wieder angehalten, also neuer Versuch
      else takeSample(heard);
    }

    return {
      update,
      reset() { ride = null; },
      /** Die fertige Fahrt mit Bericht, sonst `null`. */
      get finished() { return ride?.report ? ride : null; },
    };
  }

  window.Studio.createTripRecorder = createTripRecorder;
})();

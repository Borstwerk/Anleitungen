/*
 * Die Aufnahmekabine als Rechenmodell: Abstand, Raum, Popschutz und Gain ergeben eine Aufnahme und ein Urteil.
 * Die Zahlen sind so gewählt, dass die Unterschiede klar hörbar sind. Es sind keine Messwerte.
 */
(() => {
  'use strict';

  const { LENGTH, RATE } = window.Studio.phraseFormat;

  const LIMITS = { distance: { min: 3, max: 100 }, gain: { min: -24, max: 30 } };
  const GOOD = { distance: 18, gain: 0, hasFoam: true, hasFilter: true };
  const PRESETS = {
    good: { label: 'Gut', settings: GOOD },
    far: { label: 'Zu weit weg', settings: { ...GOOD, distance: 85, gain: 13, hasFoam: false } },
    quiet: { label: 'Zu leise', settings: { ...GOOD, gain: -24 } },
    loud: { label: 'Übersteuert', settings: { ...GOOD, gain: 24 } },
    room: { label: 'Kahles Zimmer', settings: { ...GOOD, distance: 40, gain: 6, hasFoam: false } },
    pop: { label: 'Ohne Popschutz', settings: { ...GOOD, distance: 9, gain: -7, hasFilter: false } },
  };

  /** Zielbereich der lautesten Stelle in dB, eine Faustregel. */
  const TARGET = { low: -18, high: -6 };
  const PEAK_AT_GOOD = 10 ** (-12 / 20);
  const HISS = 0.0016; // Eigenrauschen der Elektronik, unabhängig vom Gain
  const ROOM_NOISE = 0.0007; // Straße, Lüfter, Kühlschrank: wird mit dem Gain lauter
  const ROOM_SHARE = { bare: 0.3, foam: 0.045 };
  const NEAR = 14; // Zentimeter. Darunter betont das Mikrofon die Bässe.
  const POP_REACH = 13;
  const POP_LEVEL = 1.5;
  const FILTER_LEAK = 0.04;
  const PLAYBACK = { energy: 0.13, peak: 0.92 };

  const toDecibels = (value) => 20 * Math.log10(Math.max(value, 1e-5));

  /** Anteile der Bestandteile bei einer Einstellung. */
  function weigh({ distance, gain, hasFoam, hasFilter }) {
    const amplification = PEAK_AT_GOOD * 10 ** (gain / 20);
    const direct = GOOD.distance / distance; // Doppelter Abstand, halber Pegel
    const reach = distance < 45 ? Math.min((POP_REACH / distance) ** 1.6, 2.2) : 0;
    return {
      amplification,
      direct,
      boom: direct * Math.max(0, 1 - distance / NEAR) * 2.2,
      room: hasFoam ? ROOM_SHARE.foam : ROOM_SHARE.bare,
      pop: reach * POP_LEVEL * (hasFilter ? FILTER_LEAK : 1),
    };
  }

  /**
   * @param {object} phrase Bestandteile aus phrase.js
   * @returns {{ recorded: Float32Array, audible: Float32Array, peak: number, clippedShare: number }}
   *   `recorded` ist die Datei auf der Festplatte, `audible` dieselbe Aufnahme auf übliche Lautstärke gebracht
   */
  function createTake(phrase, settings) {
    const { amplification, direct, boom, room, pop } = weigh(settings);
    const roomTone = settings.hasFoam ? phrase.softRoom : phrase.bareRoom;
    const recorded = new Float32Array(LENGTH);
    let peak = 0;
    let clipped = 0;
    let energy = 0;
    for (let i = 0; i < LENGTH; i++) {
      const air = direct * phrase.voice[i] + boom * phrase.body[i] + room * roomTone[i] + pop * phrase.pop[i]
        + ROOM_NOISE * (Math.random() * 2 - 1) / PEAK_AT_GOOD;
      const value = air * amplification + HISS * (Math.random() * 2 - 1);
      const size = Math.abs(value);
      if (size > peak) peak = size;
      if (size > 1) clipped += 1;
      // Über 0 dB gibt es keine Zahlen mehr, der Wandler schneidet ab.
      recorded[i] = size > 1 ? Math.sign(value) : value;
      energy += recorded[i] * recorded[i];
    }
    const makeup = Math.min(PLAYBACK.energy / Math.sqrt(energy / LENGTH), PLAYBACK.peak / Math.min(peak, 1));
    return { recorded, audible: recorded.map((value) => value * makeup), peak: toDecibels(peak), clippedShare: clipped / LENGTH };
  }

  /** Urteil über den Pegel allein, auch für den Test mit dem eigenen Mikrofon. */
  function judgeLevel(peak) {
    if (peak >= -0.1) return { mood: 'bad', title: 'Übersteuert', text: 'Die Spitzen sind abgeschnitten. Das lässt sich nicht reparieren. Gain deutlich runter.' };
    if (peak > TARGET.high) return { mood: 'fair', title: 'Knapp', text: 'Kaum Luft nach oben. Etwas weniger Gain, denn beim Singen wirst du lauter als im Test.' };
    if (peak >= TARGET.low) return { mood: 'good', title: 'Guter Pegel', text: 'Genug Abstand nach oben und deutlich über dem Rauschen.' };
    if (peak >= -27) return { mood: 'fair', title: 'Etwas leise', text: 'Geht noch. Mit mehr Gain liegt die Stimme weiter über dem Rauschen.' };
    return { mood: 'bad', title: 'Zu leise', text: 'Beim Lautermachen kommt das Rauschen mit hoch.' };
  }

  /** Das Wichtigste zuerst: Übersteuern zerstört die Aufnahme, der Rest färbt sie. */
  function judge(settings, { peak }) {
    const { direct, room, pop } = weigh(settings);
    if (peak >= -0.1) return judgeLevel(peak);
    if (pop > 0.55 * direct) return { mood: 'bad', title: 'Es ploppt', text: 'Bei jedem P trifft Luft das Mikrofon. Popschutz davor oder leicht daran vorbei singen.' };
    if (room > 0.45 * direct) return { mood: 'bad', title: 'Klingt nach Zimmer', text: 'Der Raum ist fast so laut wie die Stimme. Näher heran oder den Raum dämpfen.' };
    if (peak < -27) return judgeLevel(peak);
    if (settings.distance < 8) return { mood: 'fair', title: 'Dumpf', text: 'So nah betont das Mikrofon die Bässe. Eine Handbreit Abstand klingt natürlicher.' };
    if (room > 0.2 * direct) return { mood: 'fair', title: 'Etwas hallig', text: 'Schaumstoff, Decken oder ein voller Kleiderschrank schlucken den Hall.' };
    if (peak < TARGET.low || peak > TARGET.high) return judgeLevel(peak);
    return { mood: 'good', title: 'Gute Aufnahme', text: 'Trocken, klar und mit Luft nach oben. Hall kannst du später dazugeben.' };
  }

  window.Studio.booth = { LIMITS, GOOD, PRESETS, TARGET, RATE, createTake, judge, judgeLevel, toDecibels };
})();

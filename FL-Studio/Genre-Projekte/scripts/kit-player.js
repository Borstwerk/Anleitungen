/*
 * Übersetzt einen Bausatz in Töne. Eine Mischung sagt, was erklingt:
 * Drums, Noten, Klänge und Tempo dürfen dabei aus verschiedenen Bausätzen stammen.
 */
(() => {
  'use strict';

  const { kits, kitRules, kitSounds } = window.Studio;
  const { LENGTH } = kitRules;

  const VELOCITY = { '.': 0, g: 0.35, x: 0.7, X: 1 };
  const FULL_SWING = 0.33; // wie in „Beats und Drums“: Bei 100 % kommt jede zweite Sechzehntel ein Drittel Schritt später.
  const SNARE_SHIFT = 0.14; // Schritte, die eine Lo-Fi-Snare hinter dem Raster liegt
  const HUMAN = { timing: 0.009, level: 0.18 };
  const STRUM = 0.028; // Sekunden zwischen zwei Akkordtönen
  const VINYL_CUTOFF = 1700;
  const OPEN_HAT_DECAY = 0.45;
  const LAST_MOMENT = 0.02; // Was am Ende der vier Takte aufhört, endet knapp davor, damit die Wiederholung neu anschlägt.
  const TONE_ROLES = ['chords', 'bass', 'melody'];

  /**
   * @param {{ drums, notes, sounds, feel }} sources Name des Bausatzes für jede Rolle
   * @param {string[]} [only] Spuren, auf die sich die Mischung beschränkt. Ohne Angabe klingt alles.
   */
  function createMix(sources, only) {
    const from = Object.fromEntries(Object.entries(sources).map(([role, name]) => [role, kits[name]]));
    const isUsed = (name) => !only || only.includes(name);
    const layersOf = (kit, roles) => Object.entries(kit.layers).filter(([name, { role }]) => roles.includes(role) && isUsed(name));
    const drumLayers = layersOf(from.drums, ['drums']);
    const rolls = drumLayers.find(([, { effect }]) => effect === 'rolls')?.[1];
    const drums = drumLayers.filter(([, { pattern }]) => pattern).map(([name, { voices, pattern }]) => ({
      name, voices, pattern, rolls: rolls?.target === name ? rolls.at : {},
    }));
    const tones = layersOf(from.notes, TONE_ROLES).map(([name, { role, notes, isStrummed }]) => {
      const { sound } = Object.values(from.sounds.layers).find((layer) => layer.role === role);
      return { id: `${sources.notes}/${name}/${sound}`, name, sound, isStrummed, events: eventsOf(notes) };
    });
    const effects = new Set([...layersOf(from.sounds, ['sound']), ...layersOf(from.feel, ['feel'])].map(([, { effect }]) => effect));
    return { tempo: from.feel.tempo, swing: from.feel.swing, drums, tones, effects };
  }

  /** Bausatz bis zu einem Schritt. */
  const mixUntil = (name, step) => createMix(allFrom(name), kitRules.layersUntil(kits[name], step));
  const allFrom = (name) => ({ drums: name, notes: name, sounds: name, feel: name });

  /** Anschlagen und Loslassen in zeitlicher Reihenfolge. */
  function eventsOf(notes) {
    return notes.flatMap(([start, length, pitch]) => [pitch].flat().flatMap((note, voice) => [
      { at: start, until: start + length, isOn: true, note, voice },
      { at: Math.min(start + length, LENGTH - LAST_MOMENT), isOn: false, note, voice },
    ])).sort((a, b) => a.at - b.at || Number(a.isOn) - Number(b.isOn));
  }

  function stepsUntilHat(drums, step) {
    const hat = drums.find(({ voices }) => voices.includes('hat'));
    if (!hat) return Infinity;
    for (let distance = 1; distance <= LENGTH; distance++) {
      if (hat.pattern[(step + distance) % LENGTH] !== '.') return distance;
    }
    return Infinity;
  }

  /** Klangerzeuger und Schlagzeug an einem Mischpult. Funktioniert auch mit OfflineAudioContext. */
  function createKitPlayer(context) {
    const synth = window.Studio.createSynth(context);
    synth.setMastered(true);
    const engines = new Map();
    let mix = null;
    let latecomers = new Set(); // Spuren, die mitten im Takt dazugekommen sind

    function engineFor(sound) {
      if (!engines.has(sound)) {
        const { patch, channel } = kitSounds[sound];
        engines.set(sound, window.Studio.createVoiceEngine(context, patch, synth.createInput(channel)));
      }
      return engines.get(sound);
    }

    /** Darf auch mitten im Spiel wechseln. Was in beiden Mischungen klingt, läuft ohne Unterbrechung weiter. */
    function setMix(next) {
      const previous = mix?.tones ?? [];
      const has = (tones, id) => tones.some((tone) => tone.id === id);
      previous.filter(({ id }) => !has(next.tones, id)).forEach(({ sound }) => engineFor(sound).stopAll());
      latecomers = new Set(mix ? next.tones.map(({ id }) => id).filter((id) => !has(previous, id)) : []);
      mix = next;
      synth.setTempo(mix.tempo);
      synth.setDucking(mix.effects.has('sidechain'));
      synth.muffle(mix.effects.has('vinyl') ? VINYL_CUTOFF : undefined);
    }

    function planDrum({ name, voices, pattern, rolls }, step, start, duration, spread) {
      const velocity = VELOCITY[pattern[step]];
      if (!velocity) return [];
      const isLate = mix.effects.has('humanize') && voices.includes('snare');
      const time = start + spread(HUMAN.timing) + (isLate ? SNARE_SHIFT * duration : 0);
      const count = rolls[step] ?? 1;
      for (let hit = 0; hit < count; hit++) {
        const swell = count > 1 ? 0.5 + (0.5 * (hit + 1)) / count : 1;
        voices.forEach((voice) => synth.play(voice, {
          time: Math.max(time + (hit * 2 * duration) / count, context.currentTime),
          velocity: velocity * swell * (1 + spread(HUMAN.level)),
          ...(voice === 'openHat' && { decay: OPEN_HAT_DECAY, cutAfter: stepsUntilHat(mix.drums, step) * duration }),
        }));
      }
      return count > 1 ? [name, 'rolls'] : [name];
    }

    function planTone({ id, name, sound, events, isStrummed }, step, time, duration, delay, spread) {
      const engine = engineFor(sound);
      const isMono = kitSounds[sound].patch.isMono;
      if (latecomers.delete(id)) {
        // Lange Akkorde setzen sofort ein, statt bis zum nächsten Anschlag zu schweigen.
        events.filter(({ at, until, isOn }) => isOn && at < step && until > step + 1).forEach(({ note }) => engine.noteOn(note, time));
      }
      const due = events.filter(({ at }) => at >= step && at < step + 1);
      due.forEach(({ at, isOn, note, voice }) => {
        const base = time + (at - step) * duration;
        if (!isOn) engine.noteOff(note, base);
        // Eine einstimmige Spur gleitet, wenn sich Noten überlappen. Zufall würde die Reihenfolge stören.
        else engine.noteOn(note, base + delay + (isMono ? 0 : Math.abs(spread(HUMAN.timing))) + (isStrummed ? voice * STRUM : 0));
      });
      return due.some(({ isOn }) => isOn) ? [name] : [];
    }

    /** Für den Taktgeber. `hits` nennt die Spuren, die auf diesem Schritt anschlagen. */
    function planStep({ position, time, duration }) {
      const step = position % LENGTH;
      const isHuman = mix.effects.has('humanize');
      const spread = (amount) => (isHuman ? (Math.random() * 2 - 1) * amount : 0);
      const swing = step % 2 ? (mix.swing / 100) * FULL_SWING * duration : 0;
      if (mix.effects.has('vinyl') && step % 16 === 0) synth.play('crackle', { time, duration: 16 * duration, velocity: 0.8 });
      return {
        step,
        hits: [
          ...mix.drums.flatMap((drum) => planDrum(drum, step, time + swing, duration, spread)),
          ...mix.tones.flatMap((tone) => planTone(tone, step, time, duration, swing, spread)),
        ],
      };
    }

    function release() {
      engines.forEach((engine) => engine.stopAll());
      synth.release();
      mix = null;
    }

    return { setMix, planStep, release };
  }

  Object.assign(window.Studio, { createKitPlayer, kitMix: { createMix, mixUntil, allFrom } });
})();

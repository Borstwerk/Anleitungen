/*
 * Das Klangband als Zahlenreihe: links die rohe Welle der Oszillatoren, dann das Stück unter der Filterwalze,
 * rechts hinter den Backen der fertige Klang. Bewegt sich mit fester Geschwindigkeit nach rechts,
 * was die Backen verlassen hat, ändert sich nicht mehr.
 *
 * Tonhöhe und Verstimmung sind für das Auge gestreckt, Filter und Hüllkurven rechnen mit den hörbaren Werten.
 */
(() => {
  'use strict';

  const { Studio } = window;
  const { approach, patchRules: rules } = Studio;

  const STEP = 0.025; // Abstand zweier Punkte, in Geräteeinheiten
  const SPEED = 2.6; // Einheiten pro Sekunde
  const LENGTHS = { raw: 5, squeeze: 1.5, output: 10 };
  const COUNTS = Object.fromEntries(Object.entries(LENGTHS).map(([part, length]) => [part, Math.round(length / STEP)]));
  const LIVE = COUNTS.raw + COUNTS.squeeze;
  const AMPLITUDE = 0.62;
  const CLIP = 1.25;
  const WAVELENGTH = 0.8;
  const PITCH_SQUEEZE = 0.6; // Eine Oktave höher soll enger aussehen, aber noch lesbar bleiben.
  const LOUDNESS_EXPONENT = 0.6; // Potenzgesetz nach Stevens
  const PREVIEW = { period: 1.25, heldShare: 0.6 }; // Sekunden, Anteil der gehaltenen Taste

  const TURN = Math.PI * 2;
  const softClip = (value) => AMPLITUDE * CLIP * Math.tanh(value / CLIP);
  const baseNote = ({ octave }) => 12 * (octave + 1);
  const wavelengthOf = (patch, note) => WAVELENGTH * 2 ** (-((note - baseNote(patch)) / 12) * PITCH_SQUEEZE);

  /** Empfundene Lautstärke. Das Ohr hört leise Stellen deutlicher, als ihr Pegel vermuten lässt. */
  const loudnessAt = (patch, time, heldFor) => (rules.levelAt(patch, time, heldFor) * rules.tremoloAt(patch, time)) ** LOUDNESS_EXPONENT;

  /** Teiltöne aller drei Oszillatoren nach dem Filter, für einen Augenblick. */
  function spectrumOf(patch, note, cutoff) {
    const shares = rules.sharesOf(patch);
    return patch.oscillators.flatMap(({ wave, coarse }, index) => {
      if (shares[index] < 0.005) return [];
      const step = 2 ** (coarse / 12);
      return rules.partialsOf(wave).map(({ ratio, amplitude, phase }) => {
        const { gain, phase: shift } = rules.filterResponse(patch, cutoff, rules.frequencyOf(note) * step * ratio);
        return { index, ratio, step, strength: shares[index] * amplitude * gain, shift: phase * TURN + shift };
      });
    });
  }

  function filteredHeight(spectrum, turn, drift) {
    let sum = 0;
    for (const { index, ratio, step, strength, shift } of spectrum) {
      sum += strength * Math.sin(TURN * ratio * (turn * step + drift[index]) + shift);
    }
    return softClip(sum);
  }

  function rawHeight(patch, shares, turn, drift) {
    const sum = patch.oscillators.reduce((total, { wave, coarse }, index) => (
      total + shares[index] * rules.CURVES[wave](mod1(turn * 2 ** (coarse / 12) + drift[index]))), 0);
    return softClip(sum);
  }

  const mod1 = (value) => value - Math.floor(value);

  /** Kurze Klänge wiederholt die Vorschau, langsam anschwellende brauchen das ganze Band. */
  function previewPeriod({ attack }) {
    return attack < 0.25 ? PREVIEW.period : (COUNTS.output * STEP) / SPEED;
  }

  /**
   * Fertig gewalzte Töne. Index 0 liegt direkt hinter den Backen, der Anfang ganz rechts.
   * @param {number} period Abstand der Töne in Sekunden
   */
  function previewOf(patch, count = COUNTS.output, period = previewPeriod(patch)) {
    const note = baseNote(patch);
    const heights = new Float32Array(count);
    const drift = [0, 0, 0];
    const seconds = STEP / SPEED;
    let turn = 0;
    for (let i = count - 1; i >= 0; i--) {
      const time = period - ((i * seconds) % period);
      const bent = note + rules.bendAt(patch, time);
      turn += STEP / wavelengthOf(patch, bent);
      moveDrift(drift, patch, bent, seconds);
      const level = loudnessAt(patch, time, period * PREVIEW.heldShare);
      heights[i] = level < 0.002 ? 0 : level * filteredHeight(spectrumOf(patch, bent, rules.cutoffAt(patch, time)), turn, drift);
    }
    return heights;
  }

  /** Verstimmte Oszillatoren laufen so schnell auseinander, wie man es als Schwebung hört. */
  function moveDrift(drift, { oscillators }, note, seconds) {
    oscillators.forEach(({ coarse, fine }, index) => {
      const frequency = rules.frequencyOf(note + coarse);
      drift[index] += seconds * frequency * (2 ** (fine / 1200) - 1);
    });
  }

  function createSoundRibbon(startPatch) {
    const heights = new Float32Array(LIVE + COUNTS.output);
    const history = new Float32Array(COUNTS.output);
    const drift = [0, 0, 0];
    let patch = startPatch;
    let preview = previewOf(patch);
    let turn = 0;
    let note = baseNote(patch);
    let pendingLength = 0;
    let rest = 1; // 1 = Vorschau eines einzelnen Tons, 0 = das, was wirklich klingt
    let isStale = true;
    const now = { cutoff: patch.cutoff, level: 0, lfoTurn: 0 };

    function setPatch(next) {
      patch = next;
      preview = previewOf(patch);
      isStale = true;
    }

    /**
     * @param {{ patch, note, time, heldFor } | null} voice was gerade klingt, `time` seit dem Anschlag
     * @param {boolean} isIdle steht das Band still und zeigt die Vorschau?
     */
    function update(dt, voice, isIdle) {
      const isResting = isIdle && rest > 0.995;
      rest = isResting ? 1 : approach(rest, isIdle ? 1 : 0, 7, dt);
      if (isIdle) rollIdle(dt); else roll(dt, voice);
      if (!isResting || isStale) draw();
      isStale = false;
    }

    function rollIdle(dt) {
      now.cutoff = Math.exp(approach(Math.log(now.cutoff), Math.log(patch.cutoff), 14, dt));
      now.level = approach(now.level, 0, 10, dt);
      note = baseNote(patch);
      if (Math.abs(Math.log(now.cutoff / patch.cutoff)) > 0.002 || now.level > 0.002) isStale = true;
    }

    function roll(dt, voice) {
      pendingLength += SPEED * dt;
      const steps = Math.min(Math.floor(pendingLength / STEP), COUNTS.output);
      pendingLength -= steps * STEP;
      history.copyWithin(steps, 0);
      const seconds = STEP / SPEED;
      for (let i = steps - 1; i >= 0; i--) {
        const time = voice ? voice.time - i * seconds : 0;
        if (voice) note = approach(note, voice.note, 3 / Math.max(patch.glide, 0.012), seconds);
        const bent = note + (voice ? rules.bendAt(patch, time) : 0);
        turn += STEP / wavelengthOf(patch, bent);
        moveDrift(drift, patch, bent, seconds);
        now.cutoff = voice ? rules.cutoffAt(patch, time) : patch.cutoff;
        now.level = voice ? loudnessAt(patch, time, voice.heldFor) : 0;
        history[i] = now.level * filteredHeight(spectrumOf(patch, bent, now.cutoff), turn, drift);
      }
      now.lfoTurn += dt * patch.lfoRate;
    }

    function draw() {
      const shares = rules.sharesOf(patch);
      const wavelength = wavelengthOf(patch, note);
      const spectrum = spectrumOf(patch, note, now.cutoff);
      for (let i = 0; i < LIVE; i++) {
        const ahead = turn + ((LIVE - i) * STEP) / wavelength;
        heights[i] = i < COUNTS.raw ? rawHeight(patch, shares, ahead, drift) : filteredHeight(spectrum, ahead, drift);
      }
      for (let i = 0; i < COUNTS.output; i++) heights[LIVE + i] = history[i] * (1 - rest) + preview[i] * rest;
    }

    return {
      heights, setPatch, update,
      /** Stand von Walze, Backen und Kurvenscheiben. */
      state: () => ({ cutoff: now.cutoff, level: now.level, lfoTurn: now.lfoTurn, turn, drift }),
      isMoving: () => rest < 0.995 || isStale || now.level > 0.002,
    };
  }

  Object.assign(Studio, { createSoundRibbon, previewRibbon: previewOf, ribbonScale: { STEP, SPEED, COUNTS, LENGTHS, AMPLITUDE } });
})();

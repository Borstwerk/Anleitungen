/*
 * Das Pult ohne Oberfläche: beide Decks, Mischpult, Effekte und Sync. Hier steht der Stand aller Regler.
 * Bis die Songs berechnet sind, lassen sich Regler stellen, aber noch keine Decks starten.
 */
(() => {
  'use strict';

  const { tracks, trackGrid, createDeck, createMixer, renderTracks, TRACK_RATE } = window.Studio;

  const NAMES = ['a', 'b'];
  const TEMPO_RANGE = 0.08; // plus und minus acht Prozent
  const LOOP_BEATS = 4;
  const THEME = { beat: 64, length: 32 }; // hier spielen alle Instrumente
  const other = (name) => (name === 'a' ? 'b' : 'a');
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  function createBooth() {
    const createStrip = () => ({ fader: 1, low: 0, mid: 0, high: 0, filter: 0, pitch: 0 });
    const scene = { cross: 0, a: createStrip(), b: createStrip() };
    const effects = Object.fromEntries(NAMES.map((name) => [name, { active: new Set(), amount: 0.6, beats: 0.5 }]));
    const isSynced = { a: true, b: true };
    const startOrder = { a: 0, b: 0 };
    const ending = { a: null, b: null }; // 'brake' oder 'backspin'
    let starts = 0;
    let context = null;
    let songs = null;
    let mixer = null;
    let decks = null;

    /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck. */
    function wake() {
      context ??= new AudioContext({ sampleRate: TRACK_RATE });
      context.resume();
      if (decks || !songs) return Boolean(decks);
      mixer = createMixer(context, Object.fromEntries(NAMES.map((name) => [name, 60 / tracks[name].tempo])));
      decks = Object.fromEntries(NAMES.map((name) => [name, createDeck(context, mixer[name].input, songs[name], mixer[name].effects.follow)]));
      NAMES.forEach(applyTempo);
      applyMix();
      return true;
    }

    /* ---------- Tempo und Sync ---------- */

    const isPlaying = (name) => Boolean(decks?.[name].isPlaying);
    const isRunning = (name) => Boolean(decks) && decks[name].status !== 'stopped';

    /** Sind beide Decks im Sync, gibt das ältere den Takt vor. Wer Sync zuletzt gedrückt hat, passt sich an. */
    const follows = (name) => isSynced.a && isSynced.b && isPlaying(other(name)) && (!isPlaying(name) || startOrder[other(name)] < startOrder[name]);

    function applyTempo(name) {
      if (!decks) return;
      const deck = decks[name];
      if (follows(name)) {
        deck.setTempo(decks[other(name)].tempo);
        scene[name].pitch = clamp((deck.tempo / tracks[name].tempo - 1) / TEMPO_RANGE, -1, 1);
      } else deck.setTempo(tracks[name].tempo * (1 + scene[name].pitch * TEMPO_RANGE));
    }

    /** Nächste Stelle, an der beide Decks im selben Schlag des Takts sind. */
    function alignedBeat(name, beat) {
      const bar = trackGrid.BEATS_PER_BAR;
      const distance = (((decks[other(name)].beat(context.currentTime) - beat) % bar) + bar) % bar;
      return beat + (distance >= bar / 2 ? distance - bar : distance);
    }

    function align(name) {
      if (follows(name) && isPlaying(name)) decks[name].play(alignedBeat(name, decks[name].beat(context.currentTime)));
    }

    /* ---------- Klang ---------- */

    function applyMix() {
      if (!mixer) return;
      NAMES.forEach((name) => {
        mixer[name].set(scene[name], scene.cross);
        mixer[name].effects.set({ ...effects[name], beatTime: 60 / decks[name].tempo });
      });
    }

    function apply() {
      NAMES.forEach(applyTempo);
      applyMix();
    }

    /* ---------- Bedienung ---------- */

    /** @param {boolean} isExact startet genau bei `beat`, ohne auf den Takt des anderen zu rücken */
    function startDeck(name, beat, isExact = false) {
      if (!wake()) return false;
      const deck = decks[name];
      applyTempo(name);
      const from = beat ?? deck.beat(context.currentTime);
      deck.play(follows(name) && !isExact ? alignedBeat(name, from) : from);
      ending[name] = null;
      startOrder[name] = ++starts;
      apply();
      return true;
    }

    function stopDeck(name) {
      if (isRunning(name)) decks[name].stop();
    }

    function setControl(name, control, value) {
      if (control === 'cross') scene.cross = clamp(value, -1, 1);
      else scene[name][control] = clamp(value, control === 'fader' ? 0 : -1, 1);
      apply();
    }

    /** Mischpult auf Grundstellung, das Tempo bleibt. */
    function centerControls() {
      NAMES.forEach((name) => Object.assign(scene[name], { fader: 1, low: 0, mid: 0, high: 0, filter: 0 }));
      scene.cross = 0;
      apply();
    }

    /** Ein Effekt braucht etwas zu hören, also startet er notfalls das Deck. */
    function pressEffect(name, effect) {
      if (!isPlaying(name) && !startDeck(name, THEME.beat)) return;
      const deck = decks[name];
      const { active, beats } = effects[name];
      if (effect === 'roll') deck.loop(deck.isRolling ? null : beats, true);
      else if (effect === 'loop') deck.loop(deck.region ? null : LOOP_BEATS);
      else if (effect === 'brake' || effect === 'backspin') {
        deck[effect]();
        ending[name] = effect;
      } else if (!active.delete(effect)) active.add(effect);
      applyMix();
    }

    /** Stellt einen Effekt ein, statt ihn umzuschalten. Für den Autopiloten. */
    function setEffect(name, effect, { isOn, ...settings }) {
      Object.assign(effects[name], settings);
      if (effect === 'roll') decks[name].loop(settings.beats, true);
      else if (effect === 'backspin') pressEffect(name, effect);
      else effects[name].active[isOn ? 'add' : 'delete'](effect);
      applyMix();
    }

    function setEffectOptions(name, settings) {
      Object.assign(effects[name], settings);
      if (settings.beats && decks?.[name].isRolling) decks[name].loop(settings.beats, true);
      applyMix();
    }

    function toggleSync(name) {
      isSynced[name] = !isSynced[name];
      if (isSynced[name]) startOrder[name] = ++starts;
      apply();
      align(name);
    }

    function letGo(name) {
      decks[name].letGo();
      align(name);
      applyMix();
    }

    function reset() {
      NAMES.forEach((name) => {
        stopDeck(name);
        effects[name].active.clear();
        isSynced[name] = true;
        scene[name].pitch = 0;
      });
      scene.cross = 0;
      apply();
    }

    /** Song A von vorn, alles auf Grundstellung, der volle Teil in Schleife. Für den Hörtest. */
    function playTheme() {
      reset();
      centerControls();
      startDeck('a', THEME.beat, true);
      decks.a.loop(THEME.length);
    }

    /** Leuchtende Tasten eines Decks. */
    function litKeys(name) {
      const lit = new Set(effects[name].active);
      if (isSynced[name]) lit.add('sync');
      if (!isRunning(name)) return lit;
      lit.add('play');
      if (decks[name].isRolling) lit.add('roll');
      else if (decks[name].region) lit.add('loop');
      if (decks[name].status === 'ending' && ending[name]) lit.add(ending[name]);
      return lit;
    }

    return {
      scene, effects, wake, startDeck, stopDeck, setControl, centerControls, pressEffect, setEffect, setEffectOptions, toggleSync, letGo, reset, playTheme, litKeys, isRunning, isPlaying,
      /** @param {(songs: { a: object, b: object }) => Promise<void>} [edit] darf die Songs noch ändern, bevor ein Deck sie bekommt */
      async prepare(edit) {
        const rendered = await renderTracks();
        await edit?.(rendered);
        songs = rendered;
      },
      settle() { NAMES.forEach((name) => decks?.[name].settle()); },
      /** Hörbare Stelle in Schlägen. Vor dem Start steht jedes Deck am Anfang. */
      beatOf: (name) => decks?.[name].beat() ?? 0,
      tempoOf: (name) => decks?.[name].tempo ?? tracks[name].tempo * (1 + scene[name].pitch * TEMPO_RANGE),
      get isReady() { return Boolean(songs); },
      get songs() { return songs; },
      get decks() { return decks; },
      get context() { return context; },
      get mixer() { return mixer; },
    };
  }

  window.Studio.createBooth = createBooth;
})();

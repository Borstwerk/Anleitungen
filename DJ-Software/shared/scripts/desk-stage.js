/*
 * Die Bühne jeder Station: Pult, Bildschirm, Tanzfläche und Klang, fertig verbunden.
 * Erwartet im HTML neben den Elementen aus stage-view.js auch #flat-desk und #now.
 */
(() => {
  'use strict';

  const { Studio } = window;
  const { tracks, djEffects, checkMix } = Studio;

  const NAMES = ['a', 'b'];
  const MOOD_DELAY = 350; // Millisekunden, damit die Ansage nicht flackert
  const SCRATCH_EASE = 0.5;
  const PADS = [...djEffects.map(({ name, label, pad = label }) => ({ name, label: pad })), { name: 'loop', label: 'Loop' }];

  /**
   * Alle Angaben sind freiwillig.
   * @param {object} page
   * @param {() => void} page.onTouch bevor jemand selbst eingreift
   * @param {() => void} page.onTogglePlay Leertaste
   * @param {(heard: object) => void} page.onFrame in jedem Bild, `heard` ist das Ergebnis von checkMix
   * @param {(lit: object) => void} page.onRender wenn Knöpfe und Regler auf der Seite nachziehen sollen
   * @param {() => object} page.shownScene Reglerstände für das Pult, falls es etwas anderes zeigen soll als man hört
   * @param {() => object} page.guestList zusätzliche Angaben für die Tanzfläche
   * @param {(heard: object) => string} page.wording Ansage zum Mix
   */
  function createDeskStage({ onTouch = () => {}, onTogglePlay = () => {}, onFrame = () => {}, onRender = () => {}, shownScene, guestList = () => ({}), wording = ({ text }) => text }) {
    const booth = Studio.createBooth();
    const screen = Studio.createWaveScreen();
    document.getElementById('flat-desk').append(screen.canvas);
    const announcement = document.getElementById('now');

    let waitingFor = null; // Aktion, die startet, sobald die Songs berechnet sind
    let hand = null; // { deck, beats, rate }
    let lastFrame = 0;
    let mood = { text: '', since: 0, shown: '' };

    const view = Studio.createStageView({
      createDevice: (options) => Studio.createDesk({
        ...options, tracks, screen, padLabels: PADS,
        handlers: {
          onTap: (deck) => byHand(() => toggleDeck(deck)),
          onHold: (deck) => byHand(() => holdPlatter(deck)),
          onScratch: (_, beats) => { if (hand) hand.beats += beats; },
          onLetGo: letGo,
          onKey: (deck, key) => byHand(() => pressKey(deck, key)),
          onControl: (deck, control, change) => byHand(() => {
            const value = control === 'cross' ? booth.scene.cross : booth.scene[deck][control];
            booth.setControl(deck, control, value + change);
          }),
        },
      }),
      onFrame: follow,
      onLayout: render,
      isPlaying: () => Boolean(waitingFor) || NAMES.some(booth.isRunning) || mood.shown !== mood.text,
      onTogglePlay,
    });

    /* ---------- Bedienung ---------- */

    function byHand(action) {
      onTouch();
      action();
      render();
    }

    /** Führt `action` aus, sobald es etwas zu hören gibt. */
    function whenReady(action) {
      if (booth.wake()) {
        waitingFor = null;
        action();
      } else waitingFor = action;
      render();
    }

    function toggleDeck(deck) {
      if (booth.isRunning(deck)) booth.stopDeck(deck);
      else whenReady(() => booth.startDeck(deck));
    }

    function pressKey(deck, key) {
      if (key === 'play') toggleDeck(deck);
      else if (key === 'sync') booth.toggleSync(deck);
      else whenReady(() => booth.pressEffect(deck, key));
    }

    function stopAll() {
      waitingFor = null;
      NAMES.forEach((name) => {
        booth.stopDeck(name);
        booth.effects[name].active.clear();
      });
      render();
    }

    function holdPlatter(deck) {
      if (!booth.wake()) return;
      booth.decks[deck].hold();
      hand = { deck, beats: 0, rate: 0 };
    }

    function letGo(deck) {
      if (hand) booth.letGo(deck);
      hand = null;
      render();
    }

    /* ---------- Anzeige ---------- */

    function moveHand(dt) {
      if (!hand || dt <= 0) return;
      const wanted = (hand.beats * 60) / tracks[hand.deck].tempo / dt;
      hand.rate += (wanted - hand.rate) * SCRATCH_EASE;
      hand.beats = 0;
      booth.decks[hand.deck].scratch(Math.abs(hand.rate) < 0.02 ? 0 : hand.rate);
    }

    /** Beats lassen sich nur vergleichen, wenn beide Decks normal laufen. */
    function listen() {
      const canCompare = NAMES.every((name) => booth.isPlaying(name) && !booth.decks[name].isRolling);
      const motionOf = (name) => ({ isRunning: booth.isRunning(name), beat: canCompare ? booth.beatOf(name) : 0 });
      return checkMix(booth.scene, { a: motionOf('a'), b: motionOf('b') });
    }

    /** Schreibt nur bei Änderungen, sonst läse ein Screenreader jedes Bild vor. */
    function announce(text) {
      const now = performance.now();
      if (text !== mood.text) Object.assign(mood, { text, since: now });
      if (now - mood.since > MOOD_DELAY || !mood.shown) mood.shown = text;
      if (announcement.textContent !== mood.shown) announcement.textContent = mood.shown;
    }

    function showDecks({ mood: feeling, levels }) {
      const beats = Object.fromEntries(NAMES.map((name) => [name, booth.beatOf(name)]));
      if (booth.songs) {
        screen.draw(NAMES.map((name) => ({
          name, track: booth.songs[name], beat: beats[name], tempo: booth.tempoOf(name), region: booth.decks?.[name].region, isAudible: levels[name] > 0.05,
        })));
      }
      const { device } = view;
      if (!device) return;
      const louder = levels.b > levels.a ? 'b' : 'a';
      const isCheering = NAMES.some((name) => levels[name] > 0.1 && (booth.effects[name].active.size || booth.decks[name].isRolling));
      device.turnPlatters(beats);
      device.showControls(shownScene?.() ?? booth.scene);
      device.showFloor({ mood: feeling, beat: beats[louder], isCheering, energy: Math.max(levels.a, levels.b), ...guestList() });
    }

    function showControls() {
      const lit = Object.fromEntries(NAMES.map((name) => [name, booth.litKeys(name)]));
      view.device?.showKeys(lit);
      onRender(lit);
    }

    function render() {
      showControls();
      follow();
      view.wake();
    }

    /** Läuft bei jedem Bild, solange sich etwas bewegt. */
    function follow() {
      const now = performance.now();
      moveHand(Math.min((now - lastFrame) / 1000, 0.1));
      lastFrame = now;
      booth.settle();
      const heard = listen();
      onFrame(heard);
      announce(wording(heard));
      showDecks(heard);
      if (NAMES.some(booth.isRunning)) showControls();
    }

    async function start() {
      render();
      await Promise.all([view.start(), booth.prepare()]);
      if (waitingFor) whenReady(waitingFor);
      render();
    }

    return {
      booth, start, render, byHand, whenReady, toggleDeck, pressKey, stopAll,
      get isWaiting() { return Boolean(waitingFor); },
      get device() { return view.device; },
    };
  }

  Studio.createDeskStage = createDeskStage;
})();

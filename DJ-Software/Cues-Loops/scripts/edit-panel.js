/* Der Abschnitt „Bau den Song um“: Vorlagen, eigene Reihenfolge, Anhören und was es dafür am Pult braucht. */
(() => {
  'use strict';

  const { createChips, createLoopPlayer, planEdit, renderEdit, editSeconds, PART_NAMES, PART_SHADES } = window.Studio;

  const MOST = 12;
  const PRESETS = [
    { label: 'Original', parts: [0, 0, 1, 1, 2, 2, 3, 3], remark: 'So liegt der Song auf dem Brett, ohne einen einzigen Sprung.' },
    { label: 'Kurzfassung', parts: [0, 1, 2, 2, 3], remark: 'Schnell zum Höhepunkt. Gut, wenn die Tanzfläche ungeduldig ist.' },
    { label: 'Langer Anfang', parts: [0, 0, 0, 0, 1, 1, 2, 2], remark: 'Das Intro läuft doppelt. So bleibt viel Zeit für den Übergang.' },
    { label: 'Zwei Höhepunkte', parts: [0, 1, 2, 2, 1, 2, 2, 3], remark: 'Nach dem ersten Höhepunkt geht es zurück in den Aufbau, und alle freuen sich noch einmal.' },
  ];
  const JOINS = { start: 'los', through: 'läuft durch', jump: 'Fahne', loop: 'Loop' };

  const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

  /**
   * @param {object} elements presets, blocks, parts, undo, play, report
   * @param {{ getSound: () => { context, output, song } | null, onStart: () => void }} source
   *   `getSound` weckt den Ton und gibt `null`, solange der Song berechnet wird
   */
  function createEditPanel({ presets, blocks, parts, undo, play, report }, { getSound, onStart }) {
    let order = [];
    let remark = '';
    let player = null;
    let isPlaying = false;

    const presetChips = createChips(presets, PRESETS, choose);
    const partChips = createChips(parts, PART_NAMES.map((label, part) => ({ label, part })), ({ part }) => change([...order, part]));
    undo.addEventListener('click', () => change(order.slice(0, -1)));
    play.addEventListener('click', () => (isPlaying ? stop() : start()));

    function choose(preset) {
      change(preset.parts);
      remark = preset.remark;
      show();
    }

    function change(next) {
      stop();
      order = next.slice(0, MOST);
      remark = '';
      show();
    }

    function show() {
      const plan = planEdit(order);
      blocks.replaceChildren(...plan.map(({ part, join }) => {
        const block = document.createElement('li');
        block.style.setProperty('--shade', PART_SHADES[part]);
        block.className = `is-${join}`;
        block.innerHTML = `<small>${JOINS[join]}</small><b>${PART_NAMES[part]}</b>`;
        return block;
      }));
      presetChips.forEach(({ chip, parts: own }) => chip.setAttribute('aria-pressed', String(own.join() === order.join())));
      partChips.forEach(({ chip }) => { chip.disabled = order.length >= MOST; });
      undo.disabled = play.disabled = order.length === 0;
      report.textContent = describe(plan);
    }

    function describe(plan) {
      if (!plan.length) return 'Noch leer. Häng unten den ersten Teil an.';
      const jumps = plan.filter(({ join }) => join === 'jump').length;
      const loops = plan.filter(({ join }) => join === 'loop').length;
      const work = [jumps && count(jumps, 'Sprung zu einer Fahne', 'Sprünge zu Fahnen'), loops && count(loops, 'Loop', 'Loops')].filter(Boolean).join(' und ');
      return `${Math.round(editSeconds(plan.length))} Sekunden, ${work || 'nichts zu tun'}. ${remark}`.trim();
    }

    /* ---------- Anhören ---------- */

    function start() {
      const sound = getSound();
      if (!sound) {
        report.textContent = 'Einen Moment, der Song wird noch berechnet.';
        return;
      }
      onStart();
      player ??= createLoopPlayer(sound.context, sound.output);
      player.play(renderEdit(sound.context, sound.song, planEdit(order)), stop);
      isPlaying = true;
      play.textContent = 'Anhalten';
      report.textContent = describe(planEdit(order));
      requestAnimationFrame(follow);
    }

    function stop() {
      if (!isPlaying) return;
      isPlaying = false;
      player.stop();
      play.textContent = 'Anhören';
      mark(-1);
    }

    /** Hebt den Block hervor, der gerade zu hören ist. */
    function follow() {
      if (!isPlaying) return;
      mark(Math.floor(player.position() / editSeconds(1)));
      requestAnimationFrame(follow);
    }

    function mark(current) {
      [...blocks.children].forEach((block, index) => block.classList.toggle('is-now', index === current));
    }

    choose(PRESETS[1]);
    return { stop };
  }

  window.Studio.createEditPanel = createEditPanel;
})();

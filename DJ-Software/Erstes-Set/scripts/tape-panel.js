/* „Dein Band“: Was liegt drauf, wie saßen die Wechsel? Anhören, benennen und als Datei speichern. */
(() => {
  'use strict';

  const { segmentsOf, toWavFile } = window.Studio;

  const RUN_UP = 4; // So viele Sekunden vor einem Wechsel setzt das Band ein.
  const DEFAULT_NAME = 'Mein erstes Set';
  const RELEASE_AFTER = 60000; // Der Browser braucht die Datei noch, während er sie speichert.
  const asTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  const asFileName = (name) => `${name.replace(/[\\/:*?"<>|]/g, '').trim() || DEFAULT_NAME}.wav`;

  /** Ein Satz über das ganze Band. */
  function sumUp({ changes }) {
    const clean = changes.filter(({ isClean }) => isClean).length;
    if (!changes.length) return 'Ein Song ohne Wechsel. Für ein Set darf es gern noch einer mehr sein.';
    if (changes.length === 1 && !clean) return 'Der Wechsel sitzt noch nicht. Hör ihn dir einmal an.';
    if (clean === changes.length) return changes.length === 1 ? 'Ein Wechsel, und der sitzt.' : `${changes.length} Wechsel, und alle sitzen.`;
    return `${clean} von ${changes.length} Wechseln ${clean === 1 ? 'sitzt' : 'sitzen'}. Hör dir die anderen noch einmal an.`;
  }

  /**
   * @param {{ panel, empty, strip, summary, changes, play, name, save, status }} elements
   * @param {{ play(tape, from): void, stop(): void, recordingOf(tape): Promise<AudioBuffer> }} sound
   */
  function createTapePanel({ panel, empty, strip, summary, changes, play, name, save, status }, sound) {
    let tape = null;
    let isPlaying = false;
    const head = document.createElement('s');

    function setTape(next) {
      tape = next;
      panel.hidden = false;
      empty.hidden = true;
      status.textContent = '';
      summary.textContent = `${asTime(tape.length)} Minuten. ${sumUp(tape)}`;
      strip.replaceChildren(...segmentsOf(tape).map(({ song, from, to }) => {
        const piece = document.createElement('i');
        piece.style.cssText = `left:${(from / tape.length) * 100}%;width:${((to - from) / tape.length) * 100}%;background:${song?.color ?? 'transparent'}`;
        piece.textContent = song?.title ?? '';
        return piece;
      }), head);
      changes.replaceChildren(...tape.changes.map(({ to, time, label, text, isClean }) => {
        const row = document.createElement('li');
        const jump = document.createElement('button');
        Object.assign(jump, { type: 'button', className: 'text-button', textContent: `${asTime(time)} zu „${to.title}“` });
        jump.addEventListener('click', () => sound.play(tape, Math.max(0, time - RUN_UP)));
        const verdict = document.createElement('span');
        verdict.classList.toggle('is-rough', !isClean);
        verdict.textContent = isClean ? label : text;
        row.append(jump, verdict);
        return row;
      }));
    }

    /** @param {{ isPlaying: boolean, isLoading: boolean, position: number }} state */
    function show(state) {
      if (!tape) return;
      isPlaying = state.isPlaying || state.isLoading;
      play.textContent = isPlaying ? 'Stopp' : 'Band anhören';
      head.hidden = !state.isPlaying;
      head.style.left = `${Math.min(1, state.position / tape.length) * 100}%`;
    }

    async function saveFile() {
      status.textContent = 'Einen Moment, die Datei entsteht …';
      save.disabled = true;
      const file = toWavFile(await sound.recordingOf(tape));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = asFileName(name.value);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), RELEASE_AFTER);
      save.disabled = false;
      status.textContent = `„${link.download}“ liegt bei deinen Downloads, ${Math.max(1, Math.round(file.size / 1e6))} MB groß.`;
    }

    play.addEventListener('click', () => (isPlaying ? sound.stop() : sound.play(tape, 0)));
    save.addEventListener('click', saveFile);
    name.value = DEFAULT_NAME;
    return { setTape, show, get tape() { return tape; } };
  }

  window.Studio.createTapePanel = createTapePanel;
})();

/* Rasterlabor: Taktstriche von Hand auf die Schläge schieben, mit Klick zum Hören. */
(() => {
  'use strict';

  const { crateSongs, createLoopPlayer, toAudioBuffer, LOOP } = window.Studio;

  const PLAYLIST = ['nachtbus', 'zebra', 'morgenlicht', 'discokugel'];
  const TOLERANCE = 0.025; // Schläge
  const OFFSET = { least: 0.14, most: 0.42 };
  const CLICK = { frequency: 1900, first: 2600, time: 0.03, level: 0.5 }; // `first` ist der Klick auf der Eins
  const COLORS = { back: '#2b1a26', wave: '#d3c1b4', wrong: '#ee6a34', right: '#a9d6bf', head: '#ffffff' };
  const COLUMN = 3; // Pixel

  /**
   * @param {{ canvas, start, next, shift, result }} elements
   * @param {{ loops, wake: () => AudioContext, onStart: () => void }} options `onStart` lässt das Regal verstummen
   */
  function createGridLab({ canvas, start, next, shift, result }, { loops, wake, onStart }) {
    const pen = canvas.getContext('2d');
    let round = 0;
    let error = 0; // so weit liegt das Raster ohne Korrektur daneben
    let channels = null;
    let peaks = [];
    let player = null;
    let isPlaying = false;

    const song = () => crateSongs.find(({ name }) => name === PLAYLIST[round % PLAYLIST.length]);
    const offset = () => error + shift.valueAsNumber;
    const isRight = () => Math.abs(offset()) <= TOLERANCE;

    async function load() {
      const size = OFFSET.least + Math.random() * (OFFSET.most - OFFSET.least);
      error = Math.round((Math.random() < 0.5 ? -size : size) * 100) / 100;
      shift.value = 0;
      channels = null;
      const wanted = song();
      const loaded = await loops.get(wanted);
      if (wanted !== song()) return;
      channels = loaded;
      layOut();
      show();
      if (isPlaying) play();
    }

    /* ---------- Bild ---------- */

    function layOut() {
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!channels || !width) return;
      const count = Math.floor(width / COLUMN);
      const [samples] = channels;
      const step = samples.length / count;
      peaks = Array.from({ length: count }, (_, column) => {
        let peak = 0;
        for (let i = Math.floor(column * step); i < (column + 1) * step; i++) peak = Math.max(peak, Math.abs(samples[i] ?? 0));
        return peak;
      });
      const highest = Math.max(...peaks);
      peaks = peaks.map((peak) => peak / highest);
      draw();
    }

    function draw() {
      const { width, height } = canvas.getBoundingClientRect();
      pen.fillStyle = COLORS.back;
      pen.fillRect(0, 0, width, height);
      pen.fillStyle = COLORS.wave;
      peaks.forEach((peak, column) => {
        const size = peak * height * 0.4;
        pen.fillRect(column * COLUMN, height / 2 - size, COLUMN - 0.8, size * 2);
      });
      pen.fillStyle = isRight() ? COLORS.right : COLORS.wrong;
      for (let beat = -1; beat <= LOOP.beats; beat++) {
        const x = ((beat + offset()) / LOOP.beats) * width;
        const isFirst = beat % 4 === 0;
        pen.fillRect(x - (isFirst ? 2 : 1), 0, isFirst ? 5 : 2, height);
      }
      if (!isPlaying) return;
      const place = (player.position() * LOOP.rate) / channels[0].length;
      pen.fillStyle = COLORS.head;
      pen.fillRect(place * width - 1, 0, 2, height);
    }

    function follow() {
      if (!isPlaying) return;
      if (channels) draw();
      requestAnimationFrame(follow);
    }

    /* ---------- Klang ---------- */

    /** Song und Klicks in einer Aufnahme, damit beide garantiert zusammenbleiben. */
    function mixClicks() {
      const mixed = channels.map((samples) => samples.slice());
      const { length } = mixed[0];
      const beatLength = length / LOOP.beats;
      const clickLength = Math.round(CLICK.time * LOOP.rate);
      for (let beat = 0; beat < LOOP.beats; beat++) {
        const begin = Math.round((beat + offset()) * beatLength) + length;
        const frequency = beat % 4 === 0 ? CLICK.first : CLICK.frequency;
        for (let i = 0; i < clickLength; i++) {
          const value = Math.sin((2 * Math.PI * frequency * i) / LOOP.rate) * CLICK.level * (1 - i / clickLength) ** 2;
          mixed.forEach((samples) => { samples[(begin + i) % length] = samples[(begin + i) % length] * 0.999 + value; });
        }
      }
      return mixed;
    }

    function play() {
      const context = wake();
      player ??= createLoopPlayer(context);
      player.play(toAudioBuffer(context, mixClicks(), LOOP.rate));
    }

    function toggle() {
      if (isPlaying) { stop(); return; }
      if (!channels) return;
      onStart();
      isPlaying = true;
      play();
      show();
      follow();
    }

    function stop() {
      if (!isPlaying) return;
      isPlaying = false;
      player.stop();
      show();
      draw();
    }

    /* ---------- Rückmeldung ---------- */

    function describe() {
      if (isRight()) return `Sitzt. Klick und Bassdrum von „${song().title}“ fallen zusammen.`;
      const side = offset() < 0 ? 'zu früh' : 'zu spät';
      const amount = Math.abs(offset()) > 0.12 ? 'deutlich' : 'knapp';
      return `„${song().title}“: Die Striche liegen ${amount} ${side}. Die hohen Spitzen sind die Bassdrum, dorthin gehören sie.`;
    }

    function show() {
      start.textContent = isPlaying ? 'Stopp' : 'Anhören';
      start.setAttribute('aria-pressed', String(isPlaying));
      const text = describe();
      if (result.textContent !== text) result.textContent = text;
      shift.setAttribute('aria-valuetext', `${Math.round(shift.valueAsNumber * 100)} Prozent eines Schlags`);
    }

    start.addEventListener('click', toggle);
    next.addEventListener('click', () => { round++; load(); });
    shift.addEventListener('input', () => {
      if (!channels) return;
      show();
      draw();
      if (isPlaying) play();
    });
    new ResizeObserver(layOut).observe(canvas);
    load();

    return { stop };
  }

  window.Studio.createGridLab = createGridLab;
})();

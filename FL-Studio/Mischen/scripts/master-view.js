/* Zwei Master derselben Mischung: einer mit Luft, einer plattgedrückt. Zeigt Wellenform und Messwerte, wahlweise wie beim Streaming angeglichen. */
(() => {
  'use strict';

  const { loudness, stems, renderMasters, waveform, STREAMING_LOUDNESS } = window.Studio;
  const COLUMNS = 220;
  const COLORS = { bars: '#a9d6bf', limit: '#f0e2c4' };
  const NAMES = ['open', 'squashed'];

  const oneDigit = (value) => value.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace('-', '−');

  function draw(canvas, samples) {
    const { width, height } = canvas;
    const pen = canvas.getContext('2d');
    pen.clearRect(0, 0, width, height);
    pen.fillStyle = COLORS.limit;
    [0, height - 2].forEach((y) => pen.fillRect(0, y, width, 2));
    waveform.drawBars(pen, width, height, waveform.measureColumns(samples, COLUMNS), COLORS.bars);
  }

  /** @param {HTMLElement} container enthält je Master ein Element mit `data-master-name`, darin `canvas` und `p` */
  function createMasterView(container) {
    let raw = null; // je Master die beiden Kanäle
    let leveled = null;
    let isLeveled = false;

    function render() {
      NAMES.forEach((name, index) => {
        const channels = (isLeveled ? leveled : raw)[index];
        const node = container.querySelector(`[data-master-name=${name}]`);
        draw(node.querySelector('canvas'), channels[0]);
        node.querySelector('p').textContent = `${oneDigit(loudness.measureLoudness(channels, stems.RATE))} LUFS, Spitze ${oneDigit(loudness.measurePeak(channels))} dB`;
      });
    }

    return {
      async prepare(all) {
        raw = await renderMasters(all);
        leveled = raw.map((channels) => loudness.normalize(channels, stems.RATE, STREAMING_LOUDNESS));
        render();
      },
      setLeveled(value) {
        isLeveled = value;
        if (raw) render();
      },
      /** @param {string} name 'open' oder 'squashed' */
      channelsOf: (name) => (isLeveled ? leveled : raw)[NAMES.indexOf(name)],
    };
  }

  window.Studio.createMasterView = createMasterView;
})();

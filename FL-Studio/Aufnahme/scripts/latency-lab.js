/* Labor zur Verzögerung: Die eigene Stimme kommt einmal direkt an und einmal verspätet über den Kopfhörer. */
(() => {
  'use strict';

  const { phraseFormat } = window.Studio;

  const BUFFERS = [64, 128, 192, 256, 512, 1024]; // Samples
  const BLUETOOTH = 180; // Millisekunden, grober Richtwert. Je nach Gerät mehr oder weniger.
  const CHART_RANGE = 220;
  const VERDICTS = [
    { until: 0.5, title: 'Keine Verzögerung', text: 'Das Interface schickt dein Signal direkt in den Kopfhörer, ohne Umweg über den Computer.' },
    { until: 10, title: 'Kaum spürbar', text: 'So kannst du gut singen.' },
    { until: 20, title: 'Spürbar', text: 'Geht, fühlt sich aber leicht schwammig an. Zum Aufnehmen lieber kleiner.' },
    { until: 60, title: 'Stört', text: 'Du hörst dich doppelt. Gut zum Mischen, schlecht zum Aufnehmen.' },
    { until: Infinity, title: 'Unbrauchbar', text: 'Du wartest beim Singen auf dich selbst und wirst immer langsamer.' },
  ];

  const toMilliseconds = (samples) => (samples / phraseFormat.RATE) * 1000;
  const format = (value) => value.toLocaleString('de-DE', { maximumFractionDigits: value < 20 ? 1 : 0 });

  /** @param {HTMLElement} root enthält Regler und Anzeige, @param {() => void} onChange */
  function createLatencyLab(root, { onChange }) {
    const find = (selector) => root.querySelector(selector);
    const slider = find('#buffer');
    const chosen = (name) => find(`[name=${name}]:checked`).value;

    function measure() {
      const isDirect = chosen('monitoring') === 'direct';
      const buffer = BUFFERS[slider.value];
      const headphones = chosen('headphones') === 'bluetooth' ? BLUETOOTH : 0;
      return { buffer, headphones, delay: (isDirect ? 0 : toMilliseconds(buffer)) + headphones };
    }

    function render() {
      const { buffer, headphones, delay } = measure();
      const { title, text } = VERDICTS.find(({ until }) => delay <= until);
      find('#buffer-value').textContent = `${buffer} Samples`;
      slider.setAttribute('aria-valuetext', `${buffer} Samples, ${format(toMilliseconds(buffer))} Millisekunden`);
      find('#delay').textContent = `${headphones ? 'rund ' : ''}${format(delay)} ms`;
      find('#delay-title').textContent = title;
      find('#delay-text').textContent = headphones && delay > headphones
        ? `${text} Der Puffer macht davon nur ${format(delay - headphones)} ms aus, der Rest ist die Funkstrecke.` : text;
      find('.echo').style.setProperty('--delay', `${(delay / CHART_RANGE) * 100}%`);
    }

    root.addEventListener('input', () => { render(); onChange(); });
    render();
    return { get delay() { return measure().delay / 1000; } };
  }

  /** Zwei Kopien derselben Stimme: leise und sofort, laut und verspätet. */
  function createEchoPlayer(context, samples) {
    const buffer = context.createBuffer(1, samples.length, phraseFormat.RATE);
    buffer.copyToChannel(samples, 0);
    const line = context.createDelay(1);
    const level = context.createGain();
    line.connect(level).connect(context.destination);
    let source = null;

    return {
      start(delay) {
        line.delayTime.value = delay;
        source = context.createBufferSource();
        Object.assign(source, { buffer, loop: true });
        const own = context.createGain();
        own.gain.value = 0.4;
        source.connect(own).connect(context.destination);
        source.connect(line);
        level.gain.setValueAtTime(0.75, context.currentTime);
        source.start();
      },
      /** Blendet kurz aus, sonst jault die Stimme beim Verstellen. */
      setDelay(delay) {
        const now = context.currentTime;
        level.gain.cancelScheduledValues(now);
        level.gain.setTargetAtTime(0, now, 0.006);
        line.delayTime.setValueAtTime(delay, now + 0.04);
        level.gain.setTargetAtTime(0.75, now + 0.05, 0.01);
      },
      stop() {
        source?.stop();
        source = null;
        level.gain.cancelScheduledValues(context.currentTime);
        level.gain.setValueAtTime(0, context.currentTime);
      },
    };
  }

  Object.assign(window.Studio, { createLatencyLab, createEchoPlayer });
})();

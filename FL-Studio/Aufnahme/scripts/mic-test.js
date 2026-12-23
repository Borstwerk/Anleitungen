/* Pegeltest mit dem eigenen Mikrofon. Der Ton bleibt im Browser, wird nicht gespeichert und nicht abgespielt. */
(() => {
  'use strict';

  const { booth, levelStrip } = window.Studio;

  const COLUMNS = 240;
  const COLUMN_MS = 33; // Das Papier zeigt damit rund acht Sekunden.
  const SILENCE = -42; // Darunter ist noch niemand zu hören.
  const ERRORS = {
    NotAllowedError: 'Der Zugriff aufs Mikrofon wurde nicht erlaubt. Du kannst ihn in der Adressleiste des Browsers freigeben.',
    NotFoundError: 'Der Browser findet kein Mikrofon. Ist es angeschlossen?',
  };
  const FALLBACK = 'Das Mikrofon ist hier nicht verfügbar. Öffne die Seite per Doppelklick in Chrome, Edge oder Safari.';

  /** @param {{ button, canvas, verdict, name }} view @param {() => void} onStart */
  function createMicTest({ button, canvas, verdict, name }, { onStart }) {
    let columns = new Array(COLUMNS).fill(0);
    let session = null;
    let isStarting = false;

    const draw = () => levelStrip.drawStrip(canvas.getContext('2d'), canvas.width, canvas.height, columns);

    function say(text, mood = '') {
      if (verdict.textContent !== text) verdict.textContent = text;
      verdict.dataset.mood = mood;
    }

    function showRunning(isRunning) {
      button.textContent = isRunning ? 'Test beenden' : 'Mikrofon testen';
      button.setAttribute('aria-pressed', String(isRunning));
    }

    async function start() {
      isStarting = true;
      onStart();
      try {
        if (!navigator.mediaDevices) throw new Error('mediaDevices fehlt');
        // Die Automatik des Browsers würde den Pegel verändern, den wir messen wollen.
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        const context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 2048;
        context.createMediaStreamSource(stream).connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        columns = new Array(COLUMNS).fill(0);
        session = { stream, context, timer: setInterval(() => measure(analyser, samples), COLUMN_MS), ticks: 0 };
        name.textContent = stream.getAudioTracks()[0]?.label ?? '';
        showRunning(true);
        say('Sing oder sprich die lauteste Stelle deines Songs.');
      } catch (error) {
        say(ERRORS[error.name] ?? FALLBACK, 'bad');
      }
      isStarting = false;
    }

    function measure(analyser, samples) {
      analyser.getFloatTimeDomainData(samples);
      columns.push(samples.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0));
      columns.shift();
      draw();
      session.ticks += 1;
      if (session.ticks % 12) return; // Ein Urteil, das ständig wechselt, kann niemand lesen.
      const peak = booth.toDecibels(Math.max(...columns));
      if (peak < SILENCE) {
        say('Noch ist fast nichts zu hören. Sing die lauteste Stelle.');
        return;
      }
      const { title, text, mood } = booth.judgeLevel(peak);
      const shown = peak >= 0 ? 'über 0' : Math.round(peak).toString().replace('-', '−');
      say(`${title}, Spitze ${shown} dB. ${text}`, mood);
    }

    function stop() {
      if (!session) return;
      clearInterval(session.timer);
      session.stream.getTracks().forEach((track) => track.stop());
      session.context.close();
      session = null;
      showRunning(false);
    }

    button.addEventListener('click', () => {
      if (session) stop(); else if (!isStarting) start();
    });
    window.addEventListener('pagehide', stop);
    draw();
    return { stop };
  }

  window.Studio.createMicTest = createMicTest;
})();

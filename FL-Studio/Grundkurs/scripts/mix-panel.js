/* Vier Regler, Hall und eine Anzeige, die vor dem Übersteuern warnt. */
(() => {
  'use strict';

  const { tracks } = window.Studio.houseSong;
  const element = (id) => document.getElementById(id);

  const FLOOR = -36; // Dezibel am linken Rand der Anzeige
  const HEADROOM = 3; // Dezibel rechts von der Null
  const FALL = 14; // Dezibel pro Sekunde, mit denen die Anzeige sinkt
  const CLIP_HOLD = 900; // Millisekunden, die eine Übersteuerung stehen bleibt

  const toDecibels = (peak) => 20 * Math.log10(Math.max(peak, 1e-5));

  function judge(decibels) {
    if (decibels > 0) return 'Über 0 dB. In FL Studio würde es jetzt kratzen. Zieh Regler herunter, statt andere hochzuschieben.';
    if (decibels > -3) return 'Knapp unter der Grenze. Für die Lautheit ist später noch Zeit.';
    if (decibels > -12) return 'Gut. Die lautesten Stellen haben noch Luft nach oben.';
    return 'Noch leise. Warte, bis alle Spuren spielen, bevor du etwas änderst.';
  }

  /** @param {{ onLevel(track, value), onReverb(value) }} handlers */
  function createMixPanel({ onLevel, onReverb }) {
    const faders = tracks.map(({ name, label, color }) => {
      const row = document.createElement('label');
      row.className = 'slider';
      row.style.setProperty('--track', color);
      row.innerHTML = `<span>${label}</span><input type="range" min="0" max="100"><output></output>`;
      const [, input, output] = row.children;
      input.addEventListener('input', () => onLevel(name, Number(input.value)));
      element('faders').append(row);
      return { name, input, output };
    });
    const reverb = element('reverb');
    reverb.addEventListener('input', () => onReverb(Number(reverb.value)));

    let shown = -Infinity;
    let loudest = -Infinity; // seit dem Start der Wiedergabe
    let lastTime = 0;
    let clippedAt = -Infinity;

    return {
      show({ levels, reverb: amount }) {
        faders.forEach(({ name, input, output }) => {
          input.value = levels[name];
          output.textContent = levels[name];
        });
        reverb.value = amount;
        element('reverb-value').textContent = amount;
      },
      /** Vergisst den lautesten Moment, etwa nach einer Änderung am Regler. */
      reset() {
        loudest = -Infinity;
        clippedAt = -Infinity;
      },
      /** @returns {boolean} ob der Mix gerade übersteuert */
      showPeak(peak, now = performance.now()) {
        const decibels = toDecibels(peak);
        shown = Math.max(decibels, shown - (FALL * Math.min(now - lastTime, 1000)) / 1000, FLOOR);
        lastTime = now;
        loudest = Math.max(loudest, decibels);
        if (decibels > 0) clippedAt = now;
        const isClipping = now - clippedAt < CLIP_HOLD;
        element('meter').style.setProperty('--level', `${Math.min(((shown - FLOOR) / (HEADROOM - FLOOR)) * 100, 100)}%`);
        element('meter').classList.toggle('is-hot', isClipping);
        if (loudest > FLOOR) {
          element('meter-text').textContent = `Lauteste Stelle ${loudest.toLocaleString('de', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} dB`;
          element('meter-verdict').textContent = judge(loudest);
        }
        return isClipping;
      },
    };
  }

  window.Studio.createMixPanel = createMixPanel;
})();

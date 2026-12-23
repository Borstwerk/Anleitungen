/* Labor: die Gesangskette zum Selberdrehen, live mit der Beispielstimme oder einer eigenen Datei. */
(() => {
  'use strict';

  const { singer, vocalChain, vocalPresets, createLoopPlayer } = window.Studio;
  const { filter, gain, energyOf } = singer;

  const inDecibels = (value) => `${value > 0 ? '+' : ''}${String(value).replace('-', '−')} dB`;
  const inPercent = (value) => `${value} %`;
  /** Regler je Modul. Die Bezeichnungen in Großbuchstaben stehen so in FL Studio. */
  const RACK = [
    { name: 'highpass', label: 'Hochpass', plugin: 'Fruity Parametric EQ 2, Band auf High pass', controls: [['frequency', 'Frequenz', 40, 300, 5, (value) => `${value} Hz`]] },
    {
      name: 'eq', label: 'EQ', plugin: 'Fruity Parametric EQ 2',
      controls: [['mud', 'Mulm, 300 Hz', -12, 6, 1, inDecibels], ['presence', 'Präsenz, 4 kHz', -6, 9, 1, inDecibels], ['air', 'Luft, ab 9 kHz', -6, 9, 1, inDecibels]],
    },
    { name: 'deesser', label: 'De-Esser', plugin: 'Maximus, Preset „De-esser Split Band“', hasMeter: true, controls: [['threshold', 'Schwelle', -50, 0, 1, inDecibels]] },
    {
      name: 'compressor', label: 'Kompressor', plugin: 'Fruity Limiter, Reiter COMP', hasMeter: true,
      controls: [['threshold', 'THRESH', -50, 0, 1, inDecibels], ['ratio', 'RATIO', 1, 10, 0.5, (value) => `${String(value).replace('.', ',')} : 1`], ['makeup', 'GAIN', 0, 20, 1, inDecibels]],
    },
    { name: 'reverb', label: 'Hall', plugin: 'Fruity Reeverb 2 auf einer Send-Spur', controls: [['send', 'Send', 0, 80, 1, inPercent], ['length', 'Länge', 0.5, 5, 0.1, (value) => `${value.toFixed(1).replace('.', ',')} s`]] },
    { name: 'delay', label: 'Delay', plugin: 'Fruity Delay 3 auf einer Send-Spur', controls: [['send', 'Send', 0, 80, 1, inPercent]] },
  ];
  const METER_RANGE = 20; // Dezibel bis zum rechten Anschlag
  const LISTENING = 0.02; // Gewicht eines neuen Messwerts, mittelt über einige Sekunden

  /**
   * @param {object} elements rack, presets, bypass, beat, fileName, clearFile, balance
   * @param {{ beat: number, getDemo: () => AudioBuffer, getBacking: () => AudioBuffer }} options
   */
  function createChainLab(elements, { beat, getDemo, getBacking }) {
    let settings = structuredClone(vocalPresets.pop.settings);
    let isBypassed = false;
    let ownBuffer = null;
    let live = null;
    let meterRequest = null;

    const rows = RACK.map(createRow);
    const chips = Object.entries(vocalPresets).map(([name, preset]) => {
      const chip = document.createElement('button');
      Object.assign(chip, { type: 'button', className: 'chip', textContent: preset.label });
      chip.addEventListener('click', () => { settings = structuredClone(preset.settings); update(); });
      elements.presets.append(chip);
      return { chip, name };
    });

    function createRow({ name, label, plugin, hasMeter, controls }) {
      const row = document.createElement('li');
      row.innerHTML = `
        <label class="module-name"><input type="checkbox"><span><b>${label}</b><small>${plugin}</small></span></label>
        <div class="module-controls">${controls.map(([key, text, min, max, step]) => `
          <label class="slider"><span>${text}</span><input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
        ${hasMeter ? '<p class="reduction"><span>macht leiser um</span><i><b></b></i><output>0 dB</output></p>' : ''}</div>`;
      const toggle = row.querySelector('input[type=checkbox]');
      toggle.addEventListener('change', () => { settings[name].isOn = toggle.checked; update(); });
      row.querySelectorAll('input[type=range]').forEach((input) => input.addEventListener('input', () => {
        settings[name][input.dataset.key] = Number(input.value);
        update();
      }));
      elements.rack.append(row);
      return { name, row, toggle, controls, bar: row.querySelector('.reduction b'), reading: row.querySelector('.reduction output') };
    }

    function update() {
      rows.forEach(({ name, row, toggle, controls }) => {
        toggle.checked = settings[name].isOn;
        row.classList.toggle('is-off', !settings[name].isOn || isBypassed);
        controls.forEach(([key, , , , , format]) => {
          const input = row.querySelector(`[data-key=${key}]`);
          input.value = settings[name][key];
          input.nextElementSibling.textContent = format(settings[name][key]);
          input.setAttribute('aria-valuetext', format(settings[name][key]));
        });
      });
      chips.forEach(({ chip, name }) => chip.setAttribute('aria-pressed', String(JSON.stringify(vocalPresets[name].settings) === JSON.stringify(settings))));
      elements.bypass.checked = !isBypassed;
      elements.beat.disabled = Boolean(ownBuffer);
      elements.clearFile.hidden = !ownBuffer;
      applySound();
    }

    function applySound() {
      if (!live) return;
      live.chain.apply(isBypassed ? vocalChain.limitTo(settings, 0) : settings);
      live.backing.gain.setTargetAtTime(ownBuffer ? 0 : elements.beat.value / 100, live.context.currentTime, 0.02);
      Object.assign(live, { energyBefore: 0, energyAfter: 0 });
    }

    /* ---------- Klang ---------- */

    function connect(context) {
      // Schützt vor Übersteuern, wenn eine eigene Datei auf hohe Regler trifft.
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -2;
      limiter.ratio.value = 20;
      limiter.connect(context.destination);
      const output = gain(context, 1, limiter);
      const chain = vocalChain.createVocalChain(context, output, beat);
      const input = gain(context, 1, chain.input);
      const backing = gain(context, 0, output);
      const listen = (source) => {
        const analyser = context.createAnalyser();
        source.connect(filter(context, 'highpass', 500, 0, analyser)); // ohne Bässe, die das Ohr kaum wahrnimmt
        return analyser;
      };
      return {
        context, output, chain, backing, voice: createLoopPlayer(context, input), beat: createLoopPlayer(context, backing),
        before: listen(input), after: listen(chain.output), energyBefore: 0, energyAfter: 0,
      };
    }

    function start(context) {
      live ??= connect(context);
      live.output.gain.setTargetAtTime(1, context.currentTime, 0.01);
      applySound();
      live.voice.play(ownBuffer ?? getDemo());
      live.beat.play(getBacking());
      meterRequest ??= requestAnimationFrame(renderMeters);
    }

    function stop() {
      if (!live) return;
      live.voice.stop();
      live.beat.stop();
      live.output.gain.setTargetAtTime(0, live.context.currentTime, 0.05);
      cancelAnimationFrame(meterRequest);
      meterRequest = null;
      rows.forEach((row) => showReduction(row, 0));
    }

    /* ---------- Anzeigen ---------- */

    const block = new Float32Array(2048);
    function readEnergy(analyser) {
      analyser.getFloatTimeDomainData(block);
      return energyOf(block) ** 2;
    }

    function renderMeters() {
      const reductions = live.chain.reductions();
      rows.forEach((row) => showReduction(row, reductions[row.name] ?? 0));
      live.energyBefore += (readEnergy(live.before) - live.energyBefore) * LISTENING;
      live.energyAfter += (readEnergy(live.after) - live.energyAfter) * LISTENING;
      elements.balance.textContent = describeBalance();
      meterRequest = requestAnimationFrame(renderMeters);
    }

    function describeBalance() {
      if (isBypassed || live.energyBefore < 1e-7) return isBypassed ? 'Kette aus: Du hörst die rohe Stimme.' : '';
      const difference = Math.round(10 * Math.log10(live.energyAfter / live.energyBefore));
      if (Math.abs(difference) <= 1) return 'Mit und ohne Kette etwa gleich laut. So vergleichst du fair.';
      return `Mit Kette etwa ${Math.abs(difference)} dB ${difference > 0 ? 'lauter' : 'leiser'} als ohne. Gleich es mit GAIN aus, bevor du vergleichst.`;
    }

    function showReduction({ bar, reading }, value) {
      if (!bar) return;
      bar.style.width = `${Math.min(value / METER_RANGE, 1) * 100}%`;
      reading.textContent = value < 0.5 ? '0 dB' : `−${Math.round(value)} dB`;
    }

    elements.bypass.addEventListener('change', () => { isBypassed = !elements.bypass.checked; update(); });
    elements.beat.addEventListener('input', applySound);
    update();

    return {
      start, stop,
      get live() { return live; },
      /** Lädt eine Aufnahme von der Festplatte. Gibt zurück, ob das geklappt hat. */
      async useFile(file, context) {
        try {
          const { buffer, label } = await window.Studio.readAudioFile(file, context);
          ownBuffer = buffer;
          elements.fileName.textContent = label;
          update();
          return true;
        } catch {
          elements.fileName.textContent = window.Studio.UNREADABLE_FILE;
          return false;
        }
      },
      forgetFile() {
        ownBuffer = null;
        elements.fileName.textContent = '';
        update();
      },
    };
  }

  window.Studio.createChainLab = createChainLab;
})();

/* Alles, was sich an der Mischung ohne die Bühne bedienen und ablesen lässt: Spur, Master, Messwerte und Aufgaben. */
(() => {
  'use strict';

  const { tracks, limits, mixes, mixTasks } = window.Studio;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const MINUS = '−';
  const decibels = (value) => `${value > 0 ? '+' : ''}${String(value).replace('-', MINUS)} dB`;
  const oneDigit = (value) => value.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace('-', MINUS);

  function describePan(pan) {
    if (pan === 0) return 'Mitte';
    return `${Math.abs(pan)} % ${pan < 0 ? 'links' : 'rechts'}`;
  }

  const FORMATS = { level: decibels, pan: describePan, send: (value) => `${value} %`, drive: decibels };

  const PRESETS = [{ label: 'Chaos', mix: mixes.chaos }, { label: 'Vorschlag', mix: mixes.tidy }];
  const isSame = (a, b) => Object.entries(a).every(([name, settings]) => Object.entries(settings).every(([key, value]) => b[name][key] === value));

  /** Regler und Schalter tragen den Namen ihrer Einstellung in `data-track` oder `data-master`. */
  function connect(kind, onChange) {
    const controls = all(`[data-${kind}]`).map((node) => ({ node, setting: node.dataset[kind], output: node.parentElement.querySelector('output') }));
    controls.forEach(({ node, setting }) => {
      if (node.type !== 'range') {
        node.addEventListener('click', () => onChange({ [setting]: node.getAttribute('aria-pressed') !== 'true' }));
        return;
      }
      Object.assign(node, kind === 'master' && setting === 'level' ? limits.master : limits[setting]);
      node.addEventListener('input', () => onChange({ [setting]: Number(node.value) }));
    });
    return (settings) => controls.forEach(({ node, setting, output }) => {
      const value = settings[setting];
      if (node.type !== 'range') {
        node.setAttribute('aria-pressed', String(value));
        return;
      }
      const text = FORMATS[setting](value);
      node.value = value;
      node.setAttribute('aria-valuetext', text);
      output.textContent = text;
    });
  }

  function addChips(container, labels, onPick) {
    const chips = labels.map((label, index) => {
      const chip = Object.assign(document.createElement('button'), { type: 'button', className: 'chip', textContent: label });
      chip.addEventListener('click', () => onPick(index));
      return chip;
    });
    container.append(...chips);
    return chips;
  }

  /** @param {object} handlers onSelect(name), onTrack(settings) für die gewählte Spur, onMaster(settings), onPreset(mix) */
  function createMixPanel({ onSelect, onTrack, onMaster, onPreset }) {
    const showTrack = connect('track', onTrack);
    const showMaster = connect('master', onMaster);
    const trackChips = addChips(element('tracks'), tracks.map(({ label }) => label), (index) => onSelect(tracks[index].name));
    const presetChips = addChips(element('presets'), PRESETS.map(({ label }) => label), (index) => onPreset(PRESETS[index].mix));
    const taskItems = mixTasks.map(({ text }) => Object.assign(document.createElement('li'), { textContent: text }));
    element('mix-tasks').append(...taskItems);

    return {
      showMix(mix, selected) {
        const { label, lowCut } = tracks.find(({ name }) => name === selected);
        element('now').textContent = label;
        element('low-cut').textContent = `Low-Cut ${lowCut} Hz`;
        trackChips.forEach((chip, index) => {
          const { name } = tracks[index];
          chip.setAttribute('aria-pressed', String(name === selected));
          chip.classList.toggle('is-silent', !window.Studio.isAudible(mix, name));
        });
        presetChips.forEach((chip, index) => chip.setAttribute('aria-pressed', String(isSame(PRESETS[index].mix, mix))));
        showTrack(mix[selected]);
        showMaster(mix.master);
      },

      /** @param {{ peak: number, loudness: number }} measured Dezibel und LUFS */
      showMeasurement(mix, measured) {
        const isClipping = measured.peak >= 0;
        element('peak').textContent = `${oneDigit(measured.peak)} dB${isClipping ? ', übersteuert' : ''}`;
        element('peak').classList.toggle('is-hot', isClipping);
        element('loudness').textContent = `${oneDigit(measured.loudness)} LUFS`;
        const results = mixTasks.map(({ isDone }) => isDone(mix, measured));
        taskItems.forEach((item, index) => {
          item.classList.toggle('is-done', results[index]);
          item.setAttribute('aria-label', `${results[index] ? 'Geschafft' : 'Offen'}: ${mixTasks[index].text}`);
        });
        const count = results.filter(Boolean).length;
        const text = count === mixTasks.length ? 'Alle sechs Aufgaben geschafft' : `${count} von ${mixTasks.length} Aufgaben geschafft`;
        all('.task-count').forEach((node) => { if (node.textContent !== text) node.textContent = text; });
      },
    };
  }

  window.Studio.createMixPanel = createMixPanel;
})();

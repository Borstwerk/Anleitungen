/* Spurenplan: jede Station als Zeile mit den echten Noten ihrer Spur, gelesen aus song.js. */
(() => {
  'use strict';

  const { groups, stations, song, guideUrl } = window.Studio;
  const TOTAL_STEPS = song.BARS * song.STEPS_PER_BAR;
  const ROW_HEIGHT = 40;

  /** Zeichnet die Ereignisse einer Spur als kleine Notenrolle: oben hohe, unten tiefe Töne. */
  function noteRects(events) {
    const pitched = events.filter((event) => event.notes.length);
    const voices = [...new Set(events.filter((event) => !event.notes.length).map((event) => event.voice))];
    const pitches = pitched.flatMap((event) => event.notes);
    const lowest = Math.min(...pitches);
    const range = Math.max(Math.max(...pitches) - lowest, 1);

    return events.flatMap(({ bar, step, length, notes, velocity, voice }) => {
      const x = bar * song.STEPS_PER_BAR + step;
      const opacity = 0.35 + 0.65 * velocity;
      const rect = (y, height) => (
        `<rect x="${x + 0.08}" y="${y.toFixed(1)}" width="${Math.max(length - 0.16, 0.5)}" height="${height}" opacity="${opacity.toFixed(2)}"/>`);
      if (notes.length) return notes.map((note) => rect(4 + (1 - (note - lowest) / range) * (ROW_HEIGHT - 12), 4));
      if (pitched.length) return []; // Knistern und Anlauf liegen unter den Noten, das würde sie verdecken.
      const lane = (ROW_HEIGHT - 8) / voices.length;
      return [rect(4 + voices.indexOf(voice) * lane, Math.max(lane - 3, 4))];
    }).join('');
  }

  /** Station 12 hat keine Noten. Gezeigt wird, wie die Musik bei jeder Kick kurz Platz macht. */
  function duckingCurve() {
    const beats = Array.from({ length: TOTAL_STEPS / 4 }, (_, beat) => {
      const x = beat * 4;
      return `L${x} 8 L${x + 0.15} 32 C${x + 1.2} 30 ${x + 1.4} 8 ${x + 2.4} 8`;
    });
    return `<path d="M0 ${ROW_HEIGHT} ${beats.join(' ')} L${TOTAL_STEPS} 8 V${ROW_HEIGHT} Z" opacity="0.75"/>`;
  }

  function createRow(station, index, onToggle) {
    const row = document.createElement('li');
    row.className = 'track';
    row.style.setProperty('--track', groups[station.group].color);
    const picture = index === song.MIX_TRACK ? duckingCurve() : noteRects(song.patterns[index]);
    row.innerHTML = `
      <span class="track-number">${index + 1}</span>
      <div class="track-text">
        <a href="${guideUrl(station.folder)}">${station.title}</a>
        <p>${station.lesson}</p>
      </div>
      <div class="track-notes">
        <span>${station.track}</span>
        <svg viewBox="0 0 ${TOTAL_STEPS} ${ROW_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">${picture}</svg>
      </div>
      <label class="track-check"><input type="checkbox"> <span>erledigt</span></label>`;
    const checkbox = row.querySelector('input');
    checkbox.setAttribute('aria-label', `${station.title} erledigt`);
    checkbox.addEventListener('change', () => onToggle(index, checkbox.checked));
    return { row, checkbox };
  }

  function createTrackPlan(list, onToggle) {
    const rows = stations.map((station, index) => createRow(station, index, onToggle));
    list.append(...rows.map(({ row }) => row));

    function setStations(states) {
      rows.forEach(({ row, checkbox }, index) => {
        row.classList.toggle('is-off', !states[index].isOn);
        checkbox.checked = states[index].isDone;
      });
    }

    /** Setzt den Abspielstrich, oder blendet ihn mit null aus. */
    function setPosition(step) {
      list.classList.toggle('is-playing', step !== null);
      if (step !== null) list.style.setProperty('--position', step / TOTAL_STEPS);
    }

    return { setStations, setPosition };
  }

  window.Studio.createTrackPlan = createTrackPlan;
})();

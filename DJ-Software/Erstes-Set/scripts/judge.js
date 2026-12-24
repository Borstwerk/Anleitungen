/* Wie gut ein Wechsel saß. Geprüft wird nur, was hier zählt: Stille, Tempo und die Stelle im Song. */
(() => {
  'use strict';

  const { songForm } = window.Studio;
  const { OUTRO, END } = songForm;

  const PAUSE = 0.5; // Sekunden Stille, ab denen es auffällt
  const VERDICTS = {
    clean: { label: 'Sauber', text: 'Sauber gewechselt.' },
    gap: { label: 'Loch', text: 'Dazwischen war es still.' },
    stumble: { label: 'Stolpert', text: 'Zwei Tempos zugleich: Die Beats stolpern übereinander.' },
    early: { label: 'Zu früh', text: 'Zu früh: Der alte Song war noch mittendrin.' },
    late: { label: 'Zu spät', text: 'Zu spät: Der alte Song war weg, bevor der neue Bass da war.' },
  };

  /**
   * @param {object} change
   * @param {string} change.type
   * @param {number} change.beat Schlag des alten Songs, auf dem gewechselt wird
   * @param {boolean} change.isHeld lief das Outro im Kreis?
   * @param {boolean} change.isSynced liefen beide im selben Tempo?
   * @param {number} change.pause Sekunden Stille davor
   */
  function nameOf({ type, beat, isHeld, isSynced, pause }) {
    if (pause > PAUSE) return 'gap';
    if (type === 'blend' && !isSynced) return 'stumble';
    if (beat < OUTRO) return 'early';
    return type === 'blend' && beat >= END && !isHeld ? 'late' : 'clean';
  }

  window.Studio.judgeChange = (change) => {
    const name = nameOf(change);
    return { ...change, name, isClean: name === 'clean', ...VERDICTS[name] };
  };
})();

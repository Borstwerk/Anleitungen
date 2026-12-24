/* Der Abschnitt mit dem Schaubild: das Vorbild und die eigene letzte Fahrt samt Bericht. */
(() => {
  'use strict';

  const { createTripChart, planRide, createChips } = window.Studio;

  function createTripLog({ canvas, choices, report }) {
    const chart = createTripChart(canvas);
    const plan = planRide();
    let own = null;
    const chips = createChips(choices, [{ label: 'So sieht ein ruhiger Übergang aus' }, { label: 'Deine letzte Fahrt', isOwn: true }], ({ isOwn }) => select(Boolean(isOwn)));
    chips[1].chip.disabled = true;

    function select(isOwn) {
      const ride = isOwn ? own : plan;
      chips.forEach(({ chip }, index) => chip.setAttribute('aria-pressed', String(Boolean(index) === isOwn)));
      chart.show(ride);
      report.replaceChildren(...(ride.report ?? []).map(({ label, isGood, hint }) => {
        const row = document.createElement('li');
        row.className = isGood ? 'is-good' : 'is-missed';
        row.textContent = isGood ? label : `${label}: noch nicht. ${hint}`;
        return row;
      }));
    }

    select(false);

    return {
      /** Merkt sich eine fertige Fahrt und zeigt sie gleich. */
      keep(ride) {
        if (ride === own) return;
        own = ride;
        chips[1].chip.disabled = false;
        select(true);
      },
    };
  }

  window.Studio.createTripLog = createTripLog;
})();

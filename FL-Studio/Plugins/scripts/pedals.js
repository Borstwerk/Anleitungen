/* Die sechs Pedale: Tier, Effekt, Farbe und Text. Reihenfolge = Reihenfolge beim Öffnen der Seite. */
(() => {
  'use strict';

  const inPercent = (value) => `${Math.round(value * 100)} %`;
  /** Raster des Stotterns: Stücke pro Schlag. */
  const STUTTER_RATES = [{ slices: 2, label: 'Achtel' }, { slices: 4, label: 'Sechzehntel' }, { slices: 8, label: 'Zweiunddreißigstel' }];
  const stutterRate = (amount) => STUTTER_RATES[Math.round(amount * (STUTTER_RATES.length - 1))];

  /** `amount` ist der Regler von 0 bis 1 beim Öffnen der Seite. */
  const pedals = [
    {
      name: 'distortion', effect: 'Verzerrung', animal: 'Igel', color: '#ee6a34', plugin: 'Fruity Blood Overdrive', knob: 'Stärke', amount: 0.5,
      text: 'Drückt laute Stellen platt und stellt dabei neue Obertöne auf. Wenig klingt warm, viel kratzt.',
    },
    {
      name: 'filter', effect: 'Filter', animal: 'Wal', color: '#8fbcd6', plugin: 'Fruity Filter', knob: 'Öffnung', amount: 0.45,
      text: 'Siebt die Höhen heraus und lässt die Tiefen durch. Langsam geöffnet ist er der klassische Anlauf vor dem Refrain.',
    },
    {
      name: 'chorus', effect: 'Chorus', animal: 'Frösche', color: '#a9d6bf', plugin: 'Fruity Chorus', knob: 'Tiefe', amount: 0.6,
      text: 'Singen alles leicht verspätet und verstimmt mit. Aus einem Klang wird eine Gruppe, links und rechts verteilt.',
    },
    {
      name: 'stutter', effect: 'Stottern', animal: 'Specht', color: '#d9423f', plugin: 'Gross Beat, ab Signature', knob: 'Raster', amount: 0.5,
      format: (amount) => stutterRate(amount).label, step: 0.5,
      text: 'Hackt aus jedem Schlag das erste Stück heraus und wiederholt es, bis der nächste Schlag kommt.',
    },
    {
      name: 'delay', effect: 'Echo', animal: 'Papageien', color: '#e9ab22', plugin: 'Fruity Delay 3', knob: 'Wiederholung', amount: 0.45,
      text: 'Plappern alles nach, drei Sechzehntel später und jedes Mal leiser.',
    },
    {
      name: 'reverb', effect: 'Hall', animal: 'Fledermaus', color: '#c9b0dc', plugin: 'Fruity Reeverb 2', knob: 'Anteil', amount: 0.45,
      text: 'Bringt ihre Höhle mit. Jeder Ton prallt tausendfach von den Wänden zurück und klingt nach Raum.',
    },
  ].map((pedal) => ({ format: inPercent, step: 0.01, ...pedal }));

  /** Fertige Ketten zum Ausprobieren. `awake` nennt die wachen Pedale in ihrer Reihenfolge mit Reglerstellung. */
  const boards = [
    { label: 'Stadion', awake: { chorus: 0.6, delay: 0.45, reverb: 0.55 } },
    { label: 'Probenkeller', awake: { distortion: 0.7, reverb: 0.35 } },
    { label: 'Unter Wasser', awake: { filter: 0.32, chorus: 0.85, reverb: 0.5 } },
    { label: 'Schluckauf', awake: { stutter: 0.5, filter: 0.62, delay: 0.5 } },
  ];

  Object.assign(window.Studio, { pedals, pedalBoards: boards, stutterRate });
})();

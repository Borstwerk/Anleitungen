/*
 * Die acht Übergänge als Zirkusnummern. `curve(t)` beschreibt die Regler während des Übergangs, t läuft von 0 bis 1.
 * Dieselben Kurven steuern den Klang, das Trapez und die Zeichnung.
 */
(() => {
  'use strict';

  /** Zeitplan in Takten: Erst A allein, acht Takte Übergang, dann B allein. */
  const TIMES = { start: 4, length: 8, total: 16 };
  const SONG_TEMPO = 124;
  const RAMP_TEMPO = 128;
  /** So lange vor der Phrasengrenze, in Anteilen des Übergangs. */
  const ONE_BEAT = 1 / 32;
  const ONE_BAR = 1 / 8;

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ramp = (t, from, to) => clamp((t - from) / (to - from));
  const isBefore = (t) => (t < 0.5 ? 1 : 0);
  const isAfter = (t) => (t < 0.5 ? 0 : 1);

  /** Alle Regler in Ruhe. Lautstärke, Bass, Band und Stimme je Song, dazu Hochpass, Echo und Wiederholung für A. */
  const REST = { aLevel: 1, bLevel: 1, aBass: 1, bBass: 1, aThin: 0, aEcho: 0, aVoice: 1, bBand: 1, roll: 0, tempo: SONG_TEMPO };

  /** `name` steht so im Speicher und darf sich nicht ändern. `controls` sind die Regler, die gezeichnet werden. */
  const acts = [
    {
      name: 'xfade', label: 'Crossfade', controls: ['aLevel', 'bLevel'],
      curve: (t) => ({ aLevel: Math.cos((t * Math.PI) / 2), bLevel: Math.sin((t * Math.PI) / 2) }),
      story: 'A wird acht Takte lang leiser, B gleichzeitig lauter.',
      when: 'Ruhige Stellen, Intros und Outros. Haben beide Songs Kick und Bass, wird es matschig.',
      steps: [
        'Im Menü des Clips von A <b>Automate › Volume</b> wählen. Über dem Clip liegt jetzt eine Kurve für die Lautstärke.',
        'Die Kurve am Ende über acht Takte auf null ziehen.',
        'Bei B dasselbe umgekehrt, über denselben acht Takten.',
      ],
    },
    {
      name: 'bass', label: 'Bass-Swap', controls: ['aLevel', 'bLevel', 'aBass', 'bBass'],
      curve: (t) => ({ aLevel: 1 - ramp(t, 0.5, 1), bLevel: ramp(t, 0, 0.4), aBass: isBefore(t), bBass: isAfter(t) }),
      story: 'B kommt ohne Bass dazu. Auf der Phrasengrenze wechselt der Bass von A zu B, dann blendet A aus.',
      when: 'Immer, wenn beide Songs Kick und Bass haben, also bei fast jeder Tanzmusik.',
      steps: [
        'Jeder Song hat seinen eigenen Mixer-Track. Rechts im Mixer sitzt der eingebaute EQ mit drei Bändern.',
        'Rechtsklick auf den Regler von <b>Band 1</b> (Low Shelf), <b>Create automation clip</b>. Einmal für A, einmal für B.',
        'Auf der Phrasengrenze springt der Bass von A nach unten und der von B auf normal. Rechtsklick auf den rechten Punkt, Kurventyp <b>Hold</b>.',
        'Danach A mit dem Fader ausblenden.',
      ],
    },
    {
      name: 'filter', label: 'Filter-Sweep', controls: ['aLevel', 'bLevel', 'aThin', 'bBass'],
      curve: (t) => ({ aThin: ramp(t, 0, 0.9), aLevel: 1 - ramp(t, 0.88, 1), aBass: t < 0.12 ? 1 : 0, bLevel: ramp(t, 0.2, 0.6), bBass: 0 }),
      story: 'Ein Hochpass nimmt A von unten her weg, bis nur ein dünner Rest bleibt. B wartet mit dem Bass bis zum Schluss.',
      when: 'Spannung vor einem Drop. Mit einem Becken am Ende noch größer.',
      steps: [
        '<b>Fruity Filter</b> auf den Track von A laden. <b>High Pass</b> ganz auf, <b>Low Pass</b> und <b>Band Pass</b> ganz zu.',
        'Rechtsklick auf <b>Cutoff Freq</b>, <b>Create automation clip</b>, und die Kurve langsam steigen lassen.',
        'Den Bass von B wie beim Bass-Swap erst am Ende freigeben.',
      ],
    },
    {
      name: 'echo', label: 'Echo-Out', controls: ['aLevel', 'bLevel', 'aEcho'],
      curve: (t) => ({ aLevel: isBefore(t), aEcho: t >= 0.5 - ONE_BEAT && t < 0.5 ? 1 : 0, bLevel: t < 0.5 + ONE_BAR ? 0 : 1 }),
      story: 'A hört auf der Phrasengrenze auf, sein letzter Schlag hallt nach. Einen Takt später kommt B.',
      when: 'Tempo oder Tonart passen nicht. Das Echo füllt die Lücke, und beide Songs klingen nie zusammen.',
      steps: [
        '<b>Fruity Delay 3</b> auf den Track von A laden: <b>Tempo Sync</b> an, <b>Time</b> auf drei Steps, <b>Level</b> beim Feedback etwa auf die Hälfte.',
        'Den Regler <b>Wet</b> unter Input automatisieren: null, und nur auf dem letzten Schlag voll.',
        'Den Clip von A auf der Phrasengrenze abschneiden. Den Fader lässt du oben, sonst ist auch das Echo weg.',
        'B einen Takt später beginnen lassen.',
      ],
    },
    {
      name: 'cut', label: 'Harter Schnitt', controls: ['aLevel', 'bLevel'],
      curve: (t) => ({ aLevel: isBefore(t), bLevel: isAfter(t) }),
      story: 'A spielt bis zur Phrasengrenze. Auf der Eins steht B da.',
      when: 'Hip-Hop, Überraschungen, Wechsel direkt in den Drop. Klappt nur genau auf der Eins.',
      steps: [
        'In der Playlist das Schneidewerkzeug nehmen (<kbd>C</kbd>) und A genau auf der Phrasengrenze trennen.',
        'Den Rest mit Rechtsklick löschen.',
        'B so legen, dass seine Eins genau dort beginnt. Keine Automation nötig.',
      ],
    },
    {
      name: 'roll', label: 'Loop-Roll', controls: ['aLevel', 'bLevel', 'roll'],
      curve: (t) => ({ aLevel: isBefore(t), bLevel: isAfter(t), roll: t >= 0.5 - ONE_BAR && t < 0.5 ? 1 : 0 }),
      story: 'Im letzten Takt stottert A: Der erste Schlag wiederholt sich als Viertel, Achtel und Sechzehntel. Dann übernimmt B.',
      when: 'Kurz vor einem Drop. Baut in einem einzigen Takt Spannung auf.',
      steps: [
        'Den ersten Schlag im letzten Takt von A herausschneiden.',
        'Damit den Takt füllen: zwei Viertel, dann zwei Achtel, dann vier Sechzehntel, jedes Mal kürzer geschnitten.',
        'Mit <b>Gross Beat</b> (ab Signature) geht es über die <b>Time Slots</b>: Rechtsklick auf einen Slot, <b>Create automation clip</b>, Kurventyp <b>Hold</b>.',
      ],
    },
    {
      name: 'aca', label: 'Acapella-Brücke', controls: ['aLevel', 'aVoice', 'bLevel', 'bBand'],
      curve: (t) => ({ aLevel: isBefore(t), aVoice: 0, bBand: isAfter(t), bBass: isAfter(t), bLevel: 1 }),
      story: 'B singt schon über der Musik von A, und A hält so lange den Mund. Auf der Phrasengrenze übernimmt auch die Band von B.',
      when: 'Die Tonarten passen. Alle erkennen B, bevor der Song richtig da ist.',
      steps: [
        'Beide Songs in Spuren trennen, siehe <a href="../Remix/index.html#fl-studio">Station 14</a>.',
        'Den Gesang von B eine Phrase früher beginnen lassen, den von A in dieser Phrase stumm schalten.',
        'Auf der Phrasengrenze die Musik von B starten und A beenden.',
      ],
    },
    {
      name: 'ramp', label: 'Tempo-Rampe', controls: ['aLevel', 'bLevel', 'aBass', 'bBass', 'tempo'],
      curve: (t) => ({ aLevel: 1 - ramp(t, 0.5, 1), bLevel: ramp(t, 0, 0.4), aBass: isBefore(t), bBass: isAfter(t), tempo: SONG_TEMPO + (RAMP_TEMPO - SONG_TEMPO) * t }),
      story: 'B ist eigentlich schneller. Während des Übergangs steigt das Tempo von 124 auf 128 BPM, dazu ein Bass-Swap.',
      when: 'Zwei Songs mit etwas verschiedenem Tempo hintereinander. Bis etwa fünf Prozent fällt es kaum auf.',
      steps: [
        'Rechtsklick auf die Tempo-Anzeige, <b>Create automation clip</b>. Am Anfang und Ende des Übergangs je einen Punkt setzen.',
        'Exakte Werte gehen über einen Umweg: Rechtsklick auf die Tempo-Anzeige, <b>Type in value</b>, 128 eingeben, dann <b>Copy value</b>. Am Punkt <b>Paste value</b>.',
        'Alle Audio-Clips brauchen den Modus <b>Stretch</b>. Die e3-Modi folgen keinem Tempowechsel, und bei Resample leiert die Tonhöhe.',
        'Dazu ein Bass-Swap.',
      ],
    },
  ];

  const findAct = (name) => acts.find((act) => act.name === name) ?? acts[1];

  /**
   * Stellung aller Regler. Vor und nach dem Übergang bleiben sie stehen, wo der Clip beginnt oder endet, wie in FL Studio.
   * @param {number} bar Takte seit dem Anfang, mit Nachkommastellen
   */
  function settingsAt(act, bar) {
    const t = (bar - TIMES.start) / TIMES.length;
    if (t < 0) return { ...REST, ...act.curve(0), aLevel: 1, aVoice: 1, bLevel: 0 };
    if (t >= 1) return { ...REST, ...act.curve(1), aLevel: 0, bLevel: 1, bBass: 1 };
    return { ...REST, ...act.curve(t) };
  }

  const LOUD = 0.3;
  const SAMPLES = 128;

  /** Was gleichzeitig zu hören ist, aus den Kurven berechnet. Angaben in Takten. */
  function overlapOf(act) {
    const moments = Array.from({ length: SAMPLES }, (_, index) => settingsAt(act, TIMES.start + ((index + 0.5) / SAMPLES) * TIMES.length));
    const barsWith = (test) => (moments.filter(test).length / SAMPLES) * TIMES.length;
    const areLoud = ({ aLevel, bLevel }) => aLevel > LOUD && bLevel > LOUD;
    return {
      songs: barsWith(areLoud),
      basses: barsWith((moment) => areLoud(moment) && moment.aBass > 0 && moment.bBass > 0),
    };
  }

  window.Studio.actRules = { TIMES, acts, findAct, settingsAt, overlapOf, SONG_TEMPO, RAMP_TEMPO };
})();

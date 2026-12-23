/* Was man mit FL Studio vorhat und welche Edition es dafür mindestens braucht. Die Kürzel teilen sich beide Fassungen der Seite. */
(() => {
  'use strict';

  const { rankOf } = window.Studio;

  const goalGroups = [
    { label: 'Songs bauen', goals: [
      { id: 'beats', needs: 'F', title: 'Beats und Melodien bauen', detail: 'Step-Sequencer, Piano Roll, Mixer, FLEX, 3x Osc' },
      { id: 'clips', needs: 'P', title: 'Mehr als acht Audio-Clips im Song', detail: 'Jedes Stück Audio in der Playlist zählt' },
      { id: 'synth', needs: 'P', title: 'Eigene Sounds mit Sytrus', detail: '3x Osc und andere Synthesizer hat schon Fruity' },
      { id: 'bigsynth', needs: 'A', title: 'Harmor, Sakura oder Toxic Biohazard spielen', detail: 'Zehn Instrumente gibt es nur hier' },
      { id: 'guitar', needs: 'S', title: 'Gitarre mit Verstärker und Effekten', detail: 'Hardcore. Zum Aufnehmen genügt Producer' },
    ] },
    { label: 'Mit Stimme arbeiten', goals: [
      { id: 'rec', needs: 'P', title: 'Eigene Stimme aufnehmen', detail: 'Audio-Aufnahme' },
      { id: 'tune', needs: 'P', title: 'Autotune', detail: 'Pitcher' },
      { id: 'timing', needs: 'P', title: 'Gesang aufs Tempo ziehen', detail: 'Newtime' },
      { id: 'newtone', needs: 'S', title: 'Einzelne gesungene Töne verschieben', detail: 'NewTone' },
      { id: 'formant', needs: 'A', title: 'Tonhöhe und Formant frei verschieben', detail: 'Pitch Shifter, PitchHiker. Beim Autotune hält schon Pitcher die Formanten' },
      { id: 'vocoder', needs: 'F', title: 'Roboterstimme', detail: 'Fruity Vocoder' },
    ] },
    { label: 'Fremde Musik umbauen', goals: [
      { id: 'stems', needs: 'P', title: 'Songs in Spuren trennen', detail: 'Gesang, Drums, Bass und Rest' },
      { id: 'stems6', needs: 'A', title: 'Gitarre und Klavier einzeln heraustrennen', detail: 'Stem-Trennung in sechs Spuren' },
      { id: 'chops', needs: 'P', title: 'Vocal Chops mit Slicex', detail: 'Einfacher geht es in Fruity mit Fruity Slicer' },
      { id: 'edit', needs: 'P', title: 'Audio schneiden und entrauschen', detail: 'Edison' },
      { id: 'gross', needs: 'S', title: 'Stottern, Halftime, Tape-Stop', detail: 'Gross Beat' },
    ] },
  ];

  const goals = goalGroups.flatMap((group) => group.goals);

  /**
   * @param {string[]} chosen Kürzel der angehakten Ziele
   * @returns {{ needed: string, deciding: object[], next: string }} kleinste passende Edition, die Ziele, wegen denen es
   *   keine kleinere sein kann, und die Edition, die ohne sie reichen würde
   */
  function judgeGoals(chosen) {
    const picked = goals.filter(({ id }) => chosen.includes(id));
    const highest = (list) => list.reduce((best, { needs }) => (rankOf(needs) > rankOf(best) ? needs : best), 'F');
    const needed = highest(picked);
    const deciding = picked.filter(({ needs }) => needs === needed);
    return { needed, deciding, next: highest(picked.filter((goal) => !deciding.includes(goal))) };
  }

  Object.assign(window.Studio, { goalGroups, goals, judgeGoals });
})();

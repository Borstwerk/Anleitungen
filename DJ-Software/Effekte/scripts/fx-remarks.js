/* Was bei Effekten im jeweiligen Programm besonders ist, und die Aufgaben für den Hörtest. */
(() => {
  'use strict';

  const { djEffects } = window.Studio;

  /** Vor allem: Klingt ein Echo weiter, wenn der Lautstärkeregler zu ist? */
  const fxRemarks = {
    virtualdj: 'Ob ein Echo weiterklingt, wenn der Regler unten ist, entscheidet die Option fxProcessing: vor oder hinter Lautstärke und Crossfader.',
    djay: 'Schau unter Settings > Mixer nach FX routing. Laut Handbuch klingen Effekte bei „Pre-Fader“ weiter und verschwinden bei „Post-Fader“ mit dem Song.',
    rekordbox: 'Für den Ausstieg gibt es eine eigene Gruppe, die Release FX. Sie schalten beim Loslassen auch die Beat FX aus. Die Stärke heißt FX LEVEL/DEPTH.',
    serato: 'Bei älteren Mischpulten verstummt das Echo mit dem Regler, wenn die Effekte nicht „post-fader“ laufen. Probier es an deinem Gerät aus.',
    traktor: 'Die FX Units arbeiten zuerst als Insert. Willst du ein Echo ausklingen lassen, stell sie auf Post-Fader um. Der Knopf D/W mischt Original und Effekt.',
    mixxx: 'Effekte liegen hinter Lautstärke und Crossfader, ein Echo klingt also weiter. Auf ein Deck kommen sie über den Knopf FX1 am Mischpult.',
  };

  const REASONS = {
    echo: 'Jeder Schlag kommt noch einmal, leiser und im Takt.',
    reverb: 'Der Song steht in einem großen Raum, und hinter jedem Schlag hängt eine Fahne.',
    flanger: 'Ein Rauschen wandert langsam auf und ab wie ein Düsenjet.',
    phaser: 'Der Klang dreht sich weich in sich, ohne das Rauschen des Flangers.',
    crusher: 'Alles knistert und kratzt, auch der Bass.',
    gate: 'Der Song geht im Takt an und aus.',
  };
  const fxEarTasks = djEffects.filter(({ name }) => REASONS[name]).map(({ name, label }) => ({ name, label, reason: REASONS[name] }));

  const fxNames = djEffects.map(({ label, sound, use, names }) => ({ label, use: `${sound} ${use}`, names }));

  Object.assign(window.Studio, { fxRemarks, fxEarTasks, fxNames });
})();

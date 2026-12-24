/* Reglerkurven aus Punkten [Schlag, Wert], dazwischen gerade Linien. Für alles, was sich im Takt von selbst bewegt. */
(() => {
  'use strict';

  function valueAt(points, beat) {
    const next = points.findIndex(([place]) => place > beat);
    if (next === 0) return points[0][1];
    if (next < 0) return points.at(-1)[1];
    const [[fromBeat, from], [toBeat, to]] = [points[next - 1], points[next]];
    return from + ((to - from) * (beat - fromBeat)) / (toBeat - fromBeat);
  }

  window.Studio.valueAt = valueAt;
})();

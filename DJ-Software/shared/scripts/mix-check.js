/* Hört dem Mix zu: Laufen die Beats zusammen, gibt es zwei Bässe, ist überhaupt etwas da? Danach richtet sich die Tanzfläche. */
(() => {
  'use strict';

  const { crossGain } = window.Studio;

  const AUDIBLE = 0.12;
  const DRIFT = 0.07; // Schläge, ab denen zwei Bassdrums hörbar stolpern
  const HAS_BASS = { eq: -0.35, filter: 0.35, level: 0.3 };

  const levelOf = (scene, name) => scene[name].fader ** 2 * crossGain[name](scene.cross);

  /** Abstand zweier Decks zum nächsten gemeinsamen Schlag, höchstens ein halber. */
  function driftOf(beatA, beatB) {
    const distance = Math.abs(beatA - beatB) % 1;
    return Math.min(distance, 1 - distance);
  }

  const hasBass = (deck, level) => level > HAS_BASS.level && deck.low > HAS_BASS.eq && deck.filter < HAS_BASS.filter;

  /**
   * @param {object} scene Stellung aller Regler
   * @param {{ a: { isRunning, beat }, b: { isRunning, beat } }} motion
   * @returns {{ mood: 'wait' | 'stumble' | 'mud' | 'dance', text: string, levels: { a: number, b: number } }}
   */
  function checkMix(scene, motion) {
    const levels = Object.fromEntries(['a', 'b'].map((name) => [name, motion[name].isRunning ? levelOf(scene, name) : 0]));
    const [hearsA, hearsB] = [levels.a > AUDIBLE, levels.b > AUDIBLE];
    const result = (mood, text) => ({ mood, text, levels });
    if (!hearsA && !hearsB) return result('wait', 'Stille. Alle schauen dich an.');
    if (!hearsA || !hearsB) return result('dance', `Nur Deck ${hearsA ? 'A' : 'B'} ist zu hören. Die Leute tanzen.`);
    if (driftOf(motion.a.beat, motion.b.beat) > DRIFT) return result('stumble', 'Die Beats laufen auseinander, alle stolpern. Sync hilft.');
    if (hasBass(scene.a, levels.a) && hasBass(scene.b, levels.b)) return result('mud', 'Zwei Bässe auf einmal, das dröhnt. Dreh bei einem Deck die Tiefen raus.');
    return result('dance', 'Beide Songs laufen sauber zusammen.');
  }

  Object.assign(window.Studio, { checkMix, driftOf });
})();

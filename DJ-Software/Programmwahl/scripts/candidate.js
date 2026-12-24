/* Ein Kandidat auf seiner Falltür: steht, schaut halb heraus oder fällt durch. */
(() => {
  'use strict';

  const { Studio } = window;
  const { castingParts, approach } = Studio;

  const SIZE = castingParts.GUEST_SIZE;
  const DEPTH = { yes: 0, maybe: 1.02 * SIZE, no: 2.65 }; // so tief steckt er im Podest
  const GRAVITY = 26;
  const RISE = 7;
  const LID = 16;
  const STILL = 0.004;
  const CHEER = 1.6; // Sekunden
  const BEATS_PER_SECOND = 2.2;

  /**
   * @param {{ look: string[], spot: object, delay: number, isCalm: boolean }} place `delay`: Sekunden Vorsprung der Nachbarn
   * @param {{ onFall(), onRise() }} handlers
   */
  function createCandidate({ look, spot, delay, isCalm }, handlers) {
    const [color, hat] = look;
    // Jeder ist eine eigene kleine Tanzfläche, denn jeder hat eine eigene Laune.
    const floor = Studio.createDanceFloor({ places: [[spot.x, spot.z, spot.lift, SIZE, color, hat]], arrival: [0], hasSteps: false });
    const [figure] = floor.figures;
    const trap = castingParts.createTrap(spot);
    let verdict = null;
    let depth = 0;
    let speed = 0;
    let lid = 0;
    let wait = 0;
    let joy = 0;
    let beat = 0;

    function judge(next) {
      if (next === verdict) return;
      const isFirst = verdict === null;
      verdict = next;
      speed = 0;
      if (isFirst || isCalm) {
        depth = DEPTH[next];
        lid = next === 'maybe' ? 1 : 0;
        return;
      }
      wait = delay;
      joy = next === 'yes' ? CHEER : 0;
      if (DEPTH[next] > depth) handlers.onFall(delay); else handlers.onRise(delay);
    }

    function update(dt) {
      if (verdict === null) return false;
      wait = Math.max(0, wait - dt);
      const goal = DEPTH[verdict];
      const isTravelling = Math.abs(depth - goal) > STILL;
      const lidGoal = wait === 0 && (isTravelling || verdict === 'maybe') ? 1 : 0;
      lid = Math.abs(lid - lidGoal) < STILL ? lidGoal : approach(lid, lidGoal, LID, dt);
      if (isTravelling && lid > 0.6) {
        if (depth < goal) {
          speed += GRAVITY * dt;
          depth = Math.min(goal, depth + speed * dt);
        } else depth = approach(depth, goal, RISE, dt);
      } else if (!isTravelling) depth = goal;

      const isUp = !isTravelling && verdict === 'yes';
      if (isUp) joy = Math.max(0, joy - dt);
      beat += dt * BEATS_PER_SECOND;
      const mood = isTravelling && wait === 0 && !isCalm ? 'stumble' : (isUp && joy > 0 ? 'dance' : 'wait');
      const isDancing = floor.update({ mood, beat, isCheering: true, energy: 0.6 }, dt);
      figure.position.y = spot.y - depth;
      figure.visible = depth < DEPTH.no - STILL;
      trap.open(lid);
      return wait > 0 || isTravelling || lid !== lidGoal || isDancing;
    }

    return { roots: [floor.root, trap.root], judge, update };
  }

  Studio.createCandidate = createCandidate;
})();

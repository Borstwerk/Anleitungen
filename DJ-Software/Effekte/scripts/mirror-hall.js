/* Das Spiegelkabinett in 3D: Vor den Spiegeln stehen zwei Songs, im Glas ist zu sehen, was aus dem Lautsprecher kommt. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { mirrorParts: parts, tracks } = Studio;

  const INTRO = 1.4;
  const DIAL_PER_PIXEL = 0.011;
  const CENTER_Z = -0.4;
  /** Die Songs selbst, unverzerrt und mit dem Rücken zu uns: Platz, Größe, Blickrichtung */
  const PLINTH = 1.5;
  const VISITORS = [
    { place: [-8.5, 0, PLINTH, 1, tracks.a.color, 'cap'], turn: 2.45 },
    { place: [8.7, 0, PLINTH, 1, tracks.b.color, 'bobble'], turn: -2.45 },
  ];
  const DECKS = ['a', 'b'];

  /** @param {{ onKey(name), onDial(name, change) }} handlers */
  function createMirrorHall({ canvas, slot, isCalm, onChange, handlers }) {
    const root = new THREE.Group();
    root.position.z = CENTER_Z;
    const mirrors = {
      a: parts.createMirror({ x: -2.3, width: 9.6, top: 4.3, deck: 'a', hat: 'cap', size: 1.85, stand: -2.35, hasEffects: true }),
      b: parts.createMirror({ x: 5.55, width: 3.9, top: 3.3, deck: 'b', hat: 'bobble', size: 1.4, stand: 0, hasEffects: false }),
    };
    const visitors = VISITORS.map(({ place, turn }) => {
      const floor = Studio.createDanceFloor({ places: [place], arrival: [0], hasSteps: false });
      floor.figures[0].rotation.y = turn;
      root.add(floor.root, parts.createPlinth(place[0], PLINTH, '#49303f'));
      return floor;
    });
    const desk = parts.createConsole();
    root.add(mirrors.a.root, mirrors.b.root, desk.root, ...parts.createPrints());
    const pointer = Studio.createPointer(root, isCalm, 0.8);

    let view = null; // siehe show()
    let time = isCalm ? INTRO : 0;

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onHover() {},
        onPress({ action, name }) {
          if (action !== 'key') return;
          desk.push(name);
          handlers.onKey(name);
        },
        onDial: ({ name }, pixels) => handlers.onDial(name, pixels * DIAL_PER_PIXEL),
      },
    });
    stage.show({
      root,
      bounds: { width: 18.4, depth: 6.6, height: 1.7, top: 4.9 },
      elevation: 22, azimuth: 0,
      targets: desk.targets, blockers: [desk.body, ...mirrors.a.bodies, ...mirrors.b.bodies],
    });

    /**
     * @param {object} next
     * @param {Record<'a' | 'b', object>} next.reflections Stand aus reflection.js
     * @param {Set<string>} next.lit leuchtende Tasten
     * @param {Record<string, number>} next.dials Stellung der Drehknöpfe von -1 bis 1
     * @param {string | null} next.target Teil, auf das der Pfeil zeigt
     */
    function show(next) {
      view = next;
      desk.light(view.lit);
      desk.dials.forEach((dial, name) => dial.show(view.dials[name]));
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      const moving = DECKS.map((name) => mirrors[name].show(view.reflections[name], dt));
      DECKS.forEach((name, index) => {
        const { beat, isRunning } = view.reflections[name];
        moving.push(visitors[index].update({ mood: isRunning ? 'dance' : 'wait', beat, isCheering: false, energy: 0.6 }, dt));
      });
      moving.push(desk.update(dt), pointer.update(desk.partOf(view.target), dt), time < INTRO + 0.2);
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return moving.some(Boolean) || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Taste oder eines Knopfs, für automatische Tests. */
      positionOf: (name) => stage.screenPosition(desk.partOf(name)),
    };
  }

  Studio.createMirrorHall = createMirrorHall;
})();

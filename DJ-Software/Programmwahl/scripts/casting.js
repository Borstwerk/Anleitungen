/* Die Castingbühne in 3D: sechs Kandidaten, ihre Schilder und der Vorhang. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { castingParts, approach, djPrograms } = Studio;

  const INTRO = 1.2;
  const PHONE = 600; // Pixel, darunter stehen die Kandidaten in zwei Reihen
  const LAMPS = { yes: '#5fd38a', maybe: '#ffc23a', no: '#3a1620' };
  const BOARDS = { plain: '#f0e2c4', chosen: '#ffc93f' };
  const STAGGER = 0.13;

  /** @param {{ onProgram(name), onFall(delay), onRise(delay) }} handlers */
  function createCastingDevice({ canvas, slot, isCalm, onChange, handlers }) {
    const layout = castingParts.LAYOUTS[slot.clientWidth < PHONE ? 'narrow' : 'wide'];
    const spots = castingParts.spotsOf(layout);
    const podium = castingParts.createPodium(layout);
    const root = new THREE.Group();
    root.add(podium.root);

    const cast = djPrograms.map(({ name, label }, index) => {
      const candidate = Studio.createCandidate({ look: castingParts.LOOKS[index], spot: spots[index], delay: index * STAGGER, isCalm }, handlers);
      const sign = castingParts.createSign(label, spots[index]);
      const hit = castingParts.createHit(name, spots[index]);
      sign.panel.userData = hit.userData;
      root.add(...candidate.roots, sign.root, hit);
      return { name, candidate, sign, hit };
    });

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: { onChange, onHover() {}, onDial() {}, onPress: ({ name }) => handlers.onProgram(name) },
    });
    stage.show({
      root,
      bounds: { width: layout.width + 0.6, depth: layout.depth, height: -castingParts.GROUND, top: podium.top },
      elevation: 13, azimuth: 0,
      targets: cast.flatMap(({ sign, hit }) => [hit, sign.panel]), blockers: [],
    });

    let time = isCalm ? INTRO : 0;

    /** @param {{ results: Map<string, { verdict: string, sign: string }>, chosen: string }} next */
    function show({ results, chosen }) {
      cast.forEach(({ name, candidate, sign }) => {
        const { verdict, sign: text } = results.get(name);
        candidate.judge(verdict);
        sign.write(text);
        sign.lamp.emissive.set(LAMPS[verdict]);
        const color = name === chosen ? BOARDS.chosen : BOARDS.plain;
        sign.board.color.set(color);
        sign.board.emissive.set(color);
        sign.goal = name === chosen ? 1.07 : 1;
      });
    }

    function render(dt) {
      time += dt;
      let isMoving = false;
      cast.forEach(({ candidate, sign }) => {
        if (candidate.update(dt)) isMoving = true;
        const { scale } = sign.root;
        const goal = sign.goal ?? 1;
        if (Math.abs(scale.x - goal) > 0.001) {
          scale.setScalar(approach(scale.x, goal, 14, dt));
          isMoving = true;
        }
      });
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isMoving || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Schildes, für automatische Tests. */
      positionOf: (name) => stage.screenPosition(cast.find((entry) => entry.name === name).sign.panel),
    };
  }

  Studio.createCastingDevice = createCastingDevice;
})();

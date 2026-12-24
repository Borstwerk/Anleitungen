/*
 * Verbiegt eine 3D-Figur wie ein Zerrspiegel. Jedes Material der Figur bekommt dieselben Stellwerte,
 * die Grafikkarte verschiebt damit jeden Punkt. Höhen zählen von 0 an den Füßen bis 1 am Scheitel.
 */
(() => {
  'use strict';

  const { THREE } = window;

  const DECLARE = `
    uniform vec3 uFoot;
    uniform float uHeight, uPhase, uWave, uTwist, uGrid;
    varying vec3 vMirror;
  `;
  const BEND = `
    vec4 mirrored = modelMatrix * vec4(transformed, 1.0);
    vec3 spot = (mirrored.xyz - uFoot) / uHeight;
    vMirror = spot;
    spot.x = spot.x * (1.0 + 0.45 * uWave * sin(uPhase + spot.y * 3.0)) + 0.17 * uWave * sin(uPhase * 2.0 + spot.y * 8.0);
    float turn = uTwist * 1.9 * sin(uPhase * 2.0 + spot.y * 2.6);
    spot.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * spot.xz;
    if (uGrid > 0.001) spot = (floor(spot / uGrid) + 0.5) * uGrid;
    mirrored.xyz = uFoot + spot * uHeight;
    vec4 mvPosition = viewMatrix * mirrored;
    gl_Position = projectionMatrix * mvPosition;
  `;
  /** Gate schneidet Streifen heraus, das Filter nimmt den Kopf oder die Füße weg, am Rand in Streifen. */
  const CUT = `
    float stripe = fract(vMirror.y * 9.0);
    if (stripe < uGate || vMirror.y > uTop + stripe * 0.14 || vMirror.y < uBottom - stripe * 0.14) discard;
  `;

  function createDistortion(figure, height) {
    const values = {
      uFoot: { value: new THREE.Vector3() }, uHeight: { value: height }, uPhase: { value: 0 },
      uWave: { value: 0 }, uTwist: { value: 0 }, uGrid: { value: 0 }, uGate: { value: 0 }, uTop: { value: 9 }, uBottom: { value: -9 },
    };

    function bend(shader) {
      Object.assign(shader.uniforms, values);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${DECLARE}`)
        .replace('#include <project_vertex>', BEND);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGate, uTop, uBottom;\nvarying vec3 vMirror;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${CUT}`);
    }

    const materials = new Set();
    figure.traverse((node) => {
      if (!node.material) return;
      materials.add(node.material);
      node.castShadow = node.receiveShadow = false; // der Schatten wüsste nichts von der Verzerrung
      node.frustumCulled = false;
    });
    materials.forEach((material) => {
      material.side = THREE.DoubleSide; // durch die Schnitte sieht man hinein
      material.onBeforeCompile = bend;
    });

    /** @param {object} reflection Stand aus reflection.js, @param {number} size aktuelle Größe der Figur */
    return function show(reflection, size) {
      figure.getWorldPosition(values.uFoot.value);
      values.uHeight.value = Math.max(0.001, height * size);
      values.uPhase.value = reflection.phase;
      values.uWave.value = reflection.flanger;
      values.uTwist.value = reflection.phaser;
      values.uGrid.value = reflection.crusher * 0.13;
      values.uGate.value = reflection.gate * 0.55;
      values.uTop.value = reflection.high > 0.02 ? 1.25 - reflection.high * 0.95 : 9;
      values.uBottom.value = reflection.low > 0.02 ? -0.15 + reflection.low * 0.9 : -9;
    };
  }

  window.Studio.createDistortion = createDistortion;
})();

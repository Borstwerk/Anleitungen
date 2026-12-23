/* Bauteile der Rhythmus-Platte: Gehäuse, Scheibe, Stifte und Tastarm. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { drumTracks, groove, kit } = Studio;
  const { COLORS, roundedBox, canvasTexture, createPrint, printText, createNameplate } = kit;

  const FULL_TURN = Math.PI * 2;
  const DISC = { radius: 4.9, height: 0.3, labelRadius: 1.4, outerTrack: 4.42, trackPitch: 0.5 };
  const PIN = { radius: 0.17, base: 0.18, reach: 0.62 };
  const ARM_HEIGHT = 1.3;
  const LABEL_PIXELS = 512;

  const trackRadius = (track) => DISC.outerTrack - track * DISC.trackPitch;

  /** Ort eines Schritts auf der Scheibe. Schritt 0 liegt rechts, spätere Schritte dahinter, gegen die Drehrichtung. */
  function cellPosition(track, step) {
    const angle = (step / groove.STEPS) * FULL_TURN;
    return { x: Math.cos(angle) * trackRadius(track), z: -Math.sin(angle) * trackRadius(track), angle };
  }

  /** Umkehrung davon: welche Spur und welcher Schritt liegen an dieser Stelle? */
  function cellAt(x, z) {
    const track = Math.round((DISC.outerTrack - Math.hypot(x, z)) / DISC.trackPitch);
    if (track < 0 || track >= drumTracks.length) return null;
    const step = Math.round((Math.atan2(-z, x) / FULL_TURN) * groove.STEPS);
    return { track, step: (step + groove.STEPS) % groove.STEPS };
  }

  /** Breites Gehäuse mit Bedienung rechts, für Hochformat eines mit Bedienung unten. */
  function createLayout(isPortrait) {
    return isPortrait
      ? { isPortrait, width: 11.3, depth: 13.2, disc: { x: -0.35, z: -1.25 }, play: { x: 4.15, z: 5.15 }, knob: { x: 1.95, z: 5.1, radius: 0.72 }, brand: { x: -5, z: 5.95 } }
      : { isPortrait, width: 14.2, depth: 11.2, disc: { x: -1.65, z: 0 }, play: { x: 5.6, z: 3.95 }, knob: { x: 5.6, z: -3.6, radius: 0.78 }, brand: { x: -6.65, z: 5.2 } };
  }

  function createCase(layout) {
    const group = new THREE.Group();
    const shell = new THREE.Mesh(
      roundedBox(layout.width, 1.2, layout.depth, 0.7, 0.16),
      new THREE.MeshPhysicalMaterial({ color: COLORS.ink, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.5 }),
    );
    const base = new THREE.Mesh(
      roundedBox(layout.width - 0.5, 0.35, layout.depth - 0.5, 0.6, 0.05),
      new THREE.MeshStandardMaterial({ color: COLORS.base, roughness: 0.9 }),
    );
    base.position.y = -1.15;
    group.add(shell, base);
    group.children.forEach((mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; });
    return group;
  }

  function createCasePrint(layout) {
    const { brand, play, knob, isPortrait } = layout;
    return createPrint(layout.width, layout.depth, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, 'Rhythmus-Platte', brand.x, brand.z, isPortrait ? 0.42 : 0.3, { weight: 800, maxWidth: isPortrait ? 5 : 2.9 });
      printText(pen, 'Tempo', knob.x, knob.z + knob.radius + 0.5, 0.26, { align: 'center' });
      printText(pen, 'Start', play.x, play.z + 1.12, 0.26, { align: 'center' });
    });
  }

  function createUnderside() {
    const plate = createNameplate(8.4, 'Rhythmus-Platte', ['Ein Takt pro Umdrehung.', 'Dreh sie wieder um, sonst fallen die Stifte raus.']);
    plate.position.y = -1.512;
    return plate;
  }

  /** Scheibe mit Rillen und Rasterlinien. Dreht sich samt Aufkleber und Stiften. */
  function createDisc() {
    const group = new THREE.Group();
    const vinyl = new THREE.Mesh(
      new THREE.CylinderGeometry(DISC.radius, DISC.radius, DISC.height, 128),
      new THREE.MeshPhysicalMaterial({ color: '#24141f', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35 }),
    );
    vinyl.position.y = -DISC.height / 2;
    vinyl.castShadow = true;
    vinyl.receiveShadow = true;

    const lines = createPrint(DISC.radius * 2, DISC.radius * 2, (pen) => {
      drumTracks.forEach((_, track) => {
        pen.beginPath();
        pen.arc(0, 0, trackRadius(track), 0, FULL_TURN);
        pen.strokeStyle = 'rgba(240, 226, 196, 0.2)';
        pen.lineWidth = 0.03;
        pen.stroke();
      });
      for (let step = 0; step < groove.STEPS; step++) {
        const { angle } = cellPosition(0, step);
        const isBeat = step % 4 === 0;
        pen.beginPath();
        pen.moveTo(Math.cos(angle) * (DISC.labelRadius + 0.12), -Math.sin(angle) * (DISC.labelRadius + 0.12));
        pen.lineTo(Math.cos(angle) * (DISC.radius - 0.1), -Math.sin(angle) * (DISC.radius - 0.1));
        pen.strokeStyle = isBeat ? 'rgba(240, 226, 196, 0.75)' : 'rgba(240, 226, 196, 0.24)';
        pen.lineWidth = isBeat ? 0.055 : 0.03;
        pen.stroke();
      }
    });
    lines.position.y = 0.004;
    group.add(vinyl, lines);
    return { group, vinyl };
  }

  /** Aufkleber in der Mitte mit Genre und Tempo. */
  function createLabel() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = LABEL_PIXELS;
    const pen = canvas.getContext('2d');
    const texture = canvasTexture(canvas);
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(DISC.labelRadius, 64).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 }),
    );
    mesh.position.y = 0.012;
    mesh.receiveShadow = true;

    function draw(title, detail) {
      const center = LABEL_PIXELS / 2;
      pen.fillStyle = '#ee6a34';
      pen.fillRect(0, 0, LABEL_PIXELS, LABEL_PIXELS);
      pen.save();
      pen.translate(center, center);
      pen.fillStyle = COLORS.darkInk;
      printText(pen, title, 0, -56, 92, { align: 'center', weight: 850, maxWidth: 380 });
      printText(pen, detail, 0, 118, 58, { align: 'center', maxWidth: 330 });
      pen.beginPath();
      pen.arc(0, 0, 20, 0, FULL_TURN);
      pen.fill();
      pen.restore();
      texture.needsUpdate = true;
    }
    return { mesh, draw };
  }

  /** Alle Stifte in einem Netz, damit die Grafikkarte sie in einem Zug zeichnet. Höhe 1, Radius 1, skaliert wird pro Stift. */
  function createPins() {
    const profile = [[0, 1], [0.72, 1], [0.92, 0.95], [1, 0.84], [1, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
    const pins = new THREE.InstancedMesh(
      new THREE.LatheGeometry(profile, 20),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.35, clearcoat: 0.5 }),
      drumTracks.length * groove.STEPS * 4,
    );
    pins.count = 0;
    pins.castShadow = true;
    pins.receiveShadow = true;
    pins.frustumCulled = false; // Die Hülle stimmt nach dem Umsetzen der Stifte nicht mehr.
    return pins;
  }

  /** Steht fest über der Scheibe. Pro Spur eine Lampe, die beim Schlag aufleuchtet. */
  function createArm() {
    const group = new THREE.Group();
    const metal = new THREE.MeshPhysicalMaterial({ color: '#d9cbb0', roughness: 0.3, metalness: 0.55, clearcoat: 0.4 });
    const inner = trackRadius(drumTracks.length - 1) - 0.42;
    const outer = DISC.radius + 0.62;
    const beam = new THREE.Mesh(roundedBox(outer - inner, 0.2, 0.44, 0.2, 0.05), metal);
    beam.position.set((inner + outer) / 2, ARM_HEIGHT + 0.2, 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, ARM_HEIGHT + 0.3, 32), metal);
    post.position.set(DISC.radius + 0.4, (ARM_HEIGHT - 0.3) / 2, 0);
    const lamps = drumTracks.map(({ color }, track) => {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 24, 12, 0, FULL_TURN, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: 0.3 }),
      );
      lamp.position.set(trackRadius(track), ARM_HEIGHT + 0.2, 0);
      return lamp;
    });
    group.add(beam, post, ...lamps);
    [beam, post].forEach((mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; });
    return { group, beam, post, lamps };
  }

  /** Zeigt beim Zielen, welches Feld ein Klick trifft. */
  function createMarker() {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.26, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    );
    marker.position.y = 0.02;
    marker.visible = false;
    return marker;
  }

  Studio.turntableParts = {
    DISC, PIN, trackRadius, cellPosition, cellAt, createLayout,
    createCase, createCasePrint, createUnderside, createDisc, createLabel, createPins, createArm, createMarker,
  };
})();

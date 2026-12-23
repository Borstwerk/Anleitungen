/* Waschanlage der flachen Ansicht: sieben Haltestellen, dazwischen das Gebiss mit seinem Schmutz. */
(() => {
  'use strict';

  const { washSteps } = window.Studio;
  const WIDTH = 1200;
  const PITCH = WIDTH / washSteps.length;
  const FLOOR = 262;
  const ECHOES = [{ x: 1142, scale: 0.42 }, { x: 1194, scale: 0.28 }];

  /** Werkzeuge in Aufsicht, Mitte oben bei 0/0. */
  const TOOLS = {
    highpass: '<path class="steel" d="M0 0V52"/><path class="blade" d="M-26 52H26V64H-26z"/>',
    eq: '<circle class="brush" cx="-34" cy="38" r="21" stroke="#e0574a"/><circle class="brush" cx="4" cy="38" r="17" stroke="#f3bd2e"/><circle class="brush" cx="36" cy="38" r="13" stroke="#8fbcd6"/>',
    deesser: '<path class="steel" d="M-14 6 10 62M14 6-10 62"/><circle class="grip" cx="-17" cy="6" r="10"/><circle class="grip" cx="17" cy="6" r="10"/>',
    compressor: '<path class="steel" d="M0 0V46"/><rect class="press" x="-52" y="44" width="104" height="16" rx="5"/>',
    reverb: '<path class="steel" d="M0 0V18"/><path class="shower" d="M-12 18H12L38 40H-38z"/><path class="drops" d="M-26 48V62M-8 48V62M10 48V62M28 48V62"/>',
    delay: '<path class="horn" d="M-30 22V42L30 62V2z"/>',
  };

  const DIRT = `
    <g data-dirt="highpass" fill="#7a4a24"><circle cx="-104" cy="48" r="20"/><circle cx="-72" cy="54" r="24"/><circle cx="-34" cy="54" r="22"/><circle cx="2" cy="50" r="17"/></g>
    <g data-dirt="deesser" fill="#d3311b"><path d="M-2-16 34-10-2-3zM-2 2 36 9-2 15zM-2 18 30 27-2 29z"/></g>
    <g data-dirt="reverb" class="foam"><circle cx="-118" cy="30" r="18"/><circle cx="-106" cy="-6" r="13"/><circle cx="-90" cy="-56" r="16"/><circle cx="-22" cy="-66" r="14"/><circle cx="6" cy="-38" r="11"/><circle cx="14" cy="38" r="17"/><circle cx="-60" cy="50" r="15"/><circle cx="-20" cy="54" r="12"/></g>`;

  function createStation({ name, label, color }, index) {
    const x = (index + 0.5) * PITCH;
    return `<g transform="translate(${x} 0)">
      <rect class="sign" x="-78" y="4" width="156" height="34" rx="7" fill="${color}"/><text y="28">${label}</text>
      ${TOOLS[name] ? `<g transform="translate(0 40)">${TOOLS[name]}</g>` : ''}</g>`;
  }

  /** @param {SVGElement} drawing */
  function createFlatLine(drawing) {
    drawing.innerHTML = `${washSteps.map(createStation).join('')}
      <path class="belt" d="M0 ${FLOOR}H${WIDTH}"/>
      <g data-part="singer"><g data-part="dentures"></g>${DIRT}</g>
      ${ECHOES.map(({ x, scale }) => `<g data-part="echo" transform="translate(${x} ${FLOOR - 7 - 58 * scale}) scale(${scale})"></g>`).join('')}`;
    const singer = drawing.querySelector('[data-part=singer]');
    const dentures = window.Studio.createFlatDentures(drawing.querySelector('[data-part=dentures]'));
    const echoes = [...drawing.querySelectorAll('[data-part=echo]')].map((group) => ({ group, ...window.Studio.createFlatDentures(group) }));
    const indexOf = (name) => washSteps.findIndex((step) => step.name === name);

    return {
      setStep(step) {
        const scale = 0.86;
        const isAtEnd = step === washSteps.length - 1;
        singer.style.transform = `translate(${(step + 0.5) * PITCH + (isAtEnd ? -40 : 48)}px, ${FLOOR - 7 - 58 * scale}px) scale(${scale})`;
        singer.classList.toggle('has-film', step < indexOf('eq'));
        singer.querySelectorAll('[data-dirt]').forEach((dirt) => {
          const { dirt: name } = dirt.dataset;
          const isWashed = step >= indexOf(name);
          dirt.style.display = (name === 'reverb') === isWashed ? '' : 'none'; // Schaum kommt dazu, Schmutz geht weg
        });
        echoes.forEach(({ group }) => { group.style.display = isAtEnd ? '' : 'none'; });
      },
      setMouth(opening, late) {
        dentures.setMouth(opening);
        echoes.forEach((echo, index) => echo.setMouth(late[index]));
      },
      rest() { [dentures, ...echoes].forEach((each) => each.rest()); },
    };
  }

  window.Studio.createFlatLine = createFlatLine;
})();

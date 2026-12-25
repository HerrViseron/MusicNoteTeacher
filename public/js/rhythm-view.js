function svgSymbol(className, content) {
  return `<svg class="rhythm-symbol-svg ${className}" viewBox="0 0 32 40" aria-hidden="true" focusable="false">${content}</svg>`;
}

function noteHead(hollow = false) {
  return `<ellipse cx="11" cy="30" rx="7" ry="5" transform="rotate(-18 11 30)" fill="${hollow ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="2" />`;
}

function noteStem() {
  return '<path d="M17 29V6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />';
}

function noteSymbol(duration) {
  if (duration === 0.5) {
    return svgSymbol('rhythm-note rhythm-note-eighth', `${noteHead()}${noteStem()}<path d="M17 6c8 2 9 8 4 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />`);
  }
  if (duration === 1.5) {
    return svgSymbol('rhythm-note rhythm-note-dotted', `${noteHead()}${noteStem()}<circle cx="26" cy="30" r="2" fill="currentColor" />`);
  }
  if (duration === 2) {
    return svgSymbol('rhythm-note rhythm-note-half', `${noteHead(true)}${noteStem()}`);
  }
  if (duration >= 4) {
    return svgSymbol('rhythm-note rhythm-note-whole', noteHead(true));
  }
  return svgSymbol('rhythm-note rhythm-note-quarter', `${noteHead()}${noteStem()}`);
}

function restSymbol(duration) {
  const dotted = duration === 1.5 ? '<circle cx="26" cy="30" r="2" fill="currentColor" />' : '';
  if (duration <= 0.5) {
    return svgSymbol('rhythm-rest rhythm-rest-eighth', '<circle cx="9" cy="9" r="2.6" fill="currentColor" /><path d="M12 12 21 34M12 12c6 1 8 4 7 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />');
  }
  if (duration <= 1.5) {
    return svgSymbol('rhythm-rest rhythm-rest-quarter', `<path d="M17 4 11 12l6 6-6 6 5 10M17 4c4 3 4 6 0 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />${dotted}`);
  }
  if (duration <= 2) {
    return svgSymbol('rhythm-rest rhythm-rest-half', '<path d="M4 32h24" fill="none" stroke="currentColor" stroke-width="2" /><rect x="8" y="23" width="16" height="9" fill="currentColor" />');
  }
  return svgSymbol('rhythm-rest rhythm-rest-whole', '<path d="M4 10h24" fill="none" stroke="currentColor" stroke-width="2" /><rect x="8" y="10" width="16" height="9" fill="currentColor" />');
}

export function rhythmSymbol(event) {
  const duration = Number(event.duration) || 1;
  return event.rest ? restSymbol(duration) : noteSymbol(duration);
}

export function countPositions(totalBeats, step = 0.5) {
  if (!Number.isFinite(totalBeats) || totalBeats <= 0 || !Number.isFinite(step) || step <= 0) {
    throw new RangeError('Invalid count positions.');
  }
  const positions = [];
  for (let count = 0; count < totalBeats; count += step) {
    positions.push(Number(count.toFixed(4)));
  }
  return positions;
}

export function countPositionLabel(count, totalBeats = 4) {
  const wrapped = ((count % totalBeats) + totalBeats) % totalBeats;
  const beat = Math.floor(wrapped) + 1;
  const offbeat = Math.abs(wrapped - Math.round(wrapped)) > 0.001;
  return `Schlag ${beat} von ${totalBeats}${offbeat ? ' · „und“' : ''}`;
}

export function updateCountDisplay(root, count) {
  const beat = Math.floor(count) % 4;
  root.querySelectorAll('[data-beat]').forEach((element) => {
    const active = Number(element.dataset.beat) === beat;
    element.classList.toggle('is-active', active);
    if (active) element.setAttribute('aria-current', 'true');
    else element.removeAttribute('aria-current');
  });
  const label = root.querySelector('#count-position');
  if (label) label.textContent = countPositionLabel(count);
}

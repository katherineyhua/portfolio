// This named frame is only used to preview the incoming content during a link transition.
if (window.parent !== window && window.name === 'portfolio-flight-content') {
  document.documentElement.classList.add('flight-preview');
}

const triggers = document.querySelectorAll('[data-lightbox]');
for (const trigger of triggers) {
  trigger.addEventListener('click', event => {
    const dialog = document.getElementById(trigger.dataset.lightbox);
    if (!dialog || !dialog.showModal) return;
    event.preventDefault();
    dialog.showModal();
  });
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    if (dialog.classList.contains('arrival')) {
      dialog.close();
      return;
    }
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

// Each stop owns its city copy and its vehicle. Replace the illustrations in assets/.
const locations = {
  reykjavik: {
    name: 'Reykjavík', country: 'Iceland', coordinates: '64.15° N · 21.94° W', vehicle: 'rocket',
    note: 'A stop on the southwest coast of Iceland.'
  },
  kyoto: {
    name: 'Kyoto', country: 'Japan', coordinates: '35.01° N · 135.77° E', vehicle: 'drone',
    note: 'A stop in the Kansai region of Japan.'
  },
  'buenos-aires': {
    name: 'Buenos Aires', country: 'Argentina', coordinates: '34.60° S · 58.38° W', vehicle: 'airplane',
    note: 'A stop on the shore of the Río de la Plata.'
  }
};

function vehicleIcon(type) {
  const image = document.createElement('img');
  image.src = 'assets/' + type + '.svg';
  image.alt = '';
  return image;
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const arrival = document.querySelector('#location-card');
let cardEntrance;

function bringCardIn(vehicle) {
  if (reducedMotion.matches) return;
  const scene = arrival.querySelector('.postcard-scene');
  const card = scene.getBoundingClientRect();
  const courier = scene.querySelector('.courier').getBoundingClientRect();
  const viewport = arrival.getBoundingClientRect();
  const margin = 28;
  const start = vehicle === 'airplane'
    ? 'translateX(' + (viewport.right - Math.min(card.left, courier.left) + margin) + 'px)'
    : 'translateY(' + (viewport.bottom - Math.min(card.top, courier.top) + margin) + 'px)';
  cardEntrance = scene.animate(
    [{ transform: start }, { transform: 'translate(0, 0)' }],
    { duration: 1380, easing: 'cubic-bezier(.37,.02,.22,1)', fill: 'backwards' }
  );
}

arrival?.addEventListener('close', () => cardEntrance?.cancel());
for (const pin of document.querySelectorAll('[data-place]')) {
  const place = locations[pin.dataset.place];
  pin.dataset.label = place.name;
  pin.addEventListener('click', () => {
    arrival.dataset.vehicle = place.vehicle;
    arrival.querySelector('.courier img').src = 'assets/' + place.vehicle + '.svg';
    arrival.querySelector('#place-country').textContent = place.country;
    arrival.querySelector('#place-name').textContent = place.name;
    arrival.querySelector('#place-coordinates').textContent = place.coordinates;
    arrival.querySelector('#place-note').textContent = place.note;
    cardEntrance?.cancel();
    arrival.showModal();
    bringCardIn(place.vehicle);
  });
}

const destinations = {
  'engineering.html': 'rocket',
  'research.html': 'drone',
  'art.html': 'airplane'
};

function startFlight(link, vehicle) {
  const stage = document.createElement('div');
  stage.className = 'flight-stage';
  const header = document.querySelector('header.top');
  function fitBelowHeader() {
    stage.style.top = Math.max(0, header.getBoundingClientRect().bottom) + 'px';
  }
  fitBelowHeader();
  const headerSize = new ResizeObserver(fitBelowHeader);
  headerSize.observe(header);
  const sheet = document.createElement('div');
  sheet.className = 'trip ' + vehicle;
  sheet.setAttribute('aria-hidden', 'true');
  sheet.inert = true;

  // The destination renders its main content at the same width as the real page.
  const preview = document.createElement('iframe');
  preview.name = 'portfolio-flight-content';
  preview.title = link.textContent.trim();
  preview.tabIndex = -1;
  preview.src = link.href;

  const tow = document.createElement('div');
  tow.className = 'tow';
  const craft = document.createElement('div');
  craft.className = 'craft';
  craft.append(vehicleIcon(vehicle));
  tow.append(craft);
  sheet.append(preview, tow);

  let finished = false;
  function arrive() {
    if (finished) return;
    finished = true;
    clearTimeout(fallback);
    headerSize.disconnect();
    location.assign(link.href);
  }
  function depart() {
    sheet.classList.add('moving');
  }
  // A slow preview or an interrupted animation must still follow the original link.
  preview.addEventListener('load', depart, { once: true });
  sheet.addEventListener('animationend', event => {
    if (event.target === sheet) arrive();
  });
  const fallback = setTimeout(arrive, 2800);
  link.closest('dialog')?.close();
  stage.append(sheet);
  document.body.append(stage);
}

for (const link of document.querySelectorAll('a[data-trip], nav a')) {
  const vehicle = link.dataset.trip || destinations[link.getAttribute('href')];
  if (!vehicle || link.href === location.href) continue;
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || reducedMotion.matches) return;
    event.preventDefault();
    if (!document.querySelector('.trip')) startFlight(link, vehicle);
  });
}
window.addEventListener('pageshow', () => document.querySelector('.flight-stage')?.remove());

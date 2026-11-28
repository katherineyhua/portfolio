// This named frame is only used to preview the incoming content during a link transition.
if (window.parent !== window && window.name === 'portfolio-flight-content') {
  document.documentElement.classList.add('flight-preview');
}

function isPlainClick(event) {
  return !event.defaultPrevented && event.button === 0 && !event.ctrlKey &&
    !event.metaKey && !event.shiftKey && !event.altKey;
}

const galleryDialog = document.querySelector('#art-view');
if (galleryDialog) {
  const items = Array.from(document.querySelectorAll('[data-lightbox]'));
  const image = galleryDialog.querySelector('img');
  const title = galleryDialog.querySelector('#art-title');
  const description = galleryDialog.querySelector('#art-description');
  let current = 0;
  let opener;

  function showArtwork(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
    const caption = item.closest('figure').querySelector('figcaption');
    image.src = item.href;
    image.alt = item.querySelector('img').alt;
    title.textContent = caption.querySelector('h2').textContent;
    description.textContent = caption.querySelector('p').textContent;
  }
  items.forEach((item, index) => {
    item.addEventListener('click', event => {
      if (!isPlainClick(event) || !galleryDialog.showModal) return;
      event.preventDefault();
      opener = item;
      showArtwork(index);
      galleryDialog.showModal();
    });
  });
  for (const button of galleryDialog.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => showArtwork(current + Number(button.dataset.step)));
  }
  galleryDialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showArtwork(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  galleryDialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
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
    pin.focus({ preventScroll: true });
    arrival.showModal();
    bringCardIn(place.vehicle);
  });
}

const destinations = {
  'engineering.html': 'rocket',
  'research.html': 'drone',
  'art.html': 'airplane'
};

const header = document.querySelector('.top');
const root = document.documentElement;
function measureHeader() {
  root.style.setProperty('--header-height', header.offsetHeight + 'px');
}
measureHeader();
new ResizeObserver(measureHeader).observe(header);

let activeFlight = null;
function startFlight(link, vehicle) {
  if (activeFlight?.url === link.href) return;
  activeFlight?.cancel();
  const stage = document.createElement('div');
  stage.className = 'flight-stage';
  stage.setAttribute('aria-hidden', 'true');
  const sheet = document.createElement('div');
  sheet.className = 'trip ' + vehicle;
  sheet.inert = true;

  // The destination preview omits its header. The real navigation stays interactive above it.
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
  stage.append(sheet);

  let finished = false;
  function cancel() {
    finished = true;
    clearTimeout(fallback);
    stage.remove();
    activeFlight = null;
  }
  function arrive() {
    if (finished) return;
    finished = true;
    clearTimeout(fallback);
    location.assign(link.href);
  }
  preview.addEventListener('load', () => sheet.classList.add('moving'), { once: true });
  sheet.addEventListener('animationend', event => {
    if (event.target === sheet) arrive();
  });
  const fallback = setTimeout(arrive, 2800);
  activeFlight = { url: link.href, cancel };
  document.body.append(stage);
}

for (const link of document.querySelectorAll('a[data-trip], .top a, .back')) {
  link.addEventListener('click', event => {
    if (!isPlainClick(event) || link.hasAttribute('download')) return;
    const vehicle = link.dataset.trip || destinations[link.getAttribute('href')];
    if (!vehicle || reducedMotion.matches || link.href === location.href) {
      activeFlight?.cancel();
      return;
    }
    event.preventDefault();
    startFlight(link, vehicle);
  });
}
window.addEventListener('pagehide', () => activeFlight?.cancel());
window.addEventListener('pageshow', event => {
  if (event.persisted) activeFlight?.cancel();
});

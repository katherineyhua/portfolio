const triggers = document.querySelectorAll('[data-open], [data-lightbox]');
for (const trigger of triggers) {
  trigger.addEventListener('click', event => {
    const dialog = document.getElementById(trigger.dataset.open || trigger.dataset.lightbox);
    if (!dialog || !dialog.showModal) return;
    event.preventDefault();
    dialog.showModal();
  });
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}

// Small monochrome sprites keep the transitions consistent with the ticket lettering.
const sprites = {
  rocket: [
    '       ##       ', '      ####      ', '      ####      ', '     ######     ',
    '     ##  ##     ', '     ##  ##     ', '     ######     ', '    ########    ',
    '   ##########   ', '   ## #### ##   '
  ],
  airplane: [
    '          ##    ', '        ###     ', '      #####   ##', '  ##############',
    '################', '  ###########   ', '       ####     ', '         ###    '
  ],
  drone: [
    ' ####      #### ', '   #        #   ', '  ###      ###  ', '    ##    ##    ',
    '     ######     ', '    ########    ', '   ## #### ##   ', '   #        #   '
  ]
};
function vehicleIcon(type) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 12;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#19181c';
  sprites[type].forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === '#') ctx.fillRect(x, y, 1, 1);
  }));
  return canvas;
}
const destinations = {
  'engineering.html': 'rocket',
  'research.html': 'drone',
  'art.html': 'airplane'
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function startFlight(link, vehicle) {
  const sheet = document.createElement('div');
  sheet.className = 'trip ' + vehicle;
  sheet.setAttribute('aria-hidden', 'true');
  sheet.inert = true;

  // Show the destination at its real size as the vehicle pulls it over the current page.
  const preview = document.createElement('iframe');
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
  const fallback = setTimeout(arrive, 1800);
  link.closest('dialog')?.close();
  document.body.append(sheet);
  setTimeout(depart, 250);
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
window.addEventListener('pageshow', () => document.querySelector('.trip')?.remove());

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
for (const link of document.querySelectorAll('a[data-trip]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    if (document.querySelector('.trip')) return;
    link.closest('dialog')?.close();
    const overlay = document.createElement('div');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.className = 'trip ' + link.dataset.trip;
    const craft = document.createElement('div');
    craft.className = 'craft';
    craft.append(vehicleIcon(link.dataset.trip));
    overlay.append(craft);
    document.body.append(overlay);
    setTimeout(() => location.assign(link.href), 620);
  });
}
window.addEventListener('pageshow', () => document.querySelector('.trip')?.remove());

(() => {
  const { money, escape, berlinDate, weekday, bookingError, whatsapp, orderMessage } = window.AnCore;
  const $ = selector => document.querySelector(selector);
  const cart = new Map();
  let menu = [], groups = [], category = 'Vorspeisen', toastTimer;
  function toast(message) {
    $('#toast').textContent = message;
    $('#toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2400);
  }
  const track = $('#menu-track'), viewport = $('#menu-viewport');
  const pad = number => String(number).padStart(2, '0');
  let panels = [], tabs = [], current = 0, drag = null, suppressClick = false;
  function card(item, eager) {
    const code = escape(item.id.split('-')[0]);
    const photo = item.image ? `<img ${eager ? 'loading="lazy" src' : 'data-src'}="assets/${escape(item.image)}" alt="${escape(item.name)}, Serviervorschlag" width="600" height="600" decoding="async" draggable="false">` : `<span class="menu-mark" aria-hidden="true"><b>${code}</b><small>AN SUSHIBAR</small></span>`;
    return `<article class="dish-card"><div class="dish-photo">${photo}<span class="dish-code">${escape(item.id)}</span></div><div class="dish-body"><h4>${escape(item.name)}</h4><p>${escape(item.description)}</p><div class="dish-foot"><span class="menu-price">${money(item.price)}</span><button class="add-item" data-add="${escape(item.id)}" aria-label="${escape(item.name)} zur Auswahl hinzufügen">+</button></div></div></article>`;
  }
  function hydrate(index) {
    if (!panels[index]) return;
    panels[index].querySelectorAll('img[data-src]').forEach(image => { image.src = image.dataset.src; image.removeAttribute('data-src'); });
  }
  function fitHeight() { if (panels[current]) viewport.style.height = panels[current].offsetHeight + 'px'; }
  function moveInk() {
    const tab = tabs[current], ink = $('.tab-ink');
    if (!tab || !ink) return;
    ink.style.width = tab.offsetWidth + 'px';
    ink.style.transform = `translateX(${tab.offsetLeft}px)`;
  }
  function setCategory(index, { animate = true, scroll = true, focus = false } = {}) {
    index = Math.max(0, Math.min(panels.length - 1, index));
    const changed = index !== current, group = groups[index];
    current = index;
    [index, index - 1, index + 1].forEach(hydrate);
    track.style.transition = animate ? '' : 'none';
    track.style.transform = `translate3d(${-index * 100}%,0,0)`;
    panels.forEach((panel, number) => { const active = number === index; panel.classList.toggle('active', active); panel.inert = !active; panel.setAttribute('aria-hidden', String(!active)); });
    if (animate && changed) { const panel = panels[index]; panel.classList.remove('entering'); void panel.offsetWidth; panel.classList.add('entering'); }
    tabs.forEach((tab, number) => { tab.setAttribute('aria-selected', String(number === index)); tab.tabIndex = number === index ? 0 : -1; });
    const tab = tabs[index], strip = $('#category-nav');
    strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2, behavior: animate ? 'smooth' : 'auto' });
    if (focus) tab.focus({ preventScroll: true });
    moveInk(); fitHeight();
    $('#menu-family').textContent = group.family;
    $('#category-title').textContent = group.name;
    $('#menu-category-note').textContent = group.note || '';
    $('#menu-counter').textContent = `${pad(index + 1)} / ${pad(groups.length)}`;
    document.querySelectorAll('.pager-button').forEach(button => { const next = index + Number(button.dataset.step); button.disabled = next < 0 || next >= groups.length; });
    if (scroll && changed && $('#menu-anchor').getBoundingClientRect().top < 2) $('#speisekarte .menu-head').scrollIntoView({ behavior: animate ? 'smooth' : 'auto', block: 'start' });
    if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => { track.style.transition = ''; }));
  }
  function buildMenu() {
    const families = [...new Set(groups.map(group => group.family))];
    $('#category-nav').innerHTML = families.map(family => `<span class="tab-family" aria-hidden="true">${escape(family)}</span>` + groups.map((group, index) => group.family === family ? `<button class="category-button" role="tab" id="tab-${index}" aria-controls="panel-${index}" aria-selected="false" tabindex="-1" data-tab="${index}">${escape(group.name)}<sup>${menu.filter(item => item.category === group.name).length}</sup></button>` : '').join('')).join('') + '<span class="tab-ink" aria-hidden="true"></span>';
    track.innerHTML = groups.map((group, index) => `<div class="menu-panel" role="tabpanel" id="panel-${index}" aria-labelledby="tab-${index}"><div class="dish-grid">${menu.filter(item => item.category === group.name).map(item => card(item, false)).join('')}</div></div>`).join('');
    panels = [...track.children];
    tabs = [...document.querySelectorAll('#category-nav [role="tab"]')];
    panels.forEach(panel => panel.querySelectorAll('.dish-card').forEach((element, number) => element.style.setProperty('--i', Math.min(number, 11))));
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(() => { fitHeight(); moveInk(); });
      panels.forEach(panel => observer.observe(panel));
      observer.observe($('#category-nav'));
    } else window.addEventListener('resize', () => { fitHeight(); moveInk(); });
    if (document.fonts) document.fonts.ready.then(moveInk);
    current = -1;
    setCategory(Math.max(0, groups.findIndex(group => group.name === category)), { animate: false, scroll: false });
  }
  function renderSearch() {
    const query = $('#menu-search').value.trim().toLocaleLowerCase('de');
    $('#speisekarte').classList.toggle('is-searching', !!query);
    viewport.hidden = !!query;
    $('#menu-results').hidden = !query;
    if (!query) { $('#menu-results').innerHTML = ''; setCategory(current, { animate: false, scroll: false }); return; }
    const results = menu.filter(item => `${item.name} ${item.description} ${item.id} ${item.category}`.toLocaleLowerCase('de').includes(query));
    $('#menu-family').textContent = 'Speisekarte';
    $('#category-title').textContent = 'Suchergebnisse';
    $('#menu-category-note').textContent = `${results.length} Treffer in der gesamten Speisekarte`;
    $('#menu-results').innerHTML = results.length ? results.map(item => card(item, true)).join('') : '<p class="empty-state">Kein Treffer. Probiere einen anderen Namen oder eine Zutat.</p>';
  }
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !panels.length) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now(), dx: 0, active: false };
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      drag.active = true;
      viewport.classList.add('dragging');
      viewport.setPointerCapture(event.pointerId);
      [current - 1, current + 1].forEach(hydrate);
    }
    const edge = (current === 0 && dx > 0) || (current === panels.length - 1 && dx < 0);
    drag.dx = dx;
    track.style.transition = 'none';
    track.style.transform = `translate3d(calc(${-current * 100}% + ${edge ? dx / 3 : dx}px),0,0)`;
  });
  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { dx, active, time } = drag;
    drag = null;
    if (!active) return;
    viewport.classList.remove('dragging');
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const fast = Math.abs(dx) / (performance.now() - time) > .45;
    const step = event.type !== 'pointercancel' && (Math.abs(dx) > viewport.clientWidth * .18 || (fast && Math.abs(dx) > 30)) ? -Math.sign(dx) : 0;
    track.style.transition = '';
    setCategory(current + step);
  }
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('click', event => { if (suppressClick) { event.preventDefault(); event.stopPropagation(); } }, true);
  document.addEventListener('load', event => { if (event.target.matches && event.target.matches('.dish-photo img')) event.target.classList.add('loaded'); }, true);
  $('#category-nav').addEventListener('keydown', event => {
    const keys = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: groups.length - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    setCategory(keys[event.key], { focus: true });
  });
  function openWhatsApp(url) {
    // Trang có thể bị nhúng trong iframe (Webcake): popup từ iframe hay bị chặn trên điện thoại,
    // nên nếu không mở được tab mới thì chuyển cả trang (top) sang WhatsApp.
    let win = null;
    try { win = window.open(url, '_blank'); } catch (error) { win = null; }
    if (win) { try { win.opener = null; } catch (error) {} return; }
    try { window.top.location.href = url; } catch (error) { window.location.href = url; }
  }
  function rows() { return Array.from(cart, ([id, quantity]) => ({ item: menu.find(item => item.id === id), quantity })).filter(row => row.item); }
  function renderCart() {
    const selected = rows();
    const total = selected.reduce((sum, row) => sum + row.item.price * row.quantity, 0);
    const count = selected.reduce((sum, row) => sum + row.quantity, 0);
    document.querySelectorAll('.cart-count').forEach(element => element.textContent = count);
    $('#bar-total').textContent = $('#cart-total').textContent = money(total);
    $('#selection-bar').hidden = count === 0;
    $('#order-form').hidden = count === 0;
    $('#cart-items').innerHTML = selected.length ? selected.map(({ item, quantity }) => `<div class="cart-row"><div><h3>${escape(item.name)}</h3><p>${escape(item.id)} · ${money(item.price * quantity)}</p></div><div class="quantity"><button data-quantity="${escape(item.id)}" data-change="-1" aria-label="Einmal ${escape(item.name)} entfernen">−</button><span>${quantity}</span><button data-quantity="${escape(item.id)}" data-change="1" aria-label="Einmal ${escape(item.name)} hinzufügen" ${quantity >= 99 ? 'disabled' : ''}>+</button></div></div>`).join('') : '<p class="empty-state">Hier ist noch Platz für deine Lieblingsbissen.<br>Entdecke unsere Speisekarte und füge etwas hinzu.</p>';
  }
  function addItem(id, change = 1, announce = true) {
    const item = menu.find(item => item.id === id);
    if (!item) return toast('Die Speisekarte wird noch geladen. Einen kleinen Moment bitte.');
    const amount = Math.min(99, Math.max(0, (cart.get(id) || 0) + change));
    amount ? cart.set(id, amount) : cart.delete(id);
    renderCart();
    if (announce) toast(item.name + ' ist in deiner Auswahl.');
  }
  function openDialog(id) {
    const dialog = document.getElementById(id);
    dialog.showModal();
    document.body.classList.add('dialog-open');
    if (id === 'original-dialog' && !$('#original-pages').children.length) {
      fetch('assets/menu-pages.json').then(response => { if (!response.ok) throw new Error(); return response.json(); }).then(pages => {
        $('#original-pages').innerHTML = pages.map((page, index) => `<img src="assets/${escape(page)}" alt="Original-Speisekarte, Seite ${index + 1}" loading="lazy" width="2048" height="1436">`).join('');
      }).catch(() => $('#original-pages').textContent = 'Die Originalkarte konnte nicht geladen werden. Bitte versuche es erneut.');
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.add) addItem(button.dataset.add);
    if (button.dataset.quantity) addItem(button.dataset.quantity, Number(button.dataset.change), false);
    if (button.dataset.open) openDialog(button.dataset.open);
    if (button.classList.contains('close-dialog')) button.closest('dialog').close();
    if (button.dataset.tab) { if ($('#menu-search').value) { $('#menu-search').value = ''; renderSearch(); } setCategory(Number(button.dataset.tab)); }
    if (button.dataset.step) setCategory(current + Number(button.dataset.step));
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });
  $('#menu-search').addEventListener('input', renderSearch);
  $('#mobile-menu').addEventListener('click', () => {
    const open = $('#header').classList.toggle('nav-open');
    $('#mobile-menu').setAttribute('aria-expanded', String(open));
    $('#mobile-menu').setAttribute('aria-label', open ? 'Navigation schließen' : 'Navigation öffnen');
  });
  document.querySelectorAll('.header nav a').forEach(link => link.addEventListener('click', () => {
    $('#header').classList.remove('nav-open');
    $('#mobile-menu').setAttribute('aria-expanded', 'false'); $('#mobile-menu').setAttribute('aria-label', 'Navigation öffnen');
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { $('#header').classList.remove('nav-open'); $('#mobile-menu').setAttribute('aria-expanded', 'false'); $('#mobile-menu').setAttribute('aria-label', 'Navigation öffnen'); }
  });
  const header = $('#header');
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.body.classList.add('motion-ready');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), { threshold: .09 });
    document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  }
  const reservation = $('#reservation-form');
  const dateInput = reservation.elements.date;
  dateInput.min = berlinDate();
  function fillTimes() {
    const date = dateInput.value;
    const previous = reservation.elements.time.value;
    const times = [];
    const last = weekday(date) === 0 ? 1230 : 1260;
    for (let minutes = 660; minutes <= last; minutes += 30) {
      const time = String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
      if (!bookingError(date, time)) times.push(time);
    }
    reservation.elements.time.innerHTML = times.length ? times.map(time => `<option value="${time}">${time} Uhr</option>`).join('') : '<option value="">Bitte anderen Tag wählen</option>';
    if (times.includes(previous)) reservation.elements.time.value = previous;
    $('#reservation-error').textContent = weekday(date) === 1 ? 'Montags haben wir Ruhetag.' : '';
  }
  let suggested = new Date(berlinDate() + 'T12:00:00Z');
  dateInput.value = suggested.toISOString().slice(0, 10);
  fillTimes();
  while (!reservation.elements.time.value) { suggested.setUTCDate(suggested.getUTCDate() + 1); dateInput.value = suggested.toISOString().slice(0, 10); fillTimes(); }
  dateInput.addEventListener('change', fillTimes);
  reservation.addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(reservation));
    const error = !data.name.trim() ? 'Bitte gib deinen Namen ein.' : bookingError(data.date, data.time);
    $('#reservation-error').textContent = error;
    if (error) return;
    const prettyDate = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(data.date + 'T12:00:00Z'));
    const message = ['Hallo AN Sushibar, ich möchte einen Tisch anfragen:', '', 'Name: ' + data.name.trim(), 'Personen: ' + data.people, 'Datum: ' + prettyDate, 'Uhrzeit: ' + data.time + ' Uhr', data.note.trim() ? 'Hinweise: ' + data.note.trim() : '', '', 'Bitte bestätigt meine Reservierung. Vielen Dank!'].join('\n');
    openWhatsApp(whatsapp(message));
  });
  $('#order-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    if (!rows().length) return;
    if (!data.name.trim() || !data.pickup.trim()) return toast('Bitte ergänze deinen Namen und die gewünschte Abholung.');
    openWhatsApp(whatsapp(orderMessage(rows(), data)));
  });
  const json = url => fetch(url).then(response => { if (!response.ok) throw new Error(); return response.json(); });
  Promise.all([json('menu.json'), json('menu-groups.json')]).then(([data, groupData]) => {
    menu = data; groups = groupData;
    buildMenu(); renderCart();
  }).catch(() => { track.innerHTML = '<p class="empty-state">Die Speisekarte konnte nicht geladen werden. Bitte lade die Seite neu oder sieh dir die Originalkarte an.</p>'; });
})();

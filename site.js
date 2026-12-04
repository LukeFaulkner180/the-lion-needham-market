function configureNavigation() {
  const header = document.querySelector('.site-header');
  const nav = document.querySelector('.primary-nav');
  const toggle = document.querySelector('.nav-toggle');
  const label = toggle.querySelector('[data-nav-label]');
  const mobileLayout = window.matchMedia('(max-width: 800px)');

  function setExpanded(expanded) {
    toggle.setAttribute('aria-expanded', String(expanded));
    label.textContent = expanded ? 'Close menu' : 'Open menu';
    nav.classList.toggle('is-open', expanded);
  }

  header.dataset.js = '';
  toggle.addEventListener('click', () => setExpanded(toggle.getAttribute('aria-expanded') === 'false'));
  nav.addEventListener('click', (event) => {
    if (mobileLayout.matches && event.target.closest('a')) setExpanded(false);
  });
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setExpanded(false);
      toggle.focus();
    }
  });
  mobileLayout.addEventListener('change', () => setExpanded(false));
}

function configureBookings() {
  const dialog = document.querySelector('#booking-dialog');
  if (typeof dialog.showModal !== 'function') return;

  for (const link of document.querySelectorAll('[data-reserve]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!dialog.open) dialog.showModal();
    });
  }

  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const { left, top, right, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      dialog.close();
    }
  });
}

function configureMenuTabs() {
  const tablist = document.querySelector('.menu-tabs');
  if (!tablist) return;

  const tabs = [...tablist.querySelectorAll('a')];
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
  tablist.setAttribute('role', 'tablist');

  function show(index) {
    tabs.forEach((tab, tabIndex) => {
      const selected = tabIndex === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[tabIndex].hidden = !selected;
    });
  }

  function selectTab(index) {
    show(index);
    if (location.hash !== tabs[index].hash) history.replaceState(null, '', tabs[index].hash);
  }

  function requestedIndex() {
    return tabs.findIndex((tab) => tab.hash === location.hash);
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.id = panel.id + '-tab';
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectTab(index);
    });
    tab.addEventListener('keydown', (event) => {
      let next;
      switch (event.key) {
        case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
        case 'ArrowRight': next = (index + 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        case ' ': next = index; break;
        default: return;
      }
      event.preventDefault();
      selectTab(next);
      tabs[next].focus();
    });
  });

  const initial = requestedIndex();
  show(Math.max(0, initial));
  if (initial >= 0) {
    window.addEventListener('load', () => tablist.scrollIntoView({ block: 'start', behavior: 'instant' }), { once: true });
  }
  window.addEventListener('hashchange', () => {
    const index = requestedIndex();
    if (index >= 0) show(index);
  });
}

function configureOpeningStatus() {
  const status = document.querySelector('[data-bar-status]');
  if (!status) return;

  const londonTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const rows = [...document.querySelectorAll('.hours tbody tr')];
  const asMinutes = (clock) => {
    const [hour, minute] = clock.split(':').map(Number);
    return 60 * hour + minute;
  };

  function update() {
    const parts = Object.fromEntries(londonTime.formatToParts().map(({ type, value }) => [type, value]));
    const time = asMinutes(parts.hour + ':' + parts.minute);
    const today = rows.find((row) => row.dataset.days.split(' ').includes(parts.weekday));
    const windows = today ? [...today.querySelectorAll('td:first-of-type span')] : [];
    const services = windows.map((window) => window.querySelectorAll('time'));
    const open = services.find(([from, to]) => asMinutes(from.dateTime) <= time && time < asMinutes(to.dateTime));
    const later = services.find(([from]) => time < asMinutes(from.dateTime));
    status.dataset.open = String(Boolean(open));
    if (open) {
      status.textContent = 'Bar open until ' + open[1].textContent;
    } else if (later) {
      status.textContent = 'Bar opens at ' + later[0].textContent;
    } else {
      status.textContent = services.length ? 'Bar closed for today' : 'Bar closed today';
    }
  }

  update();
  window.setInterval(update, 30_000);
}

configureNavigation();
configureBookings();
configureMenuTabs();
configureOpeningStatus();

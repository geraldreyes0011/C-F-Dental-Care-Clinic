(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const CLINIC_EMAIL = 'candfdentalcare@gmail.com';
  const MESSENGER = 'https://m.me/candfdentalcare';

  /* Header shadow + mobile menu */
  const header = $('.site-header');
  const nav = $('#main-nav');
  const toggle = $('.menu-toggle');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('.sr-only', toggle).textContent = open ? 'Close menu' : 'Open menu';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); } });
  document.addEventListener('click', e => { if (nav.classList.contains('open') && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false); });

  /* Active nav link */
  const links = $$('.main-nav ul a');
  const sections = links.map(a => $(a.getAttribute('href') === '#top' ? '.hero' : a.getAttribute('href'))).filter(Boolean);
  let ticking = false;
  const spy = () => {
    ticking = false;
    const line = window.innerHeight * 0.4;
    let idx = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) idx = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = sections.length - 1;
    links.forEach((l, i) => l.setAttribute('aria-current', i === idx ? 'true' : 'false'));
  };
  spy();
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });

  /* Reveal on scroll */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    $$('.reveal').forEach(el => io.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('in'));
  }

  /* Services tabs (WAI-ARIA tabs pattern) */
  const tabs = $$('.svc-list [role="tab"]');
  const selectTab = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      if (e.key in keys) { e.preventDefault(); selectTab(tabs[(i + keys[e.key] + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); selectTab(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); selectTab(tabs[tabs.length - 1], true); }
    });
  });

  /* "Ask about…" links pre-select the service in the form */
  const serviceSelect = $('#f-service');
  $$('[data-service]').forEach(a => a.addEventListener('click', () => {
    const want = a.dataset.service;
    const opt = [...serviceSelect.options].find(o => o.text === want);
    if (opt) serviceSelect.value = opt.value || opt.text;
  }));

  /* Results strip arrows */
  const strip = $('.strip');
  $$('[data-strip]').forEach(b => b.addEventListener('click', () => {
    const step = strip.querySelector('figure').getBoundingClientRect().width + 22;
    strip.scrollBy({ left: b.dataset.strip === 'next' ? step : -step, behavior: 'smooth' });
  }));

  /* Gallery lightbox */
  const lb = $('#lightbox');
  const lbImg = $('img', lb);
  const lbCap = $('figcaption', lb);
  const items = $$('.g-item');
  let cur = 0, lastFocus = null;
  const show = (i) => {
    cur = (i + items.length) % items.length;
    const it = items[cur];
    lbImg.src = it.dataset.full;
    lbImg.alt = $('img', it).alt;
    lbCap.textContent = it.dataset.caption;
  };
  const openLb = (i) => { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); };
  const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
  items.forEach((it, i) => it.addEventListener('click', () => openLb(i)));
  $('.lb-close', lb).addEventListener('click', closeLb);
  $('.lb-prev', lb).addEventListener('click', () => show(cur - 1));
  $('.lb-next', lb).addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'Tab') { // keep focus inside the dialog
      const f = $$('button', lb); const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* Holiday notice: hide once its date has passed (Manila time) */
  const notice = $('#holiday-notice');
  if (notice) {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
    if (today > notice.dataset.until) notice.remove();
  }

  /* Appointment inquiry form */
  const form = $('#book-form');
  const status = $('#form-status');
  const dateInput = $('#f-date');
  const todayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
  dateInput.min = todayISO;

  const rules = {
    name: v => v.trim().length >= 2 || 'Please enter your full name.',
    phone: v => /^(\+?63|0)9\d{9}$/.test(v.replace(/[\s-]/g, '')) || 'Please enter a valid PH mobile number, e.g. 0917 123 4567.',
    date: v => (!!v && v >= todayISO) || 'Please choose today or a future date.',
    service: v => !!v || 'Please choose a service.'
  };
  const check = (name) => {
    const el = form.elements[name];
    const res = rules[name](el.value);
    const msg = res === true ? '' : res;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    el.setAttribute('aria-describedby', 'e-' + name);
    $('#e-' + name).textContent = msg;
    return !msg;
  };
  Object.keys(rules).forEach(n => form.elements[n].addEventListener('blur', () => { if (form.elements[n].value) check(n); }));
  Object.keys(rules).forEach(n => form.elements[n].addEventListener('input', () => { if (form.elements[n].getAttribute('aria-invalid') === 'true') check(n); }));

  let via = 'email';
  $$('button[type="submit"]', form).forEach(b => b.addEventListener('click', () => { via = b.dataset.via; }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = Object.keys(rules).map(check).every(Boolean);
    if (!ok) {
      status.className = 'form-status bad';
      status.textContent = 'Please check the highlighted fields.';
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }
    const f = form.elements;
    const nice = new Date(f.date.value + 'T00:00:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const body = [
      'Hello C&F Dental Care Clinic! I would like to request an appointment.',
      '',
      'Name: ' + f.name.value.trim(),
      'Mobile: ' + f.phone.value.trim(),
      'Preferred date: ' + nice,
      'Service: ' + f.service.value,
      f.message.value.trim() ? 'Message: ' + f.message.value.trim() : ''
    ].filter((l, i) => l || i === 1).join('\n');

    if (via === 'messenger') {
      // start the copy and open Messenger within the same click, so pop-up blockers allow it
      const copying = navigator.clipboard ? navigator.clipboard.writeText(body) : Promise.reject();
      window.open(MESSENGER, '_blank', 'noopener');
      let copied = false;
      try { await copying; copied = true; } catch (_) { /* clipboard blocked */ }
      status.className = 'form-status ok';
      status.textContent = copied
        ? 'Your request was copied. Paste it into the Messenger chat that just opened and press send.'
        : 'Messenger is opening. Please type your request there. Your browser blocked copying it for you.';
    } else {
      const subject = 'Appointment request: ' + f.service.value + ' (' + nice + ')';
      window.location.href = 'mailto:' + CLINIC_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.className = 'form-status ok';
      status.textContent = 'Your email app should open with the request filled in. Press send there. The clinic will reply to confirm your schedule.';
    }
  });

  $('#year').textContent = new Date().getFullYear();
})();

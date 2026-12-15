// All pages share the same consent choice. Previews never load Google Ads.
function setupConsent() {
  if (!window.rdProduction) return;
  const key = 'rd_cookie_consent';
  const banner = document.querySelector('#cookieBanner');
  const settings = document.querySelector('#cookieSettings');
  const decline = document.querySelector('#cookieDecline');
  let choice;
  try { choice = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
  window.rdAdsAllowed = choice === 'accepted';
  settings.hidden = false;
  banner.hidden = choice === 'accepted' || choice === 'declined';
  settings.addEventListener('click', () => {
    banner.hidden = false;
    decline.focus({ preventScroll: true });
  });
  function decide(value) {
    try { localStorage.setItem(key, value); } catch { /* Honour the choice for this page. */ }
    banner.hidden = true;
    window.rdAdsAllowed = value === 'accepted';
    if (value === 'accepted') {
      if (!window.rdGoogleTagLoaded) window.rdLoadGoogleTag();
      else update('granted');
    } else if (window.rdGoogleTagLoaded) {
      update('denied');
    }
  }
  function update(value) {
    gtag('consent', 'update', {
      ad_storage: value, ad_user_data: value, ad_personalization: value, analytics_storage: value
    });
  }
  decline.addEventListener('click', () => decide('declined'));
  document.querySelector('#cookieAccept').addEventListener('click', () => decide('accepted'));
}

function setupMenu() {
  const burger = document.querySelector('.burger');
  const nav = document.querySelector('#menu');
  const services = nav.querySelector('.service-dropdown');
  const toggle = services.querySelector('summary');
  const compact = matchMedia('(max-width: 64rem)');

  function show(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    if (open) nav.scrollTop = 0;
  }
  function resize() {
    show(false);
    burger.hidden = !compact.matches;
    // On phones one tap on the menu reveals all four links.
    services.open = compact.matches;
  }
  resize();
  compact.addEventListener('change', resize);
  burger.addEventListener('click', () => show(!nav.classList.contains('open')));
  toggle.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    services.open = true;
    services.querySelector('a').focus();
  });
  document.addEventListener('click', event => {
    if (compact.matches) {
      if (!burger.contains(event.target)) show(false);
    } else if (!services.contains(event.target) || event.target.closest('a')) {
      services.open = false;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (compact.matches && nav.classList.contains('open')) {
      show(false);
      burger.focus();
    } else if (!compact.matches && services.open) {
      services.open = false;
      toggle.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!services.contains(event.target) && !compact.matches) services.open = false;
    if (!nav.contains(event.target) && !burger.contains(event.target)) show(false);
  });
}

// These are editable examples, not performance claims or customer data.
function setupTimeEstimate() {
  const task = document.getElementById('task-name');
  const fields = ['minutes-now', 'minutes-after', 'task-count'].map(id => document.getElementById(id));
  const hours = document.getElementById('hours');
  const annual = document.getElementById('annual');
  const drafts = new Map();
  const format = number => number.toLocaleString('en-GB', {maximumFractionDigits: 1});
  const units = (n, noun) => format(n) + ' ' + noun + (n === 1 ? '' : 's');

  function calculate() {
    const values = fields.map(field => field.valueAsNumber);
    const [now, after, count] = values;
    const minutes = (now - after) * count;
    const valid = fields.map((field,i) => {
      const ok = field.validity.valid && Number.isFinite(values[i]) && values[i] >= 0;
      field.setAttribute('aria-invalid', String(!ok));
      return ok;
    });
    drafts.set(task.value, fields.map(field => field.value));
    let result, summary;
    if (valid.includes(false) || !Number.isSafeInteger(Math.round(minutes * 48))) {
      result = 'Check inputs';
      summary = 'Use zero or more minutes and a whole number of times per week.';
    } else if (minutes <= 0) {
      result = '0 min';
      summary = minutes < 0 ? 'That would take longer than it does now.' : 'These timings would save no time.';
    } else {
      const rounded = Math.round(minutes);
      const h = Math.floor(rounded / 60);
      const m = rounded % 60;
      result = h && m ? format(h) + ' hr ' + m + ' min'
        : h ? units(h, 'hour') : minutes < 1 ? 'Under 1 min' : m + ' min';
      const overYear = minutes * 48 / 60;
      summary = (overYear < 1 ? 'Under 1 hour' : units(Math.round(overYear * 10) / 10, 'hour')) + ' over 48 working weeks';
    }
    hours.textContent = result;
    hours.classList.toggle('long', result.length > 8);
    annual.textContent = summary;
  }
  function choose() {
    const defaults = task.selectedOptions[0].dataset;
    document.getElementById('own-task').hidden = task.value !== 'other';
    document.getElementById('example-unit').textContent = defaults.unit;
    document.getElementById('report-file').hidden = task.value !== 'reports';
    const values = drafts.get(task.value) || [defaults.now, defaults.after, defaults.count];
    fields.forEach((field, index) => { field.value = values[index]; });
    calculate();
  }
  for (const link of document.querySelectorAll('a[href="#time"][data-task]')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      task.value = link.dataset.task;
      choose();
    });
  }
  task.addEventListener('change', choose);
  fields.forEach(field => field.addEventListener('input', calculate));
  choose();
}

// The sample is public. Private project sign-in belongs on a server.
// No codes are saved or transmitted. Never put customer data or secrets here.
function setupPortal() {
  const form = document.getElementById('projectLogin');
  const code = document.getElementById('projectCode');
  const access = document.getElementById('access');
  const sample = document.getElementById('sampleProject');
  const error = document.getElementById('portalError');
  const preview = document.getElementById('sampleLink');

  function clearError() {
    code.removeAttribute('aria-invalid');
    error.hidden = true;
  }
  function showSample() {
    form.reset();
    clearError();
    access.hidden = true;
    sample.hidden = false;
    sample.querySelector('h1').focus();
  }
  preview.hidden = false;
  preview.addEventListener('click', showSample);
  code.addEventListener('input', clearError);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (code.value.trim().toUpperCase() === 'DEMO') return showSample();
    code.setAttribute('aria-invalid', 'true');
    error.hidden = false;
    code.focus();
  });
  document.getElementById('leaveSample').addEventListener('click', () => {
    sample.hidden = true;
    access.hidden = false;
    code.focus();
  });
}

function setupContact() {
  const form = document.querySelector('#contactForm');
  const submit = form.querySelector('button[type="submit"]');
  const message = form.querySelector('#message');
  const project = form.querySelector('#project');
  const failure = form.querySelector('#formError');
  const success = document.querySelector('#success');
  const note = form.querySelector('#example-note');
  const example = note.querySelector('input');
  const task = document.querySelector('#task-name');
  function useExample(text = '') {
    note.hidden = example.disabled = !text;
    example.value = text;
    note.querySelector('span').textContent = text || '';
  }
  note.querySelector('button').addEventListener('click', () => {
    useExample();
    update();
    message.focus();
  });
  const defaultPlaceholder = message.placeholder;
  const suggestions = {
    'Free 20-minute call': 'What would you like to discuss? Let me know a good time to call.',
    'Excel help': 'What do you want the spreadsheet to do? A short description is enough. Please leave out customer data.',
    'Monthly build': 'For example, we’d like a dashboard that shows sales and unpaid invoices from our weekly Excel export.',
    'One-off build': 'What do you need us to build or fix? For example, a booking website or an Excel tracker.',
    'Custom project': 'What would you like to happen automatically? Tell us how things work today and what you’d like to change.',
    'Existing project': 'What have you built so far? Tell us what works and where you need help. Please leave out passwords and private data.',
    'Ongoing support': 'Which software or spreadsheets do you use? Tell us what you’d like us to look after.'
  };
  function update() {
    const interest = project.value;
    message.placeholder = !note.hidden ? 'How do you handle this today and which step takes the most time?' : suggestions[interest] || defaultPlaceholder;
    submit.textContent = 'Get my free task review';
  }
  project.addEventListener('change', update);
  document.querySelectorAll('a[href="#contact"]').forEach(link => {
    link.addEventListener('click', () => {
      if (link.dataset.interest) {
        project.value = link.dataset.interest;
        // Show the chosen topic for review before submitting. Keep timings local.
        if (task && link.id === 'discuss-task') {
          useExample(task.value === 'other'
            ? document.getElementById('task-description').value.trim()
            : task.selectedOptions[0].textContent);
        } else {
          useExample();
        }
      }
      update();
    });
  });
  update();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    failure.hidden = true;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error('Form submission failed');
    } catch {
      failure.hidden = false;
      return;
    } finally {
      submit.disabled = false;
      update();
    }
    form.reset();
    if (task) document.getElementById('task-description').value = '';
    useExample();
    update();
    if (success.showModal) success.showModal();
    else success.setAttribute('open', '');
    if (window.rdAdsAllowed && window.rdGoogleTagLoaded) gtag('event', 'ads_conversion_Contact_Us_1');
  });
}

setupConsent();

// Keep the first visit notice in the layout, out of the way of the form.
// When opened from the footer, show the controls in the current viewport.
const notice = document.getElementById('cookieBanner');
if (!notice.hidden) {
  document.querySelector('.navigation').after(notice);
  document.getElementById('cookieSettings').addEventListener('click', () => {
    notice.classList.add('reopened');
  }, { once: true });
}

if (document.querySelector('#projectLogin')) setupPortal();
if (document.querySelector('#contactForm')) {
  setupMenu();
  if (document.getElementById('task-name')) setupTimeEstimate();
  setupContact();
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  });
  const openTerms = () => {
    const section = document.getElementById(location.hash.slice(1));
    if (section?.matches('details')) section.open = true;
  };
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    const target = document.getElementById(link.hash.slice(1));
    if (target?.matches('details')) {
      link.addEventListener('click', () => { target.open = true; });
    }
  });
  openTerms();
  window.addEventListener('hashchange', openTerms);
}

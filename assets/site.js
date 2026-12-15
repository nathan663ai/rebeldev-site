// All three pages share the same consent choice. Previews never load Google Ads.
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
  const compact = matchMedia('(max-width: 56rem)');
  function show(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  }
  function resize() {
    show(false);
    burger.hidden = !compact.matches;
  }
  resize();
  compact.addEventListener('change', resize);
  burger.addEventListener('click', () => show(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!burger.contains(event.target)) show(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      show(false);
      burger.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.navigation')) show(false);
  });
}

// Keep each example beside its description, including on narrow screens.
function setupExamples() {
  const showcase = document.querySelector('.showcase');
  const stage = document.querySelector('.showroom');
  const choices = [...showcase.querySelectorAll('.service button[aria-controls]')];
  const compact = matchMedia('(max-width: 46rem)');
  let current = choices[0];

  function select(active) {
    current = active;
    for (const choice of choices) {
      const selected = choice === current;
      choice.setAttribute('aria-expanded', String(selected));
      choice.setAttribute('aria-disabled', String(selected && !compact.matches));
      for (const id of choice.getAttribute('aria-controls').split(' ')) {
        document.getElementById(id).hidden = !selected;
      }
    }
    stage.hidden = !current;
    const parent = current && compact.matches ? current.closest('.service') : showcase;
    if (stage.parentElement !== parent) parent.append(stage);
  }

  choices.forEach(choice => choice.addEventListener('click', () => {
    if (current === choice && !compact.matches) return;
    select(choice === current ? null : choice);
    if (current && compact.matches) choice.scrollIntoView({ block: 'start' });
  }));
  compact.addEventListener('change', () => select(current || choices[0]));
  select(current);

  // Illustrative data only. No orders, invoices or messages leave the page.
  const run = document.querySelector('#run-order');
  const tasks = document.querySelectorAll('.timeline li');
  const status = document.querySelector('#order-status');
  let order = 1042;
  run.addEventListener('click', async () => {
    run.disabled = true;
    const id = ++order;
    const amount = [240, 128, 370, 86][(id - 1042) % 4];
    document.querySelector('#order-id').textContent = '#' + id + ' · £' + amount + '.00';
    status.textContent = 'Processing sample order ' + id;
    tasks.forEach(task => task.classList.add('waiting'));
    for (const task of tasks) {
      await new Promise(done => setTimeout(done, 430));
      task.classList.remove('waiting');
    }
    run.disabled = false;
    status.textContent = 'Sample order ' + id + ' complete. Invoice created and team notified in this demo.';
  });

  const weekly = [[780, 1240, 950, 1430, 1850, 1150, 1020], [850, 640, 1260, 950, 1280, 770, 960]];
  const period = document.querySelector('#period');
  function drawChart() {
    const values = weekly[period.selectedIndex];
    document.querySelector('#sales').textContent = '£' + values.reduce((a,b) => a+b).toLocaleString('en-GB');
    const bars = values.map((value, i) => {
      const bar = document.createElement('div');
      const day = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i];
      bar.textContent = day;
      bar.title = day + ' £' + value;
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', bar.title);
      bar.style.setProperty('--bar', (value / 20) + '%');
      if (value === Math.max(...values)) bar.className = 'peak';
      return bar;
    });
    document.querySelector('.chart').replaceChildren(...bars);
  }
  period.addEventListener('change', drawChart);
  drawChart();

  const shipment = document.querySelector('#shipment');
  const updates = [
    ['Preparing your order', 'We’ll email you when it leaves our warehouse.'],
    ['Out for delivery', 'Due today between 2pm and 4pm.'],
    ['Delivered', 'Signed for at reception on Monday at 10.15am.']
  ];
  function track() {
    const step = shipment.selectedIndex;
    document.querySelector('#track-status').textContent = updates[step][0];
    document.querySelector('#track-detail').textContent = updates[step][1];
    document.querySelectorAll('.progress i').forEach((el,i) => el.classList.toggle('complete', i <= step));
  }
  shipment.addEventListener('change', track);
  track();

  const examples = [
    ['When can we deliver to Glasgow?', 'Standard delivery takes two working days. Order before 2pm for next-day delivery.', 'Delivery guide, page 2'],
    ['How do we arrange a return?', 'Open the order, select “Request collection” and choose a date within 30 days of delivery.', 'Returns policy, page 1'],
    ['Can we give a discount on 60 units?', 'Yes. Orders of 50 or more qualify for a 10% discount.', 'Trade price list, page 4']
  ];
  const prompts = document.querySelectorAll('.prompts button');
  function ask(i) {
    prompts.forEach((p,j) => p.setAttribute('aria-pressed', String(i === j)));
    ['question','answer','source'].forEach((field,j) => {
      document.getElementById(field).textContent = examples[i][j];
    });
  }
  prompts.forEach((p,i) => p.addEventListener('click', () => ask(i)));
  ask(0);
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
  const defaultPlaceholder = message.placeholder;
  const suggestions = {
    'Free 20-minute call': 'What would you like to discuss? Let me know a good time to call.',
    'Excel help': 'What do you want the spreadsheet to do? A short description is enough. Please leave out customer data.',
    'Monthly build': 'For example, we’d like a dashboard that shows sales and unpaid invoices from our weekly Excel export.',
    'One-off build': 'What would you like us to build? Tell us who will use it and what they need to do.'
  };
  function update() {
    const interest = project.value;
    message.placeholder = suggestions[interest] || defaultPlaceholder;
    if (interest === 'Free 20-minute call') submit.textContent = 'Request a free call';
    else if (interest === 'Free task review') submit.textContent = 'Get my free review';
    else if (suggestions[interest]) submit.textContent = 'Request a quote';
    else submit.textContent = 'Send enquiry';
  }
  project.addEventListener('change', update);
  document.querySelectorAll('a[href="#contact"]').forEach(link => {
    link.addEventListener('click', () => {
      if (link.dataset.interest) project.value = link.dataset.interest;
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
    update();
    if (success.showModal) success.showModal();
    else success.setAttribute('open', '');
    if (window.rdAdsAllowed && window.rdGoogleTagLoaded) gtag('event', 'ads_conversion_Contact_Us_1');
  });
}

setupConsent();
if (document.querySelector('#projectLogin')) setupPortal();
if (document.querySelector('#contactForm')) {
  setupMenu();
  setupExamples();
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
  document.querySelectorAll('.terms a').forEach(link => {
    link.addEventListener('click', () => document.getElementById(link.hash.slice(1)).open = true);
  });
  openTerms();
  window.addEventListener('hashchange', openTerms);
}

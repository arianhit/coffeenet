import { api, esc, icon, toast } from './app.js?v=20261110-sidebar';

const defaultServices = [
  { title: 'Interior painting', description: 'Walls, ceilings & woodwork', icon: 'home' },
  { title: 'Exterior painting', description: 'A fresh welcome outside', icon: 'paint' },
  { title: 'Wallpapering', description: 'Pattern, texture & personality', icon: 'image' },
  { title: 'Residential decorating', description: 'A room or a whole home', icon: 'briefcase' },
  { title: 'Commercial decorating', description: 'A space that means business', icon: 'grid' },
  { title: 'Parquet & laminate flooring', description: 'Floor fitting & finishing trims', icon: 'flooring' },
  { title: 'Property maintenance', description: 'Routine upkeep & small repairs', icon: 'settings' },
  { title: 'Handyman jobs', description: 'Shelves, furniture assembly & odd jobs', icon: 'tool' },
];
const phases = ['Service', 'Details', 'Photos', 'Location', 'Contact', 'Review'];
const questions = [
  ['LET’S START WITH THE JOB', 'What would you like help with?', 'Choose the closest fit. We can work out the finer details together.'],
  ['A LITTLE ABOUT YOUR PROJECT', 'Tell us about your space.', 'Share a few details if you have them, or skip this step for now.'],
  ['A CLEARER PICTURE', 'A few photos tell the story.', 'Show us your space, if you can. You can also leave this for later.'],
  ['THE WHERE & WHEN', 'Where is your project?', 'A postcode and a rough idea of timing help us plan. Both are optional.'],
  ['LET’S MAKE IT PERSONAL', 'Who should we make the quote for?', 'Just your name and the best way to reach you.'],
  ['THE FINAL BRUSHSTROKE', 'Ready for a fresh start?', 'A quick look over your details, then we’ll take it from here.'],
];
const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxPhotoSize = 5 * 1024 * 1024;

async function prepareCameraPhoto(file) {
  if (photoTypes.includes(file.type) && file.size <= maxPhotoSize) return file;

  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('We couldn’t open that photo. Please try again or choose a JPG, PNG or WebP file.'); });
  try {
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!jpeg) throw new Error('We couldn’t prepare that photo. Please take another or choose a file.');
    return new File([jpeg], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: jpeg.type });
  } finally {
    bitmap.close();
  }
}

export function renderQuote(root, site = {}) {
  const name = site.settings?.name || 'MT decoration';
  const offered = site.services?.length ? site.services : defaultServices;
  const choices = offered.map((service, index) => ({
    title: service.title,
    description: defaultServices.find(item => item.title === service.title)?.description || 'A finish shaped around you',
    icon: defaultServices.find(item => item.title === service.title)?.icon || ['home', 'paint', 'image', 'briefcase', 'grid'][index % 5],
  }));
  choices.push({ title: 'Not sure yet', description: 'Let’s find the right starting point', icon: 'mail', unsure: true });
  const requested = new URLSearchParams(location.search).get('service');
  let selection = choices.find(item => item.title === requested)?.title || '';
  const details = { name: '', email: '', phone: '', description: '', address: '', preferred_date: '' };
  const requestId = crypto.randomUUID();
  let contactMethod = 'email', photos = [], step = 0, editing = false, photosLoading = false, submitting = false;

  root.innerHTML = `<div class="qf-shell">
    <header class="qf-header">
      <a class="qf-header-back" href="/painting">${icon('arrow', 17)}<span>Back to website</span></a>
      <a class="qf-brand" href="/painting" aria-label="${esc(name)} home"><span class="qf-brand-mark">MT<span>.</span></span><span>${esc(name)}<small>DECORATING & PROPERTY CARE</small></span></a>
      <span class="qf-header-tag">${icon('paint', 15)} Your free quote</span>
    </header>
    <main class="qf-main">
      <section class="qf-workspace" aria-label="Your quote request">
        <div class="qf-progress"></div>
        <div id="qf-content"></div>
        <div class="qf-reassurance">${icon('lock', 14)}<span>No account needed. Your details stay private.</span></div>
      </section>
      <aside class="qf-aside" aria-label="Decorating inspiration">
        <div class="qf-aside-photo"><img src="/painting/assets/interior.jpg" alt="A warm, light-filled room, shown as decorating inspiration"><span class="qf-photo-caption">A LITTLE INSPIRATION</span></div>
        <div class="qf-palette" aria-hidden="true"><span></span><span></span><span></span><span></span><i>A palette of possibilities.</i></div>
        <p class="qf-aside-eyebrow">YOUR SPACE, YOUR WAY</p>
        <h2>A little colour.<br><em>A new feeling.</em></h2>
        <p class="qf-aside-note">One personal quote, with your ideas at the centre.</p>
      </aside>
    </main>
    <footer class="qf-footer"><span>${esc(name)} · Decorating & property care</span><a href="/painting/privacy">Privacy</a></footer>
  </div>`;
  const content = root.querySelector('#qf-content');
  const progress = root.querySelector('.qf-progress');
  document.title = `Your free quote · ${name}`;

  function updateProgress() {
    progress.innerHTML = `<div class="qf-progress-top"><span>Step ${step + 1} <span>of 6</span></span><span class="qf-current-section">${phases[step]}</span></div>
      <div class="qf-progress-track" role="progressbar" aria-label="Quote request progress" aria-valuemin="1" aria-valuemax="6" aria-valuenow="${step + 1}" aria-valuetext="Step ${step + 1} of 6: ${phases[step]}">${phases.map((phase, index) => `<span class="${index < step ? 'is-complete' : index === step ? 'is-current' : ''}"></span>`).join('')}</div>
      <div class="qf-step-labels" aria-hidden="true">${phases.map((phase, index) => `<span class="${index === step ? 'is-current' : index < step ? 'is-complete' : ''}">${phase}</span>`).join('')}</div>`;
  }
  function heading() {
    const [kicker, title, intro] = questions[step];
    return `<div class="qf-form-header"><p class="qf-kicker">${kicker}${step >= 1 && step <= 3 ? '<span class="qf-tag">Optional</span>' : ''}</p><h1 class="qf-question" tabindex="-1">${title}</h1><p class="qf-intro">${intro}</p></div>`;
  }
  function inputField(label, key, type = 'text', extra = '') {
    return `<label class="qf-field" for="qf-${key}"><span>${label}</span><input class="qf-input" id="qf-${key}" name="${key}" type="${type}" value="${esc(details[key])}" ${extra}></label>`;
  }
  function actions() {
    return `<div id="qf-error" class="qf-error" role="alert"></div><div class="qf-actions">
      ${step > 0 ? `<button class="qf-back" type="button">${icon('arrow', 16)} Back</button>` : '<span class="qf-action-spacer"></span>'}
      ${step === 1 || (step === 2 && !photos.length) || step === 3 ? '<button class="qf-skip" type="button">Skip for now</button>' : ''}
      <button class="qf-button primary qf-next" type="submit">Continue ${icon('arrow', 18)}</button>
    </div>`;
  }
  function serviceFields() {
    return `<fieldset class="qf-service-grid" aria-label="Type of work">${choices.map((service, index) => `<label class="qf-service-option" for="qf-service-${index}">
      <input type="radio" id="qf-service-${index}" name="service" value="${esc(service.title)}" aria-label="${esc(service.title)}" ${selection === service.title ? 'checked' : ''}>
      <span class="qf-service-icon">${icon(service.icon, 25)}</span><span class="qf-service-title">${esc(service.title)}</span><span class="qf-service-description">${esc(service.description)}</span><span class="qf-option-check">${icon('check', 13)}</span>
    </label>`).join('')}</fieldset>`;
  }
  function photoFields() {
    return `<div class="qf-upload-zone"><strong>Add photos</strong><div class="qf-upload-options">
      <button class="qf-button primary" type="button" data-photo-input="qf-camera">${icon('camera', 18)} Take a photo</button>
      <button class="qf-button secondary" type="button" data-photo-input="qf-photos">${icon('upload', 18)} Choose files</button>
      </div><small>Up to 8 photos. Choose JPG, PNG or WebP files up to 5 MB each.</small>
      <input id="qf-camera" type="file" accept="image/*" capture="environment" hidden>
      <input id="qf-photos" type="file" accept="${photoTypes.join(',')}" multiple hidden></div>
      <div id="qf-photo-previews" class="qf-photo-previews"></div><p class="qf-note">${icon('lock', 15)} Only the business can see these. They won’t be published without your permission.</p>`;
  }
  function contactFields() {
    return `${inputField('Your name', 'name', 'text', 'autocomplete="name" maxlength="120" placeholder="First and last name" required')}
      <fieldset class="qf-contact-toggle" aria-label="Preferred contact method"><legend>How would you like us to get in touch?</legend>
        ${[['email', 'Email', 'mail'], ['phone', 'Phone', 'phone']].map(([method, label, glyph]) => `<label><input type="radio" name="contact_method" value="${method}" aria-label="${label}" ${contactMethod === method ? 'checked' : ''}><span>${icon(glyph, 17)}${label}</span></label>`).join('')}
      </fieldset>
      ${contactMethod === 'email' ? inputField('Email address', 'email', 'email', 'autocomplete="email" maxlength="254" placeholder="you@example.com" required') : inputField('Phone number', 'phone', 'tel', 'autocomplete="tel" maxlength="40" placeholder="Your contact number" required')}
      <p class="qf-note">We’ll use this to discuss your project and quote.</p>`;
  }
  function reviewFields() {
    const service = choices.find(item => item.title === selection);
    const date = details.preferred_date ? new Date(details.preferred_date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Timing is flexible';
    const row = (term, value, change, target) => `<div class="qf-summary-row"><div><dt class="qf-summary-term">${term}</dt><dd class="qf-summary-value">${value}</dd></div><button type="button" class="qf-change" data-change="${target}" aria-label="${change}">Change ${icon('edit', 13)}</button></div>`;
    return `<dl class="qf-summary">
      ${row('Service', esc(service?.title || 'Not sure yet'), 'Change service', 0)}
      ${row('Your project', esc(details.description.trim() || 'Details to be discussed'), 'Change project details', 1)}
      ${row('Photos', photos.length ? `<span>${photos.length} photo${photos.length === 1 ? '' : 's'} added</span><div class="qf-summary-photos">${photos.map(photo => `<img src="data:${esc(photo.type)};base64,${photo.data}" alt="${esc(photo.name)}">`).join('')}</div>` : 'We can arrange these later', 'Change photos', 2)}
      ${row('Location & timing', `${esc(details.address || 'Location to be discussed')}<br><span>${esc(date)}</span>`, 'Change location', 3)}
      ${row('Your details', `${esc(details.name)}<br><span>${esc(details[contactMethod])}</span>`, 'Change contact details', 4)}
    </dl><p class="qf-note">We’ll review your project and get in touch to discuss a personal quote. Dates and prices are agreed with you.</p>
      <p class="qf-privacy-copy">Sending this request lets us use your details to respond. Your photos stay private. <a href="/painting/privacy">Privacy information</a></p>
      <div id="qf-error" class="qf-error" role="alert"></div><div class="qf-actions"><button class="qf-back" type="button">${icon('arrow', 16)} Back</button><button class="qf-button primary qf-send" id="qf-send" type="submit">Send my request ${icon('arrow', 18)}</button></div>`;
  }
  function render(focus = true) {
    updateProgress();
    let fields;
    switch (step) {
      case 0: fields = serviceFields(); break;
      case 1: fields = `<div class="qf-fields"><label class="qf-field" for="qf-description"><span>What would you like us to do?</span><textarea class="qf-input" id="qf-description" name="description" aria-label="What would you like us to do?" rows="5" maxlength="6000" placeholder="For example, we’d like laminate flooring fitted in the hallway.">${esc(details.description)}</textarea></label><p class="qf-tip">${icon('briefcase', 16)} Tell us where the work is needed and what you’d like done.</p></div>`; break;
      case 2: fields = photoFields(); break;
      case 3: fields = `<div class="qf-fields">${inputField('Postcode or area', 'address', 'text', 'autocomplete="postal-code" maxlength="300" placeholder="For example, S10 or Sheffield"')}${inputField('Preferred start date', 'preferred_date', 'date')}<p class="qf-note">Not sure on dates? Leave this blank and we’ll work it out together.</p></div>`; break;
      case 4: fields = `<div class="qf-fields">${contactFields()}</div>`; break;
      case 5: fields = reviewFields(); break;
    }
    content.innerHTML = `<form class="qf-form qf-step" novalidate>${heading()}${fields}${step === 5 ? '' : actions()}</form>`;
    const form = content.querySelector('form');
    form.addEventListener('input', capture);
    form.addEventListener('change', capture);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      capture();
      if (submitting) return;
      if (step === 5) { await send(); return; }
      if (!validate()) return;
      go(editing ? 5 : step + 1, false);
    });
    form.querySelector('.qf-back')?.addEventListener('click', () => { capture(); go(editing ? 5 : Math.max(0, step - 1), false); });
    form.querySelector('.qf-skip')?.addEventListener('click', () => {
      if (photosLoading) { error('Please wait for your photos to finish loading.'); return; }
      if (step === 1) details.description = '';
      if (step === 3) { details.address = ''; details.preferred_date = ''; }
      go(editing ? 5 : step + 1, false);
    });
    form.querySelectorAll('[data-change]').forEach(button => button.addEventListener('click', () => go(Number(button.dataset.change), true)));
    form.querySelectorAll('[name="contact_method"]').forEach(input => input.addEventListener('change', () => {
      capture();
      contactMethod = input.value;
      render(false);
      content.querySelector(`[name="contact_method"][value="${contactMethod}"]`)?.focus();
    }));
    form.querySelectorAll('[data-photo-input]').forEach(button => {
      const input = form.querySelector(`#${button.dataset.photoInput}`);
      button.addEventListener('click', () => input.click());
      input.addEventListener('change', onPhotos);
    });
    if (step === 2) renderPhotos();
    if (focus) content.querySelector('h1')?.focus({ preventScroll: true });
  }
  function capture() {
    const form = content.querySelector('form');
    if (!form) return;
    for (const key of Object.keys(details)) {
      const input = form.elements.namedItem(key);
      if (input && typeof input.value === 'string') details[key] = input.value;
    }
    const selected = form.querySelector('[name="service"]:checked');
    if (selected) selection = selected.value;
    form.querySelectorAll('[aria-invalid="true"]').forEach(input => input.removeAttribute('aria-invalid'));
  }
  function go(next, isEditing) {
    step = next; editing = isEditing;
    render();
    const top = root.querySelector('.qf-workspace').getBoundingClientRect().top;
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 20, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  function error(message, input) {
    const alert = content.querySelector('#qf-error');
    if (alert) alert.textContent = message;
    if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
  }
  function validate() {
    if (step === 0 && !selection) { error('Choose the closest fit, or select “Not sure yet”.', content.querySelector('[name="service"]')); return false; }
    if (step === 2 && photosLoading) { error('Please wait for your photos to finish loading.'); return false; }
    if (step === 3 && content.querySelector('[name="preferred_date"]')?.validity.badInput) { error('Choose a valid date, or leave it blank.', content.querySelector('[name="preferred_date"]')); return false; }
    if (step === 4) {
      if (!details.name.trim()) { error('Please add your name so we know who the quote is for.', content.querySelector('[name="name"]')); return false; }
      if (contactMethod === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim())) { error('Please enter an email address we can reach you on.', content.querySelector('[name="email"]')); return false; }
      if (contactMethod === 'phone' && details.phone.replace(/\D/g, '').length < 7) { error('Please enter a phone number we can reach you on.', content.querySelector('[name="phone"]')); return false; }
    }
    return true;
  }
  async function onPhotos(event) {
    const input = event.currentTarget;
    let files = [...input.files];
    if (!files.length || photosLoading) return;
    photosLoading = true;
    setPhotoBusy(true);
    const alert = content.querySelector('#qf-error'); if (alert) alert.textContent = '';
    try {
      if (photos.length + files.length > 8) throw new Error('You can add up to 8 photos. Remove one before adding more.');
      if (input.id === 'qf-camera') files = [await prepareCameraPhoto(files[0])];
      for (const file of files) {
        if (!photoTypes.includes(file.type)) throw new Error('Please choose JPG, PNG or WebP photos.');
        if (file.size > maxPhotoSize) throw new Error(`${file.name} is larger than 5 MB. Please choose a smaller photo.`);
      }
      const added = await Promise.all(files.map(file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name, type: file.type, data: String(reader.result).split(',')[1] });
        reader.onerror = () => reject(new Error('We couldn’t open that photo. Please choose another.'));
        reader.readAsDataURL(file);
      })));
      photos.push(...added);
      render(false);
      content.querySelector(`[data-photo-input="${input.id}"]`)?.focus({ preventScroll: true });
      content.querySelector('#qf-photo-previews')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (problem) { error(problem.message); }
    finally { photosLoading = false; input.value = ''; setPhotoBusy(false); }
  }
  function setPhotoBusy(busy) {
    content.querySelectorAll('.qf-next,.qf-skip,.qf-back,[data-photo-input],.qf-photo-remove').forEach(button => { button.disabled = busy; });
    content.querySelector('.qf-next')?.setAttribute('aria-busy', String(busy));
  }
  function renderPhotos() {
    const container = content.querySelector('#qf-photo-previews'); if (!container) return;
    container.innerHTML = photos.map((photo, index) => `<div class="qf-photo-preview"><img src="data:${esc(photo.type)};base64,${photo.data}" alt="${esc(photo.name)}"><button class="qf-photo-remove" type="button" data-remove="${index}" aria-label="Remove ${esc(photo.name)}">${icon('close', 15)}</button></div>`).join('');
    container.querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => {
      photos.splice(Number(button.dataset.remove), 1); render(false);
      if (photos.length) content.querySelector('.qf-photo-remove')?.focus();
      else content.querySelector('[data-photo-input="qf-camera"]')?.focus();
    }));
  }
  async function send() {
    if (submitting || photosLoading) return;
    const invalidStep = !selection ? 0
      : !details.name.trim() || (contactMethod === 'email'
        ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim())
        : details.phone.replace(/\D/g, '').length < 7) ? 4 : null;
    if (invalidStep !== null) {
      go(invalidStep, true);
      validate();
      return;
    }
    submitting = true;
    const button = content.querySelector('.qf-send');
    content.querySelectorAll('button').forEach(item => { item.disabled = true; });
    button.setAttribute('aria-busy', 'true'); button.innerHTML = `Sending your request… ${icon('clock', 18)}`;
    const chosen = choices.find(service => service.title === selection);
    const payload = {
      request_id: requestId,
      name: details.name.trim(), description: details.description.trim(),
      email: contactMethod === 'email' ? details.email.trim() : '',
      phone: contactMethod === 'phone' ? details.phone.trim() : '',
      service: chosen?.unsure ? '' : selection,
      address: details.address.trim(), preferred_date: details.preferred_date, photos,
    };
    try { const result = await api('/api/enquiries', { method: 'POST', body: payload }); confirmation(result); }
    catch (problem) {
      error(problem.status ? problem.message : 'We couldn’t send your request. Your details are still here — please try again.');
      content.querySelectorAll('button').forEach(item => { item.disabled = false; });
      button.removeAttribute('aria-busy'); button.innerHTML = `Send my request ${icon('arrow', 18)}`;
    } finally { submitting = false; }
  }
  function confirmation(result) {
    const raw = result.tracking_url || `/painting/track/${encodeURIComponent(result.token)}`;
    const url = new URL(raw, location.origin);
    if (url.pathname.startsWith('/track/')) url.pathname = '/painting' + url.pathname;
    if (url.origin !== location.origin || !url.pathname.startsWith('/painting/track/')) throw new Error('Your request was received. Please contact the business for your private tracking link.');
    root.querySelector('.qf-shell').classList.add('is-complete');
    progress.innerHTML = '<div class="qf-progress-top"><span>All done</span><span class="qf-current-section">Request received</span></div><div class="qf-progress-track" aria-label="Request completed">' + phases.map(() => '<span class="is-complete"></span>').join('') + '</div>';
    content.innerHTML = `<div class="qf-confirmation qf-step"><div class="qf-success-mark">${icon('check', 28)}</div><p class="qf-kicker">REQUEST RECEIVED</p><h1 class="qf-question" tabindex="-1">Your fresh start is on its way.</h1><p class="qf-intro">Thank you, ${esc(details.name.trim().split(/\s+/)[0])}. Your request is saved. We’ll review your ideas and get in touch to talk through the next step.</p><div class="qf-reference"><span>Your reference</span><strong>${esc(result.reference)}</strong></div><div class="qf-tracking-save"><h2>Keep your private project link</h2><p>Come back here for your project updates.</p><div class="qf-link-row"><input class="qf-input" aria-label="Your private tracking link" value="${esc(url.href)}" readonly><button class="qf-button secondary qf-copy" type="button" aria-label="Copy tracking link">${icon('copy', 17)}<span>Copy link</span></button></div><p class="qf-note">${icon('lock', 14)} This link is private. Share it only with people involved in your project.</p></div><p class="qf-delivery-note">Save your link here. Email and text confirmations aren’t connected yet.</p><a class="qf-button primary" href="${esc(url.pathname)}">Track my project ${icon('arrow', 18)}</a></div>`;
    content.querySelector('.qf-copy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(url.href); toast('Private tracking link copied.'); }
      catch { content.querySelector('[aria-label="Your private tracking link"]')?.select(); toast('Select and copy your private link.', 'info'); }
    });
    content.querySelector('h1')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  render(false);
}

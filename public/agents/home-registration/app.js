{
'use strict';
const N = Nameplate, $ = s => document.querySelector(s), KEY = 'nameplate-v1'; // keep this key: it holds what buyers have already entered
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STEPS = ['Your list', 'Check', 'Your details', 'Register'];
const FORM = [['first', 'First name', '', 'given-name'], ['last', 'Last name', '', 'family-name'], ['street', 'House number and street', 's6', 'address-line1'], ['unit', 'Apartment or unit, if any', 's6', 'address-line2'], ['city', 'City', 's2', 'address-level2'], ['state', 'State', 's2 z', 'address-level1'], ['zip', 'ZIP code', 's2 z', 'postal-code'], ['email', 'Email', '', 'email'], ['phone', 'Phone', '', 'tel'], ['closing', 'Closing date', '', 'off'], ['dealer', 'Heating and cooling installer, if you know it', '', 'off']];
const SAMPLE = `Whirlpool Range:\nModel #WFGS5030RZ0\nSerial #RF3684810\n\nWhirlpool Fridge:\nModel #WRS315SDHM13\nSerial #HRF4207950\n\nCarrier outdoor unit:\nModel #GA5SAN53000WAAAC\nSerial #2726C34990\n\nCarrier Furnace:\nModel #59SC2E060M171114\nSerial #2526A59730`;

const fresh = () => ({ step: 0, text: '', items: [], contact: {}, sure: false, jobs: {}, finish: 'self', consent: false, picks: {} });
let S = fresh(), photos = [], busy = false, errors = {}, msg = '', helper = false, ai = null, answers = {}, helperNotes = {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.items)) S = { ...S, ...o, picks: o.picks || {} }; } catch {}
let sayT; const say = t => { const e = $('#say'); e.textContent = t; e.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => e.hidden = true, 2600); };

// ---- AI reader: this site's own server, or Claude itself when the page runs as a Claude artifact ----
const readerReady = (async () => {
  if (window.claude?.use) {
    const sample = await window.claude.use('sample'); if (!sample) return;
    const lim = await sample.limits().catch(() => ({}));
    const why = e => new Error(e?.code === 'rate_limited' ? 'The reader is busy. Try again in a minute.' : 'The reader isn’t available. You can type the numbers in.');
    ai = { photos: !!lim.images,
      read: (text, blobs) => sample.json(N.PROMPT + '\n<list>\n' + (text || '(photos only)') + '\n</list>', blobs.length ? { images: blobs, cache: false } : { cache: false }).catch(e => { throw why(e); }),
      ask: (q, brand) => sample(N.helpPrompt(brand) + '\n\nQuestion from the buyer:\n' + q).then(r => r.text, e => { throw why(e); }) };
  } else {
    const st = await fetch('api/status').then(r => r.ok ? r.json() : {}).catch(() => ({})); if (!st.ai) return;
    const post = async (p, b) => { const r = await fetch('api/home-registration/' + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).catch(() => null); const j = await r?.json().catch(() => null); if (!r?.ok) throw new Error(j?.error || 'We couldn’t reach the reader. Check your connection.'); return j; };
    ai = { photos: true, read: async (text, blobs) => post('read', { text, photos: await Promise.all(blobs.map(b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }))) }), ask: async (question, brand) => (await post('ask', { question, brand })).answer };
  }
})().catch(() => {}).then(() => { if (S.step === 0 && !busy) { const v = $('#list')?.value; draw(); if (v !== undefined && $('#list')) $('#list').value = v; } });

async function addPhotos(files) {
  for (const f of files) {
    if (photos.length >= 6) { say('Six photos at a time. Read these first, then add more.'); break; }
    try { // Shrinking also drops the location data phones put in photos.
      const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); photos.push({ blob, url: URL.createObjectURL(blob) });
    } catch { say(`Couldn’t open ${f.name || 'that file'}. Use a JPG or PNG photo.`); }
  }
  draw();
}

async function readAll() {
  const text = S.text.trim(); msg = '';
  if (!text && !photos.length) { msg = 'Paste a list or add a photo first.'; return draw(); }
  busy = true; draw();
  let got = [], note = '';
  try {
    if (ai) got = N.fromReader(await ai.read(text, photos.map(p => p.blob)), text, photos.length > 0);
  } catch (e) { note = e.message; }
  const local = N.parseList(text);
  // The plain reader backs up the AI one: anything it finds in the text that the AI missed is kept.
  if (got.length) { const have = new Set(got.map(i => N.squash(i.serial))); for (const l of local) if (l.serial && !have.has(N.squash(l.serial))) got.push(l); } else got = local;
  busy = false;
  if (photos.length && !got.some(i => i) || !got.length) { msg = note || (photos.length && !ai ? 'Photo reading isn’t available here. Type the numbers in, or paste a list.' : 'We couldn’t find a model or serial number. Add them by hand, or try a sharper photo.'); return draw(); }
  if (note && photos.length) say('The photos weren’t read. We used your pasted list.');
  const old = new Set(S.items.map(i => N.squash(i.serial)).filter(Boolean));
  S.items.push(...got.filter(i => !i.serial || !old.has(N.squash(i.serial))));
  photos.forEach(p => URL.revokeObjectURL(p.url)); photos = [];
  go(1);
}

function go(n) { S.step = n; errors = {}; msg = ''; save(); draw(); $('#main').scrollIntoView({ block: 'start' }); $('#main h2')?.focus({ preventScroll: true }); if (scrollY < 200 || n === 0) scrollTo(0, 0); }
const notes = () => N.checkItems(S.items);
const itemsOk = () => S.items.length > 0 && !notes().flat().some(n => n.level === 'stop');
const contactOk = () => !Object.keys(N.checkContact(S.contact)).length && S.sure;
const jobs = () => N.makeJobs(S.items, S.contact.closing);
const day = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const usDate = s => { const d = N.parseDay(s); return d ? String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + '/' + d.getFullYear() : ''; };

const V = [
  () => `<section><h2 tabindex="-1">Add your appliances</h2>
    <div class="in"><div><label for="list">Paste your list</label><textarea id="list" placeholder="Whirlpool Range\nModel # …\nSerial # …" maxlength="12000">${esc(S.text)}</textarea></div>
    <div><label for="pics">Or add label photos</label><label class="drop" id="drop"><input type="file" id="pics" accept="image/*" multiple>${photos.length ? '' : '<span>Take or choose photos of the labels inside doors and on equipment.</span>'}<span class="b">Add photos</span>${ai && !ai.photos ? '<span class="soft">Photo reading isn’t available here.</span>' : ''}</label>
    <div class="pics">${photos.map((p, i) => `<figure><img src="${p.url}" alt="Label photo ${i + 1}"><button data-a="unpic" data-i="${i}" aria-label="Remove photo ${i + 1}">×</button></figure>`).join('')}</div></div></div>
    ${msg ? `<p class="err" role="alert">${esc(msg)}</p>` : ''}
    <div class="row"><button class="b go" data-a="read" ${busy ? 'disabled' : ''}>${busy ? 'Reading your list…' : 'Read my list'}</button><button class="t" data-a="sample">Try a sample list</button><button class="t" data-a="hand">Type them in one by one</button></div></section>`,
  () => { const ns = notes(); return `<section><h2 tabindex="-1">Check the numbers</h2><p>Compare each one with its label. A wrong serial can cause trouble when you need warranty service.</p>
    <div>${S.items.map((it, i) => `<div class="item" data-i="${i}"><div class="g">
      <label>Item<input id="type${i}" data-k="type" list="types" value="${esc(it.type)}"></label><label>Brand<input id="brand${i}" data-k="brandName" list="brands" value="${esc(it.brandName)}"></label>
      <label>Model<input id="model${i}" class="num" data-k="model" value="${esc(it.model)}" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><label>Serial<input id="serial${i}" class="num" data-k="serial" value="${esc(it.serial)}" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
      <label>Price, about<input id="price${i}" data-k="price" inputmode="numeric" placeholder="Optional" value="${esc(it.price)}"></label></div>
      <div class="row" style="justify-content:space-between"><ul class="n">${noteHtml(ns[i])}</ul><button class="t" data-a="drop" data-i="${i}" aria-label="Remove ${esc(it.type || 'item')} ${i + 1}">Remove</button></div></div>`).join('')}</div>
    <datalist id="types">${N.TYPE_NAMES.map(t => `<option>${t}</option>`).join('')}</datalist><datalist id="brands">${N.BRANDS.map(b => `<option>${esc(b.name)}</option>`).join('')}</datalist>
    <p class="soft">Some makers ask what the appliance cost. If it came with the home, an estimate such as today’s online price is fine.</p>
    ${msg ? `<p class="err" role="alert">${esc(msg)}</p>` : ''}
    <div class="row"><button class="b go" data-a="next2">Data Looks Good</button><button class="b" data-a="hand">Add another item</button><button class="t" data-a="more">Paste or photograph more</button></div></section>`; },
  () => `<section><h2 tabindex="-1">Your details</h2><p>You enter these once. They stay in this browser and aren’t sent to us.</p>
    <div class="f">${FORM.map(([k, l, c, ac]) => `<label class="${c}">${l}${k === 'state' ? `<select id="c-state" data-c="state" autocomplete="${ac}"><option value="">Choose</option>${Object.entries(N.STATE_NAMES).map(([a, n]) => `<option value="${a}" ${S.contact.state === a ? 'selected' : ''}>${n}</option>`).join('')}</select>` : `<input id="c-${k}" data-c="${k}" type="${{ email: 'email', phone: 'tel', closing: 'date' }[k] || 'text'}" autocomplete="${ac}" value="${esc(S.contact[k])}">`}<span class="err" id="e-${k}">${esc(errors[k])}</span></label>`).join('')}</div>
    <div class="back" id="back">${backHtml()}</div>
    ${msg ? `<p class="err" role="alert">${esc(msg)}</p>` : ''}
    <div class="row"><button class="b go" data-a="next3">Show my forms</button></div></section>`,
  () => { const js = jobs(), done = js.filter(j => S.jobs[j.id]?.done).length, c = S.contact; return `<section><h2 tabindex="-1">${done === js.length ? 'Everything is registered' : `${js.length - done} ${js.length - done === 1 ? 'form' : 'forms'} to submit`}</h2>
    <div class="bar" role="img" aria-label="${done} of ${js.length} done"><i style="width:${js.length ? done / js.length * 100 : 0}%"></i></div>
    <p>${!helper ? 'Open a form, tap an answer below to copy it, and paste it in. Press Submit on the maker’s site, then mark it done here.' : auto() ? 'Press a maker’s button and the helper fills in every page and submits it for you. It marks the form done here when the maker confirms.' : 'Open a form and the AgentPools helper fills it in for you, page by page. Check each answer, tick the terms and press Submit yourself, then mark it done here.'}</p>
    ${helper ? modeHtml() : ''}
    ${js.map(j => jobHtml(j, c, j === js.find(x => !S.jobs[x.id]?.done))).join('')}
    <div class="row"><button class="b" data-a="csv">Save my record</button>${js.some(j => j.due && j.due.left >= 0 && !S.jobs[j.id]?.done) ? '<button class="b" data-a="ics">Add deadlines to my calendar</button>' : ''}</div></section>`; }
];
const noteHtml = n => n.map(x => `<li class="${x.level}">${esc(x.text)}</li>`).join('');
function backHtml() {
  const c = S.contact, has = c.street && c.zip && c.email;
  return `<div>${has ? 'Read this against your closing papers' : 'Your address will show here to double-check'}</div><b>${has ? `${esc(c.street)}${c.unit ? ', ' + esc(c.unit) : ''}, ${esc(c.city)}, ${esc(c.state)} ${esc(c.zip)}<br>${esc(c.email)}` : '…'}</b><label><input type="checkbox" id="sure" ${S.sure ? 'checked' : ''} ${has ? '' : 'disabled'}>The house number, ZIP code and email are right</label>`;
}
const cp = (l, v, big) => v ? `<button data-a="copy" data-v="${esc(v)}" class="${big ? 'big' : ''}" aria-label="Copy ${esc(l)}"><small>${esc(l)}</small>${esc(v)}</button>` : '';
const auto = () => helper && S.finish === 'helper' && S.consent;
function modeHtml() {
  return `<fieldset class="mode"><legend>How should each form be finished?</legend>
    <label><input type="radio" name="finish" data-finish="self" ${S.finish !== 'helper' ? 'checked' : ''}><span>I’ll check and submit each form myself<small>The helper fills in every page. You read it over, tick the terms and press Submit. Best for your first forms.</small></span></label>
    <label><input type="radio" name="finish" data-finish="helper" ${S.finish === 'helper' ? 'checked' : ''}><span>Let the helper submit for me<small>The helper fills in every page, ticks the maker’s terms and privacy boxes for you and presses Submit. It stops and hands back to you if anything is missing or the site shows an error.</small></span></label>
    ${S.finish === 'helper' ? `<label class="ok"><input type="checkbox" id="hconsent" ${S.consent ? 'checked' : ''}><span>I’ve checked my details and numbers above. I agree that the helper may accept each maker’s registration terms and privacy notice for me and submit my registrations.<small>It never ticks marketing boxes, buys a protection plan or pays for anything. Each maker’s own terms apply.</small></span></label>${S.consent ? '' : '<p class="err">Tick the box to let the helper submit. Until then, you finish each form yourself.</p>'}` : ''}
  </fieldset>`;
}
function jobHtml(j, c, first) {
  const b = N.byId[j.brand], st = S.jobs[j.id] || {}, asks = b?.asks || [], d = j.due, multi = j.items.length > 1;
  const names = j.items.map(i => i.type || 'Item').join(', ');
  return `<article class="job ${st.done ? 'done' : ''}"><header><div><h3>${esc(j.brandName)}</h3><div>${esc(names)}</div></div>${st.done ? '<b>Registered</b>' : d ? `<span class="due ${d.left < 0 ? 'late' : ''}">${d.left < 0 ? `Deadline was ${day(d.due)}` : `By ${day(d.due)}`}</span>` : ''}</header>
  <div class="in2">${st.done ? `<label>Confirmation number, if you got one<input id="conf-${esc(j.id)}" data-conf="${esc(j.id)}" value="${esc(st.conf)}"></label><div><button class="t" data-a="undo" data-j="${esc(j.id)}">Mark as not done</button></div>` : `
   ${d ? `<p>${d.left < 0 ? 'Register anyway, and call to ask what still applies.' : `${d.left} days left. Miss it and ${esc(d.late)}.`} We count from closing. If the maker counts from installation, it could be sooner.</p>` : ''}
   ${j.items.map(i => `<div>${multi ? `<b>${esc(i.type || 'Item')}</b>` : ''}<div class="cp">${cp('Model', N.formModel(i), 1)}${cp('Serial', i.serial, 1)}${asks.includes('price') ? cp('Price', i.price) : ''}</div></div>`).join('')}
   <details ${!helper && first ? 'open' : ''}><summary style="cursor:pointer;padding-block:10px;font-weight:600">Your details to copy</summary><div class="cp">${cp('Installed or delivered', usDate(c.closing))}${cp('First name', c.first)}${cp('Last name', c.last)}${cp('Street', c.street)}${cp('Unit', c.unit)}${cp('City', c.city)}${cp('State', N.STATE_NAMES[c.state])}${cp('ZIP', c.zip)}${cp('Email', c.email)}${cp('Phone', c.phone)}${b?.hvac ? cp('Installer', c.dealer) : ''}</div></details>
   ${asks.includes('price') && j.items.some(i => !i.price) ? '<p class="soft">This form asks for a price. Your best estimate is fine.</p>' : ''}
   ${b?.choose ? `<label class="pick">${esc(b.choose.label)}<select data-pick="${esc(j.id)}"><option value="">Choose</option>${b.choose.options.map(o => `<option ${S.picks[j.id] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select><small class="soft">${esc(b.choose.note || '')}${auto() && !S.picks[j.id] ? ' Choose one so the helper can finish this form.' : ''}</small></label>` : ''}
   ${helperNotes[j.id] ? `<p class="hn" role="status">The helper stopped: ${esc(helperNotes[j.id])} Finish the form in its tab, then press “I submitted it”.</p>` : ''}
   ${b?.tips?.length ? `<ul class="tips">${b.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
   <div class="row"><a class="b y" href="${esc(j.url)}" target="_blank" rel="noopener noreferrer" data-a="open" data-j="${esc(j.id)}">${!b ? 'Search for the form' : auto() && helperOk(b) ? `Register with ${esc(b.name)} for me` : `Open ${esc(b.name)}’s site`}</a><button class="b" data-a="done" data-j="${esc(j.id)}">I submitted it</button>${b?.phone ? `<span>Or call <a href="tel:+1${b.phone.replace(/\D/g, '')}">${b.phone}</a></span>` : ''}</div>
   ${ai ? `<form class="ask" data-ask="${esc(j.id)}"><input id="ask-${esc(j.id)}" aria-label="Ask about this form" placeholder="Stuck on a question? Ask here" maxlength="600"><button class="b">Ask</button></form>${answers[j.id] ? `<div class="ans" aria-live="polite">${esc(answers[j.id])}</div>` : ''}` : ''}`}
  </div></article>`;
}

function draw() {
  $('#steps').innerHTML = STEPS.map((s, i) => `<li><button data-a="step" data-i="${i}" ${i === S.step ? 'aria-current="step"' : ''} ${i <= S.step || (i === 1 && S.items.length) || (i === 2 && itemsOk()) || (i === 3 && itemsOk() && contactOk()) ? '' : 'disabled'}>${s}</button></li>`).join('');
  $('#head').className = S.step ? 'on' : ''; $('#wipe').hidden = !(S.text || S.items.length || Object.keys(S.contact).length);
  $('#main').innerHTML = V[S.step]();
}

async function saveFile(name, type, data) {
  if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) return say('Saving isn’t available here.'); try { await d.save({ filename: name, data: new Blob([data], { type }) }); } catch { say('The file wasn’t saved.'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// A leading = + - @ would run as a formula when the record is opened in a spreadsheet.
const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
const csv = () => [['Item', 'Brand', 'Model', 'Serial', 'Price', 'Date used', 'Registered on', 'Confirmation', 'Register by', 'Page', 'Phone'], ...jobs().flatMap(j => j.items.map(i => [i.type, i.brandName, i.model, i.serial, i.price, usDate(S.contact.closing), S.jobs[j.id]?.done || '', S.jobs[j.id]?.conf || '', j.due ? day(j.due.due) : '', j.url, N.byId[j.brand]?.phone || '']))].map(r => r.map(cell).join(',')).join('\r\n');
function ics() {
  const f = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'), q = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nameplate//EN', ...jobs().filter(j => j.due && j.due.left >= 0 && !S.jobs[j.id]?.done).flatMap(j => { const n = new Date(j.due.due); n.setDate(n.getDate() + 1); return ['BEGIN:VEVENT', 'UID:' + j.id + '@nameplate', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + f(j.due.due), 'DTEND;VALUE=DATE:' + f(n), 'SUMMARY:' + q('Last day to register ' + j.brandName), 'DESCRIPTION:' + q(j.url), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + q('Register ' + j.brandName), 'TRIGGER:-P14D', 'END:VALARM', 'END:VEVENT']; }), 'END:VCALENDAR'].join('\r\n');
}

// ---- Browser helper: gets one form's answers only when the buyer opens that form ----
function sendHelper(j) {
  const c = S.contact;
  const b = N.byId[j.brand], picks = [...(b?.picks || []), S.picks[j.id] || ''].filter(Boolean);
  delete helperNotes[j.id];
  postMessage({ nameplate: 'job', job: { id: j.id, auto: auto() && helperOk(b), picks, url: j.url, brand: j.brand, items: j.items.map(i => ({ type: i.type, model: N.formModel(i), serial: i.serial, price: String(i.price || '').replace(/[^\d.]/g, '') })), contact: { ...c, stateName: N.STATE_NAMES[c.state], date: usDate(c.closing), phone: String(c.phone).replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '') } } }, location.origin === 'null' ? '*' : location.origin);
}
// Only makers the helper can open (listed in its manifest) can be submitted by it.
const helperOk = b => !!b?.helper;
addEventListener('message', e => {
  if (e.source !== window || e.origin !== location.origin && location.origin !== 'null') return;
  if (e.data?.nameplate === 'helper-ready' && !helper) { helper = true; if (S.step === 3) draw(); }
  const r = e.data?.nameplate === 'result' && e.data.result; if (!r || typeof r.id !== 'string' || !jobs().some(j => j.id === r.id)) return;
  if (r.ok) { S.jobs[r.id] = { ...S.jobs[r.id], done: day(new Date()), conf: String(r.conf || '').slice(0, 40), by: 'helper' }; delete helperNotes[r.id]; save(); say('Submitted by the helper and marked as registered'); }
  else helperNotes[r.id] = String(r.note || 'it needs you on that page.').slice(0, 200);
  if (S.step === 3) draw();
});
if (!window.claude?.use) postMessage({ nameplate: 'hello' }, location.origin === 'null' ? '*' : location.origin);

const copy = async v => { try { await navigator.clipboard.writeText(v); say('Copied ' + v); } catch { say('Couldn’t copy. Press and hold to select it.'); } };
const A = {
  step: e => go(+e.dataset.i), read: readAll, sample: () => { S.text = SAMPLE; msg = ''; draw(); say('Sample list added. These serials are made up.'); },
  hand: () => { S.items.push(N.finish({})); if (S.step !== 1) go(1); else { save(); draw(); } $(`#type${S.items.length - 1}`)?.focus(); },
  more: () => { S.text = ''; go(0); }, unpic: e => { URL.revokeObjectURL(photos[e.dataset.i].url); photos.splice(e.dataset.i, 1); draw(); },
  drop: e => { S.items.splice(e.dataset.i, 1); save(); draw(); },
  next2: () => { if (itemsOk()) return go(2); msg = S.items.length ? 'Fix the lines marked “Fix” first.' : 'Add at least one item.'; draw(); },
  next3: () => { errors = N.checkContact(S.contact); if (Object.keys(errors).length) { msg = 'A few details need another look.'; draw(); $('#c-' + Object.keys(errors)[0])?.focus(); } else if (!S.sure) { msg = 'Tick the box to confirm your address and email.'; draw(); $('#sure').focus(); } else go(3); },
  copy: e => copy(e.dataset.v), open: e => { if (helper) sendHelper(jobs().find(j => j.id === e.dataset.j)); },
  done: e => { S.jobs[e.dataset.j] = { ...S.jobs[e.dataset.j], done: day(new Date()) }; save(); draw(); say('Marked as registered'); }, undo: e => { delete S.jobs[e.dataset.j]; save(); draw(); },
  csv: () => saveFile('home-registrations.csv', 'text/csv', '\ufeff' + csv()), ics: () => saveFile('registration-deadlines.ics', 'text/calendar', ics())
};
addEventListener('click', e => {
  const t = e.target.closest('[data-a]'); if (t && A[t.dataset.a]) { if (t.dataset.a !== 'open' && t.tagName === 'A') e.preventDefault(); A[t.dataset.a](t); }
  if (e.target.id === 'wipe') { const b = e.target; if (b.dataset.y) { S = fresh(); photos = []; answers = {}; try { localStorage.removeItem(KEY); } catch {} delete b.dataset.y; b.textContent = 'Clear everything'; postMessage({ nameplate: 'clear' }, location.origin === 'null' ? '*' : location.origin); draw(); scrollTo(0, 0); } else { b.dataset.y = 1; b.textContent = 'Tap again to clear'; setTimeout(() => { delete b.dataset.y; b.textContent = 'Clear everything'; }, 4000); } }
});
addEventListener('input', e => {
  const t = e.target, k = t.dataset.k; if (msg) { msg = ''; $('#main > section > .err')?.remove(); }
  if (t.id === 'list') { S.text = t.value; save(); }
  else if (k) {
    const i = +t.closest('.item').dataset.i, it = S.items[i];
    if (k === 'brandName') { it.brandName = t.value.trim(); it.brand = N.findBrand(it.brandName); delete it.guessed; } else it[k] = k === 'model' || k === 'serial' ? N.clean(t.value) : t.value.trim();
    if (it.brand === 'amana' && ['Outdoor unit', 'Furnace', 'Coil'].includes(it.type)) it.brand = 'amanahvac';
    if (k === 'serial') delete it.spaced; if (k === 'serial' || k === 'model') delete it.unseen;
    save(); const ns = notes(); document.querySelectorAll('.item').forEach((el, x) => el.querySelector('.n').innerHTML = noteHtml(ns[x]));
  } else if (t.dataset.c) { S.contact[t.dataset.c] = t.value; S.sure = false; save(); const er = $('#e-' + t.dataset.c); if (er) er.textContent = ''; $('#back').innerHTML = backHtml(); }
  else if (t.dataset.conf) { S.jobs[t.dataset.conf].conf = t.value; save(); }
});
addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pics') addPhotos([...t.files]); if (t.id === 'sure') { S.sure = t.checked; save(); }
  if (t.dataset.finish) { S.finish = t.dataset.finish; if (S.finish === 'self') S.consent = false; save(); draw(); document.querySelector(`[data-finish="${S.finish}"]`)?.focus(); }
  if (t.id === 'hconsent') { S.consent = t.checked; save(); draw(); document.getElementById('hconsent')?.focus(); }
  if (t.dataset.pick) { S.picks[t.dataset.pick] = t.value; save(); draw(); document.querySelector(`[data-pick="${t.dataset.pick}"]`)?.focus(); }
});
addEventListener('submit', async e => {
  const id = e.target.dataset.ask; if (!id) return; e.preventDefault();
  const q = e.target.querySelector('input').value.trim(); if (!q) return; const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Asking…';
  try { answers[id] = await ai.ask(q, jobs().find(j => j.id === id)?.brand); } catch (x) { answers[id] = x.message; }
  if (S.step === 3) { draw(); const i = document.getElementById('ask-' + id); if (i) i.value = q; }
});
for (const ev of ['dragover', 'dragleave', 'drop']) addEventListener(ev, e => { if ($('#home-registration').hidden) return; const d = e.target.closest?.('#drop'); if (ev !== 'dragleave' && e.dataTransfer?.types.includes('Files')) e.preventDefault(); if (!d) return; d.classList.toggle('over', ev === 'dragover'); if (ev === 'drop') addPhotos([...e.dataTransfer.files]); });
addEventListener('paste', e => { if ($('#home-registration').hidden) return; const f = [...(e.clipboardData?.files || [])].filter(x => x.type.startsWith('image/')); if (S.step === 0 && f.length) { e.preventDefault(); addPhotos(f); } });
if (!window.claude?.use) $('#priv').innerHTML = '<a href="privacy.html">Privacy</a>';
const start = d => { if (d?.S) S = { ...fresh(), ...d.S }; draw(); };
window.claude?.hot?.snapshot(() => ({ S }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
}

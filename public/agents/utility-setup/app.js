{
'use strict';
// Every listener is on this agent's own box, so nothing here reacts to other agents' pages.
const U = UtilitySetup, R = document.getElementById('utility-setup'), $ = s => R.querySelector(s), KEY = 'utility-setup-v1';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STEPS = ['Your home', 'Services', 'Set up', 'Summary'];
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {
  electric: svg('M13 2 4 14h7l-1 8 9-12h-7z'),
  water: svg('M12 2.7S6 9.3 6 14a6 6 0 0 0 12 0c0-4.7-6-11.3-6-11.3z'),
  sewer: svg('M2 8c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2M2 14c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2M2 20c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2'),
  internet: svg('M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01'),
  hoa: svg('M3 10.5 12 3l9 7.5V21H3zM9 21v-6h6v6')
};
// [key, label, size, autocomplete, type]
const PERSON = [['first', 'First name', '', 'given-name'], ['last', 'Last name', '', 'family-name'], ['email', 'Email', '', 'email', 'email'], ['phone', 'Phone', '', 'tel', 'tel']];
const ADDRESS = [['street', 'Street address', 'full', 'address-line1'], ['unit', 'Apartment, suite or unit (optional)', 'full', 'address-line2'], ['city', 'City', 'third', 'address-level2'], ['state', 'State', 'third st', 'address-level1'], ['zip', 'ZIP code', 'third zip', 'postal-code']];

let S = U.fresh(), errs = {}, msg = '', busy = false, ai = false;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.services) { const f = U.fresh(); S = { ...f, ...o, services: { ...f.services, ...o.services } }; } } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
let sayT; const say = t => { const e = $('#us-say'); e.textContent = t; e.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => e.hidden = true, 2600); };

const homeOk = () => !Object.keys(U.checkHome(S.home, S.mail, S.mailDiff)).length;
const list = () => U.chosen(S);
const mmdd = s => { const d = U.parseDay(s); return d ? `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}` : ''; };

// ---- pieces ----
function field(group, [k, label, size = '', ac = 'off', type = 'text'], obj, id = k) {
  const fid = `us-${group}-${id}`, e = errs[group === 'm' ? 'm-' + k : k], v = obj[k] ?? '';
  const ctl = k === 'state'
    ? `<select id="${fid}" data-${group}="${k}" autocomplete="${ac}"><option value="">Choose</option>${Object.entries(U.STATE_NAMES).map(([a, n]) => `<option value="${a}" ${v === a ? 'selected' : ''}>${n}</option>`).join('')}</select>`
    : `<input id="${fid}" data-${group}="${k}" type="${type}" autocomplete="${ac}" value="${esc(v)}" ${type === 'tel' ? 'inputmode="tel"' : ''} ${k === 'zip' ? 'inputmode="numeric" maxlength="10"' : ''} ${e ? `aria-invalid="true" aria-describedby="${fid}-e"` : ''}>`;
  return `<label class="f ${size} ${e ? 'bad' : ''}" for="${fid}">${label}${ctl}<span class="e" id="${fid}-e">${e ? esc(e) : ''}</span></label>`;
}
function svcField(id, [k, label, type, options], v, size = '') {
  const fid = `us-s-${id}-${k}`, val = v[k] ?? '';
  const ctl = type === 'select'
    ? `<select id="${fid}" data-s="${id}" data-f="${k}"><option value="">Choose</option>${options.map(o => `<option ${val === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`
    : `<input id="${fid}" data-s="${id}" data-f="${k}" type="${type === 'money' ? 'text' : type}" ${type === 'money' ? 'inputmode="decimal" placeholder="0.00"' : ''} ${type === 'tel' ? 'inputmode="tel"' : ''} ${type === 'url' ? 'inputmode="url" placeholder="example.com"' : ''} value="${esc(val)}" autocomplete="off">`;
  return `<label class="f ${size}" for="${fid}">${label}${ctl}</label>`;
}
const badge = st => `<span class="badge ${st}">${U.STATUS[st] || U.STATUS.todo}</span>`;
const cp = (label, v) => v ? `<button type="button" data-u="copy" data-v="${esc(v)}" aria-label="Copy ${esc(label)}: ${esc(v)}"><small>${esc(label)}</small>${esc(v)}</button>` : '';
const err = () => msg ? `<p class="err" role="alert">${esc(msg)}</p>` : '';

// ---- the four steps ----
const V = [
  () => `<section class="card"><div class="ch"><div class="lead"><h2 tabindex="-1">Your home</h2><p>Every provider asks for the same details. Enter them once and we’ll reuse them for each service.</p></div></div>
    <div class="cb">
      <p class="sec">Account holder</p><div class="grid">${PERSON.map(f => field('h', f, S.home)).join('')}</div>
      <p class="sec">Service address</p><div class="grid">${ADDRESS.map(f => field('h', f, S.home)).join('')}
        ${field('h', ['moveIn', 'Move-in date', '', 'off', 'date'], S.home)}
        <label class="f" for="us-h-tenure">I’m the<select id="us-h-tenure" data-h="tenure"><option value="">Choose</option>${['Owner', 'Renter'].map(o => `<option ${S.home.tenure === o ? 'selected' : ''}>${o}</option>`).join('')}</select><span class="e"></span></label></div>
      <label class="chk"><input type="checkbox" id="us-maildiff" data-x="mailDiff" ${S.mailDiff ? 'checked' : ''}>Send bills to a different mailing address</label>
      ${S.mailDiff ? `<p class="sec">Mailing address</p><div class="grid">${ADDRESS.map(f => field('m', f, S.mail)).join('')}</div>` : ''}
      ${err()}
    </div>
    <div class="foot"><span class="soft sm">Saved in this browser as you type.</span><button class="b pri" type="button" data-u="next0">Continue to services</button></div></section>`,

  () => `<section class="card"><div class="ch"><div class="lead"><h2 tabindex="-1">Choose your services</h2><p>Pick what you need to set up, then add what you know about each provider. You can leave a provider blank and look it up in the next step.</p></div></div>
    <div class="cb">
      <div class="pick">${U.SERVICES.map(s => `<label for="us-on-${s.id}"><span class="ico">${ICON[s.id]}</span>${s.name}<input type="checkbox" id="us-on-${s.id}" data-on="${s.id}" ${S.services[s.id].on ? 'checked' : ''}></label>`).join('')}</div>
      ${ai && list().length ? `<div class="ai"><div><b>Not sure who your providers are?</b><p class="soft sm">We’ll suggest likely providers for ${esc(S.home.city || 'your city')}. Only your city, state and ZIP code are sent.</p></div><button class="b" type="button" data-u="suggest" ${busy ? 'disabled' : ''}>${busy ? 'Looking up…' : 'Suggest providers'}</button></div>` : ''}
      ${err()}
    </div></section>
    ${list().length ? `<section class="card"><div class="ch"><h2>Provider details</h2></div><div class="cb">${list().map(svcForm).join('')}</div>
    <div class="foot"><button class="b" type="button" data-u="back">Back</button><button class="b pri" type="button" data-u="next1">Continue to setup</button></div></section>`
    : `<div class="row sp"><button class="b" type="button" data-u="back">Back</button></div>`}`,

  () => { const p = U.progress(S), first = list().find(s => S.services[s.id].status !== 'active'); return `<section class="card"><div class="ch"><div class="lead"><h2 tabindex="-1">Set up each service</h2><p>Contact each provider with the details below. Tap a detail to copy it, then mark the service when it’s requested and when it’s on.</p></div><span class="badge ${p.done === p.total ? 'active' : ''}">${p.done} of ${p.total} active</span></div></section>
    ${list().map(s => setupCard(s, s === first)).join('')}
    <div class="row sp"><button class="b" type="button" data-u="back">Back</button><button class="b pri" type="button" data-u="next2">See summary</button></div>`; },

  () => { const p = U.progress(S); return `<section class="card"><div class="ch"><div class="lead"><h2 tabindex="-1">${p.done === p.total ? 'All your services are set up' : 'Your utilities summary'}</h2><p>${p.done} of ${p.total} active${p.requested ? `, ${p.requested} requested` : ''}. Save a copy for your records.</p></div></div>
    <div class="cb"><div class="scroll"><table class="tbl"><thead><tr><th>Service</th><th>Provider</th><th>Status</th><th>Starts</th><th>Account</th><th>Contact</th></tr></thead><tbody>
    ${list().map(s => { const v = S.services[s.id], pr = U.provider(S, s.id), url = U.safeUrl(pr.site), d = U.details(S, s.id); return `<tr><td><b>${s.name}</b>${d ? `<div class="soft sm">${esc(d)}</div>` : ''}</td><td>${esc(pr.provider) || '<span class="soft">Not set</span>'}</td><td>${badge(v.status)}</td><td>${esc(U.usDate(U.startOf(S, s.id)))}</td><td>${esc(v.account) || '<span class="soft">—</span>'}${v.conf ? `<div class="soft sm">Conf. ${esc(v.conf)}</div>` : ''}</td><td>${pr.phone ? `<a href="tel:${esc(pr.phone.replace(/[^\d+]/g, ''))}">${esc(pr.phone)}</a>` : ''}${url ? `<div><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Website</a></div>` : ''}</td></tr>`; }).join('')}
    </tbody></table></div></div>
    <div class="foot noprint"><button class="b" type="button" data-u="back">Back</button><div class="row"><button class="b" type="button" data-u="csv">Download spreadsheet</button><button class="b" type="button" data-u="ics">Add start dates to calendar</button><button class="b pri" type="button" data-u="print">Print</button></div></div></section>`; }
];

function svcForm(s) {
  const v = S.services[s.id], same = s.id === 'sewer' && U.withWater(S);
  return `<div class="svc"><div class="hdr"><span class="ico">${ICON[s.id]}</span><h3>${s.name}</h3></div>
    ${v.aiNote ? `<p class="hint"><b>Suggested:</b> ${esc(v.aiNote)} Check with the provider before you rely on it.</p>` : ''}
    ${s.id === 'sewer' && S.services.water.on ? `<label class="chk"><input type="checkbox" id="us-s-sewer-same" data-s="sewer" data-f="same" ${v.same ? 'checked' : ''}>Billed by my water provider</label>` : ''}
    <div class="grid">
      ${same ? '' : svcField(s.id, ['provider', s.id === 'hoa' ? 'Management company' : 'Provider', 'text'], v) + svcField(s.id, ['site', 'Website', 'url'], v) + svcField(s.id, ['phone', 'Phone', 'tel'], v)}
      <label class="f" for="us-s-${s.id}-start">${s.startLabel}<input id="us-s-${s.id}-start" type="date" data-s="${s.id}" data-f="start" value="${esc(U.startOf(S, s.id))}"></label>
      ${(s.extra || []).map(x => svcField(s.id, x, v)).join('')}
    </div></div>`;
}

function setupCard(s, open) {
  const v = S.services[s.id], pr = U.provider(S, s.id), h = S.home, m = U.mailing(S), url = U.safeUrl(pr.site), st = v.status || 'todo';
  const extra = (s.extra || []).map(([k, l]) => cp(l, k === 'install' ? U.when(v[k]) : v[k])).join('');
  return `<article class="card"><div class="ch"><div class="row"><span class="ico">${ICON[s.id]}</span><div><h3>${s.name}</h3><div class="soft sm">${esc(pr.provider) || 'Provider not set yet'}${s.id === 'sewer' && U.withWater(S) ? ' · billed with water' : ''}</div></div></div>${badge(st)}</div>
  <div class="cb">
    <div class="row">${url ? `<a class="b pri" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open ${esc(pr.provider || 'provider')} site</a>` : `<a class="b pri" href="${esc(U.searchUrl(s.id, h, v))}" target="_blank" rel="noopener noreferrer">Find the ${s.id === 'hoa' ? 'HOA' : 'provider'}</a>`}
      ${pr.phone ? `<a class="b" href="tel:${esc(pr.phone.replace(/[^\d+]/g, ''))}">Call ${esc(pr.phone)}</a>` : ''}
      ${url ? `<a class="link" href="${esc(U.searchUrl(s.id, h, v))}" target="_blank" rel="noopener noreferrer">Search instead</a>` : ''}</div>
    <details ${open && st !== 'active' ? 'open' : ''}><summary>Your details to copy</summary><div class="cp" style="margin-top:10px">
      ${cp('Name', [h.first, h.last].filter(Boolean).join(' '))}${cp('Service address', U.oneLine(h))}${cp('Street', h.street)}${cp('Unit', h.unit)}${cp('City', h.city)}${cp('State', U.STATE_NAMES[h.state])}${cp('ZIP', h.zip)}
      ${S.mailDiff ? cp('Mailing address', U.oneLine(m)) : ''}${cp('Email', h.email)}${cp('Phone', U.formatPhone(h.phone))}${cp(s.startLabel, mmdd(U.startOf(S, s.id)))}${h.tenure ? cp('Owner or renter', h.tenure) : ''}${extra}
    </div></details>
    <ul class="tips">${s.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${st !== 'todo' ? `<div class="grid">${svcField(s.id, ['account', 'Account number', 'text'], v)}${svcField(s.id, ['conf', 'Confirmation number', 'text'], v)}</div>` : ''}
    <div class="row">${st === 'todo' ? `<button class="b" type="button" data-u="status" data-id="${s.id}" data-v="requested">I’ve requested service</button>` : ''}
      ${st !== 'active' ? `<button class="b okb" type="button" data-u="status" data-id="${s.id}" data-v="active">Service is active</button>` : ''}
      ${st !== 'todo' ? `<button class="link" type="button" data-u="status" data-id="${s.id}" data-v="${st === 'active' ? 'requested' : 'todo'}">${st === 'active' ? 'Mark as not active yet' : 'Mark as not started'}</button>` : ''}</div>
  </div></article>`;
}

function side() {
  const h = S.home, p = U.progress(S), has = h.street && h.city;
  return `<section class="card"><div class="cb"><div class="row sp"><h3>Your home</h3>${S.step ? '<button class="link" type="button" data-u="step" data-i="0">Edit</button>' : ''}</div>
    ${has ? `<div class="addr"><b>${esc([h.first, h.last].filter(Boolean).join(' '))}</b>${esc(h.street)}${h.unit ? ', ' + esc(h.unit) : ''}<br>${esc(h.city)}, ${esc(h.state)} ${esc(h.zip)}</div>
      <div class="soft sm">${[h.email, U.formatPhone(h.phone)].filter(Boolean).map(esc).join('<br>')}${h.moveIn ? `<br>Move-in ${esc(U.usDate(h.moveIn))}` : ''}</div>
      ${S.mailDiff && S.mail.street ? `<div class="sm"><b>Bills to</b><br>${esc(U.oneLine(S.mail))}</div>` : ''}<p class="soft sm">Used for every service.</p>`
    : '<p class="soft sm">Your address will show here as you type. You only enter it once.</p>'}
  </div></section>
  ${p.total ? `<section class="card"><div class="cb"><div class="row sp"><h3>Progress</h3><span class="soft sm">${p.done} of ${p.total} active</span></div>
    <div class="meter" role="img" aria-label="${p.done} of ${p.total} services active"><i style="width:${p.done / p.total * 100}%"></i></div>
    <ul class="mini">${list().map(s => `<li><span>${s.name}</span>${badge(S.services[s.id].status)}</li>`).join('')}</ul></div></section>` : ''}`;
}

function draw() {
  $('#us-steps').innerHTML = STEPS.map((s, i) => `<li><button type="button" data-u="step" data-i="${i}" class="${i < S.step ? 'past' : ''}" ${i === S.step ? 'aria-current="step"' : ''} ${i <= S.step || (i === 1 && homeOk()) || (i >= 2 && homeOk() && list().length) ? '' : 'disabled'}><i>${i < S.step ? '✓' : i + 1}</i>${s}</button></li>`).join('');
  $('#us-main').innerHTML = V[S.step]();
  drawSide();
}
function drawSide() {
  $('#us-side').innerHTML = side();
  $('#us-wipe').hidden = !(Object.values(S.home).some(Boolean) || Object.values(S.services).some(v => v.provider || v.status !== 'todo'));
}
// Redraw without losing the person's place.
function redraw() { const id = document.activeElement?.id, y = scrollY; draw(); scrollTo(0, y); if (id) document.getElementById(id)?.focus({ preventScroll: true }); }
function go(n) {
  S.step = n; errs = {}; msg = ''; save(); draw();
  if (scrollY > R.querySelector('.steps').offsetTop) R.querySelector('.steps').scrollIntoView({ block: 'start' });
  $('#us-main h2')?.focus({ preventScroll: true });
}

// ---- AI suggestions: this site's server only, and only the city, state and ZIP ----
fetch('api/status').then(r => r.ok ? r.json() : {}).then(st => { ai = !window.claude?.use && !!st.ai; if (S.step === 1) redraw(); }).catch(() => {});
async function suggest() {
  const { city, state, zip } = S.home;
  if (!U.checkPlace({ city, state, zip: String(zip || '').slice(0, 5) })) { msg = 'Enter your city, state and ZIP code on the first step.'; return redraw(); }
  busy = true; msg = ''; redraw();
  try {
    const r = await fetch('api/utility-setup/suggest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ city, state, zip: String(zip).slice(0, 5), services: list().map(s => s.id) }) });
    const j = await r.json().catch(() => null); if (!r.ok) throw new Error(j?.error || 'We couldn’t reach the lookup. Check your connection.');
    let n = 0;
    for (const [id, x] of Object.entries(U.fromSuggest(j))) {
      const v = S.services[id]; if (!v || !v.on) continue;
      if (!v.provider && x.provider) { v.provider = x.provider; n++; } if (!v.site && x.site) v.site = x.site; if (!v.phone && x.phone) v.phone = x.phone; v.aiNote = x.note;
    }
    save(); say(n ? 'Suggestions added. Check each one with the provider.' : 'No new suggestions. Your entries were kept.');
  } catch (e) { msg = e.message; }
  busy = false; redraw();
}

async function saveFile(name, type, data) {
  if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) return say('Saving isn’t available here.'); try { await d.save({ filename: name, data: new Blob([data], { type }) }); } catch { say('The file wasn’t saved.'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const copy = async v => { try { await navigator.clipboard.writeText(v); say('Copied ' + v); } catch { say('Couldn’t copy. Press and hold to select it.'); } };

const A = {
  step: e => go(+e.dataset.i), back: () => go(Math.max(0, S.step - 1)),
  next0: () => { errs = U.checkHome(S.home, S.mail, S.mailDiff); if (!Object.keys(errs).length) return go(1); msg = 'A few details need another look.'; redraw(); const k = Object.keys(errs)[0]; document.getElementById(k.startsWith('m-') ? 'us-m-' + k.slice(2) : 'us-h-' + k)?.focus(); },
  next1: () => list().length ? go(2) : (msg = 'Choose at least one service.', redraw()),
  next2: () => go(3), suggest, copy: e => copy(e.dataset.v),
  status: e => { const v = S.services[e.dataset.id]; v.status = e.dataset.v; if (v.status === 'active') v.activeOn = new Date().toISOString().slice(0, 10); save(); redraw(); say(`${U.byId[e.dataset.id].name}: ${U.STATUS[v.status].toLowerCase()}`); },
  csv: () => saveFile('utilities.csv', 'text/csv', '\ufeff' + U.csv(S)), ics: () => saveFile('utility-start-dates.ics', 'text/calendar', U.ics(S)), print: () => print()
};
R.addEventListener('click', e => {
  const t = e.target.closest('[data-u]'); if (t && A[t.dataset.u]) return A[t.dataset.u](t);
  if (e.target.id === 'us-wipe') { const b = e.target;
    if (b.dataset.y) { S = U.fresh(); errs = {}; msg = ''; try { localStorage.removeItem(KEY); } catch {} delete b.dataset.y; b.textContent = 'Clear everything'; draw(); scrollTo(0, 0); say('Everything was cleared.'); }
    else { b.dataset.y = 1; b.textContent = 'Tap again to clear'; setTimeout(() => { delete b.dataset.y; b.textContent = 'Clear everything'; }, 4000); } }
});
R.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.type === 'checkbox') return; // handled on change
  if (d.h || d.m) {
    const k = d.h || d.m, key = d.m ? 'm-' + k : k; (d.h ? S.home : S.mail)[k] = t.value;
    if (errs[key]) { delete errs[key]; t.removeAttribute('aria-invalid'); t.closest('.f').classList.remove('bad'); t.closest('.f').querySelector('.e').textContent = ''; }
    if (msg && !Object.keys(errs).length) { msg = ''; $('#us-main .err')?.remove(); }
    save(); drawSide();
  } else if (d.s && d.f) { S.services[d.s][d.f] = t.value; if (d.f === 'provider' && !t.value) delete S.services[d.s].aiNote; save(); drawSide(); }
});
R.addEventListener('change', e => {
  const t = e.target, d = t.dataset; if (t.type !== 'checkbox') return;
  if (d.on) { S.services[d.on].on = t.checked; msg = ''; }
  else if (d.x === 'mailDiff') S.mailDiff = t.checked;
  else if (d.s && d.f) S.services[d.s][d.f] = t.checked;
  save(); redraw();
});
R.addEventListener('focusout', e => { const t = e.target; if ((t.dataset.h === 'phone' || t.dataset.f === 'phone') && t.value) { const f = U.formatPhone(t.value); if (f !== t.value) { t.value = f; t.dispatchEvent(new Event('input', { bubbles: true })); } } });

if (!window.claude?.use) $('#us-priv').innerHTML = '<a href="privacy.html">Privacy</a>';
draw();
}

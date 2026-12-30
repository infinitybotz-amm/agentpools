// The home page, and opening and closing agents. You shouldn't need to change this to add an agent: see agents.js.
const AgentPools = (() => {
  'use strict';
  const $ = s => document.querySelector(s), LANES = 4, loaded = {};
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const api = { agents: [], mount, start };
  let at = null;

  // Light on the water: a few soft wavy lines, different in each lane.
  const water = n => `<svg aria-hidden="true" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 200">${[28, 84, 150].map((y, i) => { const s = (n * 137 + i * 211) % 260; return `<path d="M${s - 60} ${y}q40-16 80 0t80 0t80 0M${s + 420} ${y + 12}q50-18 100 0t100 0M${s + 830} ${y - 6}q36-14 72 0t72 0t72 0" fill="none" stroke="var(--glint)" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".6"/>`; }).join('')}</svg>`;
  function lane(a, n) {
    let back = ''; try { back = a.resume?.() || ''; } catch {}
    const inner = `<span class="floor"></span>${water(n)}<div class="w"><b class="no" aria-hidden="true">${n}</b><div><h2>${esc(a.name)}</h2><p class="d">${esc(a.does)}</p>${a.status === 'live' && a.need ? `<p class="m">${back ? esc(back) : 'Have ready: ' + esc(a.need)}</p>` : ''}</div>${a.status === 'live' ? `<span class="dive">${back ? 'Continue' : 'Start'}</span>` : '<strong>Coming soon</strong>'}</div>`;
    return a.status === 'live' ? `<a class="lane" href="#${esc(a.id)}">${inner}</a>` : `<div class="lane soon">${inner}</div>`;
  }
  function draw() {
    const all = api.agents, q = $('#q').value.trim().toLowerCase();
    $('#q').hidden = all.length < 6; // search appears once there's something to search
    const show = all.filter(a => q.split(/\s+/).every(w => [a.name, a.does, a.need, a.words].join(' ').toLowerCase().includes(w)));
    const rows = show.map(a => lane(a, all.indexOf(a) + 1));
    if (!q) for (let n = all.length + 1; n <= Math.max(LANES, all.length + 1); n++) rows.push(`<div class="lane free"><span class="floor"></span>${water(n)}<div class="w"><b class="no" aria-hidden="true">${n}</b>${n === all.length + 1 ? '<p>Open for the next agent</p>' : ''}</div></div>`);
    $('#pool').innerHTML = rows.length ? rows.join('<div class="rope" aria-hidden="true"></div>') : `<div class="lane free"><div class="w"><p style="grid-column:1/-1">No agent does that yet.</p></div></div>`;
  }

  // An agent's view.js calls this with its look and markup. Its styles must sit inside #its-id { … }.
  function mount(id, { css, html, fonts }) {
    if (fonts) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: fonts }));
    document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
    const box = Object.assign(document.createElement('div'), { id, hidden: true }); box.innerHTML = html; $('#stage').append(box);
  }
  const script = src => new Promise((ok, no) => document.body.append(Object.assign(document.createElement('script'), { src, onload: ok, onerror: () => no(new Error(src)) })));
  const load = a => loaded[a.id] ||= (async () => { for (const f of a.files) await script(`agents/${a.id}/${f}`); })().catch(e => { delete loaded[a.id]; document.getElementById(a.id)?.remove(); throw e; });

  const menu = open => { $('#nav').classList.toggle('open', open); $('#menu').setAttribute('aria-expanded', open); };
  function drawAbout() {
    const m = api.about; if (!m) return;
    $('#about').innerHTML = `<h1>${esc(m.title)}</h1><div class="rope" aria-hidden="true"></div>${m.text.map(t => `<p>${esc(t)}</p>`).join('')}${m.linkedin ? `<a class="dive" href="${esc(m.linkedin)}" target="_blank" rel="noopener">See my LinkedIn profile</a>` : ''}`;
  }
  async function route(first) {
    const id = location.hash.slice(1), a = api.agents.find(x => x.id === id && x.status === 'live');
    if (!a && id && id !== 'home' && id !== 'about' && at) return; // an ordinary #link inside an agent
    const to = at = a ? a.id : null; $('#oops').hidden = true;
    if (a) try { await load(a); } catch { if (at === to) { $('#shell').hidden = true; for (const e of $('#stage').children) e.hidden = true; $('#oops').hidden = false; } return; }
    if (at !== to) return; // they went somewhere else while it loaded
    const page = id === 'about' ? 'about' : 'home';
    $('#shell').hidden = !!a; $('#home').hidden = page !== 'home'; $('#about').hidden = page !== 'about'; menu(false);
    for (const l of document.querySelectorAll('#nav [data-page]')) l.dataset.page === page ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current');
    for (const e of $('#stage').children) e.hidden = e.id !== to;
    document.title = a ? a.name + ' | AgentPools' : page === 'about' ? 'About me | AgentPools' : 'AgentPools';
    if (!a) draw(); if (first !== true) { scrollTo(0, 0); const h = $(a ? `#${a.id} h1` : `#${page} h1`); if (h) { h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); } }
  }
  function start() {
    $('#q').addEventListener('input', draw); addEventListener('hashchange', route); drawAbout(); draw(); route(true);
    $('#menu').addEventListener('click', () => menu($('#menu').getAttribute('aria-expanded') !== 'true'));
    if (!window.claude?.use) $('#pv').hidden = false;
  }
  return api;
})();
window.AgentPools = AgentPools;

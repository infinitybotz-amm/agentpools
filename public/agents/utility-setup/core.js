// Shared logic for the utility setup agent: services, checks, files. Runs in the browser and in Node.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.UtilitySetup = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // The services this agent sets up, in the order they are shown.
  // extra: fields only this service has. startLabel: what the start date means for it.
  const SERVICES = [
    { id: 'electric', name: 'Electricity', search: 'electric utility', startLabel: 'Service start date',
      tips: ['Ask whether a deposit is needed. A letter of good payment history from your last utility can sometimes waive it.', 'Ask about budget billing and paperless billing when you set up the account.', 'Take a photo of the meter reading on move-in day.'] },
    { id: 'water', name: 'Water', search: 'water utility', startLabel: 'Service start date',
      tips: ['Water is often run by the city or county. Some ask for your closing statement or lease.', 'Ask whether trash and recycling are billed with water, and which day pickup is.'] },
    { id: 'sewer', name: 'Sewer', search: 'sewer service', startLabel: 'Service start date',
      tips: ['Sewer is often on the same bill as water. Ask the water provider before opening a separate account.', 'If the home has a septic system, there may be no sewer account to set up.'] },
    { id: 'internet', name: 'Internet', search: 'internet providers', startLabel: 'Service start date',
      extra: [['plan', 'Plan or speed', 'text'], ['install', 'Install appointment', 'datetime-local']],
      tips: ['Book the install early. Appointments can be a week or more out.', 'Ask when any introductory price ends and what the regular price is.', 'Ask whether you can use your own modem and router to avoid a monthly rental fee.'] },
    { id: 'hoa', name: 'HOA', search: 'homeowners association', startLabel: 'Ownership start date',
      extra: [['community', 'Community name', 'text'], ['dues', 'Dues amount', 'money'], ['cycle', 'Dues paid', 'select', ['Monthly', 'Quarterly', 'Twice a year', 'Yearly']]],
      tips: ['Ask the management company for the welcome packet, rules and architectural guidelines.', 'Ask about gate codes, pool or amenity access, and parking rules.', 'Set up dues autopay and ask how late fees work.'] }
  ];
  const byId = Object.fromEntries(SERVICES.map(s => [s.id, s]));
  const STATUS = { todo: 'Not started', requested: 'Requested', active: 'Active' };

  const STATE_NAMES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };

  const fresh = () => ({
    step: 0, home: {}, mail: {}, mailDiff: false,
    services: Object.fromEntries(SERVICES.map(s => [s.id, { on: true, status: 'todo' }]))
  });

  // 'YYYY-MM-DD' -> Date at local midnight, or null.
  function parseDay(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim()); if (!m) return null;
    const d = new Date(+m[1], m[2] - 1, +m[3]);
    return d.getMonth() === m[2] - 1 && d.getDate() === +m[3] ? d : null;
  }
  const digits = s => String(s || '').replace(/\D/g, '');
  function formatPhone(s) {
    const d = digits(s).replace(/^1(?=\d{10}$)/, '');
    return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : String(s || '').trim();
  }

  function checkAddress(a, pre = '') {
    const e = {};
    if (!String(a.street || '').trim()) e[pre + 'street'] = 'Enter the street address.';
    else if (!/\d/.test(a.street)) e[pre + 'street'] = 'Include the house number.';
    if (!String(a.city || '').trim()) e[pre + 'city'] = 'Enter the city.';
    if (!STATE_NAMES[a.state]) e[pre + 'state'] = 'Choose a state.';
    if (!/^\d{5}(-\d{4})?$/.test(String(a.zip || '').trim())) e[pre + 'zip'] = 'Use a 5-digit ZIP code.';
    return e;
  }
  // Returns { field: message } for anything that needs another look. Empty means ready.
  function checkHome(h, mail, mailDiff) {
    const e = {};
    if (!String(h.first || '').trim()) e.first = 'Enter a first name.';
    if (!String(h.last || '').trim()) e.last = 'Enter a last name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(h.email || '').trim())) e.email = 'Check the email address.';
    if (digits(h.phone).replace(/^1(?=\d{10}$)/, '').length !== 10) e.phone = 'Use a 10-digit phone number.';
    Object.assign(e, checkAddress(h));
    if (!parseDay(h.moveIn)) e.moveIn = 'Choose your move-in date.';
    if (mailDiff) Object.assign(e, checkAddress(mail || {}, 'm-'));
    return e;
  }

  const oneLine = a => a && a.street ? `${a.street.trim()}${a.unit ? ', ' + a.unit.trim() : ''}, ${String(a.city || '').trim()}, ${a.state || ''} ${String(a.zip || '').trim()}`.trim() : '';
  const mailing = S => S.mailDiff ? S.mail : S.home;

  // A link to a provider's site, only if it is a plain web address.
  function safeUrl(s) {
    s = String(s || '').trim(); if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    try { const u = new URL(s); return /^https?:$/.test(u.protocol) && /\./.test(u.hostname) && !u.username ? u.href : ''; } catch { return ''; }
  }
  function searchUrl(id, home, svc) {
    const s = byId[id], place = [home.city, home.state, home.zip].filter(Boolean).join(' ');
    const q = id === 'hoa' && svc && svc.community ? `${svc.community} HOA management company ${place}` : `${s.search} for ${oneLine(home) || place}`;
    return 'https://www.google.com/search?q=' + encodeURIComponent(q);
  }

  const chosen = S => SERVICES.filter(s => S.services[s.id] && S.services[s.id].on);
  // Sewer can ride on the water account.
  const withWater = S => !!(S.services.sewer && S.services.sewer.same && S.services.water && S.services.water.on);
  function provider(S, id) {
    const v = S.services[id] || {};
    if (id === 'sewer' && withWater(S)) { const w = S.services.water; return { provider: w.provider, site: w.site, phone: w.phone }; }
    return v;
  }
  const startOf = (S, id) => (S.services[id] && S.services[id].start) || S.home.moveIn || '';
  function progress(S) {
    const list = chosen(S), done = list.filter(s => S.services[s.id].status === 'active').length;
    return { done, total: list.length, requested: list.filter(s => S.services[s.id].status === 'requested').length };
  }

  const usDate = s => { const d = parseDay(s); return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''; };
  // '2027-01-21T09:30' -> 'Jan 21, 2027, 9:30 AM'
  function when(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(s || '')); if (!m) return String(s || '');
    return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function details(S, id) {
    const v = S.services[id] || {};
    if (id === 'internet') return [v.plan, v.install && 'Install ' + when(v.install)].filter(Boolean).join('; ');
    if (id === 'hoa') return [v.community, v.dues && `$${String(v.dues).replace(/^\$/, '')}${v.cycle ? ' ' + v.cycle.toLowerCase() : ''}`].filter(Boolean).join('; ');
    if (id === 'sewer' && withWater(S)) return 'Billed with water';
    return '';
  }

  // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  function csv(S) {
    const rows = [['Service', 'Provider', 'Status', 'Start date', 'Account number', 'Confirmation', 'Phone', 'Website', 'Details', 'Service address']];
    for (const s of chosen(S)) {
      const v = S.services[s.id], p = provider(S, s.id);
      rows.push([s.name, p.provider, STATUS[v.status] || '', startOf(S, s.id), v.account, v.conf, p.phone, safeUrl(p.site), details(S, s.id), oneLine(S.home)]);
    }
    return rows.map(r => r.map(cell).join(',')).join('\r\n');
  }
  function ics(S, now = new Date()) {
    const f = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    const q = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, ' ');
    const stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), where = q(oneLine(S.home)), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AgentPools//Utility setup//EN'];
    for (const s of chosen(S)) {
      const v = S.services[s.id], p = provider(S, s.id), d = parseDay(startOf(S, s.id));
      if (d) { const n = new Date(d); n.setDate(n.getDate() + 1);
        out.push('BEGIN:VEVENT', `UID:${s.id}-start@agentpools`, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + f(d), 'DTEND;VALUE=DATE:' + f(n), 'SUMMARY:' + q(`${s.name} starts${p.provider ? ' (' + p.provider + ')' : ''}`), 'LOCATION:' + where, 'END:VEVENT'); }
      const m = s.id === 'internet' && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v.install || '');
      if (m) { const end = new Date(+m[1], m[2] - 1, +m[3], +m[4] + 2, +m[5]), t = x => f(x) + 'T' + String(x.getHours()).padStart(2, '0') + String(x.getMinutes()).padStart(2, '0') + '00';
        out.push('BEGIN:VEVENT', 'UID:internet-install@agentpools', 'DTSTAMP:' + stamp, `DTSTART:${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}00`, 'DTEND:' + t(end), 'SUMMARY:' + q(`Internet install${p.provider ? ' (' + p.provider + ')' : ''}`), 'LOCATION:' + where, 'END:VEVENT'); }
    }
    out.push('END:VCALENDAR'); return out.join('\r\n');
  }

  // ---- AI suggestions: only the city, state and ZIP are sent ----
  const PROMPT = `You help someone moving into a home in the United States find who provides each utility at their address. You get only a city, state and ZIP code.
For each service asked about (electric, water, sewer, internet, hoa), name the provider most likely to serve that ZIP code.
- Electricity, water and sewer: the utility or city department that usually serves that area. If the area has a choice of electricity retailers (as in much of Texas), name the delivery utility and say so in the note.
- Internet: up to two common wired providers, joined with " or ".
- HOA: you can't know the association from a ZIP code. Leave the name empty and say in the note to check the closing papers or ask the builder or title company.
Give a website only if you are confident of the official domain, as a bare domain such as example.com. Give a phone number only if you are sure of it; otherwise leave it empty. Never invent one.
Keep each note to one short sentence. Say "Confirm with the provider" if you are not certain.`;
  const SERVICE_IDS = SERVICES.map(s => s.id);
  function fromSuggest(json) {
    const list = json && Array.isArray(json.providers) ? json.providers.slice(0, 10) : [], str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
    const out = {};
    for (const r of list) {
      const id = str(r && r.service, 20).toLowerCase(); if (!SERVICE_IDS.includes(id) || out[id]) continue;
      out[id] = { provider: str(r.name, 80), site: safeUrl(str(r.site, 120)) ? str(r.site, 120).replace(/^https?:\/\//i, '').replace(/\/$/, '') : '', phone: /^[\d\s()+.-]{7,20}$/.test(str(r.phone, 20)) ? str(r.phone, 20) : '', note: str(r.note, 200) };
    }
    return out;
  }
  function checkPlace(b) {
    const city = typeof b.city === 'string' ? b.city.trim().slice(0, 60) : '', state = typeof b.state === 'string' ? b.state.trim().toUpperCase() : '', zip = typeof b.zip === 'string' ? b.zip.trim().slice(0, 5) : '';
    return city && STATE_NAMES[state] && /^\d{5}$/.test(zip) ? { city, state, zip } : null;
  }

  return { SERVICES, byId, STATUS, STATE_NAMES, PROMPT, fresh, parseDay, formatPhone, checkHome, checkAddress, oneLine, mailing, safeUrl, searchUrl, chosen, withWater, provider, startOf, progress, usDate, when, details, csv, ics, fromSuggest, checkPlace };
});

// Finds form boxes by their labels and fills the empty ones. Never overwrites an answer, and never touches passwords or payment boxes.
// Checkboxes: ticks "I don't know my dealer" only when the buyer gave no installer, and ticks terms and privacy boxes only when the
// buyer chose to let the helper submit for them. It never ticks marketing, newsletter or "no email" boxes.
(() => {
  const seen = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
  const text = e => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const norm = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
  const words = e => [...(e.labels || [])].map(l => l.textContent).concat(e.getAttribute('aria-label'), (e.getAttribute('aria-labelledby') || '').split(' ').map(i => i && document.getElementById(i)?.textContent), e.placeholder, e.name, e.id).filter(Boolean).join(' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([a-zA-Z])(\d)/g, '$1 $2').replace(/[_\-.]+/g, ' ').toLowerCase().replace(/\s+/g, ' ');
  // The visible words beside a radio button or checkbox.
  const labelOf = e => norm([...(e.labels || [])].map(text).join(' ') || e.getAttribute('aria-label') || text(e.closest('label')) || text(e.nextElementSibling) || text(e.parentElement));
  const NEVER = /password|passcode|card|cvv|cvc|expir|routing|account n|ssn|social sec|search|coupon|captcha|dealer|contractor|installer|business|company|store|find |radius|cin /;
  const RULES = [
    ['serial', /serial/], ['model', /\bmodel\b/], ['email', /e ?mail/], ['zip', /\bzip|postal/], ['phone', /phone|mobile/], ['date', /(delivery|deliver|install|installation|purchase|arrival|closing) ?date|date of (purchase|install)|mm\/dd\/yyyy/],
    ['price', /price|cost\b/], ['first', /first ?name|given name/], ['last', /last ?name|surname|family name/], ['unit', /address ?(line)? ?2|apartment|\bapt\b|suite|\bunit\b/], ['street', /address ?(line)? ?1|street|\baddress\b/], ['city', /\bcity\b|\btown\b/], ['state', /\bstate\b|province/], ['country', /\bcountry\b/]
  ];
  const kind = e => { const w = words(e); if (/search address/.test(w)) return ''; if (NEVER.test(w)) return ''; for (const [k, re] of RULES) if (re.test(w)) return k; return ''; };

  // Dealer pages reuse labels such as "Address" and "Phone". A box under a dealer heading belongs to the dealer, never the buyer.
  const HEAD = 'h1,h2,h3,h4,h5,h6,legend,[class*=title],[class*=heading],[class*=header]';
  function dealerPart(e) {
    let best = null;
    for (const h of document.querySelectorAll(HEAD)) {
      if (h.contains(e) || text(h).length > 90 || !text(h)) continue;
      if (h.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) best = h; else break; // the closest heading above the box
    }
    return !!best && /dealer|contractor|installer/i.test(text(best));
  }

  const UNSURE_DEALER = /don't know (my |the above |your )?dealer|dealer isn't listed|don't know my (installer|contractor)/;
  const CONSENT = /\b(agree|acknowledge|accept)\b.*\b(terms|conditions|privacy|policy)\b|\b(terms|conditions|privacy)\b.*\b(agree|acknowledge|accept)\b|i have reviewed and agree/;
  const NO_TICK = /market|newsletter|offer|promot|text message|\bsms\b|rating|communications|don't have an email|subscribe|partner|protection plan|extended/;

  // The equipment row a box sits in, and whether that row's serial box has a number: true, false, or null when there is no serial box in it.
  const rowOf = e => e.closest('tr,[role=row]') || e.parentElement?.closest('[class*=row]');
  function rowSerial(e) {
    const row = rowOf(e); if (!row) return null;
    const s = [...row.querySelectorAll('input,select')].find(x => x !== e && kind(x) === 'serial'); return s ? !!s.value.trim() : null;
  }

  function put(e, v) { // the native setter is what React and similar sites listen for
    const proto = e.tagName === 'SELECT' ? HTMLSelectElement : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
    e.focus(); Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(e, v);
    for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); e.blur();
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function fill(job, root = document) {
    const c = job.contact, done = [], nth = { serial: 0, model: 0 };
    const values = { ...c, country: 'United States' };
    const manual = [...root.querySelectorAll('a,button')].find(e => /^enter address manually$/i.test(e.textContent.trim()) && seen(e));
    if (manual && ![...root.querySelectorAll('input')].some(e => kind(e) === 'street' && seen(e))) { manual.click(); await wait(400); }

    for (const e of root.querySelectorAll('input,select,textarea')) {
      if (!seen(e) || e.disabled || e.readOnly || /^(hidden|password|checkbox|radio|file|submit|button|image|reset|color|range)$/.test(e.type)) continue;
      let k, v;
      if (dealerPart(e)) { // only the installer's name, and only if the buyer gave one
        if (!c.dealer || e.value || !/company name|dealer name|business name|contractor name/.test(words(e))) continue;
        k = 'dealer'; v = c.dealer;
      } else {
        k = kind(e); if (!k) continue;
        if (k === 'serial' || k === 'model') { const it = job.items[nth[k]++]; v = it?.[k]; }
        else if (k === 'date') v = rowSerial(e) === false ? '' : c.date; // in a table of equipment rows, only rows that have a serial
        else if (k === 'price') v = job.items.length === 1 ? job.items[0].price : ''; else v = values[k];
      }
      if (!v) continue;
      if (e.tagName === 'SELECT') {
        if (e.selectedIndex > 0 && e.value) continue;
        const want = k === 'state' ? [c.state, c.stateName] : k === 'country' ? ['United States', 'US', 'USA', 'United States of America'] : [v];
        const o = [...e.options].find(o => want.some(w => w && (o.value.toLowerCase() === w.toLowerCase() || o.text.trim().toLowerCase() === w.toLowerCase())));
        if (o) { put(e, o.value); done.push(k); if (k === 'country') await wait(300); } // a country often loads its state list
        continue;
      }
      if (e.value) continue; // never overwrite
      if (e.type === 'date') { const [m, d, y] = v.split('/'); v = `${y}-${m}-${d}`; }
      if (e.type === 'number') v = v.replace(/[^\d.]/g, ''); if (e.maxLength > 0 && v.length > e.maxLength) continue; // don't cut a number short
      put(e, v); if (e.value) done.push(k);
    }

    // Radio buttons: only answers the maker's page asks every buyer the same way (from the brand's picks) and the buyer's own choices.
    const picks = (job.picks || []).map(norm).filter(Boolean), groups = {};
    for (const r of root.querySelectorAll('input[type=radio]')) if (!r.disabled && (seen(r) || seen(r.closest('label')) || seen(r.parentElement))) (groups[r.name || r.id] ||= []).push(r);
    for (const g of Object.values(groups)) {
      if (g.some(r => r.checked)) continue;
      const r = g.find(r => { const l = labelOf(r); return picks.some(p => l === p || l.startsWith(p)); });
      if (r) { r.click(); done.push('choice'); }
    }

    // Checkboxes.
    for (const b of root.querySelectorAll('input[type=checkbox]')) {
      if (b.checked || b.disabled || !(seen(b) || seen(b.closest('label')) || seen(b.parentElement))) continue;
      const l = labelOf(b); if (NO_TICK.test(l)) continue;
      if (!c.dealer && UNSURE_DEALER.test(l)) { b.click(); done.push('no dealer'); }
      else if (job.auto && CONSENT.test(l)) { b.click(); done.push('terms'); }
    }

    // Tidy spare equipment rows: a row with no serial and no model shouldn't carry a date (some sites add an empty row after each one).
    for (const e of root.querySelectorAll('input,select')) {
      if (kind(e) !== 'date' || !e.value || e.readOnly || e.disabled || rowSerial(e) !== false) continue;
      const row = rowOf(e); if ([...row.querySelectorAll('input,select')].some(x => kind(x) === 'model' && x.value)) continue;
      put(e, ''); done.push('cleared');
    }

    const st = [...root.querySelectorAll('button')].find(b => /^select a state$/i.test(b.textContent.trim()) && seen(b));
    if (st && c.stateName) { st.click(); await wait(250); const o = [...root.querySelectorAll('[role=option]')].find(o => o.textContent.trim() === c.stateName); if (o) { o.click(); done.push('state'); } else st.click(); }
    return done;
  }
  globalThis.NameplateFill = { fill, kind, seen, labelOf, text };
})();

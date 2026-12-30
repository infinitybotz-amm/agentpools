// A small panel on the maker's form. Fills the form as soon as it opens, and each later page as it appears.
// Two modes, chosen by the buyer on AgentPools:
//  - check myself (default): fills, then leaves the terms, Continue and Submit to the buyer.
//  - submit for me: also ticks the terms and privacy boxes and presses Next and Submit, stopping and handing back
//    whenever something is missing, an error shows, or a page asks for anything it doesn't know.
(async () => {
  if (window.top !== window) return;
  const job = await chrome.runtime.sendMessage({ type: 'get' }); if (!job) return; // only when the buyer opened this form from AgentPools
  const F = NameplateFill, wait = ms => new Promise(r => setTimeout(r, ms));
  const host = document.createElement('div'), root = host.attachShadow({ mode: 'closed' });
  host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:min(330px,calc(100vw - 32px))';
  const el = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
  const btn = 'font:600 16px Arial,sans-serif;min-height:46px;border-radius:4px;border:2px solid #111;cursor:pointer;padding:8px 14px;';
  const box = el('div', 'font:15px/1.45 Arial,sans-serif;color:#111;background:#fff;border:2.5px solid #111;border-radius:8px;overflow:hidden;box-shadow:4px 4px 0 #111');
  const head = el('div', 'background:#ffe000;padding:10px 14px;font-weight:700;display:flex;justify-content:space-between;align-items:center', job.auto ? 'AgentPools helper · submitting for you' : 'AgentPools helper');
  const shut = el('button', 'all:unset;cursor:pointer;padding:8px;font-size:18px', '×'); shut.setAttribute('aria-label', 'Close helper');
  const inner = el('div', 'padding:14px;display:grid;gap:10px'), note = el('div', '');
  const go = el('button', btn + 'background:#fff;color:#111', 'Fill again'), halt = el('button', btn + 'background:#111;color:#fff', 'Stop and let me finish');
  note.setAttribute('role', 'status'); note.textContent = 'Filling in your answers…';
  inner.append(el('div', 'font-weight:600', job.items.map(i => `${i.type || 'Item'} ${i.serial}`).join(', ')), note, job.auto ? halt : go, el('div', 'font-size:14px', 'You don’t need to buy a protection plan to register.'));
  head.append(shut); box.append(head, inner); root.append(box); document.documentElement.append(host);
  const say = t => { note.textContent = t; };

  // ---- fill what's on the page now; running it again is safe because it never overwrites ----
  let busy = false, total = 0, stopped = false;
  async function fillNow() { if (busy) return []; busy = true; const got = (await F.fill(job)).filter(k => k !== 'cleared'); busy = false; total += got.length; return got; }
  const told = () => say(total
    ? `Filled ${total} ${total === 1 ? 'answer' : 'answers'} for you. Check them, answer anything left, tick the terms yourself and press the site’s own button. The next page fills in by itself.`
    : 'Nothing to fill on this page yet. When the form appears it fills in by itself, or press Fill again.');
  go.onclick = async e => { if (e.isTrusted) { await fillNow(); told(); } };

  const fields = () => [...document.querySelectorAll('input,select,textarea')].filter(e => !host.contains(e) && e.type !== 'hidden' && (F.seen(e) || ((e.type === 'radio' || e.type === 'checkbox') && F.seen(e.parentElement))));
  const page = () => fields().map(e => e.name || e.id || e.type).join('|') + '#' + location.href;

  // ---- submit for me ----
  const BAD = /buy|purchase|plan|cart|pay|checkout|upgrade|subscribe|protect|previous|back|cancel|edit/i;
  const label = b => (b.value || b.textContent || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
  function nextButton() {
    const all = [...document.querySelectorAll('button,input[type=submit],input[type=button],a[role=button],a[class*=btn],a[class*=button]')].filter(b => !host.contains(b) && F.seen(b) && !b.disabled && label(b).length < 40 && !BAD.test(label(b)));
    return all.find(b => /^(next|continue|save (and|&) continue)\b/i.test(label(b))) || all.find(b => /^(submit|register|finish|complete( registration)?)\b/i.test(label(b)));
  }
  function missing() {
    return fields().filter(e => {
      if (e.disabled || e.type === 'file') return false;
      const req = e.required || e.getAttribute('aria-required') === 'true' || [...(e.labels || [])].some(l => /\*\s*$/.test(F.text(l)));
      if (!req) return false;
      if (e.type === 'radio') return !document.querySelector(`input[type=radio][name="${CSS.escape(e.name)}"]:checked`);
      if (e.type === 'checkbox') return !e.checked;
      return !e.value;
    });
  }
  const errorsShown = () => [...document.querySelectorAll('[role=alert],.error,.field-validation-error,.text-danger,.invalid-feedback,[class*=error-message],[class*=errorMessage]')]
    .filter(e => !host.contains(e) && F.seen(e) && F.text(e).length > 2).map(F.text);
  const blocked = () => !!document.querySelector('iframe[src*="recaptcha"],iframe[src*="hcaptcha"],iframe[src*="turnstile"],.g-recaptcha,.h-captcha');
  const SUCCESS = /thank you|successfully (registered|submitted)|registration (is |was )?(complete|successful|submitted|received)|has been registered|you('|’)re registered/i;
  const confNumber = () => (document.body.innerText.match(/(confirmation|registration|reference|claim)\s*(number|no\.?|#|id)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{3,})/i) || [])[3] || '';
  const report = r => chrome.runtime.sendMessage({ type: 'result', ...r });
  function handBack(why, els = []) {
    stopped = true; halt.replaceWith(go); head.firstChild.textContent = 'AgentPools helper';
    say(why + ' Finish this page yourself, then press the site’s own button.');
    for (const e of els.slice(0, 5)) e.style.outline = '3px solid #e5342b';
    els[0]?.scrollIntoView({ block: 'center' }); report({ ok: false, note: why });
  }
  halt.onclick = e => { if (e.isTrusted) handBack('You stopped the helper.'); };

  async function autoRun() {
    let lastPage = '', same = 0;
    for (let step = 1; step <= 12 && !stopped; step++) {
      if (SUCCESS.test(document.body.innerText) && !nextButton()) { say('Submitted. Your registration is done, and AgentPools has marked it registered.'); report({ ok: true, conf: confNumber() }); halt.remove(); return; }
      await fillNow(); await wait(500); await fillNow(); // a second pass for boxes that appear after the first answers
      if (stopped) return;
      if (blocked()) return handBack('This page has a “prove you’re human” check, so it needs you.');
      const gap = missing(); if (gap.length) return handBack(`I don’t know ${gap.length === 1 ? 'one answer' : gap.length + ' answers'} on this page (marked in red).`, gap);
      const b = nextButton(); if (!b) return handBack('I couldn’t find the button to go on.');
      const p = page(); same = p === lastPage ? same + 1 : 0; lastPage = p;
      if (same >= 1) return handBack(errorsShown()[0] ? `The site says: “${errorsShown()[0].slice(0, 120)}”` : 'The page didn’t move on.');
      say(`Page ${step}: filled. Pressing “${label(b)}”…`); await wait(700); if (stopped) return;
      b.click();
      for (let i = 0; i < 20 && page() === p && !SUCCESS.test(document.body.innerText); i++) await wait(250); // wait for the next page
      await wait(400);
    }
    if (!stopped) handBack('That was more pages than expected.');
  }

  // Sites often draw the form a moment after loading, and many show one page at a time without reloading.
  let t; const later = () => { clearTimeout(t); t = setTimeout(async () => { if (!job.auto || stopped) { const n = (await fillNow()).length; if (n) told(); } }, 600); };
  // New boxes, or a hidden step being shown (many wizards keep every step on the page and un-hide one at a time).
  const watch = new MutationObserver(ms => { if (ms.some(m => m.target !== host && (m.type === 'attributes' ? m.target.nodeType === 1 && !host.contains(m.target) && m.target.querySelector?.('input,select,textarea') : [...m.addedNodes].some(n => n.nodeType === 1 && n !== host && (n.matches?.('input,select,textarea') || n.querySelector?.('input,select,textarea')))))) later(); });
  watch.observe(document.body || document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
  const end = setTimeout(() => watch.disconnect(), 30 * 60e3);
  shut.onclick = () => { stopped = true; watch.disconnect(); clearTimeout(end); clearTimeout(t); host.remove(); };

  for (let i = 0; i < 16 && !fields().length; i++) await wait(250); // let the form draw
  if (job.auto) autoRun(); else { await fillNow(); told(); setTimeout(async () => { await fillNow(); told(); }, 1500); }
})();

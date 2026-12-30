// Holds one form's answers, in memory only, for 30 minutes, and passes the result of a submit back to AgentPools.
const HOLD = 30 * 60e3, manifest = chrome.runtime.getManifest();
const host = m => m.replace(/^https?:\/\//, '').replace(/\/\*$/, '');
const [SITE, MAKERS] = manifest.content_scripts.map(c => c.matches.map(host));
const hostOf = u => { try { return new URL(u).hostname; } catch { return ''; } };
const held = async () => { let { held } = await chrome.storage.session.get('held'); if (held && held.until < Date.now()) { await chrome.storage.session.remove('held'); held = null; } return held; };
chrome.runtime.onMessage.addListener((m, from, reply) => {
  const at = hostOf(from.url);
  if (m.type === 'job' && SITE.includes(at) && MAKERS.includes(hostOf(m.job?.url))) chrome.storage.session.set({ held: { job: m.job, until: Date.now() + HOLD } });
  if (m.type === 'clear' && SITE.includes(at)) chrome.storage.session.remove(['held', 'result']);
  if (m.type === 'get') { held().then(h => reply(h && from.frameId === 0 && hostOf(h.job.url) === at ? h.job : null)); return true; } // only the maker this form belongs to
  if (m.type === 'result') { // from the maker's page: what happened, never the answers
    held().then(h => {
      if (!h || from.frameId !== 0 || hostOf(h.job.url) !== at) return;
      chrome.storage.session.set({ result: { id: h.job.id, ok: !!m.ok, conf: String(m.conf || '').slice(0, 40), note: String(m.note || '').slice(0, 200) } });
      if (m.ok) chrome.storage.session.remove('held');
    });
  }
  if (m.type === 'take-result' && SITE.includes(at)) { chrome.storage.session.get('result').then(({ result }) => { if (result) chrome.storage.session.remove('result'); reply(result || null); }); return true; }
});

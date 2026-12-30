// Runs on the AgentPools site only. Passes a form's answers on when the buyer opens that form, and brings back what the helper did.
const ready = () => postMessage({ nameplate: 'helper-ready' }, location.origin);
addEventListener('message', e => {
  if (e.source !== window || e.origin !== location.origin || !e.data) return;
  const k = e.data.nameplate;
  if (k === 'hello') ready();
  if (k === 'job') chrome.runtime.sendMessage({ type: 'job', job: e.data.job });
  if (k === 'clear') chrome.runtime.sendMessage({ type: 'clear' });
});
document.addEventListener('DOMContentLoaded', ready);
const take = () => { if (document.visibilityState === 'visible') chrome.runtime.sendMessage({ type: 'take-result' }).then(r => { if (r) postMessage({ nameplate: 'result', result: r }, location.origin); }).catch(() => {}); };
addEventListener('focus', take); document.addEventListener('visibilitychange', take); setInterval(take, 3000);

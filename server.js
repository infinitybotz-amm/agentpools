// AgentPools server. No packages to install: Node 20 or newer runs it as is.
// Serves the site and passes what agents need read to Claude. It stores nothing and never logs what people send.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');

const env = process.env;
const PORT = +env.PORT || 3000;
const KEY = env.ANTHROPIC_API_KEY || '';
const MODEL = env.CLAUDE_MODEL || 'claude-haiku-5-5';
const API = env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com';
const PER_HOUR = +env.READS_PER_HOUR || 20;       // per visitor
const PER_DAY = +env.READS_PER_DAY || 1000;       // whole site, so a flood can't run up your bill
const PROXIES = +(env.TRUSTED_PROXIES ?? 1);      // proxies in front of the app (most hosts: 1; none: 0)
const MAX_BODY = 9e6;
// Each file in agents/ is one agent's server side: { actionName: async (input, claude) => reply }. It answers at /api/<agent>/<action>.
const AGENTS = Object.fromEntries(fs.readdirSync(path.join(__dirname, 'agents')).filter(f => f.endsWith('.js')).map(f => [f.slice(0, -3), require('./agents/' + f)]));
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };
const SAFE = {
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'strict-transport-security': 'max-age=31536000'
};

const hits = new Map(); let day = '', used = 0;
setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.until < t) hits.delete(k); }, 6e5).unref();
function visitor(req) {
  const chain = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  return PROXIES > 0 && chain.length ? chain[Math.max(0, chain.length - PROXIES)] : req.socket.remoteAddress;
}
function allowed(req) {
  const today = new Date().toISOString().slice(0, 10), now = Date.now(), who = visitor(req);
  if (day !== today) { day = today; used = 0; }
  let h = hits.get(who);
  if (!h || h.until < now) hits.set(who, h = { n: 0, until: now + 36e5 });
  if (h.n >= PER_HOUR) return 'You’ve used the reader a lot in the last hour. Try again later, or type the numbers in.';
  if (used >= PER_DAY) return 'The reader has reached today’s limit. You can still type the numbers in.';
  h.n++; used++; return '';
}

const send = (res, code, obj) => { res.writeHead(code, { ...SAFE, 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
function body(req) {
  return new Promise((ok, no) => {
    let size = 0; const parts = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { no(Object.assign(new Error('Those photos are too large. Try fewer at a time.'), { code: 413 })); req.pause(); } else parts.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts))); } catch { no(Object.assign(new Error('That request could not be read.'), { code: 400 })); } });
    req.on('error', no);
  });
}

async function claude(payload) {
  const r = await fetch(API + '/v1/messages', {
    method: 'POST', signal: AbortSignal.timeout(60000),
    headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, ...payload })
  });
  if (!r.ok) { console.error('Claude API answered', r.status); throw Object.assign(new Error('The reader isn’t available right now. You can type the numbers in.'), { code: 502 }); }
  return (await r.json()).content || [];
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/status') return send(res, 200, { ai: !!KEY });
    const api = /^\/api\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(url.pathname);
    if (url.pathname.startsWith('/api/') && !api) return send(res, 404, { error: 'No such agent.' });
    if (api) {
      const agent = Object.hasOwn(AGENTS, api[1]) && AGENTS[api[1]], action = agent && Object.hasOwn(agent, api[2]) && agent[api[2]];
      if (typeof action !== 'function') return send(res, 404, { error: 'No such agent.' });
      if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
      // JSON only, from this site only: stops other sites spending your credit through a visitor's browser.
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send JSON.' });
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return send(res, 403, { error: 'Not allowed from another site.' });
      if (!KEY) return send(res, 503, { error: 'The AI part isn’t set up on this site yet.' });
      const no = allowed(req); if (no) return send(res, 429, { error: no });
      const b = await body(req) || {};
      return send(res, 200, await action(b, claude));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Not supported.' });
    // A clean link per agent, such as /home-registration, for sharing.
    const id = url.pathname.slice(1).replace(/\/$/, '');
    if (id === 'about' || (/^[a-z0-9-]+$/.test(id) && fs.existsSync(path.join(PUBLIC, 'agents', id)))) { res.writeHead(302, { ...SAFE, location: '/#' + id }); return res.end(); }
    let file = path.normalize(decodeURIComponent(url.pathname)); if (file.endsWith('/')) file += 'index.html'; if (!path.extname(file)) file += '.html';
    const full = path.join(PUBLIC, file);
    if (!full.startsWith(PUBLIC + path.sep) || !MIME[path.extname(full)] || !fs.existsSync(full)) { res.writeHead(404, { ...SAFE, 'content-type': 'text/plain' }); return res.end('Page not found'); }
    res.writeHead(200, { ...SAFE, 'content-type': MIME[path.extname(full)], 'cache-control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(full).pipe(res);
  } catch (e) {
    if (res.headersSent) return res.end();
    if (e.code === 413) res.setHeader('connection', 'close');
    send(res, Number.isInteger(e.code) ? e.code : 500, { error: Number.isInteger(e.code) ? e.message : 'Something went wrong. Please try again.' });
    if (!Number.isInteger(e.code)) console.error(e.name);
  }
});
if (require.main === module) server.listen(PORT, () => console.log(`AgentPools is running on port ${PORT} with ${Object.keys(AGENTS).length} agent(s). AI: ${KEY ? MODEL : 'off (no ANTHROPIC_API_KEY)'}`));
module.exports = server;

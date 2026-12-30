const test = require('node:test'), assert = require('node:assert'), http = require('node:http');
let base, up, app, last;
test.before(async () => {
  up = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c).on('end', () => { last = { h: q.headers, b: JSON.parse(b) }; r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ content: last.b.tools ? [{ type: 'tool_use', input: { items: [{ type: 'Range', brand: 'Whirlpool', model: 'WFGS5030RZ0', serial: 'RF3684810', sure: true }] } }] : [{ type: 'text', text: 'Use your closing date.' }] })); }); });
  await new Promise(r => up.listen(0, r));
  process.env.ANTHROPIC_API_KEY = 'test-key'; process.env.ANTHROPIC_BASE_URL = 'http://localhost:' + up.address().port; process.env.READS_PER_HOUR = '4';
  app = require('../server.js'); await new Promise(r => app.listen(0, r)); base = 'http://localhost:' + app.address().port;
});
test.after(() => { up.close(); app.close(); });
const post = (p, b, h = {}) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: typeof b === 'string' ? b : JSON.stringify(b) });
test('serves the site, not the server files', async () => {
  assert.equal((await fetch(base + '/')).status, 200); assert.equal((await fetch(base + '/privacy')).status, 200);
  for (const p of ['/../server.js', '/%2e%2e/server.js', '/..%2fserver.js', '/package.json', '/agents/home-registration.js', '/%00']) assert.notEqual((await fetch(base + p)).status, 200, p);
  assert.match((await fetch(base + '/')).headers.get('content-security-policy'), /script-src 'self'/);
});
test('reads a list with a photo, and keeps the key on the server', async () => {
  const r = await post('/api/home-registration/read', { text: 'x', photos: ['data:image/jpeg;base64,AAAA'] }), j = await r.json();
  assert.equal(j.items[0].serial, 'RF3684810'); assert.equal(last.h['x-api-key'], 'test-key'); assert.equal(last.b.messages[0].content[0].type, 'image'); assert.ok(!JSON.stringify(j).includes('test-key'));
});
test('agent links and unknown agents', async () => {
  const r = await fetch(base + '/home-registration', { redirect: 'manual' }); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/#home-registration');
  for (const p of ['/api/nope/read', '/api/home-registration/nope', '/api/constructor/toString', '/api/home-registration/constructor']) assert.equal((await post(p, {})).status, 404, p);
});
test('refuses bad input and other sites', async () => {
  assert.equal((await post('/api/home-registration/read', { photos: ['http://x/a.jpg'] })).status, 400);
  assert.equal((await post('/api/home-registration/read', { text: 'x' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post('/api/home-registration/read', 'x=1', { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post('/api/home-registration/read', '{oops')).status, 400);
});
test('answers a question, then limits heavy use; a faked address doesn’t reset it', async () => {
  assert.equal((await (await post('/api/home-registration/ask', { question: 'Which date?', brand: 'carrier' })).json()).answer, 'Use your closing date.');
  assert.match(last.b.system, /Carrier/);
  assert.equal((await post('/api/home-registration/ask', { question: 'Again?' })).status, 429);
  const codes = []; for (let i = 0; i < 5; i++) codes.push((await post('/api/home-registration/ask', { question: 'Again?' }, { 'x-forwarded-for': `10.0.0.${i}, 203.0.113.9` })).status);
  assert.deepEqual(codes, [200, 200, 200, 200, 429]); // the host adds the last address; earlier ones can be made up
});

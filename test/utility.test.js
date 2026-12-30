const test = require('node:test'), assert = require('node:assert'), http = require('node:http');
const U = require('../public/agents/utility-setup/core.js');

const HOME = { first: 'Ana', last: 'Ruiz', email: 'ana@example.com', phone: '512 555 0134', street: '1200 Oak Hollow Dr', city: 'Austin', state: 'TX', zip: '78701', moveIn: '2027-01-15' };

test('checks the home details once', () => {
  assert.deepEqual(U.checkHome(HOME), {});
  const e = U.checkHome({ ...HOME, street: 'Oak Hollow Dr', zip: '787', phone: '555', email: 'ana@' });
  assert.deepEqual(Object.keys(e).sort(), ['email', 'phone', 'street', 'zip']);
  assert.ok(U.checkHome(HOME, {}, true)['m-street'], 'a different mailing address must be filled in');
  assert.equal(U.formatPhone('1-512-555-0134'), '(512) 555-0134');
});

test('reuses the address and move-in date for every service', () => {
  const S = { ...U.fresh(), home: HOME };
  S.services.water.provider = 'Austin Water'; S.services.sewer.same = true; S.services.hoa.on = false; S.services.internet.start = '2027-01-20';
  assert.equal(U.provider(S, 'sewer').provider, 'Austin Water');
  assert.equal(U.startOf(S, 'electric'), '2027-01-15'); assert.equal(U.startOf(S, 'internet'), '2027-01-20');
  assert.deepEqual(U.chosen(S).map(s => s.id), ['electric', 'water', 'sewer', 'internet']);
  const rows = U.csv(S).split('\r\n');
  assert.equal(rows.length, 5); assert.match(rows[3], /"Sewer","Austin Water".*"Billed with water","1200 Oak Hollow Dr, Austin, TX 78701"/);
  S.services.internet.install = '2027-01-21T09:30';
  const cal = U.ics(S, new Date('2027-01-01T00:00:00Z'));
  assert.match(cal, /DTSTART;VALUE=DATE:20270115/); assert.match(cal, /DTSTART:20270121T093000/); assert.match(cal, /DTEND:20270121T113000/);
});

test('keeps unsafe values out of links and spreadsheets', () => {
  assert.equal(U.safeUrl('javascript:alert(1)'), ''); assert.equal(U.safeUrl('austintexas.gov'), 'https://austintexas.gov/');
  const S = { ...U.fresh(), home: HOME }; S.services.electric.provider = '=HYPERLINK("x")';
  assert.match(U.csv(S), /"'=HYPERLINK/);
  const got = U.fromSuggest({ providers: [{ service: 'electric', name: 'Austin Energy', site: 'javascript:x', phone: 'call us', note: 'n' }, { service: 'evil', name: 'x' }] });
  assert.deepEqual(got, { electric: { provider: 'Austin Energy', site: '', phone: '', note: 'n' } });
});

test('the server sends only the city, state and ZIP', async () => {
  let last;
  const up = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c).on('end', () => { last = JSON.parse(b); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ content: [{ type: 'tool_use', input: { providers: [{ service: 'water', name: 'Austin Water', site: 'austintexas.gov', phone: '', note: 'City-run.' }] } }] })); }); });
  await new Promise(r => up.listen(0, r));
  const agent = require('../agents/utility-setup.js');
  const claude = async p => { const r = await fetch('http://localhost:' + up.address().port, { method: 'POST', body: JSON.stringify(p) }); return (await r.json()).content; };
  const out = await agent.suggest({ city: 'Austin', state: 'tx', zip: '78701', street: '1200 Oak Hollow Dr', email: 'ana@example.com', services: ['water'] }, claude);
  assert.equal(out.providers.water.provider, 'Austin Water');
  const sent = JSON.stringify(last.messages);
  assert.match(sent, /Austin, TX 78701/); assert.ok(!sent.includes('Oak Hollow') && !sent.includes('ana@'));
  await assert.rejects(agent.suggest({ city: 'Austin', state: 'TX', zip: 'x' }, claude), { code: 400 });
  up.close();
});

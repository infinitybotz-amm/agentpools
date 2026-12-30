const test = require('node:test'), assert = require('node:assert');
const N = require('../public/agents/home-registration/core.js');
const BUILDER = `Carrier outdoor unit:
Model #GA5SAN53000WAAAC
Serial #2726C34990

Carrier Furnace:
Model #59SC2E060M171114
Serial #2526A59730

Carrier Coil: 
Model #CVAMA3117XMAEBAA
Serial #1926J73810

Whirlpool Microwave:
Model #WMMS3230SS01
Serial #TRF2924100

Whirlpool Range:
Model #WFGS5030RZ0
Serial #RF3684810`;

test('reads a builder list', () => {
  const r = N.parseList(BUILDER);
  assert.deepEqual(r.map(i => [i.brand, i.type, i.model, i.serial]), [
    ['carrier', 'Outdoor unit', 'GA5SAN53000WAAAC', '2726C34990'], ['carrier', 'Furnace', '59SC2E060M171114', '2526A59730'],
    ['carrier', 'Coil', 'CVAMA3117XMAEBAA', '1926J73810'], ['whirlpool', 'Microwave', 'WMMS3230SS01', 'TRF2924100'], ['whirlpool', 'Range', 'WFGS5030RZ0', 'RF3684810']]);
});
test('reads loose typing', () => {
  const r = N.parseList('I) Range model: WFGS5030RZ0 and serial number: RF3684810\nFridge: WRS315SDHM13, Serial# HRF4207950\ndryer: WED5050LW1 SERIAL# MF45 35610\nmodel: WTW5057LW1 , Serial# CF44 00570');
  assert.deepEqual(r.map(i => [i.type, i.model, i.serial, i.brand]), [['Range', 'WFGS5030RZ0', 'RF3684810', 'whirlpool'], ['Refrigerator', 'WRS315SDHM13', 'HRF4207950', 'whirlpool'], ['Dryer', 'WED5050LW1', 'MF4535610', 'whirlpool'], ['', 'WTW5057LW1', 'CF4400570', 'whirlpool']]);
  assert.ok(r[2].spaced && r[0].guessed);
});
test('serial before model, and empty input', () => {
  const r = N.parseList('LG washer S/N: 412KWAB1234 Model: WM4000HWA\nBosch dishwasher S/N: FD990100123 Model: SHX78CM5N');
  assert.deepEqual(r.map(i => [i.brand, i.model, i.serial]), [['lg', 'WM4000HWA', '412KWAB1234'], ['bosch', 'SHX78CM5N', 'FD990100123']]);
  assert.deepEqual(N.parseList(''), []);
  assert.deepEqual(N.parseList('hello there, my model home is nice'), []);
});
test('catches the mistakes people make', () => {
  const c = N.checkItems([N.finish({ brandName: 'Whirlpool', model: 'WMMS3230SS', serial: '8587 264 54710' }), N.finish({ brandName: 'Whirlpool', model: 'WMMS3230SS', serial: '1300213252' }), N.finish({ brandName: 'Zephyr', model: 'AK7000', serial: 'AB123456' }), N.finish({ brandName: 'Zephyr', model: 'AK7000', serial: 'AB123456' })]);
  assert.match(c[0].map(x => x.text).join(), /product code/);
  assert.match(c[1].map(x => x.text).join(), /start with letters/);
  assert.match(c[2].map(x => x.text).join(), /same serial/);
});
test('form model and link', () => {
  const i = N.finish({ brandName: 'Whirlpool', model: 'WRS315SDHM13', serial: 'HRF4207950' });
  assert.equal(N.formUrl(i), 'https://register.whirlpool.com/appliance-details?mn=WRS315SDHM');
  assert.equal(N.formModel(N.finish({ brandName: 'Whirlpool', model: 'WTW5057LW' })), 'WTW5057LW');
});
test('contact checks', () => {
  const ok = { first: 'Ana', last: 'Ruiz', street: '10 Elm St', city: 'Raleigh', state: 'NC', zip: '27603', email: 'ana@gmail.com', phone: '(919) 555-0100', closing: '2026-12-21' }, t = new Date(2026, 11, 27);
  assert.deepEqual(N.checkContact(ok, t), {});
  const e = N.checkContact({ ...ok, zip: '90210', email: 'ana@gmial.com', phone: '555', closing: '2027-02-01', street: 'Elm St' }, t);
  assert.deepEqual(Object.keys(e).sort(), ['closing', 'email', 'phone', 'street', 'zip']);
  assert.match(e.email, /gmail/);
});
test('jobs group heating units and put deadlines first', () => {
  const j = N.makeJobs(N.parseList(BUILDER), '2026-12-21', new Date(2026, 11, 27));
  assert.equal(j.length, 3); assert.equal(j[0].brand, 'carrier'); assert.equal(j[0].items.length, 3);
  assert.equal(j[0].due.left, 84); assert.equal(j[0].due.due.getMonth(), 2); assert.equal(j[0].due.due.getDate(), 21);
});
test('AI answer: invented numbers are marked', () => {
  const r = N.fromReader({ items: [{ type: 'fridge', brand: 'Whirlpool', model: 'WRS315SDHM13', serial: 'HRF4207950', sure: true }, { type: 'Range', brand: 'GE', model: 'JGB735', serial: 'ZZ999999', sure: true }, 5 && {}] }, 'Fridge WRS315SDHM13 HRF 4207950', false);
  assert.equal(r.length, 2); assert.ok(!r[0].unseen); assert.ok(r[1].unseen); assert.equal(r[1].brand, 'ge');
});
test('every brand has a secure link and no duplicate ids', () => {
  assert.equal(new Set(N.BRANDS.map(b => b.id)).size, N.BRANDS.length);
  for (const b of N.BRANDS) assert.match(b.url, /^https:\/\//);
});

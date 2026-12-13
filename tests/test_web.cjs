/* Compare the browser engine with saved Python predictions on the full test split. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const engine = require('../web/src/engine.js');
const bundle = JSON.parse(fs.readFileSync(path.join(root, 'web/model.json'), 'utf8'));
const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, 'parity-fixtures.json'), 'utf8'));
assert.equal(fixtures.length, 219);
assert.equal(bundle.features.length, 77);
assert.equal(Object.keys(bundle.models).length, 7);
assert(!bundle.features.includes('SalePrice'));
const errors = Object.fromEntries(Object.keys(bundle.models).map(n => [n, 0]));
for (const fixture of fixtures) {
  const prepared = engine.prepare(fixture.values, bundle);
  assert.equal(prepared.length, 301);
  assert(prepared.every(Number.isFinite));
  const actual = engine.all(fixture.values, bundle);
  for (const [name, expected] of Object.entries(fixture.expected)) {
    const difference = Math.abs(actual[name] - expected);
    errors[name] = Math.max(errors[name], difference);
    // Float32 BLAS / TensorFlow and JavaScript accumulate in a different order.
    assert(difference < 1, `${fixture.id} ${name}: difference ${difference} USD`);
  }
  assert.deepEqual(engine.all({...fixture.values, SalePrice: -999999}, bundle), actual);
}
const html = fs.readFileSync(path.join(root, 'web/index.html'), 'utf8');
const embedded = html.match(/<script id="model-data" type="application\/json">([\s\S]*?)<\/script>/);
assert(embedded, 'The offline page must embed model parameters');
assert.deepEqual(JSON.parse(embedded[1]), bundle);
assert(!/INLINE_(MODEL|APP|ENGINE|STYLES)/.test(html));
assert(!/<script[^>]+src=/.test(html), 'No external runtime dependency');
for (const file of ['engine.js', 'app.js', 'style.css']) {
  assert(html.replaceAll('\r\n', '\n').includes(fs.readFileSync(path.join(root, 'web/src', file), 'utf8').replaceAll('\r\n', '\n')), `Stale embedded ${file}`);
}
console.log(JSON.stringify({cases: fixtures.length, models: 7, maximumAbsoluteDifferenceUSD: errors}, null, 2));

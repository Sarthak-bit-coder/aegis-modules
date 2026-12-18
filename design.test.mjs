import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compile, criteria, fromCsv } from './design.mjs';
import { spec } from './check.mjs';

const read = (f) => readFileSync(new URL(`./designs/${f}`, import.meta.url), 'utf8');
const good = JSON.parse(read('aegis-136g.json')), bad = JSON.parse(read('too-heavy.json'));
const by = (r, id) => r.drones.find((x) => x.name === id);

test('worked example: 136 g module, mounts and drone limits match drones.json (estimates)', () => {
  const r = compile(good);
  assert.equal(r.moduleG, 136);
  assert.equal(r.moduleG, spec.moduleG);
  for (const x of spec.drones) assert.equal(by(r, x.name).mountG, x.mountG, x.name);
  assert.equal(by(r, 'Skydio X10').roomG, 203);
  assert.equal(by(r, 'Skydio X10').spareG, 25);
  assert.ok(r.criteria.every((c) => c.ok));
});

test('regression over every drone: 12 of 17 carry the full naloxone kit with 20 % kept back, as in DRONE-FIT', () => {
  const r = compile(good);
  assert.equal(r.drones.length, spec.drones.length + spec.tooSmall.length);
  assert.equal(r.drones.filter((x) => x.ok).length, 12);
  assert.deepEqual(by(r, 'Skydio X10').kits, ['naloxone, one spray', 'light bleed kit', 'light radio', 'naloxone, full kit']);
  assert.equal(by(r, 'Autel EVO Max 4T').ok, true);
  assert.equal(by(r, 'DJI Matrice 30T').ok, false);
  assert.equal(by(r, 'DJI Matrice 30T').noReserveOk, true);
  assert.equal(by(r, 'DJI Matrice 4TD').noReserveOk, false);
  assert.equal(compile(good, 'bleed kit').drones.filter((x) => x.ok).length, 10); // the X10 and the EVO Max 4T lose it
});

test('feedback is exact: cutting the stated grams makes the drone pass, one gram less does not', () => {
  const cut = by(compile(good), 'DJI Matrice 30T').cutG;
  assert.equal(cut, 56);
  const less = (g) => compile({ ...good, moduleParts: [...good.moduleParts, { name: 'cut', g: -g, from: 'estimate' }] });
  assert.equal(by(less(cut), 'DJI Matrice 30T').ok, true);
  assert.equal(by(less(cut - 1), 'DJI Matrice 30T').ok, false);
});

test('failing example: heavy parts, a relaxable weight check, a plain tag and a false "real" label are each named', () => {
  const r = compile(bad);
  const failed = r.criteria.filter((c) => !c.ok).map((c) => c.what).join(' | ');
  for (const re of [/person approves/, /seat/, /never weight or seat/, /NTAG 424 DNA/, /"real" mass/]) assert.match(failed, re);
  assert.ok(r.criteria.filter((c) => !c.ok).every((c) => c.fix));
  assert.equal(by(r, 'Skydio X10').ok, false);
  assert.equal(by(r, 'Skydio X10').cutG, 80);
  assert.equal(r.drones.filter((x) => x.ok).length, 10);
});

test('CSV and JSON give the same answer, and bad input is refused', () => {
  assert.deepEqual(compile(fromCsv(read('aegis-136g.csv'))), compile(good));
  assert.throws(() => compile(good, 'gold bar'), /unknown kit/);
  assert.equal(criteria({}).every((c) => c.ok), false);
  assert.ok(criteria({ ...good, labels: { ...good.labels, flight: 'real' } }).some((c) => !c.ok && /flight/.test(c.what)));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clashes, droneProblems, fits, massG, problems, spec, table } from './check.mjs';

const good = JSON.parse(readFileSync(new URL('./modules/cold-exposure-blanket/module.json', import.meta.url), 'utf8'));
const pass = good.modules[0];

test('a good module passes and each broken rule is named', () => {
  assert.deepEqual(problems(good), []);
  const bad = (patch, re) => assert.match(problems({ ...good, ...patch }).join(' | '), re);
  bad({ type: 'hyp' }, /three capital letters/); bad({ author: 'a b' }, /GitHub username/); bad({ license: 'MIT' }, /CERN-OHL-P/);
  bad({ contents: ['<script>'] }, /contents/); bad({ research: 'See http://example.com for more' }, /research/); bad({ research: 'See www.example.com for more' }, /research/); bad({ contents: ['![x](y)'] }, /contents/); bad({ keywords: ['one'] }, /keywords/); bad({ weight: 3 }, /"weight" is not a field/);
  bad({ kit: 'heavy' }, /light or standard/); bad({ payloadG: 301 }, /payloadG/); bad({ payloadG: 0 }, /payloadG/);
  bad({ modules: [{ ...pass, id: 'NAL-01' }] }, /passport id/); bad({ modules: [{ ...pass, expires: '2029-13' }] }, /YYYY-MM/);
  bad({ modules: [{ ...pass, charge: 101 }] }, /charge/); bad({ modules: [{ ...pass, lot: undefined }] }, /lot/);
  for (const x of [null, [], 'x', 7, {}, { modules: [null] }]) assert.ok(problems(x).length);
});

test('a module exactly at a limit does not fit, one gram under does', () => {
  const x10 = (grams) => fits({ payloadG: grams - spec.moduleG }).find((d) => d.id === 'X10');
  assert.equal(spec.drones.find((d) => d.id === 'X10').limitG, 280);
  assert.equal(x10(279).ok, true);
  assert.equal(x10(280).ok, false);
  assert.match(table(good), new RegExp(`Loaded mass: \\*\\*${massG(good)} g`));
});

test('the 20 % reserve matches cad/DRONE-FIT.md: X10 carries up to the 42 g naloxone kit, not the 77 g bleed kit', () => {
  const reserve = (payloadG) => fits({ payloadG }).find((d) => d.id === 'X10').reserveOk;
  assert.equal(reserve(42), true);
  assert.equal(reserve(77), false);
  assert.equal(fits({ payloadG: 110 }).find((d) => d.id === 'X10').ok, true);
  assert.equal(fits({ payloadG: 222 }).find((d) => d.id === 'X10').ok, false);
  assert.equal(fits({ payloadG: 45 }).find((d) => d.id === 'M30T').ok, true);
  assert.equal(fits({ payloadG: 46 }).find((d) => d.id === 'M30T').ok, false);
});

test('drones.json passes its own check', () => {
  assert.deepEqual(droneProblems(), []);
  assert.match(droneProblems({ ...spec, drones: [{ id: 'X', makerLimitG: 100, mountG: 20, source: 'https://a.b', basis: 'test' }] }).join(), /no room/);
});

test('two contents sizes (light, standard) can share a type and keywords, other modules cannot', () => {
  const light = { ...good, kit: 'light', modules: [{ ...pass, id: 'HYP-11' }] }, other = { ...good, type: 'LGT', modules: [{ ...pass, id: 'LGT-01' }] };
  const run = (def) => clashes([{ dir: 'a', def: good }, { dir: 'b', def }]).map((x) => x.error).join(' | ');
  assert.equal(run(light), '');
  assert.match(run({ ...light, kit: 'standard' }), /standard HYP kit is already used by a/);
  assert.match(run({ ...light, modules: [pass] }), /passport HYP-01 is already used by a/);
  assert.match(run(other), /keyword "freezing" is already used by a/);
});

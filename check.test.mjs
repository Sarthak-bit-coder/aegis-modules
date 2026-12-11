import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clashes, fits, massG, problems, spec, table } from './check.mjs';

const good = JSON.parse(readFileSync(new URL('./modules/cold-exposure-blanket/module.json', import.meta.url), 'utf8'));
const pass = good.modules[0];

test('a good module passes and each broken rule is named', () => {
  assert.deepEqual(problems(good), []);
  const bad = (patch, re) => assert.match(problems({ ...good, ...patch }).join(' | '), re);
  bad({ type: 'hyp' }, /three capital letters/); bad({ author: 'a b' }, /GitHub username/); bad({ license: 'MIT' }, /CERN-OHL-P/);
  bad({ contents: ['<script>'] }, /contents/); bad({ research: 'See http://example.com for the tracking pixel' }, /research/); bad({ contents: ['![x](y)'] }, /contents/); bad({ keywords: ['one'] }, /keywords/); bad({ weight: 3 }, /"weight" is not a field/);
  bad({ kit: 'heavy' }, /light or standard/); bad({ payloadG: 222 }, /No listed drone/); bad({ payloadG: 0 }, /payloadG/);
  bad({ modules: [{ ...pass, id: 'NAL-01' }] }, /passport id/); bad({ modules: [{ ...pass, expires: '2029-13' }] }, /YYYY-MM/);
  bad({ modules: [{ ...pass, charge: 101 }] }, /charge/); bad({ modules: [{ ...pass, lot: undefined }] }, /lot/);
  for (const x of [null, [], 'x', 7, {}, { modules: [null] }]) assert.ok(problems(x).length);
});

test('a module exactly at a limit does not fit, one gram under does', () => {
  const at = (grams) => fits({ payloadG: grams - spec.moduleEmptyG }).map((x) => x.ok);
  assert.deepEqual(at(258), [true, false, false]);
  assert.deepEqual(at(257), [true, true, false]);
  assert.deepEqual(at(177), [true, true, true]);
  assert.deepEqual(at(178), [true, true, false]);
  assert.deepEqual(at(276), [false, false, false]);
  assert.match(table(good), new RegExp(`Loaded mass: \\*\\*${massG(good)} g`));
});

test('a light and a standard kit can share a type and keywords, other modules cannot', () => {
  const light = { ...good, kit: 'light', modules: [{ ...pass, id: 'HYP-11' }] }, other = { ...good, type: 'LGT', modules: [{ ...pass, id: 'LGT-01' }] };
  const run = (def) => clashes([{ dir: 'a', def: good }, { dir: 'b', def }]).map((x) => x.error).join(' | ');
  assert.equal(run(light), '');
  assert.match(run({ ...light, kit: 'standard' }), /standard HYP kit is already used by a/);
  assert.match(run({ ...light, modules: [pass] }), /passport HYP-01 is already used by a/);
  assert.match(run(other), /keyword "freezing" is already used by a/);
});

// Checks every module against Module Spec v1 and spec/drones.json. Needs only Node 20 or newer, nothing to install.
//   node check.mjs           check and say what to fix
//   node check.mjs --write   also rebuild the drone tables and index.json
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const raw = JSON.parse(readFileSync(new URL('./spec/drones.json', import.meta.url), 'utf8'));
/** limitG is the most a loaded module may weigh on that drone: the maker's limit minus the mount that holds it. */
export const spec = { ...raw, drones: raw.drones.map((d) => ({ ...d, limitG: d.makerLimitG - d.mountG })) };
const FIELDS = ['spec', 'type', 'name', 'author', 'license', 'contents', 'kit', 'keywords', 'research', 'payloadG', 'reference', 'replaces', 'modules'];
const PASSPORT = ['id', 'expires', 'charge', 'lot', 'agency'];
const text = (s, min, most) => typeof s === 'string' && s.trim().length >= min && s.length <= most && !/[<>\n]|:\/\/|\]\(|www\./i.test(s); // no markup, links or images: text ends up in generated READMEs

export const massG = (d) => Math.round(spec.moduleG + d.payloadG);
/** ok: under the limit. reserveOk: module and mount together stay under 80 % of the maker's limit. Both are paper numbers. */
export const fits = (d) => spec.drones.map((x) => ({ ...x, spareG: x.limitG - massG(d), ok: massG(d) < x.limitG, reserveOk: massG(d) + x.mountG <= (1 - spec.reserve) * x.makerLimitG }));

/** drones.json -> a list of things to fix. */
export function droneProblems(s = raw) {
  const e = [];
  if (!(s.moduleG > 0)) e.push('moduleG must be a positive number');
  if (!(s.reserve > 0 && s.reserve < 1)) e.push('reserve must be between 0 and 1');
  const ids = new Set();
  for (const d of s.drones ?? []) {
    if (!/^[A-Z\d]{2,20}$/.test(d.id ?? '') || ids.has(d.id)) e.push(`${d.id ?? 'a drone'}: id must be unique capitals and digits`);
    ids.add(d.id);
    if (!(d.makerLimitG > 0 && d.mountG > 0 && d.mountG < d.makerLimitG)) e.push(`${d.id}: makerLimitG and mountG must be numbers, mount under the limit`);
    else if (d.makerLimitG - d.mountG <= s.moduleG) e.push(`${d.id}: no room for the empty module, move it to tooSmall`);
    if (!['x10', 'matrice4', 'universal'].includes(d.saddle)) e.push(`${d.id}: saddle must be x10, matrice4 or universal`);
    if (!/^https:\/\//.test(d.source ?? '') || !text(d.basis, 3, 200)) e.push(`${d.id}: needs a source link and a basis`);
  }
  return e;
}

/** One module.json -> a list of things to fix. Empty means it passes. */
export function problems(def) {
  const d = def && typeof def === 'object' && !Array.isArray(def) ? def : {}, e = [];
  for (const k of Object.keys(d)) if (!FIELDS.includes(k)) e.push(`"${k}" is not a field in the spec`);
  if (d.spec !== 1) e.push('spec must be 1');
  if (!/^[A-Z]{3}$/.test(d.type ?? '')) e.push('type must be three capital letters, like HYP');
  if (!text(d.name, 3, 60)) e.push('name must be 3 to 60 characters');
  if (!/^[A-Za-z\d][A-Za-z\d-]{0,38}$/.test(d.author ?? '')) e.push('author must be your GitHub username');
  if (d.license !== 'CERN-OHL-P-2.0') e.push('license must be CERN-OHL-P-2.0, so anyone can build the module');
  if (!Array.isArray(d.contents) || !d.contents.length || d.contents.length > 12 || !d.contents.every((c) => text(c, 3, 60))) e.push('contents must list 1 to 12 items, each 3 to 60 characters');
  if (d.kit !== undefined && !['light', 'standard'].includes(d.kit)) e.push('kit must be light or standard');
  if (!Array.isArray(d.keywords) || d.keywords.length < 2 || !d.keywords.every((k) => /^[a-z][a-z ]{2,29}$/.test(k))) e.push('keywords must be two or more, each 3 to 30 lowercase letters');
  if (!text(d.research, 10, 400)) e.push('research must be one honest line, 10 to 400 characters');
  if (d.reference !== undefined && !/^[\w(),.%-]{1,80}$/.test(d.reference)) e.push('reference must be a public article title (letters, digits and ( ) , . % - only)');
  if (d.replaces !== undefined && !/^[A-Z]{3}-\d{2}$/.test(d.replaces)) e.push('replaces must be a passport id, like NAL-01');
  if (!(Number.isFinite(d.payloadG) && d.payloadG >= 1 && d.payloadG <= 300)) e.push('payloadG must be a number from 1 to 300');
  if (!Array.isArray(d.modules) || !d.modules.length) e.push('modules needs at least one passport');
  else for (const m of d.modules) {
    const id = m?.id ?? 'passport';
    for (const k of Object.keys(m ?? {})) if (!PASSPORT.includes(k)) e.push(`"${k}" is not a passport field`);
    if (!/^[A-Z]{3}-\d{2}$/.test(m?.id ?? '') || !m.id.startsWith(`${d.type}-`)) e.push(`passport id must look like ${d.type ?? 'HYP'}-01`);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m?.expires ?? '')) e.push(`${id}: expires must be YYYY-MM`);
    if (!(Number.isFinite(m?.charge) && m.charge >= 0 && m.charge <= 100)) e.push(`${id}: charge must be 0 to 100`);
    for (const k of ['lot', 'agency']) if (!/^[\w .,()/-]{1,40}$/.test(m?.[k] ?? '')) e.push(`${id}: ${k} must be 1 to 40 plain characters. Use a made-up one for a design`);
  }
  return [...new Set(e)];
}

/** Clashes between modules: the same type and kit, the same passport, or a keyword used by another type. */
export function clashes(list) {
  const seen = new Map(), out = [];
  for (const { dir, def } of list) for (const [key, owner] of [[`the ${def.kit ?? 'standard'} ${def.type} kit`, dir], ...def.modules.map((m) => [`passport ${m.id}`, `${dir} `]), ...new Set(def.keywords)].map((k) => (Array.isArray(k) ? k : [`keyword "${k}"`, def.type]))) {
    const had = seen.get(key);
    if (!had) seen.set(key, { owner, dir }); else if (had.owner !== owner) out.push({ dir, error: `${key} is already used by ${had.dir}` });
  }
  return out;
}

const START = '<!-- drones:start, made by check.mjs -->', END = '<!-- drones:end -->';
export const table = (d) => `${START}\nLoaded mass: **${massG(d)} g** (${spec.moduleG} g module plus ${d.payloadG} g contents). Simulated: worked out, not weighed.\n\n| Drone | Room for a module | Fits? | Spare | With ${spec.reserve * 100} % kept back |\n|---|---|---|---|---|\n${fits(d).map((x) => `| ${x.name} | ${x.limitG} g | ${x.ok ? 'Yes' : 'No'} | ${x.ok ? `${x.spareG} g` : x.spareG ? `${-x.spareG} g too heavy` : 'none, it must be under the limit'} | ${x.reserveOk ? 'Yes' : 'No'} |`).join('\n')}\n${END}`;
const swap = (s, t) => { const a = s.indexOf(START), b = s.indexOf(END); return a < 0 || b < a ? `${s.trimEnd()}\n\n${t}\n` : s.slice(0, a) + t + s.slice(b + END.length); };
const page = (d) => `# ${d.name}\n\n${d.research}\n\n**Inside:** ${d.contents.join('; ')}\n\n**Status:** level 1, a definition. Nobody has built or tested it.\n\n## Which drones can carry it\n\n`;
const cell = (x) => (!x.ok ? 'Too heavy' : x.reserveOk ? 'Fits' : 'Fits, not with 20 % kept back');
/** The README shows the drones a module can fail on. Heavier drones carry every module up to the 300 g contents limit. */
const small = () => spec.drones.filter((x) => x.limitG <= spec.moduleG + 300);
const list = (all) => `${START}\n| Module | Loaded mass | ${small().map((x) => x.name).join(' | ')} |\n|---|---|${small().map(() => '---|').join('')}\n${all.map(({ dir, def }) => `| [${def.name.replace(/[[\]|]/g, '')}](modules/${dir}/) | ${massG(def)} g | ${fits(def).filter((x) => small().some((s) => s.id === x.id)).map(cell).join(' | ')} |`).join('\n')}\n\nThe other ${spec.drones.length - small().length} drones in [spec/drones.json](spec/drones.json) carry every module here, by weight alone. Simulated: nothing has been weighed or flown.\n${END}`;

function main(write) {
  const at = (p) => new URL(p, import.meta.url), get = (p) => (existsSync(at(p)) ? readFileSync(at(p), 'utf8').replace(/\r\n/g, '\n') : '');
  const bad = droneProblems().map((error) => ({ dir: 'spec/drones.json', error })), all = [];
  for (const dir of readdirSync(at('./modules/'), { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name).sort()) {
    if (!/^[a-z\d]+(-[a-z\d]+)*$/.test(dir)) bad.push({ dir, error: 'folder name must be lowercase words joined by dashes' });
    let def;
    try { def = JSON.parse(get(`./modules/${dir}/module.json`)); } catch { bad.push({ dir, error: 'module.json is missing or is not valid JSON' }); continue; }
    const e = problems(def);
    e.forEach((error) => bad.push({ dir, error }));
    if (!e.length) all.push({ dir, def });
  }
  bad.push(...clashes(all));
  for (const { dir, error } of bad) console.error(`FIX  ${dir}: ${error}`);
  for (const { dir, def } of all) console.log(`OK   ${dir}: ${massG(def)} g, fits ${fits(def).filter((x) => x.ok).length} of ${spec.drones.length} listed drones`);
  if (bad.length) return 1;
  const files = all.map(({ dir, def }) => { const p = `./modules/${dir}/README.md`; return [p, swap(get(p) || page(def), table(def))]; });
  files.push(['./README.md', swap(get('./README.md'), list(all))]);
  files.push(['./index.json', `${JSON.stringify({ spec: 1, modules: all.map(({ dir, def }) => ({ folder: `modules/${dir}`, type: def.type, kit: def.kit ?? 'standard', name: def.name, author: def.author, grams: massG(def), fits: fits(def).filter((x) => x.ok).map((x) => x.id) })) }, null, 2)}\n`]);
  const stale = files.filter(([p, s]) => get(p) !== s);
  if (write) stale.forEach(([p, s]) => writeFileSync(at(p), s));
  else if (stale.length) console.log('Note: the drone tables are out of date. Run `node check.mjs --write`, or a maintainer will when merging.');
  return 0;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.includes('--write'));

// Design compiler: a design file (JSON or CSV) in, a report out. All grams are estimates until a part is measured.
//   node design.mjs designs/aegis-136g.json [--kit "naloxone, full kit"]   exits 1 if a criterion fails or no drone passes
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { spec } from './check.mjs';

const sum = (parts) => parts.reduce((a, p) => a + p.g, 0);
const FROM = ['measured', 'slicer', 'estimate'], BY = ['dock', 'module', 'both'];

/** CSV columns: kind,name,value,from. kind: module|mount (name,grams,from), saddle, release, check, label, tag, relax, name. */
export function fromCsv(text) {
  const d = { moduleParts: [], mountParts: [], saddlesG: {}, release: {}, checks: {}, labels: {} };
  for (const line of text.trim().split(/\r?\n/).slice(1)) {
    const [kind, name, value, from] = [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].slice(0, 4).map((m) => m[2] ?? m[1]);
    if (kind === 'module' || kind === 'mount') d[`${kind}Parts`].push({ name, g: Number(value), from });
    else if (kind === 'saddle') d.saddlesG[name] = Number(value);
    else if (kind === 'release') d.release[name] = value === 'true' ? true : value === 'false' ? false : /^\d+$/.test(value) ? Number(value) : value;
    else if (kind === 'check') d.checks[name] = value === 'false' ? false : value;
    else if (kind === 'label') d.labels[name] = value;
    else if (kind === 'relax') d.agencyMayRelax = value.split(';').filter(Boolean);
    else if (kind === 'tag') d.tag = value;
    else if (kind === 'name') d.name = name;
  }
  return d;
}

/** Module Spec v1 acceptance criteria -> [{ ok, what, fix }]. */
export function criteria(d) {
  const r = d.release ?? {}, c = d.checks ?? {}, L = d.labels ?? {}, all = [...(d.moduleParts ?? []), ...(d.mountParts ?? [])];
  const out = [];
  const add = (ok, what, fix) => out.push({ ok, what, fix: ok ? '' : fix });
  add(r.approvedBy === 'person' && r.signed === true && r.oneTime === true, 'A person approves each release, and the approval is signed and works once (spec 5)', 'Set release.approvedBy to "person", signed and oneTime to true');
  add(Number.isFinite(r.windowS) && r.windowS >= 1 && r.windowS <= 300 && r.approvalValidS <= 600, 'Release window 1 to 300 s, approval good for at most 600 s (spec 5)', 'Set release.windowS 1 to 300 and release.approvalValidS 600 or less');
  for (const k of ['expiry', 'charge', 'weight', 'seat']) add(BY.includes(c[k]), `Design checks ${k}, by the dock, the module or both (spec 4)`, `Set checks.${k} to "dock", "module" or "both"`);
  const relax = (d.agencyMayRelax ?? []).filter((k) => k === 'weight' || k === 'seat');
  add(!relax.length, 'An agency may relax only expiry and charge, never weight or seat (spec 4)', `Remove ${relax.join(' and ')} from agencyMayRelax`);
  add(d.tag === 'NTAG 424 DNA', 'Tag is NTAG 424 DNA, which signs each read. The spec allows a plain tag only as a copyable label; the reference build requires this one', `Tag is "${d.tag}". Use NTAG 424 DNA, and keep the signed approval as the real lock`);
  add(['release', 'tag', 'mass', 'flight'].every((k) => ['real', 'simulated'].includes(L[k])), 'Every claim (release, tag, mass, flight) is labelled real or simulated (spec 9)', 'Add labels.release, tag, mass and flight, each "real" or "simulated"');
  add(L.mass !== 'real' || all.every((p) => p.from === 'measured'), 'A "real" mass needs every part measured on a scale', 'Label mass "simulated" until every part is measured');
  add(L.flight !== 'real', 'A "real" flight needs evidence this tool cannot check, so it is never accepted here', 'Label flight "simulated"');
  add(all.length > 0 && all.every((p) => Number.isFinite(p.g) && p.g > 0 && FROM.includes(p.from)), 'Every part has grams above 0 and a source: measured, slicer or estimate', 'Fix the parts with a missing mass or source');
  return out;
}

/** Mass, then every drone in drones.json (listed and too small) against one kit with the reserve kept back. */
export function compile(d, kitName = 'naloxone, full kit') {
  const kit = spec.kits.find((k) => k.name === kitName);
  if (!kit) throw new Error(`unknown kit "${kitName}". Kits: ${spec.kits.map((k) => k.name).join(', ')}`);
  const moduleG = Math.round(sum(d.moduleParts)), core = sum(d.mountParts);
  const drones = [...spec.drones, ...spec.tooSmall.map((t, i) => ({ ...t, id: `SMALL${i}` }))].map((x) => {
    const mountG = Math.round(core + d.saddlesG[x.saddle]), cap = (1 - spec.reserve) * x.makerLimitG, total = (g) => moduleG + g + mountG;
    const ok = total(kit.g) <= cap;
    return { name: x.name, mountG, roomG: Math.floor(cap - mountG), ok, kits: spec.kits.filter((k) => total(k.g) <= cap).map((k) => k.name), spareG: Math.floor(cap - total(kit.g)), cutG: ok ? 0 : Math.ceil(total(kit.g) - cap), noReserveOk: total(kit.g) < x.makerLimitG };
  });
  const parts = [...d.moduleParts, ...d.mountParts];
  return { name: d.name, moduleG, mountCoreG: Math.round(core), kit, drones, criteria: criteria(d), measured: parts.filter((p) => p.from === 'measured').length, parts: parts.length };
}

export function report(r) {
  const L = [r.name, `Module ${r.moduleG} g, mount core ${r.mountCoreG} g plus a saddle. ${r.measured} of ${r.parts} parts measured, so every gram below is an estimate.`, '', 'Acceptance criteria (Module Spec v1 and the reference build):'];
  for (const c of r.criteria) L.push(`  ${c.ok ? 'PASS' : 'FAIL'}  ${c.what}${c.fix ? `\n        change: ${c.fix}` : ''}`);
  L.push('', `Drones, ${spec.reserve * 100} % of the limit kept back, target kit "${r.kit.name}" ${r.kit.g} g: ${r.drones.filter((x) => x.ok).length} of ${r.drones.length} can carry it (estimates)`);
  for (const x of r.drones) L.push(`  ${x.ok ? 'PASS' : 'FAIL'}  ${x.name}: mount ${x.mountG} g, ${x.roomG} g room for module and contents, ${x.ok ? `${x.spareG} g spare` : x.roomG <= 0 ? 'out of reach: the mount alone is over the reserve' : `cut ${x.cutG} g from the module or mount${x.noReserveOk ? ' (it fits without the reserve)' : ''}`}. ${x.kits.length ? `Kits that fit: ${x.kits.join('; ')}` : 'No kit fits'}`);
  return L.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [file] = process.argv.slice(2), k = process.argv.indexOf('--kit');
  if (!file) { console.error('usage: node design.mjs <design.json|design.csv> [--kit "naloxone, full kit"]'); process.exit(2); }
  const text = readFileSync(file, 'utf8');
  const r = compile(file.endsWith('.csv') ? fromCsv(text) : JSON.parse(text), k > 0 ? process.argv[k + 1] : undefined);
  console.log(report(r));
  process.exitCode = r.criteria.every((c) => c.ok) && r.drones.some((x) => x.ok) ? 0 : 1;
}

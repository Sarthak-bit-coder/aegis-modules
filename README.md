# Aegis open modules

## What this is

A drone can carry a small box to a person in trouble, for example nasal naloxone, a bleeding kit or a radio. This repo is the open rulebook for that box, called a module. It says:

- what a module must have: a record of its expiry and charge, a weight check, a seat check, and a release that one named person approves, once;
- how to describe a module in a JSON file, so anyone can add one;
- which drones can carry each module by weight, as worked out on paper.

A small checker (`check.mjs`) tests the module files. A design compiler (`design.mjs`) takes a whole design, its parts list, masses and checks, and says which drones can carry it, what to cut to fit one, and whether it meets the spec.

**State (all simulated, all estimates):** the spec is a draft. No module has been printed, weighed, wired or flown. The release and signing parts run only against simulated docks and unit tests. See [what is real and what is simulated](spec/MODULE-SPEC-v1.md#9-what-is-real-and-what-is-simulated).

Open designs for small emergency modules that a drone can carry to a person, with a table of which drones can carry each one.

They follow [Aegis Module Spec v1](spec/MODULE-SPEC-v1.md). The dock, firmware and app are in [aegis-explorer](https://github.com/Sarthak-bit-coder/aegis-explorer). This is a student project for the Conrad Challenge.

**Everything here is simulated. Nothing has been built, weighed or flown, and none of it is medical advice.** A "Fits" means the numbers add up on paper (slicer figures and estimates). Medical contents need a medical director before any real use. See [what is real and what is simulated](spec/MODULE-SPEC-v1.md#9-what-is-real-and-what-is-simulated).

## Modules and drones

<!-- drones:start, made by check.mjs -->
| Module | Loaded mass | Skydio X10 | Autel EVO Max 4T | DJI Matrice 30T |
|---|---|---|---|---|
| [Bleed control, light](modules/bleed-control-light/) | 170 g | Fits | Fits | Fits, not with 20 % kept back |
| [Bleed control, standard](modules/bleed-control-standard/) | 213 g | Fits, not with 20 % kept back | Fits, not with 20 % kept back | Too heavy |
| [Cold exposure blanket](modules/cold-exposure-blanket/) | 196 g | Fits | Fits, not with 20 % kept back | Too heavy |
| [Communications, light](modules/communications-light/) | 172 g | Fits | Fits | Fits, not with 20 % kept back |
| [Communications, standard](modules/communications-standard/) | 236 g | Fits, not with 20 % kept back | Fits, not with 20 % kept back | Too heavy |
| [Flotation, light](modules/flotation-light/) | 246 g | Fits, not with 20 % kept back | Fits, not with 20 % kept back | Too heavy |
| [Overdose response, light](modules/overdose-response-light/) | 142 g | Fits | Fits | Fits, not with 20 % kept back |
| [Overdose response, standard](modules/overdose-response-standard/) | 178 g | Fits | Fits | Fits, not with 20 % kept back |

The other 10 drones in [spec/drones.json](spec/drones.json) carry every module here, by weight alone. Simulated: nothing has been weighed or flown.
<!-- drones:end -->

There is one module body, about 136 g empty with its pouch (estimate), and the dock holds three identical ones. A module here is a set of contents for it, so loaded mass is 136 g plus the contents. A drone's room is the maker's limit minus the mount that holds the module: 280 g on the Skydio X10 (385 g limit, 105 g saddle). Each limit and where it comes from is in [spec/drones.json](spec/drones.json), which matches `cad/DRONE-FIT.md` on the CAD branch of aegis-explorer. The DJI Matrice 4TD is not supported: it is 4 g over with the empty module. One drone carries one module.

"Fits, not with 20 % kept back" means it is under the limit but over 80 % of it, so plan a lighter load for a first flight.

We also designed a full flotation aid with 222 g of contents. At 358 g loaded it is over the X10's 280 g room, so it is not listed. Larger drones could carry it by weight alone.

**Tag.** The reference build reads an NTAG 424 DNA tag with a PN532 reader. It signs each read, but no real tag has been read yet, and the dock holds the tag key. So the signed approval, checked by the module itself, is the real lock.

**Who checks what.** In the current firmware the dock checks expiry, charge, mass and seat. The module checks the signed approval, its own timer and its battery.

**Emergency drop.** A simulated idea: only the pouch drops on a small parachute, inside the one-time approved window, never over people. Nothing is tested. See [section 11 of the spec](spec/MODULE-SPEC-v1.md#11-emergency-drop-simulated).

## Check a whole design

```
node design.mjs designs/aegis-136g.json
node design.mjs designs/too-heavy.json     fails on purpose: heavy parts, a relaxable weight check, a plain tag
```

The input is JSON, or CSV with the columns `kind,name,value,from` (`designs/aegis-136g.csv` is the same design). It lists the module parts and the mount parts, with grams and where each figure comes from (`measured`, `slicer` or `estimate`), plus the release rules, which checks the design makes, the tag and a real or simulated label on each claim. The report gives:

1. the module and mount mass, and how many parts are measured;
2. a pass or fail for each Module Spec criterion, with what to change;
3. a pass or fail for every drone in `spec/drones.json` (17, the same as `cad/DRONE-FIT.md`) with 20 % of its limit kept back: grams spare or grams to cut, and the kits that fit.

For the Dec 16 design (estimates): module 136 g, X10 mount 105 g, so the X10 has 203 g for module and contents with the reserve. 12 of 17 drones carry the 42 g naloxone kit. The Matrice 30T needs 56 g cut. The exit code is 1 when a criterion fails or no drone passes. Use `--kit "bleed kit"` to test another kit.

## Add a module

1. Copy `modules/cold-exposure-blanket/module.json` into a new folder in `modules/` and change it.
2. Run `node check.mjs --write`. It needs Node 20 or newer and nothing else. It says what to fix, then makes the drone table.
3. Open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Add a drone

Add it to `spec/drones.json` with a link to the maker's own weight figures, then run `node check.mjs --write`. Every table updates.

## Licence

Code is MIT. Module designs are CERN-OHL-P-2.0. Both let anyone use, change and sell them. See [LICENSE](LICENSE).

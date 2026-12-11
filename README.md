# Aegis open modules

Open designs for small emergency modules that a drone can carry to a person, with a table of which drones can carry each one.

They follow [Aegis Module Spec v1](spec/MODULE-SPEC-v1.md). The dock, firmware and app are in [aegis-explorer](https://github.com/Sarthak-bit-coder/aegis-explorer). This is a student project for the Conrad Challenge.

**Status: design on paper.** Nothing here has been built, weighed or flown, and none of it is medical advice. A "Fits" means the numbers add up on paper, nothing more. Medical contents need a medical director before any real use. See [what is real and what is simulated](spec/MODULE-SPEC-v1.md#9-what-is-real-and-what-is-simulated).

## Modules and drones

<!-- drones:start, made by check.mjs -->
| Module | Loaded mass | Skydio X10 | Autel EVO Max 4T | DJI Matrice 30T |
|---|---|---|---|---|
| [Bleed control, light](modules/bleed-control-light/) | 162 g | Fits | Fits | Fits |
| [Bleed control, standard](modules/bleed-control-standard/) | 205 g | Fits | Fits | Too heavy |
| [Cold exposure blanket](modules/cold-exposure-blanket/) | 188 g | Fits | Fits | Too heavy |
| [Communications, light](modules/communications-light/) | 164 g | Fits | Fits | Fits |
| [Communications, standard](modules/communications-standard/) | 228 g | Fits | Fits | Too heavy |
| [Flotation, light](modules/flotation-light/) | 238 g | Fits | Fits | Too heavy |
| [Overdose response, light](modules/overdose-response-light/) | 134 g | Fits | Fits | Fits |
| [Overdose response, standard](modules/overdose-response-standard/) | 170 g | Fits | Fits | Fits |
<!-- drones:end -->

There is one module design, 128 g empty (worked out from a slicer and a part list, not weighed), and a drone carries one. Each drone's limit and where it comes from is in [spec/drones.json](spec/drones.json). It is the room left after the mount that holds the module: 276 g on the Skydio X10, 258 g on the Autel EVO Max 4T and 178 g on the DJI Matrice 30T. These use the makers' published figures and have not been tested. Plan on keeping about 20% of a drone's attachment limit spare.

A full flotation aid with 222 g of contents would be 350 g loaded. That is over every limit above, so it is not listed.

## Add a module

1. Copy `modules/cold-exposure-blanket/module.json` into a new folder in `modules/` and change it.
2. Run `node check.mjs --write`. It needs Node 20 or newer and nothing else. It says what to fix, then makes the drone table.
3. Open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Add a drone

Add it to `spec/drones.json` with a link to the maker's own weight figures, the mount's mass and how you got it, then run `node check.mjs --write`. Every table updates.

## Licence

Code is MIT. Module designs are CERN-OHL-P-2.0. Both let anyone use, change and sell them. See [LICENSE](LICENSE).

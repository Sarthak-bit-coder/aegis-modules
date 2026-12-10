# Aegis open modules

Open designs for small emergency modules that a drone can carry to a person, with a table of which drones can carry each one.

They follow [Aegis Module Spec v1](spec/MODULE-SPEC-v1.md). The dock, firmware and app are in [aegis-explorer](https://github.com/Sarthak-bit-coder/aegis-explorer). This is a student project for the Conrad Challenge.

**Nothing here has been built, weighed or flown, and none of it is medical advice.** A "Fits" means the numbers add up on paper. Medical contents need a medical director before any real use.

## Modules and drones

<!-- drones:start, made by check.mjs -->
| Module | Loaded mass | Skydio X10 | DJI Matrice 4TD |
|---|---|---|---|
| [Bleed control, light](modules/bleed-control-light/) | 186 g | Fits | Too heavy |
| [Bleed control, standard](modules/bleed-control-standard/) | 231 g | Fits | Too heavy |
| [Cold exposure blanket](modules/cold-exposure-blanket/) | 214 g | Fits | Too heavy |
| [Communications, light](modules/communications-light/) | 188 g | Fits | Too heavy |
| [Communications, standard](modules/communications-standard/) | 254 g | Fits | Too heavy |
| [Flotation, light](modules/flotation-light/) | 262 g | Fits | Too heavy |
| [Overdose response, light](modules/overdose-response-light/) | 158 g | Fits | Fits |
| [Overdose response, standard](modules/overdose-response-standard/) | 196 g | Fits | Too heavy |
<!-- drones:end -->

Each drone's limit and where it comes from is in [spec/drones.json](spec/drones.json). It is the room left after the bracket that holds the module: 315 g on the Skydio X10 and 174 g on the DJI Matrice 4TD.

We also designed a full flotation aid with 222 g of contents. At 376 g loaded, neither drone can carry it, so it is not listed.

## Add a module

1. Copy `modules/cold-exposure-blanket/module.json` into a new folder in `modules/` and change it.
2. Run `node check.mjs --write`. It needs Node 20 or newer and nothing else. It says what to fix, then makes the drone table.
3. Open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Add a drone

Add it to `spec/drones.json` with a link to the maker's own weight figures, then run `node check.mjs --write`. Every table updates.

## Licence

Code is MIT. Module designs are CERN-OHL-P-2.0. Both let anyone use, change and sell them. See [LICENSE](LICENSE).

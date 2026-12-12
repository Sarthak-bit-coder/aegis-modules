# Aegis open modules

Open designs for small emergency modules that a drone can carry to a person, with a table of which drones can carry each one.

They follow [Aegis Module Spec v1](spec/MODULE-SPEC-v1.md). The dock, firmware and app are in [aegis-explorer](https://github.com/Sarthak-bit-coder/aegis-explorer). This is a student project for the Conrad Challenge.

**Everything here is simulated. Nothing has been built, weighed or flown, and none of it is medical advice.** A "Fits" means the numbers add up on paper (slicer figures and estimates). Medical contents need a medical director before any real use. See [what is real and what is simulated](spec/MODULE-SPEC-v1.md#9-what-is-real-and-what-is-simulated).

## Modules and drones

<!-- drones:start, made by check.mjs -->
| Module | Loaded mass | Skydio X10 | Autel EVO Max 4T | DJI Matrice 30T |
|---|---|---|---|---|
| [Bleed control, light](modules/bleed-control-light/) | 162 g | Fits | Fits | Fits, not with 20 % kept back |
| [Bleed control, standard](modules/bleed-control-standard/) | 205 g | Fits, not with 20 % kept back | Fits, not with 20 % kept back | Too heavy |
| [Cold exposure blanket](modules/cold-exposure-blanket/) | 188 g | Fits | Fits, not with 20 % kept back | Too heavy |
| [Communications, light](modules/communications-light/) | 164 g | Fits | Fits | Fits, not with 20 % kept back |
| [Communications, standard](modules/communications-standard/) | 228 g | Fits, not with 20 % kept back | Fits, not with 20 % kept back | Too heavy |
| [Flotation, light](modules/flotation-light/) | 238 g | Fits, not with 20 % kept back | Fits, not with 20 % kept back | Too heavy |
| [Overdose response, light](modules/overdose-response-light/) | 134 g | Fits | Fits | Fits, not with 20 % kept back |
| [Overdose response, standard](modules/overdose-response-standard/) | 170 g | Fits | Fits | Fits, not with 20 % kept back |

The other 10 drones in [spec/drones.json](spec/drones.json) carry every module here, by weight alone. Simulated: nothing has been weighed or flown.
<!-- drones:end -->

There is one module body, 128 g empty with its pouch. A module here is a set of contents for it, so loaded mass is 128 g plus the contents. A drone's room is the maker's limit minus the mount that holds the module: 276 g on the Skydio X10 (385 g limit, 109 g saddle). Each limit and where it comes from is in [spec/drones.json](spec/drones.json), which matches [`cad/DRONE-FIT.md`](https://github.com/Sarthak-bit-coder/aegis-explorer/blob/b91808a/cad/DRONE-FIT.md) in aegis-explorer. One drone carries one module.

"Fits, not with 20 % kept back" means it is under the limit but over 80 % of it, so plan a lighter load for a first flight.

We also designed a full flotation aid with 222 g of contents. At 350 g loaded it is over the X10's 276 g room, so it is not listed. Larger drones could carry it by weight alone.

**Tag.** The reference build reads an NTAG215 tag with a PN532 reader. That tag can be cloned, so the signed approval, checked by the module itself, is the real lock. NTAG 424 DNA is a roadmap upgrade.

## Add a module

1. Copy `modules/cold-exposure-blanket/module.json` into a new folder in `modules/` and change it.
2. Run `node check.mjs --write`. It needs Node 20 or newer and nothing else. It says what to fix, then makes the drone table.
3. Open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Add a drone

Add it to `spec/drones.json` with a link to the maker's own weight figures, then run `node check.mjs --write`. Every table updates.

## Licence

Code is MIT. Module designs are CERN-OHL-P-2.0. Both let anyone use, change and sell them. See [LICENSE](LICENSE).

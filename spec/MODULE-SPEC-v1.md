# Aegis Module Spec, version 1

An open standard for a swappable emergency module that a drone carries to a person. It covers what every module must have so that any dock and any drone with an Aegis bracket can check it, load it and release it safely. Hardware is CERN-OHL-P, code is MIT.

**Status: draft, bench design.** Nothing here has flown and no mass has been weighed. "Must" means a dock refuses the module otherwise.

## Why a separate standard
| Existing work | What it covers | What it leaves out |
|---|---|---|
| [Picatinny CLIK](https://aal.mil/assets/files/pdf/picatinny-clik-design-standard.pdf) (US Army), with the smaller sUPI | Mount, power, network and arming for lethal payloads on military drones | Civilian medical stock, expiry, agency rules |
| [Mod Payload](https://www.jhuapl.edu/news/news-releases/250805-mod-payload) (US Department of Defense) | Modular payloads for small unmanned systems | The same |
| [MAVLink-Military](https://dronecode.org/kicking-off-the-new-mavlink-military-working-group-in-washington-d-c/) (Dronecode, draft) | Messages for controlling and arming a payload | What a civilian agency checks before takeoff |
| Maker attachments (Skydio, DJI) | One maker's drones | The same module on another maker's drone |

We found no open standard for civilian emergency modules in our searches (December 2026). That is a search result, not proof that none exists.

Aegis adds the part between the shelf and takeoff: a passport that travels with the module, a check against the exact drone it is about to fly on, and a release that one named person approved once.

## 1. Levels
| Level | Needs | Good for |
|---|---|---|
| 1 Definition | A valid JSON definition (section 3) | The app and the simulator |
| 2 Bench | Level 1, the shared shell and rail, a passport tag, its mass weighed within 15 g of the passport | A dock on a bench |
| 3 Release | Level 2, its own latch and its own check of the signed approval (section 5) | A release test |

No module has passed level 2 yet. Every module in this repo is level 1.

## 2. Mechanical and power
- Uses the shared shell, rail and catch. Dimensions come from [`src/params.js`](https://github.com/Sarthak-bit-coder/aegis-explorer/blob/master/src/params.js) and the printable files in the main repo, not from this page, so they cannot drift.
- The dock charges it through the pogo pads at 5 V. The module must be safe with the pads dead.
- Total mass means shell, electronics and contents. It must be under the limit of the drone it is loaded on: 315 g for the Skydio X10 and 174 g for the DJI Matrice 4TD, after the bracket ([`drones.json`](drones.json)). The first comes from Skydio's attachment limit, the second from DJI's published takeoff margin. Both are untested.
- Aim for under 174 g so every listed drone can carry it. Offer a light and a standard kit when one weight cannot do both jobs, and say what the light one leaves out.

## 3. Definition
One JSON file, `module.json`. [`modules/cold-exposure-blanket`](../modules/cold-exposure-blanket/module.json) is a working example, and `node check.mjs` checks yours.

| Field | Required | Rule |
|---|---|---|
| `spec` | no | `1` |
| `type` | yes | Three capital letters |
| `name` | yes | At least 3 characters |
| `keywords` | yes | Two or more, 3 to 30 lowercase letters, none owned by another module |
| `research` | yes | One honest line on why it helps and what is unverified |
| `payloadG` | yes | 1 to 300, and the loaded module must be under the strongest drone's limit |
| `kit` | no | `light` or `standard`. A label only |
| `reference` | no | A public article title |
| `replaces` | when the dock is full | The passport it swaps out |
| `modules[]` | yes | Passports, below |

## 4. Passport
The record each physical module carries on its tag.

| Field | Required | Rule | Can an agency relax it? |
|---|---|---|---|
| `id` | yes | `TYPE-NN` | no |
| `expires` | yes | `YYYY-MM`, good through the last day of that month | yes, to a logged warning |
| `charge` | yes | 0 to 100. Default minimum 50 | yes, to a logged warning, down to a floor |
| grams | yes | Weighed again by the dock, must match within 15 g | **no** |
| seated | yes | Read from the seat switch | **no** |
| `lot`, `agency` | no, but the fleet page warns without them | Up to 40 plain characters | n/a |

The tag should be one that proves it is not a copy (NTAG 424 DNA). A plain tag can be cloned; it names a module but does not prove it.

## 5. Release
1. A named person approves one module, on one drone, for one incident. The approval is signed, lasts at most 10 minutes and works once.
2. The dock checks the passport, tag, weight and approval, in that order, and stops at the first problem.
3. The module checks the signature **itself**, then starts its own timer (1 to 300 s).
4. The latch is closed by default. It stays closed, or closes, when the timer ends, the battery is low, or the message does not check out. Losing the dock or the link never opens it.

Messages are in [`firmware/PROTOCOL.md`](https://github.com/Sarthak-bit-coder/aegis-explorer/blob/37236b2/firmware/PROTOCOL.md) and refusal codes in [`firmware/reason-codes.json`](https://github.com/Sarthak-bit-coder/aegis-explorer/blob/37236b2/firmware/reason-codes.json).

## 6. Not allowed
Weapons, irritants, anything meant to hurt or restrain a person, and surveillance payloads. Medical contents need a medical director before any real use.

## 7. Sharing a module
A definition in `modules/` also needs these. A private one does not.

| Field | Rule |
|---|---|
| `author` | Your GitHub username |
| `license` | `CERN-OHL-P-2.0` |
| `contents` | 1 to 12 items, so a reviewer can see what is inside |
| `lot`, `agency` in each passport | Made-up ones for a design |

In this repo a light and a standard kit share a `type`, its passports have different ids, and no two different types share a keyword. `replaces` is not needed here. An app with a full dock asks for it. The weight class (`light` fits every listed drone, `standard` fits only the stronger one) is worked out from the mass, never typed in. Being listed means level 1 only: the numbers fit. It does not mean anyone has built, tested or approved the module.

## 8. Versions
Adding an optional field keeps version 1. Removing a field, changing what one means or loosening a "must" is version 2. A dock refuses a version it does not know.

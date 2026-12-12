# Aegis Module Spec, version 1

A draft open specification for a swappable emergency module that a drone carries to a person. It covers what every module must have so that any dock and any drone with an Aegis bracket can check it, load it and release it safely. Hardware is CERN-OHL-P, code is MIT.

**Status: draft, design on paper.** Nothing here has been built, weighed or flown. Section 9 says which parts are real and which are simulated. "Must" means a dock refuses the module otherwise.

## Why a separate standard
| Existing work | What it covers | What it leaves out |
|---|---|---|
| [Picatinny CLIK](https://aal.mil/assets/files/pdf/picatinny-clik-design-standard.pdf) (US Army), with the smaller sUPI | Mount, power, network and arming for lethal payloads on military drones | Civilian medical stock, expiry, agency rules |
| [Mod Payload](https://www.jhuapl.edu/news/news-releases/250805-mod-payload) (US Department of Defense) | Modular payloads for small unmanned systems | The same |
| [MAVLink-Military](https://dronecode.org/kicking-off-the-new-mavlink-military-working-group-in-washington-d-c/) (Dronecode, draft) | Messages for controlling and arming a payload | What a civilian agency checks before takeoff |
| [Pixhawk DS-014](https://github.com/pixhawk/Pixhawk-Standards) (drone payload connector and interface), [IEEE 1937.1](https://standards.ieee.org/ieee/1937.1/6178/) (payload interface), the DRONERESPONDERS Payload Working Group | Connectors and interfaces, and public safety payload needs | A per-module record of expiry, charge and mass, and a release gated on one approval |
| Maker attachments (Skydio, DJI), BRINC and Motorola public safety systems | One maker's drones, or one vendor's whole system | The same module on another maker's drone, and an open definition anyone can build |

Loading a module automatically, choosing one by call type, and reading an ID from a module are already done in other products and patents. We do not claim them. We use the standards above where they apply. What this spec adds is one combination: before takeoff the dock checks expiry, charge, mass and seat, and the module's own electronics open the latch only inside a one-time window that a person approved for one module, one drone and one incident. That is a design claim on paper, not a tested one, and we have not checked every product.

The Aegis part sits between the shelf and takeoff: a passport that travels with the module, a check against the exact drone it is about to fly on, and a release that one named person approved once.

## 1. Levels
| Level | Needs | Good for |
|---|---|---|
| 1 Definition | A valid JSON definition (section 3) | The app and the simulator |
| 2 Bench | Level 1, the shared module body and drone mount, a passport tag, its mass weighed within 15 g of the passport | A dock on a bench |
| 3 Release | Level 2, its own latch and its own check of the signed approval (section 5) | A release test |

No module has passed level 2 yet. Every module in this repo is level 1.

## 2. Mechanical and power
- Uses the shared module body: tub, lid, two M5 studs and the latch on the drone mount. Dimensions come from the CAD files in [`cad/`](https://github.com/Sarthak-bit-coder/aegis-explorer/tree/b91808a/cad) in the main repo, not from this page, so they cannot drift.
- The dock charges it through the charge contacts at 5 V. The module must be safe with the pads dead.
- There is one module design for every drone, and a drone carries one module. Empty it is 128 g (worked out from a slicer and a part list, not weighed). Contents are added to that.
- Total mass means module and contents. It must be under the room a drone has left after the mount that holds the module: 276 g for the Skydio X10 (385 g attachment limit, 109 g mount), 258 g for the Autel EVO Max 4T and 178 g for the DJI Matrice 30T. [`drones.json`](drones.json) lists 13 drones with each limit, mount and source, and matches [`cad/DRONE-FIT.md`](https://github.com/Sarthak-bit-coder/aegis-explorer/blob/b91808a/cad/DRONE-FIT.md) in the main repo. The figures come from the makers' or dealers' published limits, two are marked unconfirmed, and none is tested. Plan on keeping 20 % of the maker's limit unused; the per-module tables show whether a module still fits with that reserve.
- A smaller payload leaves more spare weight. `kit` (light or standard) only labels how much the contents are. It never changes the module or a check.

## 3. Definition
One JSON file, `module.json`. [`modules/cold-exposure-blanket`](../modules/cold-exposure-blanket/module.json) is a working example, and `node check.mjs` checks yours.

| Field | Required | Rule |
|---|---|---|
| `spec` | yes | `1` |
| `type` | yes | Three capital letters |
| `name` | yes | 3 to 60 characters |
| `keywords` | yes | Two or more, each 3 to 30 lowercase letters or spaces, none owned by another module |
| `research` | yes | One honest line, 10 to 400 characters, on why it helps and what is unverified |
| `payloadG` | yes | 1 to 300. The drone table shows which drones can carry the loaded module |
| `kit` | no | `light` or `standard`. A label for how much the contents are. The module is the same |
| `reference` | no | A public article title, not a link |
| `replaces` | when the dock is full | The passport it swaps out |
| `modules[]` | yes | Passports, below |

Text fields must not contain links, images or HTML, because they are copied into the pages.

## 4. Passport
The record each physical module carries on its tag. `module.json` holds `id`, `expires`, `charge`, `lot` and `agency`. The dock measures grams and seated itself, so they are never typed in.

| Field | Required | Rule | Can an agency relax it? |
|---|---|---|---|
| `id` | yes | `TYPE-NN` | no |
| `expires` | yes | `YYYY-MM`, good through the last day of that month | yes, to a logged warning |
| `charge` | yes | 0 to 100. Default minimum 50 | yes, to a logged warning, down to a floor |
| grams | yes | Weighed again by the dock, must match within 15 g | **no** |
| seated | yes | Read from the seat switch | **no** |
| `lot`, `agency` | no, but the fleet page warns without them | Up to 40 plain characters | n/a |

**The tag is a label, not a lock.** The reference build uses an NTAG215 tag read by a PN532 reader, chosen for cost. That tag can be read, copied and rewritten, so an attacker can clone it or edit its expiry and charge. A dock must not treat a tag as proof that a module is genuine or in date. The lock is the signed approval, which the module checks itself with a key that is never on the tag (section 5), together with the mass check and the seat switch. A cloned tag can at most make the dock's early checks pass; it cannot release a module. Roadmap: move to NTAG 424 DNA, which signs each read, so the dock can tell a copy from the original. Until then the tag's expiry and charge are advisory, and a dock should take them from the module over the signed link when that exists (not built). If the tag is NTAG215, set its lock bits and password protection when it is written. That slows a casual rewrite and does not stop a determined one.

## 5. Release
This section is a design. Steps 1 to 4 are simulated in the bench relay and unit tests, and have not run on hardware (section 9). The level 3 requirements below are not built.

1. A named person approves one module, on one drone, for one incident. The approval is signed, lasts at most 10 minutes and works once.
2. The dock checks the passport, tag, weight and approval, in that order, and stops at the first problem.
3. The module checks the signature **itself**, then starts its own timer (1 to 300 s).
4. The latch is closed by default. It stays closed, or closes, when the timer ends, the battery is low, or the message does not check out. Losing the dock or the link never opens it.

**What "signed" means in the current draft.** The approval is an HMAC-SHA256 tag over a JSON message, made by a relay after the officer signs in. The dock and the module hold the same secret key. So the signature proves a key holder made the message. It does not prove which officer did, and anyone who extracts the key from a dock or a module can forge approvals. Section 10 lists what must change before level 3.

**Required for level 3** (a module that does not do these is not level 3):
- **Freshness without a clock.** The module has no clock, so it cannot read `exp`. Instead it makes a random 128-bit challenge when asked, the approval must contain that challenge, and the module accepts it once and then discards it. The challenge is also dropped on reboot or after the module's own 10 minute timer. Without this, an approval that was captured and never used could be played to the module any time later.
- **Binding.** The signed message names the module's unique id, the drone, the incident, a key id, the protocol version and the window. The module refuses a message for any other module id. It must not trust the drone field it is told by the dock.
- **Key per module.** Each module holds its own key, derived from a master key and its serial number, so taking one module apart does not forge approvals for the others. The master key stays with the approving service. Roadmap: Ed25519 signatures, so modules and docks hold only public keys.
- **Constant-time compare** of the signature, checked before the message is parsed, and the key stored with flash encryption and secure boot turned on.

Messages are in [`firmware/PROTOCOL.md`](https://github.com/Sarthak-bit-coder/aegis-explorer/blob/37236b2/firmware/PROTOCOL.md) and refusal codes in [`firmware/reason-codes.json`](https://github.com/Sarthak-bit-coder/aegis-explorer/blob/37236b2/firmware/reason-codes.json). That version of the protocol still uses the `iat` counter and the old weight limits. It is behind this page.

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

In this repo a light and a standard set of contents share a `type`, its passports have different ids, and no two different types share a keyword. `replaces` is not needed here. An app with a full dock asks for it. Which drones can carry a module is worked out from its mass in the drone table, never typed in. Being listed means level 1 only: the numbers fit. It does not mean anyone has built, tested or approved the module.

## 8. Versions
Adding an optional field keeps version 1. Removing a field, changing what one means or loosening a "must" is version 2. A dock refuses a version it does not know.

## 9. What is real and what is simulated
| Part | Status |
|---|---|
| Module definitions, `check.mjs` and its tests, the drone table | **Real** and checked by tests on every pull request. The masses in them are worked out, not measured |
| 3D design of the module and mount | **Real** CAD files in the main repo. Not printed |
| Module mass, drone limits | **Worked out** from a slicer, a part list and the makers' published figures. Not weighed, not tested |
| Dock, module electronics, latch | **On paper.** Nothing is ordered, wired or built |
| Firmware | Builds, and runs against **simulated** docks and modules. Not on real hardware |
| Approval signing and the module's own check | **Simulated** (bench relay and unit tests). Level 3 needs the changes in section 5 |
| Officer app, call suggestions | **Simulated.** Calls are made up. The AI only suggests. A person approves every release |
| NFC tag read | **Planned.** No tag has been read by a real reader yet |
| Flight with a module | **None** |

## 10. Threat model and known gaps
Assumed attacker: someone with a radio near the dock or drone, someone who steals or clones a tag, someone who buys a module and takes it apart, someone who steals a captured approval, or a person with a valid sign-in who should not release. Not covered: a compromised approving service (see below), physical force, and a drone that is itself compromised.

| Threat | Draft v1 today | Needed |
|---|---|---|
| **Replay** of an approval | The module remembers the newest `iat` and refuses older. It cannot read `exp`, so an approval captured and held back stays valid until a newer one is used. The dock also keeps seen nonces | Module-made challenge (section 5), so an approval works once, on one module, soon after it was asked for |
| **Forgery** | One shared HMAC key in every dock and module. One extracted key forges everything | Key per module, flash encryption, secure boot, later Ed25519 |
| **Insider or stolen sign-in** | The relay signs for any signed-in officer, so the relay is the real approver. A hacked relay or a stolen sign-in can approve | Approval signed on the officer's own device (for example a hardware security key), agency role list, an audit log the officer cannot edit, a second person for a high-risk module |
| **Clone** of the NFC tag | NTAG215 is copyable and rewritable | Tag is only a label. Lock is the signed approval, mass and seat. Roadmap NTAG 424 DNA |
| **Downgrade** | A dock refuses an unknown `v`, but nothing stops it accepting an old one, or a plain tag where a signed one is expected | Dock pins a minimum version and a minimum tag type, and refuses to go back. The version sits inside the signed message |
| **Policy tampering** | The `policy` message that relaxes expiry or charge to a warning is not signed in the draft | Sign it with the agency key and log every change. Mass and seat can never be relaxed |
| **Expiry and clock** | The dock takes time from NTP, which can be spoofed. A 30 s skew allowance makes an approval last up to 10 min 30 s | Signed time from the approving service, or NTS. Count skew inside the 10 minute limit |
| **Key rotation and revocation** | None. The key is set by hand | Key id in every message, two keys accepted for a short overlap, a signed revocation list the dock checks |
| **Link attack** (Bluetooth, Wi-Fi) | The link is not encrypted in the draft. Signatures stop forged messages, not jamming or eavesdropping | Encrypt and pair the module link. Jamming only keeps the latch closed |
| **Swap after check** | Mass and passport are checked, then the module is released. A module could be changed between | Module id and a fresh challenge tied to the same step as the weighing |
| **Wrong drone** | The drone id comes from dock configuration | Module and mount report the drone they are fixed to, or the officer confirms it |

Fail-safe behaviour (closed latch on any fault, low battery or lost link) is a design rule, and no hardware test of it exists yet.

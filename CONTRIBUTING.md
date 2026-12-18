# Contributing

Thank you for helping. You can add a module, add a drone, or correct a number.

## Rules for a module
- It follows [Module Spec v1](spec/MODULE-SPEC-v1.md) and `node check.mjs` passes.
- It is not a weapon, an irritant, a restraint or a surveillance payload.
- Its contents are complete, and any mass you did not weigh says "estimate".
- Its research line says what is unverified.
- Say whether each claim is real (built, measured, or checked by a test) or simulated. Do not call anything "first" or "only", and do not say built, weighed, tested or flown until it is.
- You made it or have the right to share it.
- It has no real patient, agency or officer details. Everything here is public.

Nothing may ask a dock to skip its checks or release a module without a person's signed approval.

## Rules for a drone
Use the maker's own published figures and link to them. `makerLimitG` is the smaller of the takeoff margin and the maker's attachment limit. `saddle` is `x10`, `matrice4` or `universal`. `mountG` is the saddle that holds the module (105 g for the X10 saddle, 117 g for the universal saddle). Say how you got the limit in `basis`, and mark it `"confirmed": false` if you are not sure. A drone with no room left for the 136 g module goes in `tooSmall`.

## What happens next
GitHub runs the check on your pull request. A team member reads it and merges it. Being listed means the numbers fit. It is not a safety or medical approval.

By contributing you agree to share code under MIT and designs under CERN-OHL-P-2.0.

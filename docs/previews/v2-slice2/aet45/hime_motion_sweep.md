# AET-45 hime motion test: stiffness sweep (stopped, needs a decision)

Harness: `tools/parity/V2LookRender.cs` motion mode, nobleHime, yaw + nod clip then settle hold.
Bar: hold drift p90 <= 5 mm, end drift p90 <= 10 mm, no nodes inside the head, stretch < 1 %, frames look natural.

| Run | Gravity cancel | Shape fade power | Tip floor | Other | Hold p90 mm | End p90 mm | Frames |
|---|---|---|---|---|---|---|---|
| m3 | 0 | default | 0 | | 45 | - | natural, but sags |
| settle 3 s | 1 | default | 0 | | 0 | 124 | flails |
| fade 0.5 | 1 | 0.5 | 0 | | - | 31 | dry run |
| fade 0.25 | 1 | 0.25 | 0 | | - | 25 | dry run |
| gstiff | 1 | default | 0 | global stiffness 0.16 | - | 151 | dry run |
| lstiff | 1 | default | 0 | local stiffness 0.12 | - | 170 | dry run |
| floor 0.2 | 1 | default | 0.2 | | 1.2 | 8.2 | dry run |
| floor 0.4 | 1 | default | 0.4 | | 1.2 | 4.6 | dry run |
| floor 0.3 + fade 0.5 | 1 | 0.5 | 0.3 | | 1.2 | 3.2 | dry run |
| himeMotion4 (full frames) | 1 | default | 0.3 | | 1.2 | 5.9 | NOT natural: hair flung over the face at 0.8, 1.2 and 3.6 s |
| ms4_g0_floor05 | 0 | default | 0.5 | | 18.6 | 19.0 | - |
| ms4_g0_floor08 | 0 | default | 0.8 | | 15.9 | 15.6 | - |
| ms4_g0_floor03_f05 | 0 | 0.5 | 0.3 | | 18.2 | 18.1 | - |

Stretch stayed at or below 0.0004. "Most nodes inside the head on one step" is 1 in every run (the head SDF collider works).

## Why no setting passes

- With gravity cancelled (weightless hair) the hold is perfect, but nothing pulls the hair back down after a fast turn. The new tip floor brings the numbers in, but the frames still look like hair in zero gravity.
- With gravity on, the hair looks natural, but the rest shape is not the gravity balance point, so it sags 16 to 45 mm at hold. Stiffer shape springs only reduce the sag.

## Proposed fix (needs Jaycee's OK; it is a new solver step)

Inverse statics: before simulation, shift each node's shape target so that the authored rest pose is the gravity equilibrium (target = rest + the spring offset that cancels gravity at rest). Gravity then stays on (natural motion), and the hold drift should go to about 0 without weightless flailing. TS and C# would both change, and hime presets would stay byte-identical (it only touches the solver, not the compiled mesh).

New in this change (kept, off by default): `ShapeTipFloor` / `shapeTipFloor` (shape stiffness never fades below this share at the tip), plus the `SC_V2_MOTION_SETTLE` and `SC_V2_MOTION_TIPFLOOR` harness overrides.

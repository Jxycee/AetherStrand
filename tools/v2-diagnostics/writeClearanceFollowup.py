"""Archive the local-clearance correction separately from the original M1 evidence."""
import json
import pathlib
import shutil

root = pathlib.Path(__file__).resolve().parents[2]
work = root / 'work/guide-authoring'
dest = root / 'docs/v2-split/reviews/real-head-clearance-followup'
dest.mkdir(parents=True, exist_ok=True)
read = lambda p: json.loads(p.read_text(encoding='utf-8-sig'))
for name in ('audit-plateau.json', 'evaluator-hash.json', 'legacy-ts.txt', 'legacy-cs.json', 'focused-tests.txt',
             'hime-continuity.json', 'hime-stages.json', 'locks-continuity.json', 'locks-stages.json',
             'hime-fixed-continuity.json', 'hime-fixed-1-continuity.json', 'hime-fixed-1-stages.json',
             'hime-fixed-2-continuity.json', 'hime-fixed-2-stages.json'):
    shutil.copyfile(work / name, dest / name)
lines = ['# Real-head clearance follow-up (Dec 3)', '',
         'After M1, stage tracing found a defect in the new final projector. A hime child descended smoothly through its hem at y = −0.6, but the final pass moved its endpoint upward to y = −0.416248. The worst 177.88° frame turn followed a 179.04° curve reversal. That was a geometry error introduced by this work, not a shading-frame problem.', '',
         'The local Newton correction already cleared the body capsule, reaching distance 0.010000999897 at margin 0.01 and numerical target 0.010001. The 2^-30 coordinate query lattice then produced a plateau about 1e-10 below the extra numerical target. The solver discarded that valid local point and searched the distant head grid. The fallback moved the tip by about 0.184 preset units (63 mm on this fit), rather than the required micrometre-scale adjustment.', '',
         'The TS and C# projector now accept a verified local result within one query-lattice cell diagonal of the numerical target, always at least the original margin. The float-storage cushion remains about 1e-6 units; its rounding allowance is only 1.61e-9 units. **No physical clearance, scorer guard, threshold, style parameter, feature or count was changed.** A generic body-capsule test with 64 orientations fails before this correction and passes after it; both runtimes also exercise it in parity.', '',
         '## Fixed preset measurements', '',
         'Every case below still has **zero raw inside vertices, zero scorer pushes and zero push p95**. “Before” here means M1 commit `429e8da`, not the old analytic baseline. Scores and complete per-view terms are archived with the fixed evaluator calls.', '',
         '| Preset | Seed | M1 Bishop ° → corrected | Corrected guards |', '|---|---:|---:|---|']
before = read(root / 'docs/v2-split/reviews/real-head-collision/frozen-after.json')
oldlocks = read(root / 'docs/v2-split/reviews/real-head-collision/locks-after.json')
for style in ('undercutFade', 'undercutLocks', 'nobleHime'):
    score = read(work / f'score-plateau/{style}.json')
    shutil.copyfile(work / f'score-plateau/{style}.json', dest / f'score-{style}.json')
    shutil.copyfile(work / f'parity-{style}.txt', dest / f'parity-{style}.txt')
    shutil.copyfile(work / f'check-a-{style}/calibration.json', dest / f'check-a-{style}.json')
    native = root / f'work/unity-results/m1-plateau-{style}'
    for file in ('result.json', f'm1-plateau-{style}_look.json', f'm1-plateau-{style}_outline.json'):
        shutil.copyfile(native / file, dest / f'{style}-{file}')
    for i, seed in enumerate(score['seeds']):
        old = oldlocks['seeds'][i]['guards'] if style == 'undercutLocks' else before['guards'][style][i]
        g = seed['guards']
        lines.append(f"| {style} | {seed['seed']} | {old['measurements']['bishopStep']:.6f} → {g['measurements']['bishopStep']:.6f} | {'PASS' if g['pass'] else '; '.join(g['reasons'])} |")
lines += ['',
          'The first hime seed now passes every frozen guard. Two hime seeds still fail Bishop; the fade and locks retain their earlier failures. Tracing those two remaining hime cases shows smooth generated children becoming sharply bent during the **legacy layer stack**, before push-out; their worst tangent turns are 94.76° and 115.48°. This is separate from the corrected final-projector reversal. Explicit paths with continuous authored layers can bypass that legacy shaper without forcing all styles to use a new global rule.', '',
          '## Native inspection and checks', '',
          'All three presets were recaptured in Unity 6000.6.5f1 on the same rig, front / 3/4 / side / back, source tree `8a45b2ebc7ab2fd9183eb7b1802893f19b6d28d3`. All twelve view pairs were inspected, including a final sheet check. The hime endpoint defect is corrected, but its overall shoulder band and ragged ends remain. The locks back/crown remain patchy. This is not declared a visual style fix.', '',
          '[Locks comparison](../../previews/v2-slice2/guide-m1-clearance-followup/undercutLocks.png) · [Fade comparison](../../previews/v2-slice2/guide-m1-clearance-followup/undercutFade.png) · [Hime comparison](../../previews/v2-slice2/guide-m1-clearance-followup/nobleHime.png)', '',
          'Locks and fade 3/4, side and back PNGs are byte-identical to M1. Their front PNGs differ slightly without a visible silhouette change. Hime differs in all views. Native compile times observed: locks 1.015 s, fade 1.402 s, hime 10.479 s, all five LODs; cold imports and export/capture time are additional. The earlier hime capture reported 20.308 s, but the subsequent byte-neutral finite-band optimization also lies between those timings, so the entire speed gain is not attributed to this correction.', '',
          'Focused collision/mesh tests: 10 pass. Float32 parity: all three presets, all five LODs and the new local-clearance fixture pass. Legacy TS and C# original inputs remain byte-identical across all twenty LODs. Check A passes all twelve views with unchanged thresholds. Native JSON semantics were unchanged by this correction; M1’s native flag tests remain applicable. Frozen evaluator SHA remains `2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b` and tools/scorer has no source changes.', '',
          '[Evidence archive](../reviews/real-head-clearance-followup/). [Iteration review and the change in authoring approach](iteration-review-dec3.md). The separate guide-profile prototype is ongoing and is not represented as part of these native captures.', '']
(root / 'docs/v2-split/decisions/real-head-clearance-followup.md').write_text('\n'.join(lines).rstrip() + '\n', encoding='utf-8')

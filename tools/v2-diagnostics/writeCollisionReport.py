"""Package fixed M1 measurements. Does not execute or modify the frozen evaluator."""
import hashlib
import json
import pathlib
import shutil

ROOT = pathlib.Path(__file__).resolve().parents[2]
WORK = ROOT / 'work/guide-m1'
VERIFY = WORK / 'final-verification'
DEST = ROOT / 'docs/v2-split/reviews/real-head-collision'
DEST.mkdir(parents=True, exist_ok=True)


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def copy(source, name):
    shutil.copyfile(source, DEST / name)


for phase in ('before', 'after'):
    copy(WORK / f'audit-{phase}.json', f'audit-{phase}.json')
    copy(VERIFY / f'frozen-{phase}/score.json', f'frozen-{phase}.json')
    copy(VERIFY / f'score-{phase}/undercutLocks.json', f'locks-{phase}.json')
for name in ('focused-tests.txt', 'frozen-tests.txt', 'legacy-ts.txt', 'legacy-cs-result.txt',
             'evaluator-hash.json', 'baseline-evaluator-hash.json', 'compiler-policy.json',
             'legacy-cs-before.json', 'legacy-final-runtime.json', 'custom-pre-serialization.json',
             'custom-final-runtime.json'):
    copy(VERIFY / name, name)
styles = ('undercutFade', 'undercutLocks', 'nobleHime')
baseline = ROOT.parent.parent / 'guide-m1-baseline/AetherStrand-v2/work/unity-results'
for style in styles:
    copy(VERIFY / f'parity-final-{style}.txt', f'parity-{style}.txt')
    copy(VERIFY / f'check-a-{style}/calibration.json', f'check-a-{style}.json')
    copy(WORK / f'{style}V2Preset.json.bake.json', f'bake-{style}.json')
    for phase, prefix, directory in (('before', 'm1-before', baseline), ('after', 'm1-final', ROOT / 'work/unity-results')):
        tag = f'{prefix}-{style}'
        for suffix in ('look.json', 'outline.json'):
            copy(directory / tag / f'{tag}_{suffix}', f'{phase}-{style}-{suffix}')
        copy(directory / tag / 'result.json', f'{phase}-{style}-result.json')
copy(ROOT / 'work/unity-results/m1-json-native/serialization-check.json', 'native-json.json')
copy(ROOT / 'work/unity-results/m1-json-native/result.json', 'native-json-result.json')
copy(VERIFY / 'source-inputs.json', 'capture-source-inputs.json')
manifest = {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in (ROOT / name for name in read(VERIFY / 'source-inputs.json'))}
(DEST / 'final-source-inputs.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
audits = {phase: read(WORK / f'audit-{phase}.json')['cases'] for phase in ('before', 'after')}
official = {phase: read(VERIFY / f'frozen-{phase}/score.json') for phase in ('before', 'after')}
locks = {phase: read(VERIFY / f'score-{phase}/undercutLocks.json')['seeds'] for phase in ('before', 'after')}


def guard(phase, style, i):
    return locks[phase][i]['guards'] if style == 'undercutLocks' else official[phase]['guards'][style][i]


def views(phase, style, i):
    return dict(zip(('34', 'front', 'side', 'back'), locks[phase][i]['views'])) if style == 'undercutLocks' else official[phase]['terms'][style][i]['views']


lines = [
    '# Real-head collision: milestone 1 (Dec 3, 2026)', '',
    'Collision acceptance is met: all three presets, at all three seeds, compile with **zero vertices inside Tobin’s real head before scorer push**, and require zero scorer pushes. Legacy meshes are byte-identical in TS and C#, and float32 parity passes. **Hairstyle quality is not accepted:** all after cases fail the untouched Bishop guard; one fade seed also fails two coverage floors. Native renders remain patchy at the locks crown/back and retain the hime shoulder band.', '',
    'Base: `scorer/stop2` (`e9b37ce`). Branch: `codex/guide-m1-real-head`. The AET-45 follow-up was saved separately as `19253bc` (`WIP: not accepted`) on `codex/aet45-shape`; that branch was then left alone. Jaycee explicitly waived the unavailable-Claude coordination blocker. No merge or PR.', '',
    '## Reproduction and corrected diagnosis', '',
    'The first seeds reproduce the reported pushed shares and raw inside counts: fade 0.288972 / 4,906; locks 0.469078 / 2,709; hime 0.145892 / 13,958. Of pushed vertices, the analytic compiler calls 82.58%, 93.62%, and 85.91% clear respectively. “Clear” means at least the preset’s existing collision margin, rather than merely positive SDF.', '',
    'The locks’ reported 2,370 “children” reproduce as **1,982 inner-mass vertices + 388 child vertices**. Only **109** inside vertices are direct children of short locks. Treating every curve with a parent index as a lock child conflates different geometry paths. The hime’s first-seed inside p05 is **−37.722 mm**, not approximately −26 mm, under the bounded frozen query. The complete groups and percentile convention appear below.', '',
    'The source head is open: 136 boundary edges in three loops (64/36/36) and two zero-area faces. An unrestricted closest-feature sign around an open neck is not a signed solid; far long-hair points can acquire meaningless negative signs. The audit deliberately uses the frozen scorer’s 20 mm proximity bound for inside and its 23 mm bound for 3 mm push. Percentiles describe only bounded inside vertices; negative values are penetration depths. Raw audit inside is distinct from scorer guard `inside`, which is measured after its push.', '',
    '## Representation and fit', '',
    'Use a **sparse narrow-band distance grid with retained source triangles for exact near-surface queries**. A cranium-normal height field cannot represent this head’s ear folds, multiple intersections and open-neck/nape boundary reliably. The 3-D representation avoids forcing those surfaces into a single height. Analytic ears, neck and body remain unioned; the real solid replaces cranium/jaw. This is generic binding data: the baker accepts a neutral head mesh and fit, and the compiler never reads a preset or avatar name.', '',
    'Resolution: 0.012 preset units (about 4.0–4.25 mm for this fit), dimensions **70 × 83 × 76**, 441,560 possible nodes, 99,500 stored narrow-band samples. Band 0.06 units; quantization 0.00001 units. X is fastest. Sparse runs and saturated-inside ranges remain numeric JSON arrays. A trilinear lower bound subtracts the half-cell diagonal and quantization error, then exact sealed-triangle distance resolves the near/inside region. This avoids a coarse-grid clearance tax. A source-feature check in the finite band preserves compatibility with the frozen open render mesh sign.', '',
    'For a solid collision volume, the baker welds identical positions, discards only zero-area collision faces and ear-clips the three boundary loops. Render geometry is untouched. Nonconvex caps require ear clipping; a triangle fan was rejected. Runtime source geometry retains original head-metric coordinates and baked fit, so nonuniform inverse fitting cannot change closest-feature pseudonormal signs. Queries enter in preset space and use that stored metric internally. The grid and all authored curve data remain in preset space.', '',
    'The scorer and Unity capture use the same fit samples and function: scale `[0.3329645395, 0.3413320184, 0.3542175889]`, offset `[-0.0006952696, -0.0655902848, 0.0414491333]`, X reflected. The baker reads capture samples directly; equality is tested. Check A passes all twelve native views with its unchanged thresholds. Rebinding requires a new bake for the new head; do not stretch old head data and call that a rebind.', '',
    'Each real-head block adds **1,428,849 bytes**. Final raw file sizes are fade **1,451,157**, locks **1,452,459**, hime **1,450,462 bytes**. This is larger than the hoped-for height field: exact source triangles are retained to avoid losing folds and boundary behavior. It passes the frozen 8 MiB/file and 32 MiB bundle checks. It is about 1.36 MiB added per preset, with no external avatar dependency. The duplicated blocks are identical and numeric/diffable, but still expensive to review; sharing a versioned binding asset is a later format improvement, not hidden in this milestone.', '',
    '`useCustomRealHead` is the outer JsonUtility flag. Explicit false disables the block; an omitted flag with a block enables it, matching other custom blocks. Runtime collision fields are nonserialized and cannot activate a disabled block. Native JsonUtility tests cover absent, false, enabled and poisoned runtime state, plus all five legacy LODs.', '',
    'All collision paths receive the resolved head: root/segment push-out, layer stacking, child sink, inner-mass lay surface, control/vertex minima and final ribbon vertices at every LOD. Root residuals are cleared before becoming pivots; hem-cut vertices are checked again. The projector uses verified clear endpoints and bisection when local Newton steps fail. A 2^-30 coordinate lattice resolves floating-point closest-feature ties; it is far below the data quantum. Existing facing rules are reapplied after deformation; no triangles or visual features are removed to hide intersections.', '',
    '## Fixed-seed before / after', '',
    'Push p95 is in millimetres. Bishop is the maximum adjacent frame-normal turn in degrees. Guard reasons and all terms are copied from the frozen evaluator. Locks use the **frozen fade anchors** as an explicit diagnostic, because the frozen style list has no locks anchor; no anchor was added or retuned.', '',
    '| Preset | Seed | Raw inside before → after | Pushed share before → after | Push p95 mm before → after | Bishop ° before → after | Guards before → after |',
    '|---|---:|---:|---:|---:|---:|---|',
]
for style in styles:
    for i, (before, after) in enumerate(zip(audits['before'][style], audits['after'][style])):
        gb, ga = guard('before', style, i), guard('after', style, i)
        reasons = lambda g: 'PASS' if g['pass'] else '; '.join(g['reasons'])
        lines.append(f"| {style} | {before['seed']} | {before['inside']:,} → {after['inside']} | {before['pushedShare']:.6f} → {after['pushedShare']:.6f} | {before['pushP95mm']:.3f} → {after['pushP95mm']:.3f} | {gb['measurements']['bishopStep']:.3f} → {ga['measurements']['bishopStep']:.3f} | {reasons(gb)} → {reasons(ga)} |")
lines += ['', 'Bishop must be no greater than the corresponding shipped anchor: fade (and the explicit locks diagnostic) **33.694097 / 32.044650 / 34.652262°** for offsets 0/1/2; hime **83.335652 / 88.650412 / 88.789847°**. The compiler now clears the real surface but its resulting adjacent frame turns exceed those anchors. No guard or threshold was relaxed.', '',
          'The fade’s middle seed already failed the front coverage floor before this change. Afterward its front coverage is 0.847181 (<0.895) and 3/4 coverage 0.892151 (<0.902). Every remaining rejection includes Bishop: worst transitions lie on fade/locks **child cards at the cranium**, and hime **child neck/nape or main-guide nape** points. Exact points, normals, roots and card indices are recorded in each audit’s `worstBishop`; collision clearance alone does not establish smooth guide/frame continuity.', '',
          'Frozen aggregate: fade **0.00921860 → 0**, hime **0.28330548 → 0**. Locks diagnostic aggregate is **0 → 0**. Hime detail terms remain disabled by the evaluator’s existing reference-head pixel-size gate; they are not evidence of style acceptance.', '',
          '### Per-view normalized terms', '',
          'Order is outline / tips / flow / lock size. A dash is an evaluator-disabled term. Raw values, unclamped terms, proxy measurements and exact guard measurements remain in the archived JSON.', '',
          '| Preset | Seed | View | Before terms | After terms | Before view score → after |', '|---|---:|---|---|---|---:|']
fmt = lambda d: ' / '.join('—' if d[k] is None else f'{d[k]:.5f}' for k in ('outline', 'tips', 'flow', 'lockSize'))
for style in styles:
    for i, case in enumerate(audits['before'][style]):
        bv, av = views('before', style, i), views('after', style, i)
        for view in ('front', '34', 'side', 'back'):
            lines.append(f"| {style} | {case['seed']} | {view} | {fmt(bv[view]['terms'])} | {fmt(av[view]['terms'])} | {bv[view]['score']:.5f} → {av[view]['score']:.5f} |")
lines += ['', '## Native visual check', '',
          'Codex inspected all four views for all three presets before and after, including a final comparison. These are actual Unity 6000.6.5f1 renders on Jaycee’s PC, not software-raster screenshots. The sheet tool only adds labels outside unchanged 512×512 captures.', '',
          '- **Locks:** front, side and 3/4 show local card shifts, but broad irregular chips and small pointed fringes remain. Crown/back patchiness remains. Baseline native binding already pushed 7,069 vertices out and reported zero remaining penetrations before rendering. Together with only 109 buried direct lock-child vertices, the comparisons do **not** establish buried children as the main cause of the visible back patchiness. It is not fixed by this milestone.',
          '- **Fade:** the shell remains serrated and highlights remain fragmented. Real-head clearance changes local placement without delivering the intended large swept clumps.',
          '- **Hime:** neck is clear in the compiled data; side/back still show the existing shoulder bend, detached-looking horizontal band and ragged ends. Crown and fringe structure remain visually rough. No claim of visual perfection or target likeness.', '',
          '[Locks comparison](../../previews/v2-slice2/guide-m1-real-head/undercutLocks.png) · [Fade comparison](../../previews/v2-slice2/guide-m1-real-head/undercutFade.png) · [Hime comparison](../../previews/v2-slice2/guide-m1-real-head/nobleHime.png)', '',
          'The three final capture results pin source snapshot `7ca427085129003314d06326b837aca32f01656b` and rig SHA-256 `bf387c96dd651de323e8381b507e3c0ee97f1460a07870d86ec189194a98f234`. Later serialization isolation and finite-band query short-circuiting are **byte-neutral for every channel of all twenty shipped LOD meshes** against that capture runtime. The final native JsonUtility check pins snapshot `bb2914743853…`. Capture and final source manifests are archived separately; these are not misrepresented as one tree.', '',
          'Check A minima (hair IoU / silhouette IoU; worst landmark error): locks **0.997207 / 0.999305; 0.000364 px**, fade **0.999272 / 0.999797; 0.000309 px**, hime **0.990098 / 0.995063; 0.000139 px**. Passing Check A means render correspondence, not hairstyle quality.', '',
          'Observed native compile times for all five LODs in the captured build: locks **1.077 s**, fade **1.634 s**, hime **20.308 s**. Hime remains expensive; the subsequent byte-neutral finite-band optimization has not been re-timed natively. Exact near-surface BVH queries are a real runtime/storage cost and need profiling before interactive use.', '',
          '## Validation and reproducibility', '',
          '- New focused tests: **9 passed**; frozen scorer tests: **12 passed**.',
          '- Float32 TS/C# parity: **all three presets, five LODs and shared real-head fixtures pass**. C# builds without warnings/errors.',
          '- Original inputs without a real-head block: **all nine mesh channels × five LODs × four presets byte-identical**, independently in TS and C# against the e9 runtime. TS comparison uses `--jitless` to avoid Node/V8 serialization variation.',
          '- Native JsonUtility flag and runtime-state cases pass, including all five old LODs.',
          '- Frozen compiler policy returns no issues. `git diff e9b37ce -- tools/scorer` is empty. Evaluator hash before and after: `2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b`.',
          '- Same-head rebake is deterministic and deep-equal. Scorer/Unity fit equality is tested. No held-out preset was supplied, no search was run, and `searchReady` stays false.', '',
          'See [diagnostic commands and input contract](../../../tools/v2-diagnostics/README.md). [Archived evidence](../reviews/real-head-collision/) includes complete before/after audit JSON, untouched scorer output, locks diagnostic, all twelve Check A results, native capture metadata, JSON test, parity/test logs, and source manifests.', '',
          '## Full audit tables', '',
          'For every seed, groups include kind totals, region totals and their Cartesian product, including zero-count combinations. Region labels are mutually exclusive anatomical reporting bands only; they never affect compilation or scoring. “<3 mm” follows the frozen push predicate. “Compiler clear” is tested before the scorer fit/push. Depths are min / p05 / p50 / p95 in mm, linearly interpolated among bounded inside vertices.', '']
for phase in ('before', 'after'):
    lines += [f'<details><summary>{phase.title()}: all kinds and regions, all seeds</summary>', '',
              '| Preset | Seed | Group | Count | <3 mm | Inside | Compiler clear | Pushed + compiler clear | Inside depths mm |',
              '|---|---:|---|---:|---:|---:|---:|---:|---|']
    for style in styles:
        for case in audits[phase][style]:
            for key, g in case['groups'].items():
                depths = ' / '.join('—' if v is None else f'{v:.3f}' for v in g['depthMm'].values())
                lines.append(f"| {style} | {case['seed']} | {key} | {g['count']} | {g['within3mm']} | {g['inside']} | {g['compilerClear']} | {g['pushedCompilerClear']} | {depths} |")
    lines += ['', '</details>', '']
report = ROOT / 'docs/v2-split/decisions/real-head-collision.md'
report.parent.mkdir(parents=True, exist_ok=True)
report.write_text('\n'.join(lines).rstrip() + '\n', encoding='utf-8')
print(report)

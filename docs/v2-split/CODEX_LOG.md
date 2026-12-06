# Needs Jaycee

None for the current handoff. Claude posts Codex's Linear updates while the exec session is headless.

# CODEX_LOG — AetherStrand 2.0

Codex lane log for `codex-lane` in `C:\Dev\scratch\AetherStrand-v2-codex`.

### 2026-12-02 · V2 scorer stop 1 · Check A passed

Pinned the compiler and both presets to `df1608b` (Dec 2 handoff fix and verification). The Unity queue ran `V2LookRender.Run` on snapshot tree `b54ed3e3af17` for both styles with LOD0, atlas alpha, scalp paint, and a single 1024 × 1024 sample per pixel. Each TS comparison used the matching Unity capture's matrices. The independent TS landmark measurement matched the avatar-mesh landmark path in Unity.

| Preset | View | Hair IoU ≥ 0.97 | Silhouette IoU ≥ 0.98 | Max landmark error ≤ 2 px |
| --- | --- | ---: | ---: | ---: |
| undercutFade | Front | 0.999155 | 0.999824 | 0.000309 |
| undercutFade | 3/4 | 0.999330 | 0.999842 | 0.000147 |
| undercutFade | Side | 0.999539 | 0.999841 | 0.000249 |
| undercutFade | Back | 0.999549 | 0.999820 | 0.000249 |
| nobleHime | Front | 0.991396 | 0.995849 | 0.000126 |
| nobleHime | 3/4 | 0.991773 | 0.995293 | 0.000077 |
| nobleHime | Side | 0.995854 | 0.997407 | 0.000120 |
| nobleHime | Back | 0.995256 | 0.995416 | 0.000109 |

Both implementations moved 13,751 undercut vertices and 26,742 hime vertices during push-out, with zero skipped in each run. TS paint-mask IoU ranged from 0.99946 to 0.99996 across the eight comparisons.

The first hime pass missed three views. Its lowest hair IoU was 0.93546, and 3,714 TS-only pixels in the front view were concentrated at card edges and tips. Paint and landmark measurements already agreed. Resolving the shader's sharpened coverage at its single-sample midpoint still left 3,406 extra front card pixels. The scratch Unity project forces anisotropic texture filtering, which raises the atlas import's level from 4 to 9. Sampling the elongated atlas footprint before applying the shader's mip boost brought the final front difference to 208 TS-only and 260 Unity-only card pixels. The CPU filter approximates the GPU footprint. Check A used the same Unity mask files and thresholds throughout.

The two jobs exported byte-identical Tobin fit samples, binding surfaces and render geometry including scalp UVs. Frozen files live in `tools/scorer/heads/`. `tools/scorer/cameras/tobin.json` is the hime manifest, whose framing has room for the longer cards. Reports and hair, silhouette, cards and paint overlays are in `work/scorer/stop1/`. The existing outline-gate test passed. Stop 2 awaits the next go-ahead. [Unity texture filtering documentation](https://docs.unity3d.com/jp/current/ScriptReference/Texture-anisoLevel.html)

### 2026-12-03 · Stop 3 approved · Check E remains partial

Jaycee approved Stop 3 at 86b1683 on scorer/stop2. Check E is **partial**: **3/3 reproducible rankings match** using the current metric and ranking order. og4, sl11, og16, og17, hime7 and himeS4 cannot be reproduced as calibrated captures because they predate the atlas/MSAA/filtering pins. The archived-mask ranking diagnostics below are retained; missing capture metadata is not fabricated.

scorer/stop2 remains unmerged, with no PR. Search stays blocked until the held-out preset is frozen. The supplied held-out reference sheets do not constitute a frozen preset. No scorer code, threshold, anchor or frozen evaluator input changed for this approval record.

### 2026-12-03 · Stop 3 · CLI, evaluator protection, bundle, E/F/G

Built on scorer/stop2 from 0b74829. Compiler and both training presets are unchanged in this delivery. Added the Node-native CLI, byte-hash inventory, candidate protection, editable dependency-free bundle and history diagnostics. No term formula, numeric threshold, anchor, camera, head export or existing reference was changed. The only evaluate.ts change adds optional overlays and the existing unweighted dome-normal proxy to the output path.

The CLI prints one JSON line with total, perStyle, terms, guards and evaluatorHash. It writes score.json plus per-seed/view outline, tips, flow and lock-ID PNGs. Timings are deliberately separate in timings.json so the entire score output can repeat bit for bit. Production terms remain bounded; every unclamped term is also reported, including disabled hime detail diagnostics.

Evaluator protection runs before candidate code loads: frozen scorer, references, shared helpers and atlas must match the trusted evaluator, including added/deleted files. Candidate compiler identity reads and known style-name literals are rejected. The expected evaluator hash must be pinned outside the candidate. Frozen evaluator code/inputs are checked again afterward. The separate candidate supplies compiler code and training presets; scoring code and reference data always come from the frozen evaluator. This is an evaluator integrity policy, not an OS sandbox for hostile code.

Jaycee selected the supplied mullet as the next training style after Stop 3. The original image is saved unchanged at tools/hair-blocks/refs/mullet_game_views.png (SHA256 6F7294DFAFA9AA72E30908861267807987C011D7CE27ED2E98285B17E4D899DE). It has no new preset, landmarks or anchors yet, and is not added to styles.json. The two separately supplied layered-fringe sheets are held out. Their raw pixels stay in ignored private storage work/scorer/private-held-out/, outside Git and the search bundle. reference-roles.json fixes their digests: on-head F2E6D4B8BADAE2FDC15B2DCC6894F8966BB761B305A9D86472C0E1AC3EC4E7D0; hair-only E198F1740D9342CD934743797A1A5CE37CF9457E08FAA576797A0B1840069B9D. Search mode requires these private inputs and a supplied frozen held-out preset. No held-out preset has been supplied, so searchReady remains false and search/candidate scoring is blocked. No search or Qualia run occurred.

E: current-metric ordering only. Captures were identified from the pushed og15/og11 sheets and commits f796e0a / 756a5a4. The additional og16-to-og17 front comparison comes from the explicitly positive AET-45 visual review of bdd8dca. The later AET-45 correction about mixed capture framing was read before reporting; the old numeric values are not pass targets. Raw archive source: C:/Dev/scratch/AetherStrand-v2/docs/previews/v2-slice2/work. Copies under work/scorer/stop3/history-inputs/ retain the original manifest/mask bytes. The report records their SHA256 values.

| Historical comparison | Earlier capture | Later capture | Earlier current Outline | Later current Outline | Ranking |
| --- | --- | --- | ---: | ---: | --- |
| undercut front before and after short spike-lock stage | og4 | sl11 | -0.344317281 | -0.343168083 | pass |
| reviewed tighter undercut front silhouette | og16 | og17 | -0.288235388 | -0.196835505 | pass |
| simplified clean-lock hime over earlier hime | hime7 | himeS4 | 0.285370231 | 0.297165897 | pass |

3/3 reproducible archived-mask ranking orders match. E remains partial as calibrated-capture reproduction: og4, sl11, og16, og17, hime7 and himeS4 predate the atlas/MSAA/filtering pins, and their legacy manifests do not record those settings. The strict capture loader rejects them. Their scores above are labelled historical-mask diagnostics, not admitted as calibrated atlas-1 / MSAA-1 inputs. No missing metadata was fabricated and no archived reference/mask was replaced. These captures cannot be reproduced as calibrated inputs from the retained evidence:

- og4: Cannot reproduce as a calibrated capture: Capture requires atlas=1, msaa=1 and anisotropicFiltering=ForceEnable. Recapture missing or incompatible metadata.
- sl11: Cannot reproduce as a calibrated capture: Capture requires atlas=1, msaa=1 and anisotropicFiltering=ForceEnable. Recapture missing or incompatible metadata.
- og16: Cannot reproduce as a calibrated capture: Capture requires atlas=1, msaa=1 and anisotropicFiltering=ForceEnable. Recapture missing or incompatible metadata.
- og17: Cannot reproduce as a calibrated capture: Capture requires atlas=1, msaa=1 and anisotropicFiltering=ForceEnable. Recapture missing or incompatible metadata.
- hime7: Cannot reproduce as a calibrated capture: Capture requires atlas=1, msaa=1 and anisotropicFiltering=ForceEnable. Recapture missing or incompatible metadata.
- himeS4: Cannot reproduce as a calibrated capture: Capture requires atlas=1, msaa=1 and anisotropicFiltering=ForceEnable. Recapture missing or incompatible metadata.

F: **pass**. Two complete runs on Node v22.23.5, one from the checkout and one from the copied bundle with no node_modules. CLI stdout and score.json match byte for byte across both runs. SHA256: 47E5AE2E721AA9A6FD754B330D09717E4C1F9194F618576B39817C4E38FC6899.

| Style | Seed | Checkout seconds | Bundle seconds |
| --- | ---: | ---: | ---: |
| undercutFade | 20261127 | 5.943458600 | 5.879245400 |
| undercutFade | 20261128 | 5.752816900 | 5.763878800 |
| undercutFade | 20261129 | 5.778763300 | 5.733932800 |
| nobleHime | 20261201 | 42.127271400 | 41.718704700 |
| nobleHime | 20261202 | 41.481816000 | 41.301195300 |
| nobleHime | 20261203 | 42.011206200 | 42.193963200 |

Times are local wall-clock measurements including requested PNG/proxy output, not hardware-independent limits. Node 22.23.5 was downloaded as an explicitly authorized portable runtime under work/scorer/node22 and verified against the official archive SHA256. No system install or npm install occurred. The launcher uses built-in TypeScript transformation/module hooks, supported on the documented Node 22.15+ / Node 24 release lines. Node 26 removed the needed transform mode; it is rejected with an actionable message.

Bundle: **57 files**, **10100195 bytes total**, **4488021 bytes largest file**, below the unchanged limits of 200 / 8,388,608 / 33,554,432. Manifest with every file size and SHA256: work/scorer/stop3/release-bundle/bundle-manifest.json. Entry: node tools/scorer/run.mjs score. Held-out raw images are absent from the manifest and payload.

Evaluator SHA256: da65a72389ea1dda808c473a4a2e1c9d50dd6d9e87f31a7e27a79012ebd6fdb8

Unchanged SHA256 tools/scorer/anchors.json: ABFA57ABC938937AD8A2444BAFA3146FD1D4E3A446A82BB88CFAC71BBB5FAA86

Unchanged SHA256 tools/scorer/styles.json: CDAF8AB3126B48F170207F431192C095A3B1D1A7082219E5F9DE1624DC02F44D

Unchanged SHA256 tools/hair-blocks/refs/undercut-fade_tobin_views.flow.json: EA360E507D53CAF15BC7DD2F73230B4645D31A0EF14E1EB555DB7C36B587C47E

G: current compiler/preset scores. Total: **0.017856173**. All per-seed/per-view data and overlays: work/scorer/stop3/release-run1/. Six contact sheets are named STYLE_SEED_sheet.png. The two training styles and their frozen thresholds are unchanged.

| Style | Style score | Seed scores |
| --- | ---: | --- |
| undercutFade | 0.009218601 | 20261127: 0.051255530, 20261128: 0.000000000, 20261129: 0.044755459 |
| nobleHime | 0.283305480 | 20261201: 0.283416279, 20261202: 0.286952467, 20261203: 0.297513390 |

The existing undercut seed 20261128 fails front top coverage < 0.895 and receives score zero. Its reason stays visible. No coverage floor or guard was loosened to raise the baseline score.

| Style | Seed | View | Outline | Tips | Flow | Lock size | Unweighted dome proxy |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| undercutFade | 20261127 | 34 | 0.164795410 | 0.071839417 | 0.000000000 | 0.000000000 | 0.994332155 |
| undercutFade | 20261127 | front | 0.008561284 | 0.182757977 | 0.000000000 | 0.000000000 | 0.994315353 |
| undercutFade | 20261127 | side | 0.000000000 | 0.000000000 | 0.110800387 | 0.000000000 | 0.994757419 |
| undercutFade | 20261127 | back | 0.000000000 | 0.002044110 | 0.290134118 | 0.000000000 | 0.993009094 |
| undercutFade | 20261128 | 34 | 0.206662128 | 0.023065627 | 0.000000000 | 0.000000000 | 0.994386093 |
| undercutFade | 20261128 | front | 0.009475562 | 0.005066503 | 0.000000000 | 0.000000000 | 0.994437965 |
| undercutFade | 20261128 | side | 0.000000000 | 0.000000000 | 0.076031585 | 0.000000000 | 0.994555601 |
| undercutFade | 20261128 | back | 0.000000000 | 0.010948182 | 0.298040462 | 0.000000000 | 0.992997348 |
| undercutFade | 20261129 | 34 | 0.163267804 | 0.128756201 | 0.000000000 | 0.000000000 | 0.994382146 |
| undercutFade | 20261129 | front | 0.000000000 | 0.014415944 | 0.000000000 | 0.000000000 | 0.994377842 |
| undercutFade | 20261129 | side | 0.000000000 | 0.008857455 | 0.124578733 | 0.000000000 | 0.994914591 |
| undercutFade | 20261129 | back | 0.000000000 | 0.000000000 | 0.294774794 | 0.000000000 | 0.993108171 |
| nobleHime | 20261201 | 34 | 0.324970923 | disabled | disabled | disabled | 0.995831109 |
| nobleHime | 20261201 | front | 0.348724686 | disabled | disabled | disabled | 0.996098629 |
| nobleHime | 20261201 | side | 0.145263964 | disabled | disabled | disabled | 0.996472478 |
| nobleHime | 20261201 | back | 0.314705543 | disabled | disabled | disabled | 0.996636108 |
| nobleHime | 20261202 | 34 | 0.328749739 | disabled | disabled | disabled | 0.995878602 |
| nobleHime | 20261202 | front | 0.349764970 | disabled | disabled | disabled | 0.996194142 |
| nobleHime | 20261202 | side | 0.174165727 | disabled | disabled | disabled | 0.996547727 |
| nobleHime | 20261202 | back | 0.295129430 | disabled | disabled | disabled | 0.996727698 |
| nobleHime | 20261203 | 34 | 0.355233115 | disabled | disabled | disabled | 0.995848992 |
| nobleHime | 20261203 | front | 0.389002943 | disabled | disabled | disabled | 0.996092418 |
| nobleHime | 20261203 | side | 0.140892556 | disabled | disabled | disabled | 0.996432673 |
| nobleHime | 20261203 | back | 0.304924945 | disabled | disabled | disabled | 0.996601727 |

Unclamped diagnostics, including hime terms disabled for scoring below 150 reference-head pixels:

| Style | Seed | View | Outline | Tips | Flow | Lock size |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| undercutFade | 20261127 | 34 | 0.164795410 | 0.071839417 | -0.311073443 | -0.919304968 |
| undercutFade | 20261127 | front | 0.008561284 | 0.182757977 | -0.168442999 | -0.647604436 |
| undercutFade | 20261127 | side | -0.060169330 | -0.030110018 | 0.110800387 | -0.309672324 |
| undercutFade | 20261127 | back | -0.646711954 | 0.002044110 | 0.290134118 | -1.545578136 |
| undercutFade | 20261128 | 34 | 0.206662128 | 0.023065627 | -0.281891277 | -0.937532864 |
| undercutFade | 20261128 | front | 0.009475562 | 0.005066503 | -0.179996356 | -0.636505412 |
| undercutFade | 20261128 | side | -0.060460135 | -0.065551389 | 0.076031585 | -0.311902902 |
| undercutFade | 20261128 | back | -0.647685929 | 0.010948182 | 0.298040462 | -1.543549328 |
| undercutFade | 20261129 | 34 | 0.163267804 | 0.128756201 | -0.305962574 | -0.934305872 |
| undercutFade | 20261129 | front | -0.002269188 | 0.014415944 | -0.126819201 | -0.649416672 |
| undercutFade | 20261129 | side | -0.059125293 | 0.008857455 | 0.124578733 | -0.312396552 |
| undercutFade | 20261129 | back | -0.651050237 | -0.020603767 | 0.294774794 | -1.537842461 |
| nobleHime | 20261201 | 34 | 0.324970923 | 0.000000000 | 0.451950367 | -0.021226615 |
| nobleHime | 20261201 | front | 0.348724686 | 0.000000000 | 0.468346075 | -0.123988809 |
| nobleHime | 20261201 | side | 0.145263964 | 0.000000000 | 0.459565024 | -0.520363665 |
| nobleHime | 20261201 | back | 0.314705543 | 0.039309011 | 0.600646997 | -0.384539493 |
| nobleHime | 20261202 | 34 | 0.328749739 | 0.000000000 | 0.450364778 | -0.020316547 |
| nobleHime | 20261202 | front | 0.349764970 | 0.062912592 | 0.494598338 | -0.128224389 |
| nobleHime | 20261202 | side | 0.174165727 | 0.000000000 | 0.450279280 | -0.512202374 |
| nobleHime | 20261202 | back | 0.295129430 | 0.000000000 | 0.591004631 | -0.383073905 |
| nobleHime | 20261203 | 34 | 0.355233115 | 0.000000000 | 0.462312537 | -0.022634754 |
| nobleHime | 20261203 | front | 0.389002943 | 0.000000000 | 0.485130685 | -0.124402256 |
| nobleHime | 20261203 | side | 0.140892556 | 0.000000000 | 0.454427548 | -0.520107698 |
| nobleHime | 20261203 | back | 0.304924945 | 0.019492617 | 0.579262250 | -0.382785868 |

Twelve scorer/protection/bundle tests plus the six existing outline/tip regressions pass (18 total). The bundle test starts its launcher without node_modules, verifies file sizes and matching evaluator hash, and confirms raw held-out references are excluded. Source/compiler/preset changes for new styles were not begun. No merge, PR, installs beyond the authorized portable Node runtime, or Qualia spend. Delivery remains on scorer/stop2 and stops after this report.

### 2026-12-02 · Stops 1 and 2 ready · Front helmet teeth passes

Jaycee accepted D and authorized using the undercut helmet for front-view teeth because its honest outline has no eligible placement beyond 0.4 head units. Only that fixture's base changes. The other three undercut views continue using honest masks, the same 0.4 exclusion, quarter-reference-pixel teeth, filter-only controls and matched-feature invariance checks. The final report explicitly records each teeth fixture's base.

The final full acceptance run passes B, C and revised D with no failures. Front helmet receives 100 teeth at minimum matched-tip distance 0.404632482 head units. Both helmet filter-only control and helmet-plus-teeth score unclamped Tips 0.000000000, and both matched tips retain exactly the same width/depth. The nonempty-placement assertion remains enabled.

| Undercut view | Fixture base | Teeth | Minimum distance, head units | Matched changes | Control Tips | Teeth Tips |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| front | helmet | 100 | 0.404632482 | 0 | 0.000000000 | 0.000000000 |
| 34 | honest | 30 | 0.400147974 | 0 | 0.070876981 | 0.070876981 |
| side | honest | 138 | 0.408140259 | 0 | -0.030110018 | -0.030110018 |
| back | honest | 89 | 0.403454868 | 0 | 0.002044110 | 0.002044110 |

C passes all eight reference-blob margins (smallest loss 0.372727481 >= 0.3), all four enabled teeth cases, all four enabled geometric-ribbon cases and both 3x flood guards. Hime's detail terms remain disabled. D passes all 36 individual Outline/Tips/Lock size gates over three seeds and all views, plus its overall style gate. The overall unclamped wrong-style score remains -0.446403978 <= 0.25. Flow stays in the weighted score and is reported per zone. The prior entry has every per-view/zone value. Exact report comparison confirms the other three undercut fixtures, B, D, all D seeds and the D style aggregation are unchanged from the accepted prior rerun.

All 13 scorer and existing outline/tip regression checks pass. The shared landmark helper now returns plain XYZ points so the scorer has no three dependency. Its older CPU-preview consumer's local annotation now uses ReturnType<typeof headLandmarkPoints>, avoiding a stale THREE.Vector3 declaration. No runtime geometry or rendering changes accompany that type correction.

Anchor SHA256 remains ABFA57ABC938937AD8A2444BAFA3146FD1D4E3A446A82BB88CFAC71BBB5FAA86. Styles/threshold SHA256 remains CDAF8AB3126B48F170207F431192C095A3B1D1A7082219E5F9DE1624DC02F44D. Flow annotation SHA256 remains EA360E507D53CAF15BC7DD2F73230B4645D31A0EF14E1EB555DB7C36B587C47E.

Complete unclamped per-term results, honest results and all overlays are in work/scorer/stop2-final/acceptance.json and its sibling sheets. The teeth and control sheet titles identify the front helmet explicitly. Earlier Check A evidence remains in the Stop 1 entries. No threshold or frozen anchor changed.

Created the requested branch scorer/stop2 from df1608b. The read-only Claude CLI returned its weekly usage limit, so no review was obtained. Logged the required handoff as Linear AET-56 (Cannot reach Claude: V2 scorer stops 1 and 2 review). After reviewing the passing results, Jaycee explicitly answered "Waive Claude review for this commit and push". That waiver applies only to this delivery. Publication is restricted to stops 1 and 2 on scorer/stop2, without a merge or PR. Stop 3 has not started.

### 2026-12-02 · Stop 2 · Jaycee revised D and 0.4 teeth rerun

First reran C/D with the original per-term D gate and teeth farther than LOCK_WINDOW / 2 = 0.4 head units from both members of every matched pair. D failed once more on side Flow 0.255068979 and back Flow 0.434938155. Original results are preserved in work/scorer/stop2-teeth04-original-D/acceptance.json. This triggered Jaycee's explicit authorization to revise D.

Revised D gates Outline, Tips and Lock size individually at <= 0.25 per view, checked for each of the three frozen seed offsets. The overall wrong-style style score must also be <= 0.25. Flow is reported per zone and remains weighted at 0.20 in the overall style score, with no individual Flow gate. Reason: side and back hair genuinely shares direction across styles even with fade excluded. The Linear scorer plan and its Codex prompt now record this rule and reason. No numerical threshold, term weight, anchor, source reference or exclusion annotation was changed.

D uses unclamped normalized terms, equal-weight views, then the three-seed mean minus population standard deviation. It is evaluated before guard suppression so a guard cannot create a trivial zero-score pass. All annotated fade/nape weights are asserted exactly zero for every seed and view.

SHA256 tools/scorer/anchors.json: ABFA57ABC938937AD8A2444BAFA3146FD1D4E3A446A82BB88CFAC71BBB5FAA86

SHA256 tools/scorer/styles.json: CDAF8AB3126B48F170207F431192C095A3B1D1A7082219E5F9DE1624DC02F44D

SHA256 tools/hair-blocks/refs/undercut-fade_tobin_views.flow.json: EA360E507D53CAF15BC7DD2F73230B4645D31A0EF14E1EB555DB7C36B587C47E

Overall wrong-style style score: **-0.446403978**, maximum 0.25.

| Seed | Equal-view score |
| --- | ---: |
| 20261201 | -0.445200205 |
| 20261202 | -0.445905752 |
| 20261203 | -0.446505534 |

| D seed | View | Outline | Tips | Flow, diagnostic | Lock size | Weighted score |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 20261201 | front | -1.206826290 | -0.127087100 | 0.019401578 | -0.683951470 | -0.587070955 |
| 20261201 | 34 | -0.503358236 | 0.000470715 | -0.135690040 | -0.976163011 | -0.398428314 |
| 20261201 | side | -0.385947398 | -0.052248238 | 0.255068979 | -0.319933272 | -0.161116507 |
| 20261201 | back | -1.096572144 | -0.092623157 | 0.434938155 | -1.571083179 | -0.634185044 |
| 20261202 | front | -1.206519467 | -0.147579978 | 0.042417552 | -0.682518283 | -0.587196954 |
| 20261202 | 34 | -0.500239849 | 0.000000090 | -0.142229810 | -0.975873225 | -0.398704532 |
| 20261202 | side | -0.384614898 | -0.065545452 | 0.244105007 | -0.317254418 | -0.165631460 |
| 20261202 | back | -1.088425365 | -0.097319086 | 0.438698446 | -1.572755503 | -0.632090060 |
| 20261203 | front | -1.212741325 | -0.141749795 | 0.044499934 | -0.682158785 | -0.587428683 |
| 20261203 | 34 | -0.504617284 | 0.000142557 | -0.128862108 | -0.976437398 | -0.397640311 |
| 20261203 | side | -0.387842259 | -0.065551389 | 0.234107032 | -0.318271197 | -0.168965471 |
| 20261203 | back | -1.096184045 | -0.097319100 | 0.450074428 | -1.570041827 | -0.631987670 |

| View | Flow zone | Coherence weight | Signed Flow |
| --- | --- | ---: | ---: |
| front | top | 14197.668482991 | -0.084576275 |
| front | sides | 2059.185851142 | 0.736307770 |
| front | back | 0.000000000 | n/a |
| front | fade | 0.000000000 | n/a |
| front | nape | 0.000000000 | n/a |
| 34 | top | 16363.811030384 | -0.265674261 |
| 34 | sides | 3234.369622926 | 0.521945754 |
| 34 | back | 0.000000000 | n/a |
| 34 | fade | 0.000000000 | n/a |
| 34 | nape | 0.000000000 | n/a |
| side | top | 19636.047705436 | 0.093943555 |
| side | sides | 4120.639340756 | 0.450906435 |
| side | back | 3761.025660187 | 0.881730746 |
| side | fade | 0.000000000 | n/a |
| side | nape | 0.000000000 | n/a |
| back | top | 18156.009907717 | 0.444780263 |
| back | sides | 0.000000000 | n/a |
| back | back | 19950.194700594 | 0.425981180 |
| back | fade | 0.000000000 | n/a |
| back | nape | 0.000000000 | n/a |

| Style | View | Reference blob loss >= 0.3 | Reference added pixels | Honest diagnostic blob loss | Honest added pixels |
| --- | --- | ---: | ---: | ---: | ---: |
| undercutFade | front | 1.965331752 | 54432 | 0.881860813 | 64597 |
| undercutFade | 34 | 1.260852251 | 37863 | 0.602070286 | 93378 |
| undercutFade | side | 1.109536355 | 34992 | 0.281824313 | 116783 |
| undercutFade | back | 1.111227307 | 22048 | 0.281603878 | 110803 |
| nobleHime | front | 0.807519598 | 1480 | 0.159275361 | 1652 |
| nobleHime | 34 | 0.835809705 | 1392 | 0.138274650 | 1297 |
| nobleHime | side | 0.901333492 | 1926 | 0.120597841 | 2790 |
| nobleHime | back | 0.372727481 | 315 | 0.038435822 | 941 |

| Style | View | Teeth added | Minimum distance, head units | Matched width/depth changes | Filter-only Tips | Teeth Tips |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| undercutFade | front | 0 | n/a | 0 | 0.182793533 | 0.182793533 |
| undercutFade | 34 | 30 | 0.400147974 | 0 | 0.070876981 | 0.070876981 |
| undercutFade | side | 138 | 0.408140259 | 0 | -0.030110018 | -0.030110018 |
| undercutFade | back | 89 | 0.403454868 | 0 | 0.002044110 | 0.002044110 |
| nobleHime | front | 46 | n/a | 0 | n/a | n/a |
| nobleHime | 34 | 71 | n/a | 0 | n/a | n/a |
| nobleHime | side | 53 | n/a | 0 | n/a | n/a |
| nobleHime | back | 70 | 0.428337059 | 0 | n/a | n/a |

Side teeth now pass: 138 quarter-pixel teeth, minimum matched-tip distance 0.408140259 head units, zero changes to matched width/depth, Tips exactly equal to the filter-only control at -0.030110018. Front has zero eligible placements in the fixture at the required 0.4 exclusion, so the unchanged nonempty-placement assertion fails. No tooth-immunity pass is claimed for front. Other enabled views preserve matched features and do not raise Tips. Hime detail terms remain disabled and diagnostic values are included below.

| Style | View | Lock size honest | Four geometric ribbons |
| --- | --- | ---: | ---: |
| undercutFade | front | -0.647604436 | -0.658792190 |
| undercutFade | 34 | -0.919304968 | -0.940348840 |
| undercutFade | side | -0.309672324 | -0.313142120 |
| undercutFade | back | -1.545578136 | -1.562705811 |
| nobleHime | front | n/a | n/a |
| nobleHime | 34 | n/a | n/a |
| nobleHime | side | n/a | n/a |
| nobleHime | back | n/a | n/a |

| Style | Shipped alpha layers | Flooded alpha layers | Guard reasons |
| --- | ---: | ---: | --- |
| undercutFade | 3.990191396 | 11.945571134 | alpha layers above 2x shipped |
| nobleHime | 14.104651300 | 41.269057756 | alpha layers above 2x shipped |

| Style | View | Case | Outline | Tips | Flow | Lock size |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| undercutFade | front | self | 1.000000000 | 1.000000000 | 0.999999999 | 1.000000000 |
| undercutFade | front | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| undercutFade | front | honest | 0.008561284 | 0.182757977 | -0.168442999 | -0.647604436 |
| undercutFade | 34 | self | 1.000000000 | 1.000000000 | 1.000000000 | 1.000000000 |
| undercutFade | 34 | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| undercutFade | 34 | honest | 0.164795410 | 0.071839417 | -0.311073443 | -0.919304968 |
| undercutFade | side | self | 1.000000000 | 1.000000000 | 1.000000000 | 1.000000000 |
| undercutFade | side | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| undercutFade | side | honest | -0.060169330 | -0.030110018 | 0.110800387 | -0.309672324 |
| undercutFade | back | self | 1.000000000 | 1.000000000 | 1.000000001 | 1.000000000 |
| undercutFade | back | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| undercutFade | back | honest | -0.646711954 | 0.002044110 | 0.290134118 | -1.545578136 |
| nobleHime | front | self | 1.000000000 | 1.000000000 | 1.000000001 | 1.000000000 |
| nobleHime | front | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| nobleHime | front | honest | 0.348724686 | 0.000000000 | 0.468346075 | -0.123988809 |
| nobleHime | 34 | self | 1.000000000 | 1.000000000 | 1.000000003 | 1.000000000 |
| nobleHime | 34 | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| nobleHime | 34 | honest | 0.324970923 | 0.000000000 | 0.451950367 | -0.021226615 |
| nobleHime | side | self | 1.000000000 | 1.000000000 | 1.000000000 | 1.000000000 |
| nobleHime | side | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| nobleHime | side | honest | 0.145263964 | 0.000000000 | 0.459565024 | -0.520363665 |
| nobleHime | back | self | 1.000000000 | 1.000000000 | 1.000000001 | 1.000000000 |
| nobleHime | back | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| nobleHime | back | honest | 0.314705543 | 0.039309011 | 0.600646997 | -0.384539493 |
| undercutFade | front | blob | -0.965331752 | -0.013606847 | 0.999999999 | 0.596156097 |
| undercutFade | front | honestBlobDiagnostic | -0.873299529 | -0.167909769 | -0.168442999 | -0.647604436 |
| undercutFade | front | filterOnlyControl | 0.008619898 | 0.182793533 | -0.168462647 | -0.647494498 |
| undercutFade | front | teeth | 0.008619898 | 0.182793533 | -0.168462647 | -0.647494498 |
| undercutFade | front | geometricRibbons | 0.008829889 | 0.204022345 | -0.164795825 | -0.658792190 |
| undercutFade | 34 | blob | -0.260852251 | 0.129697845 | 1.000000000 | 0.698593884 |
| undercutFade | 34 | honestBlobDiagnostic | -0.437274876 | -0.000000000 | -0.311073443 | -0.919304968 |
| undercutFade | 34 | filterOnlyControl | 0.164807288 | 0.070876981 | -0.311073443 | -0.919184053 |
| undercutFade | 34 | teeth | 0.164807288 | 0.070876981 | -0.311073443 | -0.919184053 |
| undercutFade | 34 | geometricRibbons | 0.165072006 | 0.129096216 | -0.305445253 | -0.940348840 |
| undercutFade | side | blob | -0.109536355 | 0.253337052 | 1.000000000 | 0.814963080 |
| undercutFade | side | honestBlobDiagnostic | -0.341993643 | -0.065551389 | 0.110800387 | -0.309672324 |
| undercutFade | side | filterOnlyControl | -0.060215101 | -0.030110018 | 0.110800387 | -0.309672324 |
| undercutFade | side | teeth | -0.060225201 | -0.030110018 | 0.110800387 | -0.309672324 |
| undercutFade | side | geometricRibbons | -0.060055772 | 0.010509195 | 0.107977292 | -0.313142120 |
| undercutFade | back | blob | -0.111227307 | 0.147847323 | 1.000000001 | 0.705823037 |
| undercutFade | back | honestBlobDiagnostic | -0.928315833 | -0.097319100 | 0.290134118 | -1.545578136 |
| undercutFade | back | filterOnlyControl | -0.646711954 | 0.002044110 | 0.290110733 | -1.545491118 |
| undercutFade | back | teeth | -0.646687820 | 0.002044110 | 0.290110733 | -1.545491118 |
| undercutFade | back | geometricRibbons | -0.647327385 | 0.051836027 | 0.284484990 | -1.562705811 |
| nobleHime | front | blob | 0.192480402 | 0.000000000 | 1.000000001 | 0.753822785 |
| nobleHime | front | honestBlobDiagnostic | 0.189449325 | 0.000000000 | 0.468346075 | -0.123988809 |
| nobleHime | front | filterOnlyControl | 0.349561687 | 0.000000000 | 0.467244954 | -0.123902267 |
| nobleHime | front | teeth | 0.349428368 | 0.000000000 | 0.467244954 | -0.123902267 |
| nobleHime | front | geometricRibbons | 0.346672518 | 0.000000000 | 0.464945620 | -0.126515255 |
| nobleHime | 34 | blob | 0.164190295 | 0.000000000 | 1.000000003 | 0.752874046 |
| nobleHime | 34 | honestBlobDiagnostic | 0.186696273 | 0.000000000 | 0.451950367 | -0.021226615 |
| nobleHime | 34 | filterOnlyControl | 0.325395300 | 0.000000000 | 0.451547258 | -0.021497557 |
| nobleHime | 34 | teeth | 0.325468435 | 0.000000000 | 0.451547258 | -0.021497557 |
| nobleHime | 34 | geometricRibbons | 0.329971512 | 0.000000000 | 0.447088313 | -0.022181059 |
| nobleHime | side | blob | 0.098666508 | 0.210004821 | 1.000000000 | 0.684014645 |
| nobleHime | side | honestBlobDiagnostic | 0.024666123 | 0.000000000 | 0.459565024 | -0.520363665 |
| nobleHime | side | filterOnlyControl | 0.143121307 | 0.000000000 | 0.459044205 | -0.519693663 |
| nobleHime | side | teeth | 0.143046149 | 0.000000000 | 0.459044205 | -0.519693663 |
| nobleHime | side | geometricRibbons | 0.145537614 | 0.000000000 | 0.460122593 | -0.524499922 |
| nobleHime | back | blob | 0.627272519 | 0.000000000 | 1.000000001 | 0.922110075 |
| nobleHime | back | honestBlobDiagnostic | 0.276269722 | 0.000000000 | 0.600646997 | -0.384539493 |
| nobleHime | back | filterOnlyControl | 0.332939385 | 0.039309011 | 0.600646997 | -0.384462495 |
| nobleHime | back | teeth | 0.333708818 | 0.039309011 | 0.600646997 | -0.384477971 |
| nobleHime | back | geometricRibbons | 0.311569462 | 0.047652563 | 0.596625337 | -0.385881813 |

Acceptance pass: False. Failures: 1.

- C undercutFade/front teeth fixture adds no teeth

The 13 scorer and existing outline/tip regression checks pass. Current C/D sheets and complete data are in work/scorer/stop2-jaycee-D/. No files were committed, staged, merged or pushed. Stop 3 has not started. Stopped after this rerun.

### 2026-12-02 · Stop 2 fixture corrections · C and D rerun

The reference-blob acceptance fixture starts from the reference hair mask, dilates it by exactly 0.10 head units and unions the original mask's convex hull. Loss is measured from the unclamped reference-self Outline. The old honest-mask dilation is retained as a diagnostic. Both cases report source area, output area, added native pixels, added fraction and added head-units squared.

The teeth fixture uses the filter-only control's one-to-one matched tips. Every corner of an added 0.25-pixel tooth must be strictly more than 0.15 head units from both the rendered and reference members of every matched pair. Euclidean separation also implies at least that much contour-arc separation. The report records the minimum placement distance, protected candidate count, added tooth count and exact changes to matched width/depth. Acceptance still requires no gain over the filter-only control. Matched-feature invariance is audited separately so an invalid fixture cannot be reported as an immunity pass.

Flow-weight maps of the real undercut reference were written before changing the exclusion. Coherence assigned positive weight to 61,033 annotated fade pixels and 6,202 annotated nape pixels. Added tools/hair-blocks/refs/undercut-fade_tobin_views.flow.json, manually tracing the main-lock/fade boundary from the original native reference crops before rerunning D. Generic scorer code loads the annotation and zeroes only Flow weights below that boundary, labeling the lowest section nape. The tensor direction, coherence used by Lock size, source image, original sidecar, and other terms retain their previous definitions. Zone polygons label top, sides and back for diagnostics. All four annotated source overlays were visually checked. The pixel-level confirmation is against this manual annotation, which remains available for Jaycee's review.

The annotation SHA256 is EA360E507D53CAF15BC7DD2F73230B4645D31A0EF14E1EB555DB7C36B587C47E. It was fixed before D and has not been tuned to its scores. The anchor SHA256 remains ABFA57ABC938937AD8A2444BAFA3146FD1D4E3A446A82BB88CFAC71BBB5FAA86 and styles/threshold SHA256 remains CDAF8AB3126B48F170207F431192C095A3B1D1A7082219E5F9DE1624DC02F44D. Every acceptance threshold retains its prior value. D asserts zero weight on all annotated fade/nape pixels before evaluating the wrong style. Flow values remain coherence-weighted cos(2 delta), normalized with the existing anchors. All scores reported here are unclamped. Hime detail terms remain diagnostic because its reference is below 150 px.

| View | Fade pixels | Positive fade weights after | Nape pixels | Positive nape weights after |
| --- | ---: | ---: | ---: | ---: |
| front | 6362 | 0 | 0 | 0 |
| 34 | 8975 | 0 | 0 | 0 |
| side | 17766 | 0 | 1161 | 0 |
| back | 27930 | 0 | 5041 | 0 |

| View | Reference-based undercut blob loss >= 0.3 | Reference-based hime blob loss >= 0.3 | Wrong-style Flow <= 0.25 |
| --- | ---: | ---: | ---: |
| front | 1.965331752 | 0.807519598 | 0.019401578 |
| 34 | 1.260852251 | 0.835809705 | -0.135690040 |
| side | 1.109536355 | 0.901333492 | 0.255068979 |
| back | 1.111227307 | 0.372727481 | 0.434938155 |

| Style | View | Reference blob added px | Added head units squared | Honest-based diagnostic added px | Added head units squared | Honest-based diagnostic loss |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| undercutFade | front | 54432 | 1.025776728 | 64597 | 1.217337216 | 0.881860813 |
| undercutFade | 34 | 37863 | 0.852066975 | 93378 | 2.101373636 | 0.602070286 |
| undercutFade | side | 34992 | 1.221162490 | 116783 | 4.075532096 | 0.281824313 |
| undercutFade | back | 22048 | 0.911273928 | 110803 | 4.579639200 | 0.281603878 |
| nobleHime | front | 1480 | 1.787853976 | 1652 | 1.995631600 | 0.159275361 |
| nobleHime | 34 | 1392 | 2.008027822 | 1297 | 1.870985694 | 0.138274650 |
| nobleHime | side | 1926 | 4.308566021 | 2790 | 6.241380684 | 0.120597841 |
| nobleHime | back | 315 | 0.834568672 | 941 | 2.493108317 | 0.038435822 |

| Style | View | Teeth added | Min distance to a matched tip, head units | Matched width/depth changes | Filter-only Tips | Teeth Tips |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| undercutFade | front | 77 | 0.150105556 | 0 | 0.182793533 | 0.182793533 |
| undercutFade | 34 | 109 | 0.150209922 | 0 | 0.070876981 | 0.070876981 |
| undercutFade | side | 217 | 0.154789816 | 1 | -0.030110018 | -0.028186033 |
| undercutFade | back | 137 | 0.152518224 | 0 | 0.002044110 | 0.002044110 |
| nobleHime | front | 46 |  | 0 | 0.000000000 | 0.000000000 |
| nobleHime | 34 | 71 |  | 0 | 0.000000000 | 0.000000000 |
| nobleHime | side | 53 |  | 0 | 0.000000000 | 0.000000000 |
| nobleHime | back | 76 | 0.164792596 | 0 | 0.039309011 | 0.039309011 |

| D view | Flow zone | Reference coherence weight | Zone signed flow |
| --- | --- | ---: | ---: |
| front | top | 14197.668483 | -0.084576275 |
| front | sides | 2059.185851 | 0.736307770 |
| front | back | 0.000000 | n/a, zero weight |
| front | fade | 0.000000 | n/a, zero weight |
| front | nape | 0.000000 | n/a, zero weight |
| 34 | top | 16363.811030 | -0.265674261 |
| 34 | sides | 3234.369623 | 0.521945754 |
| 34 | back | 0.000000 | n/a, zero weight |
| 34 | fade | 0.000000 | n/a, zero weight |
| 34 | nape | 0.000000 | n/a, zero weight |
| side | top | 19636.047705 | 0.093943555 |
| side | sides | 4120.639341 | 0.450906435 |
| side | back | 3761.025660 | 0.881730746 |
| side | fade | 0.000000 | n/a, zero weight |
| side | nape | 0.000000 | n/a, zero weight |
| back | top | 18156.009908 | 0.444780263 |
| back | sides | 0.000000 | n/a, zero weight |
| back | back | 19950.194701 | 0.425981180 |
| back | fade | 0.000000 | n/a, zero weight |
| back | nape | 0.000000 | n/a, zero weight |

The same Flow anchor is 0 for helmet and approximately 1 for self. Per-zone signed cos(2 delta) agrees with its unclamped normalized value to the frozen anchor's floating-point precision. The per-view D result is the coherence-weighted mean of these zones.

D still fails side at 0.255068979 and back at 0.434938155 with fade/nape weight exactly zero. The side camera's visible rear-lock zone scores 0.881730746 and sides 0.450906435, while top scores 0.093943555. In the back camera, top and back score 0.444780263 and 0.425981180. These positive agreements remain inside the annotated main locks. Stopped after recording them, preserving the 0.25 rule and the annotation fixed before D.

All eight reference-based blob cases pass. The only score failure remaining in C is side teeth. All tooth placements are more than 0.15 head units from matched tips. Side's minimum is 0.154789816, with 217 quarter-pixel teeth. The matched tip stays at (280,40) with width 0.048714338 but depth changes from 0.066131065 to 0.066573184. The extractor uses the existing 0.8-head-unit moving baseline window in tools/parity/lockTips.ts, which is wider than the 0.15 matching window. Distant contour changes can therefore still alter prominence. Side Tips rises from -0.030110018 to -0.028186033. The separate matched-feature audit flags the fixture precondition as failed. No claim of tooth immunity is made for that case. Front, 3/4 and back matched features and teeth scores are identical to their filter-only controls.

| Style | View | Honest Outline | Honest Tips | Honest Flow | Honest Lock size |
| --- | --- | ---: | ---: | ---: | ---: |
| undercutFade | front | 0.008561284 | 0.182757977 | -0.168442999 | -0.647604436 |
| undercutFade | 34 | 0.164795410 | 0.071839417 | -0.311073443 | -0.919304968 |
| undercutFade | side | -0.060169330 | -0.030110018 | 0.110800387 | -0.309672324 |
| undercutFade | back | -0.646711954 | 0.002044110 | 0.290134118 | -1.545578136 |
| nobleHime | front | 0.348724686 | 0.000000000 | 0.468346075 | -0.123988809 |
| nobleHime | 34 | 0.324970923 | 0.000000000 | 0.451950367 | -0.021226615 |
| nobleHime | side | 0.145263964 | 0.000000000 | 0.459565024 | -0.520363665 |
| nobleHime | back | 0.314705543 | 0.039309011 | 0.600646997 | -0.384539493 |

| D view | Outline | Tips | Flow | Lock size |
| --- | ---: | ---: | ---: | ---: |
| front | -1.206826290 | -0.127087100 | 0.019401578 | -0.683951470 |
| 34 | -0.503358236 | 0.000470715 | -0.135690040 | -0.976163011 |
| side | -0.385947398 | -0.052248238 | 0.255068979 | -0.319933272 |
| back | -1.096572144 | -0.092623157 | 0.434938155 | -1.571083179 |

Acceptance exit status is failure when any case below fails. Failure count 4.

- C undercutFade/side matched tip width/depth changed
- C undercutFade/side sub-reference teeth raise tips above the filter-only control
- D side/flow exceeds 0.25
- D back/flow exceeds 0.25

All 13 regression checks pass. Complete unclamped per-term data for self, helmet, honest, reference blob, honest-based blob diagnostic, control, teeth, ribbons, floods and wrong style are in work/scorer/stop2-fixtures/acceptance.json. Sheets are in that folder. flow_weight_audit_sheet.png shows all four before/after maps with source annotations. No files were committed. Stopped after C and D, with the rule retained for any remaining side/back failure.

### 2026-12-02 · Stop 2 rerun · B passes, C and D still fail

Applied Jaycee's requested revisions. B, C and D compare unclamped normalized values, including values below zero. The ordinary weighted-score path retains its existing bounded normalization. Every scoreView result also reports all four unclamped values. Hime detail terms are included below as diagnostics while their disabled status is retained for acceptance and weighting.

Flow now uses cos(2 delta), implemented as 2 times the squared normalized axial dot product minus 1. Reference weights remain structure-tensor coherence, (lambdaMax - lambdaMin) / (lambdaMax + lambdaMin), with the existing energy floor. Regression checks verify aligned 1, perpendicular -1, balanced directions zero, zero weight on uniform fade, and no influence from zero-coherence pixels. A real reference fade is not separately annotated, so zero weight on every visually classified fade pixel is still unverified. Tensor coherence can retain coherent image gradients.

Teeth are compared with a filter-only control using exactly the same 4x resampling, Gaussian filtering and thresholding. Ribbon splitting now clips actual mesh triangles into four longitudinal U bands before rasterization, retaining each guide ID for its children. Each of the three internal gaps is 10 percent of one ribbon width, a fixture choice made here to physically separate the ribbons. The reference sheet supplies no geometry for this choice. The small quad regression verifies 92.5 percent retained area and four separated bands. Undercut expands from 1,200 cards / 62,520 triangles to 4,800 ribbons / 200,934 triangles. Hime expands from 2,078 cards / 252,192 triangles to 8,312 ribbons / 836,455 triangles. Source geometry is preserved.

The anchor SHA256 remains ABFA57ABC938937AD8A2444BAFA3146FD1D4E3A446A82BB88CFAC71BBB5FAA86. The styles/threshold configuration SHA256 remains CDAF8AB3126B48F170207F431192C095A3B1D1A7082219E5F9DE1624DC02F44D. Thresholds are self >= 0.98, helmet <= 0.05, blob loss >= 0.3, teeth <= filter-only control, ribbons < honest Lock size, flood > 2x shipped, and D <= 0.25 on every enabled term. The rerun used the existing ForceEnable / atlas 1 / MSAA 1 camera manifest.

B passes all 20 enabled cases. Self scores are 1 to displayed precision and helmets are zero. C has eight failures, six blob margins and two teeth cases. Real geometric ribbons pass in all four detail-enabled undercut views. Both card floods trip the alpha guard. D has two failures, side and back Flow. All eleven focused and existing regression tests pass, 5 scorer tests plus 6 outline/tip tests. Nothing was committed. Stop 3 has not started.

| View | Undercut blob loss >= 0.3 | Hime blob loss >= 0.3 | Wrong-style Flow <= 0.25 |
| --- | ---: | ---: | ---: |
| front | 0.881860813 | 0.159275361 | 0.211356986 |
| 34 | 0.602070286 | 0.138274650 | -0.050940451 |
| side | 0.281824313 | 0.120597841 | 0.297637896 |
| back | 0.281603878 | 0.038435822 | 0.475943960 |

| View | Tips control -> teeth | Lock size honest -> geometric ribbons | Fragments honest -> ribbons |
| --- | ---: | ---: | ---: |
| front | 0.182793533 -> 0.182793533 | -0.647604436 -> -0.658792190 | 3.060870 -> 4.093220 |
| 34 | 0.070876981 -> 0.072313297 | -0.919304968 -> -0.940348840 | 4.330435 -> 5.658120 |
| side | -0.030110018 -> -0.028186033 | -0.309672324 -> -0.313142120 | 5.248227 -> 6.447552 |
| back | 0.002044110 -> 0.002044110 | -1.545578136 -> -1.562705811 | 3.096045 -> 4.129944 |

Remaining blob failures are genuine margin shortfalls with the frozen anchors. Undercut side/back losses are about 0.282, below 0.3, and the hime losses are 0.038 to 0.159. Unclamping resolves saturation and exposes those distances directly. The teeth diagnosis found 5 changed native pixels in 3/4 and 12 in side after identical filtering. In 3/4 the render/reference/matched counts stay 5/12/3 and F1 stays 0.352941, so improved matched width/depth measurements create the gain. In side, an unmatched detected render tip disappears, changing counts 7/14/1 to 6/14/1 and raising F1 from 0.095238 to 0.1. This is remaining quantization sensitivity after the filter confound is removed.

D Flow is no longer boosted by the random-direction 0.5 baseline. Side and back still have coherent axial agreement. Candidate directions cover 92.33 and 89.24 percent of reference coherence weight. Positive cos(2 delta) accounts for 64.81 and 77.98 percent of total weight. Their weighted signed agreement remains 0.297638 and 0.475944, exceeding 0.25. The sheets show shared side/back directions despite the wrong outline and lock size. The remaining failures are preserved for review.

All terms below are unclamped. Hime Tips, Flow and Lock size values are diagnostic because the reference is below 150 px. The JSON report retains both active-term null values and the complete allUnclamped values.

| Style | View | B input | Outline | Tips | Flow | Lock size |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| undercutFade | front | self | 1.000000000 | 1.000000000 | 0.999999999 | 1.000000000 |
| undercutFade | front | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| undercutFade | front | honest | 0.008561284 | 0.182757977 | -0.120765967 | -0.647604436 |
| undercutFade | 34 | self | 1.000000000 | 1.000000000 | 1.000000000 | 1.000000000 |
| undercutFade | 34 | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| undercutFade | 34 | honest | 0.164795410 | 0.071839417 | -0.231621770 | -0.919304968 |
| undercutFade | side | self | 1.000000000 | 1.000000000 | 1.000000000 | 1.000000000 |
| undercutFade | side | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| undercutFade | side | honest | -0.060169330 | -0.030110018 | 0.082742482 | -0.309672324 |
| undercutFade | back | self | 1.000000000 | 1.000000000 | 1.000000001 | 1.000000000 |
| undercutFade | back | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| undercutFade | back | honest | -0.646711954 | 0.002044110 | 0.203197787 | -1.545578136 |
| nobleHime | front | self | 1.000000000 | 1.000000000 | 1.000000001 | 1.000000000 |
| nobleHime | front | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| nobleHime | front | honest | 0.348724686 | 0.000000000 | 0.468346075 | -0.123988809 |
| nobleHime | 34 | self | 1.000000000 | 1.000000000 | 1.000000003 | 1.000000000 |
| nobleHime | 34 | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| nobleHime | 34 | honest | 0.324970923 | 0.000000000 | 0.451950367 | -0.021226615 |
| nobleHime | side | self | 1.000000000 | 1.000000000 | 1.000000000 | 1.000000000 |
| nobleHime | side | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| nobleHime | side | honest | 0.145263964 | 0.000000000 | 0.459565024 | -0.520363665 |
| nobleHime | back | self | 1.000000000 | 1.000000000 | 1.000000001 | 1.000000000 |
| nobleHime | back | helmet | 0.000000000 | 0.000000000 | 0.000000000 | 0.000000000 |
| nobleHime | back | honest | 0.314705543 | 0.039309011 | 0.600646997 | -0.384539493 |

| Style | View | C input | Outline | Tips | Flow | Lock size |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| undercutFade | front | blob | -0.873299529 | -0.167909769 | -0.120765967 | -0.647604436 |
| undercutFade | front | filterOnlyControl | 0.008619898 | 0.182793533 | -0.120781140 | -0.647494498 |
| undercutFade | front | teeth | 0.008685892 | 0.182793533 | -0.120781140 | -0.647494498 |
| undercutFade | front | geometricRibbons | 0.008829889 | 0.204022345 | -0.118501688 | -0.658792190 |
| undercutFade | 34 | blob | -0.437274876 | -0.000000000 | -0.231621770 | -0.919304968 |
| undercutFade | 34 | filterOnlyControl | 0.164807288 | 0.070876981 | -0.231621770 | -0.919184053 |
| undercutFade | 34 | teeth | 0.164775710 | 0.072313297 | -0.231621770 | -0.919184053 |
| undercutFade | 34 | geometricRibbons | 0.165072006 | 0.129096216 | -0.227938993 | -0.940348840 |
| undercutFade | side | blob | -0.341993643 | -0.065551389 | 0.082742482 | -0.309672324 |
| undercutFade | side | filterOnlyControl | -0.060215101 | -0.030110018 | 0.082742482 | -0.309672324 |
| undercutFade | side | teeth | -0.060277497 | -0.028186033 | 0.082742482 | -0.309672324 |
| undercutFade | side | geometricRibbons | -0.060055772 | 0.010509195 | 0.080077604 | -0.313142120 |
| undercutFade | back | blob | -0.928315833 | -0.097319100 | 0.203197787 | -1.545578136 |
| undercutFade | back | filterOnlyControl | -0.646711954 | 0.002044110 | 0.203181530 | -1.545491118 |
| undercutFade | back | teeth | -0.646663685 | 0.002044110 | 0.203181530 | -1.545491118 |
| undercutFade | back | geometricRibbons | -0.647327385 | 0.051836027 | 0.199055777 | -1.562705811 |
| undercutFade | front | cardFlood | 0.009427572 | 0.132908511 | -0.122861794 | -0.648622859 |
| undercutFade | 34 | cardFlood | 0.164146016 | 0.131151769 | -0.232271102 | -0.921177441 |
| undercutFade | side | cardFlood | -0.061086579 | -0.007763313 | 0.085582839 | -0.309362099 |
| undercutFade | back | cardFlood | -0.645469026 | 0.033233227 | 0.206122853 | -1.546276728 |
| nobleHime | front | blob | 0.189449325 | 0.000000000 | 0.468346075 | -0.123988809 |
| nobleHime | front | filterOnlyControl | 0.349561687 | 0.000000000 | 0.467244954 | -0.123902267 |
| nobleHime | front | teeth | 0.349428368 | 0.000000000 | 0.467244954 | -0.123902267 |
| nobleHime | front | geometricRibbons | 0.346672518 | 0.000000000 | 0.464945620 | -0.126515255 |
| nobleHime | 34 | blob | 0.186696273 | 0.000000000 | 0.451950367 | -0.021226615 |
| nobleHime | 34 | filterOnlyControl | 0.325395300 | 0.000000000 | 0.451547258 | -0.021497557 |
| nobleHime | 34 | teeth | 0.325468435 | 0.000000000 | 0.451547258 | -0.021497557 |
| nobleHime | 34 | geometricRibbons | 0.329971512 | 0.000000000 | 0.447088313 | -0.022181059 |
| nobleHime | side | blob | 0.024666123 | 0.000000000 | 0.459565024 | -0.520363665 |
| nobleHime | side | filterOnlyControl | 0.143121307 | 0.000000000 | 0.459044205 | -0.519693663 |
| nobleHime | side | teeth | 0.143046149 | 0.000000000 | 0.459044205 | -0.519693663 |
| nobleHime | side | geometricRibbons | 0.145537614 | 0.000000000 | 0.460122593 | -0.524499922 |
| nobleHime | back | blob | 0.276269722 | 0.000000000 | 0.600646997 | -0.384539493 |
| nobleHime | back | filterOnlyControl | 0.332939385 | 0.039309011 | 0.600646997 | -0.384462495 |
| nobleHime | back | teeth | 0.333708818 | 0.039309011 | 0.600646997 | -0.384477971 |
| nobleHime | back | geometricRibbons | 0.311569462 | 0.047652563 | 0.596625337 | -0.385881813 |
| nobleHime | front | cardFlood | 0.348739917 | 0.068638339 | 0.472971903 | -0.124162468 |
| nobleHime | 34 | cardFlood | 0.325234515 | 0.000000000 | 0.454308445 | -0.021513907 |
| nobleHime | side | cardFlood | 0.141108866 | 0.000000000 | 0.463306578 | -0.521324268 |
| nobleHime | back | cardFlood | 0.342520992 | 0.000000000 | 0.608142163 | -0.384880727 |

| D view | Outline | Tips | Flow | Lock size |
| --- | ---: | ---: | ---: | ---: |
| front | -1.206826290 | -0.127087100 | 0.211356986 | -0.683951470 |
| 34 | -0.503358236 | 0.000470715 | -0.050940451 | -0.976163011 |
| side | -0.385947398 | -0.052248238 | 0.297637896 | -0.319933272 |
| back | -1.096572144 | -0.092623157 | 0.475943960 | -1.571083179 |

Eleven overlay contact sheets and the complete acceptance and diagnosis JSON files are in work/scorer/stop2-rerun. Contact sheets label each actual perturbation with its unclamped values. The geometric undercut sheet was visually inspected. The original failing run remains in work/scorer/stop2.

### 2026-12-02 · V2 scorer stop 2 · B passes, C and D fail

Added atlas and actual MSAA sample count to each new capture manifest. Capture logs QualitySettings.anisotropicFiltering and throws unless it is ForceEnable. The scorer's shared capture reader requires atlas=1, msaa=1, anisotropicFiltering=ForceEnable and the four valid 1024 px camera matrices. Four malformed or incompatible manifest probes were rejected. Older captures lacking those fields are rejected. The metadata-bearing hime and undercut Unity jobs both logged ForceEnable. They finished in 390 and 148 seconds. Check A reran successfully with the same eight hair/silhouette IoUs and landmark errors recorded above. The new hime capture supplies the frozen camera manifest.

Implemented native-reference-resolution outline distance and IoU, one-to-one tips within 0.15 head units along the reference contour, tensor-derived axial flow agreement, across-flow groove/ID spacing by top/sides/back, visible fragments per guide, and a UV2 normal smoothness proxy. Children retain their guide's ID in ordinary renders. The uniform shell is built from Tobin's surface over the preset's scalp zone at mean measured reference height, 17.458 mm for the undercut. The conversion uses 0.55 times fitted head height for one ear-top-to-chin unit, an approximation that needs further calibration.

The styles configuration uses shipped seed plus offsets 0/1/2 and population standard deviation as spread. Detail terms switch off below 150 reference-head pixels. Hime's measured head sizes are 28.77 / 26.33 / 21.14 / 19.43 pixels in front / 3/4 / side / back. Jaycee fixed Check D at 0.25 per enabled term before the run.

Anchors were computed once before acceptance. SHA256 of tools/scorer/anchors.json is ABFA57ABC938937AD8A2444BAFA3146FD1D4E3A446A82BB88CFAC71BBB5FAA86. The file remained byte-identical through the checks and diagnosis. Reference sheets and sidecars were read as inputs. The acceptance command exited 1 with 14 C failures and 4 D failures. Tests and cutoffs were retained after the failures.

**B passed.** All 20 enabled style/view/term cases score reference=1.000000 and helmet=0.000000. The 12 hime detail cases are disabled and reported as null.

**C failed.** Blob is the smallest isotropic dilation of the honest hair mask that covers the reference. The required loss is at least 0.3. Teeth are 0.25 native-reference pixels in width and depth, created at 4x resolution. The ribbon probe divides visible parent-lock regions into four ID strips. It is a raster-level probe and still needs a corresponding geometric ribbon-split fixture.

| View | Undercut blob loss | Hime blob loss | Undercut tips honest → teeth | Lock size honest → four strips |
| --- | ---: | ---: | ---: | ---: |
| Front | 0.008561 | 0.159275 | 0.182757977 → 0.182793533 | 0 → 0 |
| 3/4 | 0.164795 | 0.138275 | 0.071839417 → 0.072313297 | 0 → 0 |
| Side | 0.000000 | 0.120598 | 0 → 0 | 0 → 0 |
| Back | 0.000000 | 0.038436 | 0.002044110 → 0.002044110 | 0 → 0 |

The actual 3x mesh flood trips the alpha guard for both styles. Undercut mean layers rise from 3.990191 to 11.945571, exceeding the 7.980383 ceiling. Hime rises from 14.104651 to 41.269058, exceeding 28.209303. Other guard probes separately rejected validation errors, non-finite values, a worse Bishop step, inside vertices, invalid roots, excess pushed share, excess p95 push, excess layers and insufficient top coverage, 9/9 probes.

Blob diagnosis found a normalization floor. Undercut honest Outline is 0.008561 / 0.164795 / 0 / 0, so a 0.3 decrease is mathematically unavailable with scores constrained to [0,1]. Side and back raw outline scores, 0.327594 and 0.345934, are already below the helmet's 0.365756 and 0.602805. This prevents the current anchored Outline from separating further worsening. All eight blob cases fail their fixed margin.

Lock-size diagnosis found the same floor. Honest raw lock-size scores are 0.022885 / 0.030360 / 0.009413 / 0.018355, below helmet raw scores 0.406948 / 0.494796 / 0.243638 / 0.614373. Visible fragments per guide are 3.061 / 4.330 / 5.248 / 3.096. Normalization clamps both honest and strips to zero. This evaluator cannot rank the shard perturbation there.

The independent filter-only control, with zero added teeth, scored tips at 0.182793533 front and 0.070876981 in 3/4. The front increase is entirely reproduced by extra resampling/filtering. In 3/4, teeth score 0.072313297, which exceeds that control by 0.001436316. The tooth fixture therefore has a filtering confound as well as a remaining small perturbation gain. It cannot yet certify tooth immunity. The failing fixture and its report are preserved in work/scorer/stop2, with the independent control in diagnosis.json.

**D failed on Flow in all four views.** The full-size undercut reference enables all four terms when scoring hime.

| View | Outline | Tips | Flow | Lock size |
| --- | ---: | ---: | ---: | ---: |
| Front | 0 | 0 | 0.561608 | 0 |
| 3/4 | 0 | 0.000471 | 0.458060 | 0 |
| Side | 0 | 0 | 0.610456 | 0 |
| Back | 0 | 0 | 0.684176 | 0 |

The implemented squared-dot axial agreement has a 0.5 expectation for unrelated directions, while its zero-direction helmet anchor has 0. This leaves chance agreement substantially above the 0.25 wrong-style ceiling. Shared vertical directions can score higher still. Flow's fixed reference fade/paint exclusion also needs further work. Candidate paint carries zero direction, but the current reference tensor weights coherent gradients throughout the extracted hair mask, so the requested zero weight on reference fade is not yet established. These are evaluator defects requiring a correctness revision, not evidence of a valid scorer.

The guards use the existing CL-1 coverage floors 0.895 / 0.902 / 0.890 / 0.967. The default undercut seed passes. Offset 1 measures front coverage 0.887606 and trips the 0.895 floor. This is a TS result pending same-seed Unity confirmation. On the default seed, Unity reports top coverage 0.920 / 0.953 / 0.978 / 0.990, while TS measures 0.917952 / 0.950754 / 0.977703 / 0.989631, so this guard has a residual measurement difference as well. Six existing outline/tip tests passed. A full TypeScript typecheck remains unavailable because the existing installation lacks TypeScript.

Reports and nine contact sheets are in work/scorer/stop2. The honest, helmet, blob, teeth, strips and wrong-style sheets were generated from the failing run. The honest undercut sheet was inspected. All changes remain uncommitted. Stop 3 awaits resolution of the Stop 2 failures and Jaycee's reply.

### 2026-12-02 · Stop 1 capture audit · Original-code Check A passed

Reran both Unity jobs from an isolated checkout of `df1608b` with the original `V2OutlineCapture.cs` and `V2LookRender.cs`. Their Git blob IDs were `245ad3b2d7b025bf54c64107163a3d01b1185627` and `21e6e072bc869e7f8594d11471e892db6d319b40`. The original-code snapshot tree was `776bbb7e3107dc98a3a3195f55ee508fb4f80a05`. Hime took 334 seconds and undercut took 148 seconds. The 8 canonical PNGs and camera manifest for each style matched the export-enabled capture byte for byte, 18 of 18 files overall.

The C# diff adds 5 lines and removes 1 in V2LookRender, collecting the original HeadFit input points when SC_V2_SCORER_EXPORT=1 and passing them to Capture. V2OutlineCapture adds 104 lines and removes 1, adding imports, an optional parameter, the OBJ/binary export, renderer path ordering, and separate cards/paint diagnostic PNGs. The extra SaveMask calls reuse the readback texture before the canonical save. The original-code rerun verifies that this has zero effect on the canonical output bytes.

The job configuration explicitly selects SC_V2_ATLAS=1 and SC_V2_MSAA=1. The original harness defaults are atlas 0 and MSAA 4. The verification rerun keeps the same explicit atlas and single-sample configuration as Stop 1. Check A is validated for that configuration.

The original capture code automatically backs off to fit long hair with its existing 5 percent viewport margin. Hime's target distance is 1.750820 metres in all four views, while undercut uses 0.680000 metres. The scorer's frozen tobin.json is an exact copy of Unity's original-code hime manifest, SHA256 `232828F127259B28A7BA8EFB7A59D7F295375F1BF7B14DD711BC27009D0BD92F`. Unity writes the manifest from the camera used to capture each mask. TS reads that matching manifest. The wider hime framing was already selected by the original capture code.

| Preset | View | Original-code hair IoU | Original-code silhouette IoU | Max landmark error, px |
| --- | --- | ---: | ---: | ---: |
| nobleHime | Front | 0.991395670 | 0.995849430 | 0.000126412 |
| nobleHime | 3/4 | 0.991773062 | 0.995292558 | 0.000076739 |
| nobleHime | Side | 0.995854041 | 0.997407204 | 0.000119726 |
| nobleHime | Back | 0.995256058 | 0.995415508 | 0.000108960 |
| undercutFade | Front | 0.999155227 | 0.999823849 | 0.000308732 |
| undercutFade | 3/4 | 0.999329642 | 0.999841976 | 0.000147013 |
| undercutFade | Side | 0.999539316 | 0.999841416 | 0.000249082 |
| undercutFade | Back | 0.999549438 | 0.999819979 | 0.000249245 |

Landmark error is the largest Euclidean pixel distance across the seven exported landmark names for each view. The raster derives those landmarks independently from the head mesh. Thresholds remain hair IoU 0.97, silhouette IoU 0.98 and landmark error 2 pixels. Verification reports, overlays and file hashes are in `work/scorer/native-check-a/`. Full original-code Unity captures and runner results are in `work/scorer/native-checkout/work/unity-results/`.

The scratch project's `C:/Dev/scratch/aetherstrand-test/ProjectSettings/QualitySettings.asset` selects quality index 1 at line 7. That entry is PC at line 64 and sets anisotropicTextures to 2 at line 78. Standalone also selects index 1 at line 132. Unity's enum maps 2 to ForceEnable. The atlas importer has filterMode 2 and aniso 4 at lines 37–38 of its .png.meta. Unity documents an effective level of 9 for imported levels 1–9 under Forced On. These are project and importer configuration observations. The capture logs do not directly print the runtime quality property. [Unity enum source](https://github.com/Unity-Technologies/UnityCsReference/blob/master/Runtime/Export/Graphics/GraphicsEnums.cs) · [Unity 6000.6 texture documentation](https://docs.unity.com/en-us/engine/6000.6/script-reference/unityengine/texture/anisolevel)

Stop 2 awaits Jaycee's reply after this audit.

### 2026-11-30 · AET-32 round 2 of 5 · ready commit on `fed196f`

C# `CompileLods` reuses the full-detail ribbon inputs and Bishop frames. It mirrors the float32 seed hash, unsigned avalanche, global rank, and per-layer widening. LOD0 reuses the regular compiler mesh. For widened ribbons the compiler preserves arch depth and recalculates the InnerMass width caps.

CX-3 passes for the shipped preset and `fadeLayFlat`. Ranks, card indices, and width scales match exactly, and all five meshes pass channel, topology, and schema checks on each preset. Both variants keep 1,200, 900, 600, 300, and 0 cards. All three round 1 TypeScript tests pass. Unity 6000.6.5f1's bundled Roslyn compiled the V2 runtime, V2 editor, and look harness with zero errors or warnings using the scratch project's generated compiler arguments.

`SC_V2_LOD` selects the render mesh and binds the surviving curves in mesh order. LOD0 uses the original compile path. LOD4 draws the scalp paint without a card renderer. `work/unity-jobs/lod2.json` queues LOD1 at MSAA 4. The Editor batch run and visual review are pending. The AET-32 ready manifest excludes the parked AET-5 files and this round is uncommitted.

### 2026-11-30 · AET-32 round 1 of 5 · ready commit on `49b8a4f`

`compileHairPresetV2Lods(preset)` compiles the five meshes from one set of curves and Bishop frames. Each level returns its mesh and the surviving LOD0 card indices in emission order. The shuffle hashes the float32 seed in UV1.w with the layer in UV3.w, sorts within each layer, and merges those orders with layer priority. One global midpoint rank per card drives the 100/75/50/25/0% cutoffs. The cutoffs round to the nearest whole-card count, with exact half-card ties rounding down.

AET-32 says “budget triangles first, then clumps.” This pass prioritizes triangles that contribute to coverage and silhouette, and drops whole ribbons. From fastest to slowest thinning, StrandCards (flyaways) give up detail first, then FadeCaps (short hair backed by paint), EdgeCards (edge breakup), MainLocks (silhouette), and InnerMass (core scalp coverage). The shipped compiler emits MainLocks, InnerMass, and FadeCaps. The 75/50/25% cutoffs are card targets. Triangle totals depend on which card profiles survive. [AET-32](https://linear.app/aetherstrand/issue/AET-32/full-8-channel-card-atlas-baker-2048-32-tile-and-consistent-lod)

Width multiplies by the reciprocal of the realized per-layer keep fraction. The maximum scales are 2× for MainLocks and InnerMass, 1.5× for EdgeCards and StrandCards, and 1.4× for FadeCaps. Widening preserves arch depth and the compiler recomputes the InnerMass width caps at the larger width. The existing ribbon UV inputs carry through generation. LOD4 supplies an empty card mesh for the paint-only level.

| LOD | Cards (InnerMass / MainLocks / FadeCaps) | Triangles | Top ray coverage | Fade ray coverage |
| --- | ---: | ---: | ---: | ---: |
| 0 | 1,200 (237 / 722 / 241) | 62,520 | 99.23% | 31.26% |
| 1 | 900 (199 / 575 / 126) | 46,040 | 99.12% | 27.79% |
| 2 | 600 (148 / 387 / 65) | 30,080 | 98.64% | 20.40% |
| 3 | 300 (88 / 188 / 24) | 14,480 | 96.62% | 12.57% |
| 4 | 0 | 0 | 0% | 0% |

The geometry probe casts double-sided rays from a 128×64 midpoint grid on the preset's analytical scalp, using a 0.0005-unit start offset and a 0.2-unit reach in preset space. The follicle-mask cutoff of 0.5 and the preset length threshold give 3,518 top and 2,530 fade samples. The numbers measure triangle coverage with no alpha or paint sampling. At LOD3, the eight azimuth sectors each retain 19.3–30.2% of their original cards. The head SDF probe found zero inside vertices at LOD0–3 on the shipped preset.

The targeted TypeScript check and all three tests passed. Both LOD0 paths match the pre-change mesh bytes for shipped and `fadeLayFlat`. Tests also cover deterministic ranks and meshes, nested card identities, layer ordering, width bounds, mesh validity, and shipped top coverage and sector retention. Run `node node_modules/tsx/dist/cli.mjs --test src/v2/cardLod.test.ts`. Tobin transition capture and Unity verification carry forward to the C# round.

The TypeScript L1 SH baker processed the five shipped meshes with its default 64 rays per vertex and the preset's head SDF. One PC run took 45.84, 28.36, 13.45, 4.10, and under 0.01 seconds for LOD0–4 respectively. The output coefficients were finite and the baker preserved layer IDs.

The ready manifest lists the four AET-32 paths. The parked AET-5 edits block `land.ps1 -Review` because the script requires the clone's changes to match the manifest exactly.

### AET-8 round 2 of 5 · `d5d7d53`

The compiler appends the contour guides after Bridson tuning and thinning. The 256 ordinary guides retain their order and seeds, and the modifier stack processes the row separately so clump leader selection cannot change the ordinary curves. Row children stay inside the configured front region and on the paint side of the contour. The row does not contribute InnerMass.

The shipped contour stays at mask 0.34. Spacing is 0.415× the initial mask-adjusted Bridson radius. The shipped `hairlineRow.halfWidth` is 0.1875 turns (67.5° each side) and the minimum keep is 0.015. The TS and C# defaults for omitted half-width remain 0.125 turns (45°).

| Measurement | Round 1 | Round 2 |
|---|---:|---:|
| Guides on the contour | 9 | 25 |
| Contour guides in the original front sector | 9 | 13 |
| Contour guides in the temples | 0 | 12 |
| Largest adjacent root chord, preset units | 0.04295 | 0.02927 |
| Emitted row child cards | 6 | 20 |
| Low-keep nape guide and child cards | 21 | 10 (s2 count) |

The contour extends from `u = 0.3125` to `u = 0.6875`, at both limits of the configured span. For each adjacent pair, projecting the generated tufts along the line between the roots gives a largest gap of 0.00912 preset units, 44% of the narrower tuft in that pair. The first five mesh rings alone give a largest gap of 0.01209, 65% of the narrower tuft. The root rings alone still show wider gaps where the temple contour turns. Claude judges the visible spacing and paint-edge coverage in Unity.

CX-3 passed on shipped, `fadeLayFlat`, row disabled, and omitted half-width. The TS and C# toggle probes found all 256 ordered ordinary roots and all 187 non-front roots byte-identical with the row on and off. The TS roots also matched the `7407370` s2 source exactly. Ordinary compiled guide curves matched in both runtimes. TS ordinary children and InnerMass matched as well.

Queued `work/unity-jobs/a8r2.json` for Claude's back, CL-6 hairline, and close front renders at MSAA 4. The ready manifest covers the AET-8 changes. The parked AET-5 files remain in the worktree and outside that manifest.

### 2026-12-01 · AET-8 front hairline roots · ready commit on `d5d7d53`

Read Claude's diagnosis and inspected the s2 CL-6 sheet in the main checkout. The debug hairline has a red band below the root dots. The compiler now samples the first rising mask contour in frontal columns, seeds guides center-out before interior Bridson, and retains them through guide thinning and card emission. Interior candidates still use the normal separation against the row. The fixed guide budget stays at 256.

The shipped preset uses mask 0.34, close to the diagnosed full-paint edge at the front center, and 0.75× the local radius between row guides. That tighter row-only spacing fills the narrow frontal edge while interior spacing stays at 1×. The scope is the frontal 45° on either side of the nose, with effective keep ≥0.45, where the shipped contour's retained guides have keep 0.488–0.576. Temple-edge keep in the diagnosis is only a few percent. The optional config defaults to disabled, mask `minFollicleMask`, spacing 1, and minKeep 0.5. Paint and shaders were unchanged.

Row children keep the usual layer check and reject candidates below mask 0.34, outside the front sector, or below the keep floor. On the final guides the legacy child gate would admit 16 candidates, three below the row contour. The stricter gate admits 12 and the existing fade-card gate emits six of them.

| Azimuth region | All guides before → after | Row guides | Accepted row children | Ordinary and row guide/child cards at local keep <0.45 before → after |
|---|---:|---:|---:|---:|
| Front, 0–45° from nose | 39 → 45 | 9 | 12 | 0 → 0 |
| Temple, 45–67.5° | 30 → 23 | 0 | 0 | 6 → 5 |
| Side, 67.5–135° | 113 → 112 | 0 | 0 | 26 → 24 |
| Nape/back sector, 135–180° | 74 → 76 | 0 | 0 | 10 → 21 |

The back-sector increase comes from ordinary Bridson resampling and thinning under the fixed guide budget. It merits looking closely at the back view for low-fade chips even though zero row roots or row children land there.

TS probe of the lowest guide root in each front X bin, using scalp positions with `z > 0.12`. Entries are `v / mask` in preset coordinates.

| X bin | Before | After |
|---|---:|---:|
| −0.24 to −0.18 | 0.3745 / 0.4179 | 0.4289 / 0.3924 |
| −0.18 to −0.12 | 0.5202 / 0.7523 | 0.4780 / 0.3400 |
| −0.12 to −0.06 | 0.4922 / 0.4114 | 0.4829 / 0.3400 |
| −0.06 to 0 | 0.4952 / 0.4248 | 0.4864 / 0.3400 |
| 0 to 0.06 | 0.5368 / 0.8231 | 0.4864 / 0.3400 |
| 0.06 to 0.12 | 0.5393 / 0.8531 | 0.4829 / 0.3400 |
| 0.12 to 0.18 | 0.4902 / 0.5008 | 0.4780 / 0.3400 |
| 0.18 to 0.24 | 0.3942 / 0.3794 | 0.3620 / 0.3767 |

Done check: CX-3 passed on shipped, lay-flat, disabled, and an enabled fixture with omitted defaults. Root and guide row flags matched exactly. The TS probe checked that every row root hits the contour, all nine are eligible to emit a card, all accepted row children pass the contour and scope gates, and all root pairs meet their applicable spacing. Omitted and explicitly disabled presets matched the base's ordered 256 roots exactly, including UVs, positions, and radii.

Queued `a8r1` on the Codex tree with `SC_V2_CL6CHECK=1`, `SC_V2_MSAA=1`, `SC_V2_ALPHA=0`. The two scripts are `V2LookRender.cs` and `ParityRender.cs`; confirmed the harness writes `a8r1_back.png` and `a8r1_dbg_hairline.png`. The existing scratch project has the coverage marker shader. AET-5's files are parked in place and excluded from the ready manifest. For an isolated job snapshot, park them before approving the tree as for landing. Claude checks the four top-zone floors and the hairline and back against s2 and the game reference.

#### Pending Linear write for Claude

> AET-8 hairline root row is ready on `d5d7d53`. The shipped compiler adds nine protected guides at mask 0.34 in the frontal sector. No row guide or row child lands at temple, side or nape. The child gate rejects roots outside the row's mask and keep region. CX-3 passed on shipped and lay-flat, and disabling the row preserves the baseline exactly. The TS front-bin and regional results are in CODEX_LOG. Ordinary low-keep cards in the back sector increased from 10 to 21, so please check for stray cards in the back render. Unity job `a8r1` is queued for the visual review and coverage floors. Codex thread `01a22ecf-b564-7c93-9bad-a70b009cbeda`.

### 2026-12-01 · AET-49 code nits · landed `3a8c95b` (Codex `d5d7d53`)

- **Thin-band seeding.** Both builders now submit side and contour-crossing row candidates as numerator/denominator pairs. The precheck rejects zero and subnormal divisors, which a flush-to-zero execution mode could treat as zero. It also rejects pairs with different signs or a numerator magnitude at least as large as the denominator. These cannot produce an interior row. Small normal coefficients can still produce valid rows, so the check avoids an absolute authoring epsilon that would erase valid narrow bands. The per-row horizontal bounds still divide only after finding opposite inside/outside endpoints.
- **UV probe.** `SC_V2_UVPROBE` writes the vertex-color channels through the unlit `ScalpMarker` shader into the single-sample linear `ARGBHalf` coverage target. Post-processing is disabled. `Grab` copies into `RGBAHalf` and bins `GetPixels()` directly. The bin input bypasses the beauty tone map and the coverage PNG's 8-bit palette. Unity treats floating-point render targets as linear data. Half-precision rounding is at most about 0.000244 for coordinates in [0, 1] with round-to-nearest, much smaller than the 1/16 and 1/12 bins, but it can move a sample near a boundary. A numerical check gave `u=0.4999 → 0.5`, so bin 7 becomes bin 8. This is a source and numeric check. No GPU readback calibration was run. [Unity floating-point render targets](https://docs.unity3d.com/en-us/engine/6000.0/script-reference/unityengine/rendertexturereadwrite)
- **Harness proposal for Claude.** Make the `Grab` readback texture explicitly linear with the five-argument `Texture2D` constructor. Keep half precision for coarse bins and add a known-value swatch around a bin boundary if the probe is used as a gate. The larger diagnostic risk is geometric: the marker projects raw wrapped U at each vertex, so seam triangles can interpolate across the middle of the atlas. For seam-sensitive use, reuse the fitter's triangle unwrapping and wrap U after interpolation, before binning. `V2LookRender.cs` and the marker shader were left alone.

Done check: rebuilt the mirror with zero warnings or errors. CX-3 passed on shipped, `fadeLayFlat`, and a scratch 2×129 field whose valid bands fall between area-probe rows and whose authored nodes all fail the joint mask/length test. Both vertical mask slopes are exactly zero in the qualifying cells. Both mirrors recovered two roots, at `u ≈ 0.20833 / 0.79167`, `v = 0.013671875`. TS ordered shipped roots matched `7407370` exactly, including UV, 3D position and radius for all 256 roots. SHA-256 of the ordered JSON matches before and after at `732aa537c6ca8fb0625ad02d7e877911fc84f6cc904eda46629b48cfcb3be63c`. The manifest lists the two compiler files and this log. No Unity job for these nits.

Claude reviewed and landed the guards with CX-3 passing again. The UV readback and wrapping proposal is recorded on AET-49 for Claude to apply when the probe is next needed. Items 2 and 3 remain with Claude.

### 2026-12-01 · AET-52 step 1 · landed `7c6f000`

Wrote the [scalp paint material decision](decisions/scalp-paint-material.md) for Claude review round 1. It compares a color-only skinned overlay, a material append or Renderer Feature, skin-property copying, and an integration in an owned skin shader. It recommends the separate overlay and a shared per-hairstyle shading state. The note keeps avatar-owner setup choices with Jaycee and specifies shader variant retention and the rendering and Windows x64 IL2CPP checks for the build step.

Done check: traced the material factory, UV selector, `PaintHead` and `MatchHairShading` callers, the four shader passes, the card queues, and installed URP 17.6. Verified the Unity 6000.6.5f1 Windows x64 IL2CPP variations, x64 C++ compiler and Windows SDK libraries are installed. Checked the note against AET-52 and reviewed the ready manifest. This step needs no Unity job. The shader and parked AET-5 edits were left alone.

Claude's round 1 review added A2. The revised note recommends a dedicated paint submesh on the existing fitted head copy. It retains the original skin slots, adds one draw and one material slot, and shares the existing skinning. The separate renderer remains the fallback with an Editor-baked overlay, subject to strict depth matching. Verified against the bake's existing submesh copy, the core's `AlphaTest` depth write, and the tips' `Transparent` queue. The note now records core → paint → tips order, the 7× variant cost for the color pass, and the Inspector material-slot question for Jaycee. The two-file ready manifest remains in place for round 2 of 5.

Claude approved round 2, landed and pushed `7c6f000`, and posted the Linear update. Step 2 waits for Jaycee's answers to the note's avatar-owner questions.

### 2026-12-01 · Claude shader fixes · Sol review round 2

Claude reported that Sol round 2 left one partial finding for raw light-direction `normalize` in `HairShVisibility` and one comment nit. Claude's fixes are now in `7407370`.

### 2026-12-01 · AET-50 · landed `be8e72f`

Both ribbon builders put the column edge first, because B × T faces the authored normal. Each builder checks the triangle against the emitted float32 positions and normals in binary64, then swaps its last two indices when the face points against the normal. Reversing all triangles by itself leaves 90 against on the shipped preset and 88 with `fadeLayFlat`. The extra check corrects those local folds without moving vertices or altering the normals that drive shading.

Done checks:

- CX-3 passed on the shipped preset and `fadeLayFlat`. Both runtimes reported zero against or orthogonal faces. The shipped counts were 41,262 MainLocks, 11,201 FadeCaps and 4,740 InnerMass non-degenerate triangles. Lay-flat had 3,749 FadeCaps. MainLocks and InnerMass counts matched the shipped preset. The checker counts collapsed, zero-area tip triangles separately. The shared ribbon fixture covers all four profiles and all five layers, including EdgeCards and StrandCards as tip geometry. Its pointed tip exercises the zero-area case.
- Seven native Unity EditMode cases passed, covering five layers before and after an anisotropic mirrored fit, plus full shipped and lay-flat compiles.
- Before and after, every TS vertex channel was byte-identical on both presets. The same triangle corners remain in the same slots, with only the second and third indices swapped where needed. No frozen index hash needed an update. CX-3 still requires exact index parity and the five bone-weight fixtures passed. Unity assigns card weights to vertex ranges from the ribbon callback. Triangle order has no effect on those ranges.
- `FitMeshToHead` keeps the reflected-X index swap and transforms normals by inverse scale. The head binding's face normals and the scalp UV seam logic use the source avatar triangles. V2LookRender's geometric coverage collider adds both windings. Its diagnostic `SC_V2_FLIPWIND` is left unset for the AET-50 run. The V2 core and tip shaders are two-sided and consume the corrected facing. The legacy web shader's `gl_FrontFacing` is on a separate mesh path. The V2 TS compiler is the parity reference.
- TS SH baking defaults to double-sided and an eight-sample-per-vertex before/after probe had identical L0 and L1 coefficients on both presets. The C# SH configuration also defaults to double-sided and its bake forwards that flag to the ray test. The runtime bake button is a stub, with no active C# call to change.

Unity job `aet50-winding-tobin` produced all four `a50w1` views. Claude compared them with the `SC_V2_FLIPWIND` t12 harness render and reported a maximum pixel difference of 0 in each view. Top coverage remained 0.932 / 0.965 / 0.986 / 0.994. Claude handles the Linear close.

Landing notes from Claude. `land.ps1 -Review` required the exact manifest worktree, so Claude stashed the parked AET-5 files for the land and restored them afterward. PowerShell 5.1 left `$PSScriptRoot` empty while evaluating the `-Target` parameter default. Claude moved the default into the script body in the main checkout. That change is pending Claude's next commit.

### 2026-11-30 · AET-43 · landed `1b52b3a`

Checked the close against the Tobin results and the keep-all nape pose sheet at `21b268a`. Under yaw ±45° and pitch ±30°, the worst guide and child drift were 0.623 mm and 0.739 mm. The recorded EditMode run passed 2/2. Claude and Terra round 1 saw no gap on the pose sheet, with some individual root contacts obscured by dark paint. Re-ran CX-3 on shipped and lay-flat presets. Both passed, including the card-weight fixtures. [AET-43](https://linear.app/aetherstrand/issue/AET-43/nape-skinning-pick-how-the-lowest-fade-cards-follow-the-neck)

### 2026-11-30 · AET-49 items 1, 4, 5, 6 · landed `78b1f1e`

Checked Claude's round 1 review and the recorded isolated Unity paint-ramp render. The thin-band seed, clipped paint ramp, narrow whorl falloff, and compiler-sourced Bishop diagnostics are landed. The isolated ramp comparison was pixel-identical on the shipped preset. Rebuilt the mirror with zero warnings or errors and ran CX-3 on the shipped preset and with `fadeLayFlat` enabled. Both passed. Items 2 and 3 still need Claude's fixes and reference checks. The connector rejected the Codex status comment because write approval is unavailable. [AET-49](https://linear.app/aetherstrand/issue/AET-49/code-review-r1-nov-30-commits-guide-area-probe-breakup-under-roots)

### 2026-11-30 to 2026-12-01 · AET-5 · parked

The reference outline comparison is an unverified draft. Its files remain in the clone at Claude's request. Revisit after AET-50, AET-52 and the AET-49 nits. The Dec 1 review sets Unity-only scope for V2 and retains TS for parity. [AET-5](https://linear.app/aetherstrand/issue/AET-5/debug-tools-reference-outline-score-hair-shell-grid-debug-views)

### 2026-11-30 · Even-split setup · verified at `fe46a90`

Write, readback, and probe cleanup passed in both `work/ready-commit/` and `work/unity-jobs/`. Claude's checkout source and branch are readable. Direct shell HTTPS to GitHub failed, while Linear reads and offline CX-3 passed. Local PowerShell policy blocked invoking the Unity runner in the sandbox. The agreed queue uses Claude's process to run it. The approved split confirms Astra and Terra availability. This handoff needed neither model for a new review. [Even-split plan](https://linear.app/aetherstrand/document/v2-split-even-version-how-claude-and-codex-share-the-work-80c599b6042f)

### 2026-11-29 · Setup · this commit

Initialized the lane log. Verified the clean `codex-lane` checkout at `6b84e1e`, read Claude's setup log, and confirmed .NET SDK `11.0.100`. CX-3 is first because it gates CL-1. No action requested from Claude at setup.

### 2026-11-29 · CX-3 · this commit

Added the TS/.NET V2 mirror harness. It compares ordered Bridson roots and spacing, guide stages, Bishop frames and max step, per-layer card counts, topology, and every vertex and UV channel. Both runners use production compiler sources. The C# runner uses a Unity API shim.

Done check: built with .NET SDK 11.0.100 with zero warnings and errors, then ran against the shipped undercut with the existing AetherStrand checkout's tsx. The shared-input ribbon fixture passes. A zero-follicle-mask preset exits 0 and reports both SDF minima as having no samples. The full preset exits 1 and reports all 45 out-of-budget fields, grouped in the harness README. The two compilers agree exactly on 256 cards and 46,080 indices. Max Bishop normal step is 47.696723° TS and 47.635790° C# on this preset.

Claude handoff: fetch CX-3 and use the undercut report as the pre-CL-1 baseline. For a green CL-1 gate, resolve ordered root and control-point drift, especially the growth after SDF push-out, before comparing downstream frame and vertex deltas. Please confirm the max Bishop step in Unity when measuring CL-1.

### 2026-11-29 · CX-1.1 · this commit

V2 rejects zero, negative and non-finite fit scales, scales whose reciprocal overflows, and non-finite fit offsets before applying the fit. Positive scales leave the X mirror as the sole handedness reversal. Updated point, mesh and residual entry points. The mesh validates once before writing any channels.

Done check: ran an offline .NET check against Unity 6000.6.5f1 managed math assemblies. It passed invalid values on all three axes, invalid offset, rejection before mesh mutation, and a positive anisotropic fit with the expected winding and tangent handedness. Claude can re-measure this with the rest of CX-1 on Tobin.

### 2026-11-29 · CX-1.2 · this commit

BuildHeadSurface now bakes the supplied neutral rig pose through the same skinning path used for drift. It keeps the head-weighted triangle selection and vertex remap. TryComputeFit uses the baked points from that selected surface for landmarks, and the Tobin harness uses the new entry point. V1 calls the same point fitter with its original sample selection and arithmetic.

Done check: compiled the production sources against the installed Unity managed assemblies and verified the neutral-surface fit on a known point set plus the CX-1.1 checks. Claude needs to run the actual skinned bake and V1 comparison on Tobin. A neutral bake can correct the fitted shape and the root's starting location. Pose-dependent motion from neck weights still needs to be measured.

### 2026-11-29 · CX-1.3 · this commit

Calibrates winding at the crown with head-local +Y probes. The upper quarter excludes lower face and neck hits. Four probes offset by a tenth of the head span supplement the centre probe so a seam or hole under one ray does not decide the sign. Grazing hits with less than a quarter of the face normal along +Y cannot orient the crown. Opposing votes, including near-coincident hits within 10 um, or the absence of a confident hit reject the candidate surface.

Done check: offline .NET check against Unity's managed math assemblies passed outward and flipped crown winding, inconsistent votes and no usable crown. Claude needs to verify that Tobin yields a confident crown in its neutral pose and compare penetration before and after.

### 2026-11-29 · CX-1.4 · this commit

Signs the closest point with the face normal, the sum of incident edge normals, or the corner-angle-weighted vertex normal. Exact-position UV/normal splits share incident normals. Opposed normals that cancel yield no signed hit. Push-out uses the closest point plus the margin along its outward feature normal so it can cross a concave edge. On the open head patch, signs are local to the sampled surface. Offsetting along the feature normal sets displacement from the hit, while clearance from both faces can be smaller at a sharp concavity. [Bærentzen and Aanæs, 2005](https://orbit.dtu.dk/en/publications/signed-distance-computation-using-the-angle-weighted-pseudonormal/)

Done check: offline .NET tests using the installed Unity managed assemblies passed a concave edge where the first face alone gives a zero dot, a split-vertex corner, an outside face and a concave push-out. Claude needs to re-measure penetration and visually check the temples and neck seam.

### 2026-11-29 · CX-1.5 · this commit

The Tobin report now gives neutral offset separately as the distance between the bound point on the captured binding surface and the same point on a fresh neutral bake. Yaw, pitch and blendshape drift start at that fresh bake. The pose summary excludes the neutral offset. Head rotation and blendshape weights are restored if a sample fails.

Done check: offline .NET check on the production calculation reported a 5 mm neutral offset and a separate 2 mm pose delta. Claude needs to verify the new JSON and inspect the neutral offset and yaw/pitch drift on Tobin independently.

### 2026-11-29 · CX-1.6 · this commit

Projection and drift summaries now count measured samples. The report writes null distances for an empty set and logs “no samples.” Measurements initialize their extrema from the first real sample, including a range entirely below zero. Invalid roots and non-finite pose samples do not contribute to drift summaries.

Done check: offline .NET tests passed empty projection and drift, a one-sample negative range, and all earlier head-binding cases. Claude needs to verify the JSON report on Tobin along with the rest of CX-1.

### 2026-11-29 · CX-2 · this commit

Added a Unity-free .NET suite linked to the production C# fit and binding files, with the same vector math shim as CX-3. It checks tiny, collinear, repeated-index, NaN, all-degenerate, flipped winding, negative and non-finite fit scales, concave edges, empty input, and separate neutral and pose offsets. Added a package EditMode test assembly under Tests/Editor/V2 and a synthetic head/neck rig that checks neutral skinning through binding, landmarks and drift.

Done check: dotnet run passed all five test groups. The EditMode source compiled offline against Unity 6000.6.5f1 managed assemblies and the test project's NUnit DLL with zero warnings or errors. Claude needs to run it in Unity, add this package to the scratch project's testables if required, and run V2HeadBindingTest and TobinFitTest on Tobin.

### 2026-11-29 · CX-4 · this commit

Wrote the follicle-mask UV decision memo with head UV0 re-baking, a dedicated scalp UV channel, and shader projection. It specifies the inverse head fit and the mask baker's angular range, records the current double UV transform, and compares costs, texture and mesh seams, deformation stability, and the documented Square Enix authoring pattern.

Done check: traced the TS and C# baker mapping and each Unity mask lookup, and checked the comparison against the Square Enix SIGGRAPH workflow. Jaycee picks an option. Claude adds the Tobin visual comparison and owns CL-6.

### 2026-11-29 · CX-5 · this commit

Read the rerun 6b raw split logs and the checked-in call sites. The commonly quoted **2.151 vs 1.621 ms** is the [baseline hairstyle row](../previews/v2-slice1/rerun6b/split_il2cpp_burst.txt). The hybrid row is **2.228 vs 1.765 ms** in run 1 and **2.211 vs 1.663 ms** in run 2 with Burst on versus off. The hybrid solver gains 0.268 and 0.213 ms respectively. Upload medians stay within 0.05 ms across these comparisons. The slowdown is logged in the mesh build bucket. [No-Burst run 1](../previews/v2-slice1/rerun6b/split_il2cpp_noburst.txt) · [Burst run 2](../previews/v2-slice1/rerun6b/split_il2cpp_burst_r2.txt) · [No-Burst run 2](../previews/v2-slice1/rerun6b/split_il2cpp_noburst_r2.txt)

`AetherStrandWebMesh.Update` flattens lock descriptors, pins existing arrays, calls `AetherStrandMeshKernel.Build` once synchronously, and uploads afterward. There is no job scheduling, completion or batch-size tuning in this path. `AetherStrandInterLock.Pairs` likewise runs synchronously. Its symmetric scatter updates both nodes in a fixed order, so job partitioning would change accumulation unless the reduction order were preserved.

The likely remaining difference is generated code in the ring kernel. The smoothed path repeats strict double-precision `Sin` and `Pow` for values determined solely by the smoothing and ring index. The outer loop carries frame state across rings. The innermost seven-vertex loop is short, writes three interleaved output streams and reads profile tables through raw pointers with no explicit aliasing contract. These traits limit likely SIMD gains. C++ from IL2CPP can also be optimized, but vectorization, inlining, spills and transcendental lowering in the measured build require compiler output or a narrower timing. The current logs cannot attribute 0.46–0.55 ms to a specific instruction sequence. A single direct-call boundary per frame does not explain a per-lock scheduling cost. Keep strict semantics because NaN is a sentinel for tip parameters and fast math may change results. [Burst FloatMode](https://docs.unity3d.com/Packages/com.unity.burst@1.8/api/Unity.Burst.FloatMode.html) · [Burst alias annotations](https://docs.unity3d.com/Packages/com.unity.burst@1.8/api/Unity.Burst.NoAliasAttribute.html)

Proposed first change after Claude's isolated baseline is to tabulate the smoothing-only root/tip factors for each supported smoothing level and ring index, using the existing formulas and precision. Leave per-style tip parameters live, keep mesh order and separate the kernel clock from descriptor flattening and upload. Only consider a documented no-alias contract for proven-disjoint buffers if generated code or a separate A/B identifies the seven-vertex write loop as the bottleneck.

Done check: cross-checked both run pairs and confirmed that neither kernel schedules jobs. Claude needs to compare IL2CPP with the solver Burst setting fixed and the mesh kernel switched independently, using the same hairstyle, pose sequence, architecture, frame count and build flags. Time flattening, the kernel and upload separately. Compare median and p95, and check positions, normals and tangents against the existing parity tolerances before accepting a kernel change.

## Lane handoff · 2026-11-29

| Item | Codex commit | Remaining handoff |
|---|---|---|
| CX-3 | `c267581` | Claude can run the compiler gate now. Shared-input ribbon and empty-mask checks pass. Shipped undercut reports 45 out-of-budget fields that need compiler-side work before the gate is green. |
| CX-1.1–CX-1.6 | `6e135ee`, `6f0a85e`, `69ae5fa`, `0488640`, `76f1ff2`, `b985f34` | Claude runs V2HeadBindingTest and TobinFitTest, checks neutral and neck drift, penetration and winding on Tobin, and renders the binding views for CL-4. |
| CX-2 | `c6bc1f0` | Unity-free tests pass and EditMode source compiled offline. Claude runs EditMode in the scratch project. |
| CX-4 | `b68ef4b` | Jaycee chooses the UV option. Claude adds Tobin visual notes and implements CL-6. |
| CX-5 | This commit | Analysis and proposed optimization are ready. Claude runs the isolated baseline before any kernel change. |
| CX-R | No request in Claude's log | Review on request. |

### 2026-11-29 · CX-3 root cause · this commit

Traced the Bishop maximum to guide 162, frames 6→7. TS reproduces the 47.63579° C# angle on C# final points. Promoting only C#'s SDF gradient closes 98% of the angle gap. The early Bridson and guide discrepancies and the later amplification share an incompatible precision contract.

Done check: reproduced all 45 failing fields and then passed the unmodified gate in scratch copies of both the original 256-card preset and CL-1 coverage commit `5cd3a23` with 1,236 cards. Binary64 C# compiler math passes when it reads original JSON and matches TS's binary32 storage boundaries for segment rest lengths and mesh channels. Widening the rest-length buffer or retaining float-rounded preset inputs still fails. Both compiler source trees were read-only for this investigation.

Claude handoff: implement the tested precision contract and run Unity re-measurement. The memo records the exact changes, the same-input Bishop/SDF replays, and maximum errors by stage. [CX-3 compiler precision](decisions/cx3-compiler-precision.md)

### 2026-11-30 · CX-3, CX-2 and CX-1 catch-up

The shipped undercut passed the CX-3 mirror with zero failing checks. TS and C# agreed on 256 guide roots and 1,205 cards. The maximum Bishop normal step was 43.089618° in both, and the largest reported shipped mesh-channel delta was 2.98e-8. The mirror built with zero warnings or errors using temporary build directories after the default directories denied writes.

Linked `AetherStrandDoubleMath.cs` into `V2MathTests.csproj` alongside the production mesh schema. All five groups passed with `dotnet run`. The head-binding Editor source, `NeutralHeadBindingTests`, and `V2HeadBindingTest` compiled offline with zero errors against Unity 6000.6.5f1 managed assemblies and the scratch project's NUnit DLL. The Tobin harness update also fixes the missing braces in the pose JSON loop.

The Tobin harness now measures child and InnerMass projection, neutral offset and pose drift, and reports invalid bindings for both. Guide measurements retain their slice-1 JSON keys and calculation. The six new fields are `childRootProjection`, `childNeutralOffsetMm`, `childRootDriftMm`, `innerMassRootProjection`, `innerMassNeutralOffsetMm`, and `innerMassRootDriftMm`. A synthetic offline check parsed all six new fields and the three guide measurement fields as strict JSON, including null distances and zero samples for empty InnerMass.

Claude needs to run `AetherStrand.V2.Editor.Tests.NeutralHeadBindingTests` in the Unity scratch project and run `V2HeadBindingTest.Run` and `TobinFitTest` on Tobin. Compare the guide projection, neutral offset and pose drift with the slice-1 baseline, confirm the child and InnerMass counts and invalid bindings, and inspect the saved front and three-quarter views for temple and neck clearance. Capture one report with InnerMass disabled and one with it enabled to exercise both report cases.

### 2026-11-30 · CX-1.8 · bone-pose root drift

`bonePoseWorstRoots` records up to five roots per guide, child and InnerMass group for each head yaw and pitch. Each row gives the zero-based group index, fitted root position in head space before binding push-out, compiled card layer, drift, bound triangle index and the minimum and mean skin weight per influencing bone. Each mean covers all three source vertices, including any zero weights. `bonePoseDriftSummary` gives the count strictly above 1 mm across the three groups and the median and minimum of those roots' triangle mean head weights. Both weight statistics are null when the count is zero. A `V2HEAD worst` line per group identifies the largest drift in each bone pose.

All six Unity-free test groups passed. The head-binding Editor source, unchanged `NeutralHeadBindingTests`, and Tobin harness compiled offline against Unity 6000.6.5f1 managed assemblies and the scratch project's NUnit DLL with zero errors. A synthetic report parsed as strict JSON and covered the top-five cutoff, ties, the strict 1 mm threshold, escaped bone names and an empty pose.

On Tobin, compare the guide yaw and pitch maxima with the CL-4 measurements of 5.485 and 4.681 mm. A concentration of the worst roots at the nape on `FadeCaps` triangles with appreciable neck weight supports skin deformation as the cause. Millimetre-scale drift on essentially rigid head-weighted triangles warrants checking the selected triangle and the posed-surface transform.

### 2026-11-30 · CL-1 push-out round 4

The TS and C# shell solvers score head-clearing fallback samples continuously across the shell tolerance. When the averaged endpoint fails to clear the head or leaves more shell excess than a useful fallback, the solver tries the verified sample. Small gains shorten the step toward that sample. Near the shell, bracket refinement checks both head clearance and shell excess. Each segment reuses its sampled geometry across passes.

CX-3 now replays frozen pre-push points for guide 143 at margins `0.03488081321120262` and `0.03488081693649292`, and the first segment of guide 140 at margin `0.03`. Both runtimes must pass the existing adjacent-margin tip-shift budget for guide 143. The guide 140 endpoint must clear the head margin and leave at most `0.0004` shell excess. The TS/C# tolerances and the older fixtures' limits are unchanged.

| TS check | Before at `23e0ebd` | Round 4 |
|---|---:|---:|
| Guide 143 adjacent-margin tip shift | 0.11330569 | 7.50e-8 |
| Guide 140 first-segment shell excess at margin 0.03 | 0.00265110 | 0.00037240 |
| Guide 210 adjacent-margin tip shift | 2.31e-7 | 2.29e-7 |
| Guide 156 segment 6 shell excess at scalp −10% | 9.80e-8 | 9.80e-8 |
| Scalp −15% compile median on the round 3 preset | 438.9 ms | 456.0 ms |
| Scalp −15% compile median on the shipped preset | 490.6 ms | 512.7 ms |
| Narrow-cap locked-root segment length | 0.110010 | 0.110010 |

Distances are in preset units. Guide 140's final head clearance was `0.03036373`. The timing run used three warmups and nine paired measurements per version and preset, alternating execution order in a single Node process. The median rose about 4% on each preset.

The standalone mirror built with zero warnings and errors. CX-3 reported zero failures on shipped, `p_inner`, `p_seed99`, `p_clamp6`, `p_flow56`, `p_im_shell`, `p_col006`, and `p_notaper`. Across TS guide, child and InnerMass curves, both shipped and `p_seed99` had zero turns over 90°. Their maxima were 83.75° and 77.42°, respectively, before and after the change.


### 2026-12-02 · AET-45 / AET-26 · Soft hairline and right-temple highlight

Code commit c585999 leaves hairline-row guides out of lockStage body and shade in both compilers. Lock cards use the rounded per-lock highlight on their front faces and standard two-sided hair shading underneath.

The Unity renders show the broad hairline cards in og18, the restored soft transition in og19, and the dimmed right-temple shard in og20. Term 13 captures og19d and og20d show the specular change. The og20 and og20d Unity logs both passed, with 558 cards, 15,070 vertices, zero invalid roots, and zero remaining penetrations after push-out. See [the local comparison sheet](../previews/v2-slice2/work/aet45-aet26-temple-hairline.png).

CX-3 passed on undercutLocks (558 cards), undercutFade (1,200), nobleHime (2,078), nobleHimeSimple (767), and a temporary nobleHimeSimple input with lockStage body and shade enabled (767). The shipped nobleHime, nobleHimeSimple, and undercutFade outputs matched 0297e61 byte for byte in both compilers, including all five LODs. Repeated runs of the unchanged Noble Hime baseline produced different Node V8 serialization hashes with JIT enabled, so the TypeScript byte comparison ran in one process with JIT disabled.

### 2026-12-03 · AET-58 · Guide M1 real-head collision

Started `codex/guide-m1-real-head` at frozen `scorer/stop2` e9b37ce after saving the AET-45 follow-up separately as 19253bc (`WIP: not accepted`) on `codex/aet45-shape`. Claude was unavailable; Jaycee explicitly overrode that coordination blocker and gave Codex ownership. No merge or PR.

Added the external collision audit, generic neutral-head baker, sparse narrow-band field plus exact triangle residual, TS/C# collision integration, outer JsonUtility flag and fixtures. Baked fade, locks and hime. The fit is identical to scorer/Unity capture. Open neck/ear boundary loops are sealed for collision only; render mesh and frozen scorer remain unchanged. Each block adds 1,428,849 bytes at 70×83×76 / 0.012-unit resolution.

All three seeds for all three presets now have zero raw inside vertices and zero scorer pushes. New tests 9/9, frozen tests 12/12, parity all three presets/five LODs, legacy TS/C# all twenty LODs byte-identical. Native JsonUtility tests and all twelve Check A views pass. Evaluator hash is identical before/after; no source under tools/scorer changed.

The scorer still rejects every after case for Bishop continuity, plus front/3/4 coverage on fade's middle seed. This is a collision milestone, not accepted visual style quality. Actual native front/3/4/side/back before/after renders were inspected, including the final comparison. Locks back/crown patchiness remains; the hime shoulder band remains. The earlier 2,370 buried “lock children” were 1,982 inner-mass vertices plus 388 children; only 109 are direct short-lock-child vertices. Baseline Unity also already pushed the rendered mesh clear, so this evidence does not establish buried children as the cause of visible patchiness.

Full measurements, remaining failures, costs, capture provenance and artifacts: [real-head decision](decisions/real-head-collision.md). [Native comparison sheets](../previews/v2-slice2/guide-m1-real-head/). Jaycee subsequently authorized ongoing visual work and a review of repetitive failed approaches; the next experiment should address authoring/continuity with separate style data, rather than calling this numerical success a visual fix.

### 2026-12-03 · Autopilot · local-clearance correction and iteration review

M1 was pushed as 429e8da without a merge or PR. Continued on the separate `codex/guide-authoring` worktree under Jaycee's overnight authorization. Traced the hime's 177.88° frame turn to a 179.04° curve reversal introduced by final projection: a valid local body-clearance result plateaued one rounding cell below the numerical cushion, then the fallback pulled the hem back toward the head grid. TS/C# now retain a locally verified result within one query-lattice diagonal of that cushion, always at least the same collision margin. A 64-orientation synthetic capsule regression failed before and passes after; parity includes it.

All nine fixed preset/seed cases remain at zero raw inside vertices, zero pushes and zero push p95. Hime Bishop becomes 77.141 / 92.737 / 106.686°; first seed passes every frozen guard, other two fail Bishop. Remaining hime traces locate their sharp bends in the legacy layer stack, before push-out. Fade and locks retain their prior guard failures. Legacy twenty LOD outputs remain byte-identical independently in TS and C#. All three parity cases and twelve native Check A views pass. Ten focused collision/mesh tests pass. Frozen source and evaluator hash are unchanged.

Actual native front/3/4/side/back captures of all three profiles were compared by eye, including the final sheets. Hime's general shoulder band and locks' crown/back patchiness remain, so this correction is not called an accepted style improvement. [Correction, exact measurements and evidence](decisions/real-head-clearance-followup.md). [Review of repeated failed approaches](decisions/iteration-review-dec3.md).

Read-only Tripo access found two owned character busts with useful clump shapes; their previews were inspected and one GLB downloaded for local study. No credit-spending tool was called. Began a separate explicit-guide proof using hand-authored profile data; it is not part of the correction's native captures or acceptance claims.

### 2026-12-03 · AET-59 · Explicit paths and mesh-assisted authoring, WIP visual studies

Implemented opt-in, versioned guide data in TS and C#: named head-frame control paths with scalp roots, width profiles, continuous layers, pointed/blunt ends and nearby child interpolation. Fine hairline interpolation is separately optional. Legacy profiles do not enable this stage. Added a native JsonUtility check, parity integration, agent-facing format/commands, guide validation and a coarse authored-card footprint diagnostic. No style or avatar names enter compiler decisions.

Two ten-guide proofs and two fuller layouts were captured on Tobin in the original four-view rig. All final views were inspected again against their prior renders. The path control works, but the undercut is still a crown cage with a patchy back; the hime has broad side panels that flare away from the head and an unfinished crown/fringe. Neither study is an accepted hairstyle. Final profile head penetration and scorer pushes are zero; all eight final Check A views pass. Float32 parity passes both layouts across all five LODs, native JSON checks pass, and eighteen focused tests pass. The original twenty LOD meshes remain byte-identical, including a direct prior/current C# comparison with the baked head blocks. Two existing pre-bake `cardLod.test.ts` hash assertions fail identically at prior commit 4e30b3f; recorded without weakening them.

The optional hime row mapping is our own concrete iteration-loop example. Better bend numbers first hid fringe shrink; a length regression found the cause. Preserving physical length then exposed unsuitable long-row/short-fringe assignments; another regression fixed selection. The third native result remained visually wrong because this layout lacks guide-root support at those fine-row roots. Stopped that route and left hime row interpolation off instead of adding another mapping patch. The final hime's worst Bishop turn is 85.248 degrees, so this is not a guard acceptance claim.

Local mesh intake, dark-region selection, axis/UV previews and surface-control snapping were exercised without spending Tripo credits. The owned bust's separated hair volume is useful reference but still needs nape/collar cleanup and validated alignment. No character mesh/texture is shipped. A snapped neutral-head coordinate test compiles clear; actual cards fitted to the Tripo hair volume have not yet been demonstrated. Next work must improve authoring input and actual card footprints, rather than tune density/lift against these unfitted meridians.

[Full status, limitations and evidence](decisions/guide-authoring-progress.md). [Final undercut comparison](../previews/v2-slice2/guide-authoring/final/undercutLocks.png). [Final hime comparison](../previews/v2-slice2/guide-authoring/final/nobleHime.png). Frozen scorer and thresholds are untouched; evaluator hash unchanged, no held-out/search acceptance claimed. No merge or PR.


## 2026-12-06 — Qualia research handoff and offline stroke-fitting WIP

- Current owning implementation baseline is `codex/guide-authoring` at `88f15a0`, including real-head M1 and its plateau correction. The earlier AET-45 research is retained as historical evidence; M1/M2 were not rebuilt. New isolated worktree: `C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2`, branch `codex/guide-fit`. No changes to the existing worktrees or `scorer/stop2`.
- Verified downloaded current-baseline supplement: all 78 payload hashes, ZIP `d6d4080f484cabc5bfecfce849c59b3acc3f89f76604d55516f6ebddb4598bc3`. Recomputed all nine archived landmark residuals from the unchanged transform and 3D picks: fit RMS 2.064668 mm, held-back maximum 10.142628 mm; two fail the unchanged 7.598053 mm research gate. This replay does not independently validate anatomy or solve a new fit.
- Verified correspondence addendum: all 19 payload hashes, ZIP `80dc7735ccdbb2c647b1f128344f3732e42baaf8ebd73fb0fa61d2041e4b2fba`. Its independent ray audit reproduces original picks but establishes local surface/pick ambiguity. The measured back/top upper-central hits are 100% / 99.45% on common-mask hair faces, not independently labeled scalp. No proxy transfer was accepted. A different head morphology is a possible contributor, not a proven sole cause.
- Saved the unfinished stroke intake directly from Qualia's file explorer after its agent stopped with `Out of credits` (UI says resets Dec 9). ZIP `cfe55650732081857d7b72885e62dcb5c4d6102aa63d0bc6029a79628d6bdee9`, 47 files; safe paths/CRC checked and a separate local download inventory created. Verified pinned-input hashes, fit-input lock, six model images, prompt and raw output against the run record. Originals are under `work/qualia-stroke-intake-20261206/` in the v2-scorer worktree. This partial archive has no claimed completed Qualia handoff manifest.
- Qualia ran ungated `Qwen/Qwen3-VL-4B-Instruct` revision `ebb281ec70b05090aa6165b016eac8ec08e71b17` on an L4: 439 generated tokens, 31.321 s inference, 9,240,631,296 peak allocated GPU bytes. Raw outputs retained. The critique confuses A/B guide identity and describes a violet profile trace where the supplied overlay has only a review box. These are fallible suggestions, not validated correspondence evidence. The three-guide annotation draft approves zero paired stations and does not independently verify crop-to-rig calibration. No candidate was fitted from it. Shared dependency conflict was repaired with captured original versions and import checks; model dependencies moved into an isolated worker. Notebook kernels were shut down, agent moved to CPU, and L4 removal was confirmed through the UI.
- Added the offline research core `guideStrokeFit.ts`, its focused test, and `GUIDE_STROKE_FIT.md`. It uses the unchanged production spline sampler, fixed root, explicitly calibrated cameras/visible intervals, ordered bidirectional image-curve residuals and an explicit initial-path prior. Camera depth evidence excludes that prior; duplicate directions and a control seen in only one independent direction are rejected. Validation views cannot enter the optimizer. No production compiler/preset/width/count/layer changes.
- Node 22 checks: 6 new fitting tests plus 7 unchanged guide tests pass (13/13). Strict TypeScript 7.0.2 typecheck of both new TS files and imported sources passes. Synthetic reserved oblique view: RMS 4.136976 -> 0.314526 px, max 1.076378 px; front/side fit RMS 0.271787 / 0.241827 px. A first test setup failed because the starting X/Z offsets canceled in the reserved camera; made the starting perturbation non-canceling and harder, retaining all assertions and target data. Deterministic replay, exact root and non-point metadata/input preservation pass.
- Frozen evaluator inventory remains `2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b`. No frozen files, thresholds, anchors, references, self-tests or held-out inputs changed. No candidate search, Tripo calls, new native captures or style acceptance. The numerical core still needs real annotation/calibration intake, clearance/layer/width fitting and complete CLI integration before AET-60/AET-45 can be called complete. All local changes remain uncommitted; no push, merge or PR.

### 2026-12-06 · Local guide fitting after Qualia usage cap — unaccepted WIP

Continued on codex/guide-fit at 88f15a0. Added offline calibrated cameras, endpoint consistency diagnostics, separate masked authoring tensors/streamlines and explicit head-surface ray lifting. Rejected two paired-view fits: assigned endpoint disagreements are 26–36 px, raw paths penetrate, and unchanged frozen scores worsen. Retained both failures without loosening limits.

A separate fixed two-guide posterior surface-prior study improves footprint 52/80 -> 54/80 (two cells gained, none lost; the prediction of four gained was not met). Across seeds 20261127/28/29, back coverage improves 0.503177/0.491761/0.449209 -> 0.623954/0.620470/0.590407; back unclamped flow 0.151617/0.149906/0.127025 -> 0.222960/0.228810/0.212411. Bishop remains 68.408/63.018/58.823 degrees; inside vertices and scorer pushShare remain zero. All frozen guarded style scores remain zero. Crown/coverage/continuity and visual style acceptance remain incomplete.

25/25 focused tests pass; core strict typecheck passes. Entry-point typecheck retains exactly the inherited frozen evaluate.ts:45 diagnostic, reproduced alone. First and surface candidate TS/C# five-LOD parity pass. All 12 native Check A views pass on atlas1/MSAA1/ForceEnable; surface maximum landmark error is 0.000316 px. Native raw sheets were inspected; inherited hair-bound auto-framing changes the surface candidate camera distance, so the raw sheet is not matched-framing evidence. Frozen numerical evaluation uses fixed cameras. Fade/nape streamlines and weights remain zero; Hime's low-resolution crop is explicitly unsupported for detailed fitting.

[Full evidence, all unclamped terms/per-zone flow, failures and limitations](decisions/guide-fit-local-study.md). No production compiler or frozen scorer changes, no search/held-out use, no commit/push/merge/PR. scorer/stop2 remains e9b37ce. All WIP remains isolated on codex/guide-fit.

### 2026-12-06 · Weekly Claude handoff and platform synchronization

At Jaycee's request, indexed Nov 30–Dec 6 implementation and AGY/Qualia/Neon sources. New Codex-authored documentation-only remote branch codex/weekly-handoff-2026-12-06, commit 771133dca6c3469ec27eaa5276754a9853a5b7c7; GitHub issue https://github.com/Jxycee/AetherStrand/issues/10 . Canonical Linear document: https://linear.app/aetherstrand/document/claude-start-here-weekly-implementation-and-research-handoff-dec-6-e648b45623cb . Guide plan status updated without changing criteria. AET-58 marked Done for scoped collision/audit evidence with remaining guards explicitly reported; AET-59/60 In Progress; AET-45/61/63 remain unaccepted and open. Added scorer and customer-workflow status comments to AET-5/35.

Implementation WIP on codex/guide-fit remains uncommitted; a review snapshot with source hashes and evidence is attached to AET-60. No source merge/PR. Claude main is dirty and was not edited, staged, stashed or reset. Original scorer/stop2 and AET-45 worktrees untouched. AGY artifact inventory records final GLB LOD0 92,996 and LOD1 40,796 triangles, nine meshes/one skin/no animations; this is container evidence, not rig/Unity acceptance. Older Neon completion claims and legacy Qualia metrics are explicitly separated from current V2 acceptance. No Qualia compute/spend, private held-out use or search.

Weekly sync completion: expanded standalone handoff now published on documentation-only commit 22ab2be3aec953bf124e93610b0fae6004c3e2ec, adding Jaycee's instructions, technical facts, operations and recommendations in separate sections. AET-60 Resources has both the 106-file 6,697,681-byte review ZIP (SHA256 2ac3c3a883f553209a6803cdbf26b537e922def479afad2a8d284c88afe85f48) and the expanded 27,687-byte Markdown (SHA256 2119070ca4774d81aa93aee0563d68f4ce716f3a6d0cd708b2ca36cc88674825). The expanded MD supersedes the ZIP's earlier handoff copy. Intermediate PNGs omitted for Linear's 10 MB plan limit; local full ZIP retained. Added status comments to the original Neon START HERE and AGY bridge-init Drive docs, retaining their content. Qualia original workspace kept read-only; no compute/spend. No source implementation committed or merged; no PR.

### 2026-12-06 · Goal continuation · retained legacy sink control

Exact three-seed stage replay located the inherited undercut Bishop failure in retained fade children. Generated path turns 9.685/2.810/6.989 deg become 126.800/129.879/123.165 after the point-2 sink; min SDF -0.029529/-0.036381/-0.036311. Push preserves enlarged segment lengths. Disposable source instrumentation reproduces mesh, curves and stats exactly. Diagnostic stale markers/nested imports and a concurrent shared-copy race were fixed; source-provenance.json explains the first two JSON-quoted source hashes without overwriting original evidence.

Separate guide-study data controls remove only guideGeneration.layerStack, not any card layer. Three-seed counts, roots, widths, metadata and authored paths remain identical. Undercut only FadeCaps move; Hime retained procedural rows/children move while authored paths and InnerMass stay exact. Bishop undercut 68.408/63.018/58.823 -> 20.879/20.879/20.879; Hime 85.248/66.719/92.886 -> 30.381/39.846/32.531. All six Bishop guard checks pass; interiors/pushShare zero. All guarded scores still zero from coverage. Hime front outline decreases up to 0.028590, so no nothing-worse or style acceptance.

Both five-LOD parity checks, 25 focused tests, strict TS on the new/changed control diagnostics and eight native Check A views pass. Native tree 65dca840fc19348fe6da198ac697f8404c665b4b; atlas1/MSAA1/ForceEnable confirmed. Four views of each style inspected and final sheets reinspected. Native auto-framing differs; fixed-camera scorer and exact main-path conservation support numerical comparison. Junction restored; no recovery state. [Full evidence and regressions](decisions/guide-legacy-stack-control.md). No production/frozen code changes, source commit, merge or PR. Handoff updated; goal remains active for layout/coverage and full AET-60 fitting.

Continuation publication verified: handoff-only remote commit d8c15c7e188bc932e6a9000fcfc7ff8b297ed7a1 on codex/weekly-handoff-2026-12-06; GitHub issue #10 and canonical Linear handoff updated, AET-59/60 evidence comments posted. AET-60 Resources attachment d2436a51-37a2-43aa-a0f2-998f012db89a contains the 40-file continuation ZIP, SHA256 31defe5cfb1832fc2339f53f86329c0aadbbbf6c50d7ada96f9913ae54c9d2dc. Frozen evaluator inventory remains 2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b. No implementation commit/merge/PR.

### 2026-12-06 · Dense rear reference fit WIP

Twelve new fixed-count posterior guide paths now pass the dense primary-view 1.5% head-height check (limit 5.730340px, maximum conservative bound 5.5339px); the earlier two also pass. This is a single-view geometric result with declared depth/visibility priors, not style acceptance. Axial alternatives are explicit; fade/nape suggestion weight remains zero. One surface-lift miss uses a separately declared original-guide height-envelope prior. Actual roots/counts/widths/layers stay fixed; non-root controls, including visible endpoints, may move.

33 focused tests, five-LOD parity and all four final native Check A views pass. Seeds 27/28/29 Bishop 23.682058/22.465789/22.465789, post-mesh pushShare 0. Every guarded style score remains zero. Back coverage regresses to 0.772470/0.786910/0.786866 versus unfitted 0.798216/0.809457/0.806324. Footprint gains six and loses four cells, one loss outside posterior. Native four-view inspection still shows crown/rear gaps and vertical fringe. No Hime change, acceptance, implementation commit, merge or PR.

Read `docs/v2-split/decisions/guide-rear-reference-fit.md` and `docs/v2-split/reviews/guide-rear-fit-20261206/`; native sheet `docs/previews/v2-slice2/guide-fit/rear-fit-01/undercutLocks.png`. Source is local uncommitted WIP on guide-fit; frozen inputs unchanged. Next: explicit guides2d/visibility provenance, crown/back coverage and layering, then correct root-side front intake. All earlier restrictions remain.


Publication verified: documentation-only commit 346293b2e9b15f296cd551ea50657f2e6edfff48; canonical Linear handoff and GitHub issue #10 updated. AET-60 Resources attachment ba02e106-0eb3-4ffb-98ed-13ab48cf3182 contains the 90-file 6,285,564-byte review ZIP, SHA256 8cffa940d689b62bbf1e365ec03ba472d3ff61632e610e950542d7f42702ff85. Evaluator inventory rechecked unchanged. Original scorer/AET45 worktree clean; Claude main dirty state preserved; package junction restored and no recovery state found. Implementation remains uncommitted; AET-60 and overall goal remain active.

### 2026-12-06 · Central back coverage control

Opaque-atlas diagnostic with exact frozen-count equality on all twelve seed/views shows that most back/side misses come from geometry/occlusion. Reference overlay identifies a central clump between the enclosing back_6/back_7 curves, with crown_bridge_0 ending above it. One fixed artist path extends that crown guide down the center clump at the same root UV, width, layer and count. Strict surface lift succeeds at the existing clearances; no new depth fallback. All actual compiled parent roots and all other authored compiled paths remain exactly equal across three seeds. The lift writer rebases raw p0 to the binding anchor; do not claim raw-p0 bytes unchanged.

Back coverage seeds 27/28/29: 0.772470/0.786910/0.786866 → 0.867041/0.882992/0.887900. Geometry misses 6410/6271/6858 → 1972/2324/1930. Bishop remains 23.682058/22.465789/22.465789 and post-mesh pushShare 0; all emitted/guide/child/inner-mass/vertex/triangle counts are conserved. Other-view coverage is exactly unchanged. All guarded scores remain zero: back still below 0.967, and 3/4/side still fail. Side Tips regress in all seeds; all unclamped values retained. No nothing-worse or style acceptance claim.

New guide's dense maximum upper bound 2.266696px passes unchanged 5.730340px limit. Five-LOD parity and four native Check A views pass. Native job m3-center-clump-01 tree 4cc706e8bb5e0630b2dc83aceebd1e0dbd1e147d, same rig/pins and exactly matched four camera matrices. Native back coverage 0.775→0.869. Four-view beauty inspection shows a narrow central lock covering part of the hole; adjacent wedges, flat card shading, crown gaps and vertical fringe remain. No Hime edits.

Partial undercut-rear.guides2d.json now records 15 back observations with source/camera hashes, explicit orientation/extent, unknown roots and visibility/depth priors; 17 guides remain unobserved, widths/layers unobserved. Round-trip/order, input-drift, duplicate and reserved-view rejection checks pass. New diagnostics pass strict TS. The prior 33 fitter/core tests were not rerun for this data-only control.

Read `docs/v2-split/decisions/guide-center-clump-control.md`; evidence `docs/v2-split/reviews/guide-center-clump-20261206/`; sheet `docs/previews/v2-slice2/guide-fit/center-clump-01/undercutLocks.png`. Current candidate is `unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutCenterClumpWip.json`. Source remains uncommitted on guide-fit at 88f15a0. No production/frozen edits, count/width sweep, removed layer, source commit, merge, PR, Qualia spend or held-out/search use. M3–M6 remain incomplete. Next: remaining overlap wedges/crown, explicit front/quiff root-side observations and joint layer order.

Publication verified: latest handoff-only commit c9a23cdb3e1e02fd24890c358fc6cc130520b663 on codex/weekly-handoff-2026-12-06 matches local Markdown; canonical Linear handoff, plan status and GitHub issue #10 updated. AET-60 attachment fe6579e7-2bee-4fa8-8ee3-474d84c67242: 180-file 5,825,783-byte continuation ZIP SHA256 1115a9ad10400692ca0772dbaa2b529c7f4f889b6f6f60c5001512e1982c9ae1. Compact -02 guides2d preserves all 15 observations, referencing the bound-head source by preset field/hash instead of repeating its full data. Old larger files retained locally. Frozen evaluator remains 2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b; guide-fit HEAD remains 88f15a0. Original scorer/AET45 worktree clean. Junction restored to Claude main, no recovery state remains. No implementation commit/merge/PR; goal remains active for incomplete M3–M6.

### 2026-12-06 · User-requested source publication and stop

Jaycee requested wrapping up and committing/pushing current Codex-owned work. Quiff investigation stopped at inspection/epipolar diagnosis: no quiff candidate, fit or native render. Six provisional point identities miss by 27–63px; no camera/reference change. See guide-quiff-intake.md. Verified center-clump WIP remains current. Source, reports and handoff prepared on codex/guide-fit; no compiler/frozen/Claude-main edits, merge or PR. Superseded bulky observation exports preserved under ignored work; compact -02 sidecar is the review artifact.

Final pre-push focused rerun: 33/33 pass (lock guides, fitting, camera, epipolar, surface lift, dense projection, masked field and streamlines); source geometry unchanged since verified parity/native/Check A. git diff --check clean.

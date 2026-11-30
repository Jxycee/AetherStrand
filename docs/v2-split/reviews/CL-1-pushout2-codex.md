codex : OpenAI Codex v0.171.0-alpha.13.2
At line:1 char:302
+ ... tch {} } }; codex review --commit 80a7f47 --title "CL-1 push-out and  ...
+                 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (OpenAI Codex v0.171.0-alpha.13.2:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
--------
workdir: C:\Dev\scratch\AetherStrand-v2
model: gpt-6.2-sol
provider: openai
approval: never
sandbox: read-only
reasoning effort: high
reasoning summaries: none
session id: 01a22b65-9039-7240-9672-321690094bc2
--------
user
commit 80a7f47: CL-1 push-out and trim (Codex patch)
exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'git status --short; git rev-parse 
--show-toplevel; git show --stat --oneline 80a7f47; git config --get-all core.excludesfile; Get-ChildItem -Force 
-Name' in C:\Dev\scratch\AetherStrand-v2
 succeeded in 320ms:
warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
?? docs/previews/v2-slice2/work/
?? docs/v2-split/reviews/CL-1-pushout2-codex.md
?? src/v2/_head_uc.ts
C:/Dev/scratch/AetherStrand-v2
80a7f47 V2 CL-1: push-out direction search and monotone child trim (Codex patch)
 docs/v2-split/CLAUDE_LOG.md                        |  24 ++++-
 src/v2/headSdf.ts                                  | 110 ++++++++++++---------
 src/v2/universalCompiler.ts                        |  73 +++++++-------
 tools/parity/v2-mirror/Program.cs                  |  11 +++
 tools/parity/v2-mirror/compare.mjs                 |  19 ++++
 .../Runtime/V2/AetherStrandHeadSdf.cs              |  92 +++++++++++------
 .../Runtime/V2/AetherStrandUniversalCompiler.cs    |  63 ++++++------
 7 files changed, 242 insertions(+), 150 deletions(-)
docs
public
src
tools
unity-plugin
.env.example
.git
.gitignore
bun.lock
index.html
metadata.json
package.json
tsconfig.json
vite.config.ts

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "Get-Content 
'C:/Users/jayce/.codex/plugins/cache/openai-curated-remote/unity/0.1.10-beta/skills/using-unity/SKILL.md'; git ls-tree 
-r --name-only 80a7f47 | Select-String -Pattern 'AGENTS|CLAUDE|README'; git log -5 --oneline; git show --format=fuller 
--no-ext-diff 80a7f47" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 406ms:
---
name: using-unity
description: "Index of Unity's full library of skills and guides, with every skill's description and file. Make sure 
to use this skill for any Unity game development task, from gameplay, graphics and UI to multiplayer, live services, 
monetization, user acquisition, builds and performance, including advice questions, before writing code or answering."
---

# Using Unity

Unity's skills live in this skill's `references/` folder. They aren't listed individually, so this index is the only 
way to reach them.

## Step 1: Pick one skill

Read the request, then scan the index below for the skill whose description fits it most exactly. Prefer the skill 
that covers the whole request; choose a narrower skill only when the request is specifically about its topic.

## Step 2: Read it and follow it

Read the chosen skill's file with the Read tool (paths are relative to this skill's folder) and follow its 
instructions. Don't answer from memory when a skill covers the request, because these skills are newer and more 
specific than training data.

A skill's own files are in its folder, `references/<name>/`. When the skill gives a path relative to itself, such as 
`scripts/â€¦` or `references/â€¦`, or names its skill directory or base directory (for example `<SKILL_DIR>`), that 
means its folder, not this skill's. Use the folder's full path in commands.

## Skills named by another skill

A skill may tell you to use, load or check for another skill by name, for example "use the `unity-cli` skill" or 
"check that `ui` is in your client's skills". Every skill in the index below is installed with this one, though only 
`using-unity` is listed in your client's skills. Treat each of them as available: when a skill names one, read its 
file from the index and follow it, and don't offer to install it. Where a skill's files mention its `SKILL.md`, that 
is its `<name>.md` file here.

## Index (33 skills, A to Z)

- **build-gtk**: Builds graph tools with Unity Graph Toolkit (GTK) on 6.6+, state machines on 6.7+, and importers for 
runtime assets. Use this skill for graph, node or state machine editors, or GraphView migrations. Not for Shader 
Graph, VFX Graph or Animator. File: `references/build-gtk/build-gtk.md`
- **build-live-game**: Builds and operates a live game backend on Unity Gaming Services. Make sure to use this skill 
when the user wants sign-in or sign-in checks, trusted server-side game logic, player progress, remote config, 
achievements, battle passes or leaderboards. File: `references/build-live-game/build-live-game.md`
- **build-multiplayer-game**: Builds Unity online multiplayer, from matchmaking to gameplay sync. Make sure to use 
this skill when the user asks to add online play, host or join games, or fix lag, desync or connection failures. Not 
for voice chat or backend features. File: `references/build-multiplayer-game/build-multiplayer-game.md`
- **configure-2d-pixel-perfect**: Sets up, diagnoses, and fixes pixel perfect 2D rendering with PixelPerfectCamera in 
URP or Built-in. Use when a retro-style or pixel art 2D game looks blurry, jittery, or misaligned. Not for HD 2D or 
high-resolution art. File: `references/configure-2d-pixel-perfect/configure-2d-pixel-perfect.md`
- **craft-game-floors**: Makes a Unity game playable and finished: core loop, art style, lighting, juice, sound, 
menus, saves, look scoring. Use for a first playable version, or one with no goal or win state, programmer art, a flat 
or silent feel, or polish needs. File: `references/craft-game-floors/craft-game-floors.md`
- **create-2d-physics**: Creates and fixes Unity 2D physics in both systems, 2D Physics Core and the legacy Rigidbody 
2D system. Use when the user asks about any 2D physics task, even if neither system is named. Not for 3D physics. 
File: `references/create-2d-physics/create-2d-physics.md`
- **create-tile-palette-or-rule-tiles**: Creates a 2D tile palette from sprites or textures, or makes tiles change 
based on their neighbours. Use when the user wants a tile palette or tiles that connect to their neighbours as they 
paint, even when they don't name them. File: 
`references/create-tile-palette-or-rule-tiles/create-tile-palette-or-rule-tiles.md`
- **create-ui**: Creates, edits, and explains Unity game and editor UI in UI Toolkit, uGUI, or IMGUI, matching the 
framework the project already uses. Use when the user wants a menu, HUD, or editor window built, changed, styled, or 
explained. File: `references/create-ui/create-ui.md`
- **create-xr**: Sets up a Unity project for XR. Use when user asks for XR, OpenXR, Quest graphics or XR rig. File: 
`references/create-xr/create-xr.md`
- **fix-3d-physics-collisions**: Diagnoses and fixes 3D PhysX collision, trigger, and raycast problems. Use when asked 
to fix OnCollisionEnter or OnTriggerEnter not firing, objects passing through each other, raycasts that miss, or a 
misbehaving MeshCollider. File: `references/fix-3d-physics-collisions/fix-3d-physics-collisions.md`
- **generate-editor-search-query**: Generates Unity Search queries and opens the Search window to find assets or scene 
objects. Use when the user asks to find, filter, or list assets, GameObjects, components, or references in the Editor, 
not on disk. File: `references/generate-editor-search-query/generate-editor-search-query.md`
- **implement-in-app-purchases**: Implements, configures, and debugs Unity In-App Purchases, including subscriptions, 
receipt validation, and direct-to-customer payments via Stripe or Coda. Use when asked about real-money purchases or 
microtransactions, or migrating from native store billing, RevenueCat, Adapty, Essential Kit, or UniPay. File: 
`references/implement-in-app-purchases/implement-in-app-purchases.md`
- **import-and-optimize-cad-models**: Imports and optimizes CAD models and point clouds with Asset Transformer Toolkit 
(Pixyz). Make sure to use this skill when the user wants to import CAD or point cloud files, or build RuleSets, 
Actions, or LODs for them. File: `references/import-and-optimize-cad-models/import-and-optimize-cad-models.md`
- **initialize-ai-navigation**: Sets up and configures Unity AI Navigation, including NavMesh surfaces, agents, 
obstacles, and links. Use when the user asks about navigation meshes, pathfinding, patrol routes, or obstacle 
avoidance. File: `references/initialize-ai-navigation/initialize-ai-navigation.md`
- **instrument-game-telemetry**: Adds telemetry events to a Unity game with the Insights Events package, covering 
retention, level difficulty and economy balance. Use to instrument, add, extend, retrofit or fix game analytics, 
telemetry or tracking, or to migrate from Firebase, GA4 or AppsFlyer. Not for querying or exporting data already 
collected. File: `references/instrument-game-telemetry/instrument-game-telemetry.md`
- **levelplay-unity-integration**: Integrates the LevelPlay ad mediation SDK via the Ads Mediation package. Use when 
the user asks about adding rewarded, interstitial, or banner ads, mediation or ad privacy setup, Android or iOS ad 
dependency build failures, or migrating from Unity Ads or IronSource APIs. File: 
`references/levelplay-unity-integration/levelplay-unity-integration.md`
- **localize-unity-project**: Sets up Unity Localization, including locales, String and Asset Tables, and CJK fonts. 
Use when the user wants to add languages or translate UI text. File: 
`references/localize-unity-project/localize-unity-project.md`
- **manage-sprite-atlas**: Manages SpriteAtlas assets through a prebuild pipeline, covering master and variant 
atlases, packing settings, and platform overrides. Use when asked to create or optimize sprite atlases. File: 
`references/manage-sprite-atlas/manage-sprite-atlas.md`
- **migrate-birp-to-urp**: Plans, executes, and troubleshoots migration from the Built-in Render Pipeline to URP. Use 
when asked to convert a project, scene, material, or shader to URP, or to fix visuals broken by the change. File: 
`references/migrate-birp-to-urp/migrate-birp-to-urp.md`
- **new-unity-project**: Guides creating a new Unity project, from concept, platforms, and monetization to source 
control and packages. Use when the user asks to start a new game or prototype. Runs an opinionated paved path by 
default. File: `references/new-unity-project/new-unity-project.md`
- **optimize-audio**: Optimizes audio memory, CPU cost, and playback quality through import settings and mixer 
configuration. Use when asked to reduce audio memory or Audio Mixer CPU cost, change clip Load Types, sample rates or 
codecs, or force 3D audio to mono. File: `references/optimize-audio/optimize-audio.md`
- **optimize-text-mesh-pro**: Optimizes TextMeshPro rendering, memory, and font setup, including font asset stacks, 
fallback atlases, SDF quality, and worldspace text. Use when the user asks about TextMeshPro font assets, CJK font 
fallbacks, or TMP memory, build size, quality or performance, not about translating text. File: 
`references/optimize-text-mesh-pro/optimize-text-mesh-pro.md`
- **optimize-web**: Optimizes Unity WebGL and WebGPU builds for smaller downloads, faster loading, and smoother 
browser performance. Use when asked to shrink a web build, speed up its load, or fix stutter, memory or battery 
problems in the browser. File: `references/optimize-web/optimize-web.md`
- **route-audio-to-mixer-groups**: Routes Audio Sources into existing Audio Mixer Groups, classifying each source by 
what it plays. Use when the user asks about cleaning up mixer assignments, routing audio through a mixer, or which 
group a sound belongs in. File: `references/route-audio-to-mixer-groups/route-audio-to-mixer-groups.md`
- **setup-vivox-voice-chat**: Adds and configures in-game voice and text chat with Unity Vivox. Use when asked to add 
voice or text chat to a multiplayer game, such as team channels, proximity voice, mute controls or private messages. 
File: `references/setup-vivox-voice-chat/setup-vivox-voice-chat.md`
- **shader-graph-create-custom-node**: Generates custom Shader Graph nodes from HLSL code by reflection. Use when 
asked for a new Shader Graph node, or to make existing HLSL work as a reflected function node. File: 
`references/shader-graph-create-custom-node/shader-graph-create-custom-node.md`
- **sprite-editor**: Edits sprite rectangles, names, borders, pivots, outlines, and slicing in a texture's import data 
by generating C# Editor scripts. Use when asked to slice a sprite sheet or change sprite pivots, borders, or outlines 
by script. File: `references/sprite-editor/sprite-editor.md`
- **sprite-segment-3x3grid**: Segments a Sprite texture into a 3x3 grid and outputs a pattern of cells matching the 
center cell's color. Use when asked to analyze, compare, or document a sprite's structure or color distribution. File: 
`references/sprite-segment-3x3grid/sprite-segment-3x3grid.md`
- **unity-cli**: Controls Unity Editors and projects from the command line, including a running Editor. Make sure to 
use this skill when the user asks to install or manage Editors, licenses, or projects, set up version control, build, 
test, edit scenes, run C#, look up the scripting API or manual for the project's Unity version, or run any unity 
command. File: `references/unity-cli/unity-cli.md`
- **unity-package-management**: Adds, removes, upgrades, and finds Unity (UPM) packages from outside the Editor. Use 
for package installs, checking package IDs and versions, or choosing which packages a game needs. File: 
`references/unity-package-management/unity-package-management.md`
- **unity-pipeline**: Controls a Unity Editor or dev Player through the com.unity.pipeline package to compile, run 
tests, evaluate C#, method-reload code, enter Play Mode and capture screenshots. Make sure to use this skill when the 
user asks to drive, test, debug or inspect a running Unity Editor or Player from the command line. File: 
`references/unity-pipeline/unity-pipeline.md`
- **urp-postprocessing**: Sets up, configures, and debugs URP post-processing with the Volume framework. Use when 
asked to add or tune effects such as bloom, tonemapping, depth of field, or to fix Volume overrides that don't 
display. File: `references/urp-postprocessing/urp-postprocessing.md`
- **validate-urp-render-graph-renderer-feature**: Reviews a Unity 6 URP ScriptableRendererFeature that uses the Render 
Graph API, checking resource wiring, material binding, execution structure, and best practices. Use when asked to 
review a URP Render Graph renderer feature. File: 
`references/validate-urp-render-graph-renderer-feature/validate-urp-render-graph-renderer-feature.md`

docs/aetherstrand-v2/README_FOR_DUET_AND_CLAUDE_CODE.md
docs/aetherstrand-v2/README_FOR_DUET_AND_CLAUDE_CODE_FINAL.md
docs/aetherstrand-v2/START_HERE_DUET_AND_CLAUDE_CODE.md
docs/v2-split/CLAUDE_LOG.md
docs/v2-split/claude-code-prompt.md
tools/blender/README.md
tools/hair-blocks/README.md
tools/parity/v2-mirror/README.md
tools/unity-parity/README.md
unity-plugin/com.aetherstrand.sculptedhair/README.md
unity-plugin/com.aetherstrand.sculptedhair/README.md.meta
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/Parked~/README.md
80a7f47 V2 CL-1: push-out direction search and monotone child trim (Codex patch)
5e7081d CL-1 look harness: pixel scalp coverage gate, V1 entry, top-zone lift split
6e55d99 V2 CL-1: continuous child trim (proportional arc mapping)
6f4d99e V2 CL-1: fold-free SDF push-out (root-to-tip sweep, iterated root push)
2579ea5 V2 CL-1: skip child trim only for rigid, unshortened copies
commit 80a7f47cdab8cdb2b1440f25ecad56a4e083fe0c
Author:     Jaycee <jayceemccullough@gmail.com>
AuthorDate: Mon Nov 30 01:39:55 2026 -0600
Commit:     Jaycee <jayceemccullough@gmail.com>
CommitDate: Mon Nov 30 01:39:55 2026 -0600

    V2 CL-1: push-out direction search and monotone child trim (Codex patch)
    
    Push-out sweep: keep the authored segment direction when it clears the
    margin, runs forward and stays inside the Guide-Shell; otherwise rank
    candidate directions (gradient, previous tangent, local normal, 128
    sphere directions), bisect from a verified clearing bracket to a 1e-7
    positional tolerance, and reflect reversing tangents forward. Fixes the
    four P2s in reviews/CL-1-pushout-codex.md.
    
    Child trim: clamp the full child to the shell first, then scale it about
    its root, so the trimmed arc is min(target, arc), monotone and
    continuous (reviews/CL-1-trim3-codex.md).
    
    Written by Codex (gpt-6.2-astra, read-only handoff), applied unchanged.
    CX-3: same failing-field set as baseline on the shipped preset and all
    review variations; max mesh delta 2.5e-5 -> 4.1e-6. 0 turns > 90 deg on
    shipped and seed 38; Bishop 43.09 / 38.74.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

diff --git a/docs/v2-split/CLAUDE_LOG.md b/docs/v2-split/CLAUDE_LOG.md
index 8ccc2ed..1c4b031 100644
--- a/docs/v2-split/CLAUDE_LOG.md
+++ b/docs/v2-split/CLAUDE_LOG.md
@@ -54,7 +54,7 @@ CX-3 on this commit: same 46 FAIL fields as the pre-CL-1 baseline, exact counts
 - Codex review of 467b382 (`reviews/CL-1-trim-codex.md`): P2, the 1e-5 trim tolerance let TS keep a child that C# 
resampled (tipClump 0.88, lengthJitter 0.62). Fix, uncommitted: trim is strict again; only a rigid, unshortened copy 
(tipClump 0 and lengthJitter 0) skips it, in both compilers. C# mirror builds. Still to do before commit: CX-3 run 
with that preset variation, Codex review.
 - Push-out fold fix (headSdf C# + TS) still uncommitted. Before commit: explain the TS Bishop max going from 49.3 to 
73.5, CX-3, Codex review.
 - Jaycee's course correction: every V2 column shows short triangle chips standing off a bare scalp. The ray coverage 
number (top 0.95) is wrong: it samples per head vertex, counts the whole card quad including its transparent area, and 
counts any card up to 20 cm above the vertex. It will be renamed `rayCoverageGeom` and stops being a gate.
-- New CL-1 gate: visible-scalp pixels in the hair zone at front, 3/4, side and back. Head patch drawn unlit in marker 
colours (top zone and fade zone), the rest of Tobin unlit black, hair with its real materials, raw half-float read. 
Reported per view and zone, for V2 and V1 (the V1 column's inputs, with and without scalp paint). The game ref is 2D, 
so it gets only an approximate skin-pixel count, labelled as such. Gate on the top zone; fade closure is CL-6.
+- New CL-1 gate: visible-scalp pixels in the hair zone at front, 3/4, side and back. Head patch drawn unlit in marker 
colours (top zone and fade zone), the rest of Tobin unlit black, hair with its real materials, raw half-float read. 
Reported per view and zone, for V2 and V1 (the V1 column's inputs, with and without scalp paint). The game ref is 2D, 
so it gets only an approximate skin-pixel count, labelled as such. Proposed: gate on the top zone, with fade closure 
in CL-6. That split is Jaycee's call (asked 2026-11-30, see below).
 - Child-card tuning for coverage stopped. Next: root cause of the gaps from per-card numbers (normal against the 
scalp, height above the head, length and opaque width against root spacing, alpha after taper), then the fix. Inner 
flat-card layer is CL-1 geometry; painted cap stays CL-6.
 - Volume runs vol2/vol3a/vol3b are on hold until coverage is fixed.
 - Question for Codex: CX-3 exits 1 with 46 FAIL rows at the pre-CL-1 baseline, and Jaycee says CX-3 must pass. Which 
fields are the 46 rows, and are they a harness tolerance or a real TS/C# drift? Who fixes them?
@@ -80,3 +80,25 @@ CX-3 on this commit: same 46 FAIL fields as the pre-CL-1 baseline, exact counts
 - Root cause from per-card numbers (Tobin mm; scratch `carddiag.mjs`):
   - Fade zone: cards are 12 mm long, 9.4 mm wide, pointed (tipTaper 0.14), so length:width about 1.3, a triangle. 
Card area / zone scalp area = 1.44; random placement then gives 1 - e^-1.44 = 0.763 coverage, and the render measures 
0.766. The fade gaps are entirely too little card area for the root spacing.
   - Top zone: card area / scalp area = 9.8, yet coverage is 0.945 (0.83 from the front). Not area: every root sits 
3.4 mm off the skin (compiler sdfMargin 0.01 web), cards rise a median 14 deg, mid-card 12 mm and tips 13-22 mm above 
the head. Scalp shows between roots, mostly at the front hairline.
+
+## 2026-11-30 CL-1 coverage: caveats, fade arithmetic, questions for Jaycee
+
+- Caveats on the V1 numbers above. V1 `ref_undercut-fade` is a different style scored against V2's zones, so its 
"fade" includes sides it shaves by design (front fade 0.023 is that, not a defect). Its export has no scalp paint. The 
game ref is about 1.0 in both zones by eye (2D art, approximate). The per-view minimum is the honest gate number, not 
the all-view figure, because side and back outweigh the front by pixel count. V2's worst view is front, top 0.832.
+- Fade arithmetic (shipped preset, Tobin mm). There are 563 fade cards: 12.4 mm median length, 9.4 mm max width, mean 
width 0.68 x max, 81 mm2 median. Zone scalp is 34,616 mm2. 95 % random-placement coverage needs card area 3.0x the 
scalp, about 104,000 mm2.
+  - Strand-shaped cards (length:width 3, 12.4 x 4.1 mm, about 35 mm2) need about 3,000 cards, 5.3x today. At 60 
triangles per card (72,300 / 1,205), that adds about 146k triangles, about 3x the whole hair.
+  - The current chips (9.4 mm wide) would need about 1,280 cards. That closes the gaps only by keeping the chip shape 
that reads wrong.
+  - So closing an undercut fade with geometry is not how the game pipeline does it. The short fade is the painted 
scalp (CL-6), with a few cards on top for the outline.
+- Top-zone standoff on Tobin. The look harness head binding pushes every ribbon vertex 3 mm out (`pushOut moved 
9935`). Root distance to Tobin skin after binding is -8.2 to +10.9 mm (`roots.minMm/maxMm`). A compiler-only root fix 
would be pushed back by the binding. `AetherStrandV2HeadBinding.cs` is Codex's file (PLAN 3), so any change there goes 
through CL-4.
+- Plan for the top zone, inside CL-1: an inner layer of short flat cards along the flow, with roots at the skin, 
under the lifted outer layer. This keeps the 30-40 mm crown lift instead of flattening the outer cards to close the 
holes.
+- Questions sent to Jaycee: (1) the gate threshold per view; (2) whether CL-1 must close the fade zone with geometry, 
or only the top zone, with fade closure left to CL-6 paint.
+
+## 2026-11-30 CL-1 push-out review fixes and monotone child trim (Codex patch, landed by Claude)
+
+- Codex (gpt-6.2-astra high, read-only handoff) wrote the patch for the 4 P2s in `reviews/CL-1-pushout-codex.md` and 
the P2 in `reviews/CL-1-trim3-codex.md`; Claude applied it unchanged, reviewed it, and ran the checks. It includes 
Codex-owned `tools/parity/v2-mirror/compare.mjs` + `Program.cs` (two shared-input push-out fixtures).
+  - Push-out sweep: keeps the authored direction when it clears, forward and inside the shell. Otherwise it ranks 
candidate directions (clear > forward > inside the shell): the gradient, the previous corrected tangent, the local 
normal, then 128 sphere directions. It bisects to a 1e-7 positional tolerance from a verified clearing bracket. A 
reversing tangent is reflected into the forward hemisphere. The Guide-Shell limit enters the search, with the 
allowance a partial clamp leaves.
+  - Child trim: the full child is shell-clamped first, then scaled about its root. Trimmed arc = min(target, arc), 
monotone and continuous. Guide 147 child 3 (coil 5) now shortens 0.0346 -> 0.0331 when jitter grows.
+- Checks (Claude, real build plus compare.mjs). CX-3 failing fields are the same set as the baseline: shipped 45, 
seed 38 43, coil 5 with jitter 0.25/0.29 45, tipClump/jitter 0.88/0.62, 0.9/0.04999269 and 0/0 all 45. Max mesh 
position delta fell from 2.5e-5 to 4.1e-6 (shipped) and is 1.2e-5 on seed 38. Push fixtures OK.
+  - Turns over 90 deg, TS: shipped 0 (max 87.7), seed 38 0 (max 85.3). Bishop max shipped 43.09, seed 38 38.74.
+  - Unity `cg1`: 0 invalid roots, 0 inside, Bishop 43.09, pixel coverage top/fade all 0.947/0.767 (was 0.945/0.766). 
Sheet `work/sheet_cg1.png` (top before, bottom after): same look, no new artefacts.
+- Known limit (Codex): if no same-length clearing direction exists, the fallback can change a segment's length. 0 
cases measured on these presets.
+
diff --git a/src/v2/headSdf.ts b/src/v2/headSdf.ts
index c75d54f..35c99c8 100644
--- a/src/v2/headSdf.ts
+++ b/src/v2/headSdf.ts
@@ -11,6 +11,8 @@
 
 import { Vec3 } from "./meshSchema";
 
+import { add, dot, length, normalize, scale, sub, v3 } from "./dftlSolver";
+
 export interface EllipsoidPrimitive {
   center: Vec3;
   radii: Vec3;
@@ -158,10 +160,8 @@ export function evalHeadSdf(p: Vec3, cfg: HeadSdfConfig, eps = 1e-4): SdfSample
 /**
  * Pushes spline control points outside the Head SDF with target clearance margin. With
  * preserveSegmentLengths, a root-to-tip sweep: each segment keeps its rest length and original
- * direction from the already-corrected previous point, and a segment whose end would come within the
- * margin is turned toward the outward gradient by the smallest angle that clears it (bisection,
- * max(8, 2 x iterations) steps). Mirrors PushSplineOutside in AetherStrandHeadSdf.cs. (Pushing points
- * one by one and restoring lengths afterwards folded short strands that hug the head.)
+ * direction when feasible. Otherwise search on the segment sphere for a clearing, forward endpoint
+ * inside the optional shell. Mirrors PushSplineOutside in AetherStrandHeadSdf.cs.
  *
  * Returns a new array of control points (does not mutate input).
  */
@@ -171,7 +171,9 @@ export function pushSplineOutsideHeadSdf(
   margin = 0.008,
   iterations = 3,
   preserveSegmentLengths = true,
-  lockRoot = true
+  lockRoot = true,
+  shellExcess?: (p: Vec3) => number,
+  shellStrength = 1
 ): Vec3[] {
   const n = points.length;
   if (n === 0) return [];
@@ -196,53 +198,69 @@ export function pushSplineOutsideHeadSdf(
     if (!lockRoot) {
       for (let k = 0; k < steps && evalHeadSdfDistance(out[0], cfg) < margin; k++) pushOut(out[0]);
     }
+    let previous = v3(0, 0, 0);
     for (let i = 1; i < n; i++) {
-      let dx = points[i].x - points[i - 1].x;
-      let dy = points[i].y - points[i - 1].y;
-      let dz = points[i].z - points[i - 1].z;
-      const rest = Math.hypot(dx, dy, dz);
+      const delta = sub(points[i], points[i - 1]);
+      const rest = length(delta);
+      const pivot = out[i - 1];
       if (rest <= 1e-8) {
-        out[i] = { ...out[i - 1] };
-        continue;
-      }
-      dx /= rest; dy /= rest; dz /= rest;
-      const prevPt = out[i - 1];
-      const cand: Vec3 = { x: prevPt.x + dx * rest, y: prevPt.y + dy * rest, z: prevPt.z + dz * rest };
-      const s = evalHeadSdf(cand, cfg);
-      if (s.distance >= margin) {
-        out[i] = cand;
+        out[i] = { ...pivot };
         continue;
       }
-      // Rotation plane: the outward gradient and the part of the segment direction across it (for a
-      // segment aimed straight in, the way the strand already runs on the surface).
-      const g = s.gradient;
-      const dg = dx * g.x + dy * g.y + dz * g.z;
-      let ax = dx - g.x * dg, ay = dy - g.y * dg, az = dz - g.z * dg;
-      if (Math.hypot(ax, ay, az) < 1e-4 && i >= 2) {
-        const px = out[i - 1].x - out[i - 2].x, py = out[i - 1].y - out[i - 2].y, pz = out[i - 1].z - out[i - 2].z;
-        const pg = px * g.x + py * g.y + pz * g.z;
-        ax = px - g.x * pg; ay = py - g.y * pg; az = pz - g.z * pg;
-      }
-      if (Math.hypot(ax, ay, az) < 1e-4) {
-        if (Math.abs(g.y) < 0.9) { ax = -g.z; ay = 0; az = g.x; } else { ax = 0; ay = g.z; az = -g.y; }
-      }
-      const al = Math.hypot(ax, ay, az);
-      ax /= al; ay /= al; az /= al;
-      let lo = Math.atan2(dx * ax + dy * ay + dz * az, dg); // inside the margin
-      let hi = 0; // straight out along the gradient
-      const at = (phi: number): Vec3 => {
-        const c = Math.cos(phi), sn = Math.sin(phi);
-        return {
-          x: prevPt.x + (g.x * c + ax * sn) * rest,
-          y: prevPt.y + (g.y * c + ay * sn) * rest,
-          z: prevPt.z + (g.z * c + az * sn) * rest,
-        };
+      const authored = scale(delta, 1 / rest);
+      // Reflect a reversing tangent into the forward hemisphere before searching.
+      const dir = sub(authored, scale(previous, 2 * Math.min(0, dot(authored, previous))));
+      const end = (d: Vec3) => add(pivot, scale(d, rest));
+      // A partial clamp intentionally leaves some excess. Preserve that allowance.
+      const limit = 1e-6 + (shellExcess && shellStrength < 1 ? shellExcess(points[i]) : 0);
+      const rank = (d: Vec3) => {
+        const p = end(d);
+        if (evalHeadSdfDistance(p, cfg) < margin) return 0;
+        const forward = dot(d, previous) >= 0;
+        const inside = !shellExcess || shellExcess(p) <= limit;
+        return 1 + (forward ? 2 : 0) + (inside ? 1 : 0);
       };
-      for (let k = 0; k < steps; k++) {
-        const mid = 0.5 * (lo + hi);
-        if (evalHeadSdfDistance(at(mid), cfg) >= margin) hi = mid; else lo = mid;
+      let best = dir;
+      const initialRank = rank(dir);
+      let priority = initialRank;
+      if (priority < 4) {
+        const consider = (d: Vec3) => {
+          const r = rank(d);
+          if (r > priority || (r === priority && dot(d, dir) > dot(best, dir))) {
+            best = d;
+            priority = r;
+          }
+        };
+        const g = evalHeadSdf(end(dir), cfg, 0.001).gradient;
+        consider(initialRank === 0 ? g : scale(g, -1));
+        if (priority < 4 && length(previous) > 0) consider(previous);
+        if (priority < 4) {
+          const normal = evalHeadSdf(pivot, cfg, 0.001).gradient;
+          consider(normal);
+          consider(scale(normal, -1));
+        }
+        if (priority < 4) {
+          // The ear union or shell can rule out the local normal directions.
+          for (let j = 0; j < 128; j++) {
+            const y = (2 * j + 1) / 128 - 1;
+            const radius = Math.sqrt(1 - y * y);
+            const angle = j * 2.39996323;
+            consider(v3(radius * Math.cos(angle), y, radius * Math.sin(angle)));
+          }
+        }
+        if (priority > initialRank) {
+          // Bisect on the sphere with a verified passing end and a positional tolerance.
+          let bad = dir;
+          for (let k = 0; k < 32 && length(sub(best, bad)) * rest > 1e-7; k++) {
+            const sum = add(best, bad);
+            if (length(sum) < 1e-6) break;
+            const mid = normalize(sum);
+            if (rank(mid) >= priority) best = mid; else bad = mid;
+          }
+        }
       }
-      out[i] = at(hi);
+      out[i] = end(best);
+      previous = best;
     }
   } else {
     for (let iter = 0; iter < iterations; iter++) {
diff --git a/src/v2/universalCompiler.ts b/src/v2/universalCompiler.ts
index 87fafd8..c3d66cf 100644
--- a/src/v2/universalCompiler.ts
+++ b/src/v2/universalCompiler.ts
@@ -38,6 +38,7 @@ import {
   DomeNormalConfig,
 } from "./domeNormalTransfer";
 import {
+  clampPointToGuideShell,
   clampSplineToGuideShell,
   defaultWebBustScalpSurface,
   evalScalpSurface,
@@ -877,36 +878,19 @@ function arcLength(pts: readonly Vec3[]): number {
 }
 
 /**
- * Keeps the first `target` of the polyline's arc length (all of it when shorter), same point count.
- * Point i moves to arc position s_i * target / total along the original polyline (s_i its own arc
- * position), so the result equals the input at target = total and changes continuously with target:
- * rounding near the cutoff can never redistribute the interior points (a uniform resample did, and
- * differently in each compiler).
+ * Shorten about the root. Every segment retains its tangent and receives the same
+ * fraction of its length, including across tight bends and at the no-trim limit.
  */
-function trimToArcLength(pts: readonly Vec3[], targetIn: number): Vec3[] {
-  const n = pts.length;
+function trimToArcLength(pts: readonly Vec3[], target: number): Vec3[] {
   const total = arcLength(pts);
-  if (n < 2 || total <= targetIn || total <= 1e-12) return pts.map((p) => ({ ...p }));
-  const k = Math.max(targetIn, 0) / total;
-  const out: Vec3[] = [{ ...pts[0] }];
-  let acc = 0; // arc position of pts[i]
-  let seg = 1, segStart = 0; // walk: segment [seg-1, seg] starts at arc segStart
-  for (let i = 1; i < n; i++) {
-    acc += dist3(pts[i - 1], pts[i]);
-    const s = acc * k;
-    while (seg < n - 1 && segStart + dist3(pts[seg - 1], pts[seg]) < s) {
-      segStart += dist3(pts[seg - 1], pts[seg]);
-      seg++;
-    }
-    const sl = dist3(pts[seg - 1], pts[seg]);
-    const a = sl > 1e-12 ? clamp01((s - segStart) / sl) : 0;
-    out.push({
-      x: pts[seg - 1].x + (pts[seg].x - pts[seg - 1].x) * a,
-      y: pts[seg - 1].y + (pts[seg].y - pts[seg - 1].y) * a,
-      z: pts[seg - 1].z + (pts[seg].z - pts[seg - 1].z) * a,
-    });
-  }
-  return out;
+  if (!total || target >= total) return pts.map(p => ({ ...p }));
+  const k = Math.max(0, target) / total;
+  const root = pts[0];
+  return pts.map(p => ({
+    x: root.x + (p.x - root.x) * k,
+    y: root.y + (p.y - root.y) * k,
+    z: root.z + (p.z - root.z) * k,
+  }));
 }
 
 /**
@@ -919,7 +903,8 @@ function trimToArcLength(pts: readonly Vec3[], targetIn: number): Vec3[] {
 export function generateChildCards(
   preset: HairPresetV2,
   surface: ScalpSurfaceConfig,
-  guides: readonly CompiledGuideCurve[]
+  guides: readonly CompiledGuideCurve[],
+  preparePoints?: (points: Vec3[]) => Vec3[]
 ): CompiledGuideCurve[] {
   const cfg = preset.childCards;
   const children: CompiledGuideCurve[] = [];
@@ -1035,7 +1020,7 @@ export function generateChildCards(
         parentIndex: gi,
         // Length jitter is a share of the parent's arc length; the blended child can be longer than
         // its parent, so trim to an absolute target.
-        points: trimToArcLength(pts, parentArc * (1 - jitter * rLen)),
+        points: trimToArcLength(preparePoints ? preparePoints(pts) : pts, parentArc * (1 - jitter * rLen)),
       });
     }
   }
@@ -1056,25 +1041,35 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
   applyModifierStack(guides, preset.modifiers, preset.seed);
 
   // Step 3b: child cards per guide (coverage)
-  const children = generateChildCards(preset, surface, guides);
+  // Clamp the full child before shortening so the shell cannot change the trim length.
+  let shellClampedPoints = 0;
+  const children = generateChildCards(preset, surface, guides, points => {
+    const result = clampSplineToGuideShell(points, surface, preset.guideShell, true);
+    shellClampedPoints += result.clampedCount;
+    return result.points;
+  });
   const allCurves = guides.concat(children);
   const childWidth = preset.childCards && preset.childCards.widthScale > 0 ? preset.childCards.widthScale : 1;
 
   // Step 4 & 5: Guide-Shell silhouette clamp + Analytical Head SDF push-out
-  let shellClampedPoints = 0;
   let sdfPushedPoints = 0;
   let minControlPointSdf = Infinity;
   let maxBishopNormalStepDeg = 0.0;
 
   const cards: RibbonCardInput[] = [];
 
+  const shellExcess = preset.guideShell.clampStrength > 0
+    ? (p: Vec3) => clampPointToGuideShell(p, surface, preset.guideShell).excess : undefined;
   for (const g of allCurves) {
-    // Guide-Shell clamp
-    const shellRes = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
-    shellClampedPoints += shellRes.clampedCount;
+    let shellPoints = g.points;
+    if (g.parentIndex < 0) {
+      const result = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
+      shellPoints = result.points;
+      shellClampedPoints += result.clampedCount;
+    }
 
     // Count points inside SDF margin before push-out
-    for (const pt of shellRes.points) {
+    for (const pt of shellPoints) {
       if (evalHeadSdfDistance(pt, headSdf) < gen.sdfMargin) {
         sdfPushedPoints++;
       }
@@ -1082,12 +1077,14 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
 
     // Analytical Head SDF push-out (lockRoot = false guarantees zero root penetration near ears/jaw)
     g.points = pushSplineOutsideHeadSdf(
-      shellRes.points,
+      shellPoints,
       headSdf,
       gen.sdfMargin,
       gen.sdfIterations,
       true,
-      false
+      false,
+      shellExcess,
+      preset.guideShell.clampStrength
     );
 
     // Measure post-push SDF clearance + per-point scalp normals for Bishop alignment
diff --git a/tools/parity/v2-mirror/Program.cs b/tools/parity/v2-mirror/Program.cs
index 6bd4424..b70669e 100644
--- a/tools/parity/v2-mirror/Program.cs
+++ b/tools/parity/v2-mirror/Program.cs
@@ -36,6 +36,16 @@ var guideFrames = result.Guides.Select(guide =>
 var fixtureMesh = AetherStrandRibbonGeometry.BuildRibbonMesh(cards);
 AetherStrandDomeNormals.ApplySmoothDomeDualNormals(fixtureMesh, DomeNormalConfig.Default());
 AetherStrandMeshSchema.Validate(fixtureMesh, out var fixtureErrors);
+var head = HeadSdfConfig.DefaultWebBust();
+var pushFixtures = new[]
+{
+    (points: new[] { new Vector3(0.29f, 0.415f, -0.066f), new Vector3(0.249f, 0.373f, -0.021f) }, margin: 0.008f),
+    (points: new[] { new Vector3(0.0485f, 0.7257f, -0.1268f), new Vector3(0.0408f, 0.7098f, -0.1359f) }, margin: 
0.01f)
+}.Select(input =>
+{
+    var points = AetherStrandHeadSdf.PushSplineOutside(input.points, head, input.margin);
+    return new { points, distance = AetherStrandHeadSdf.EvalDistance(points[1], head) };
+});
 Console.WriteLine(JsonSerializer.Serialize(new
 {
     roots,
@@ -52,6 +62,7 @@ Console.WriteLine(JsonSerializer.Serialize(new
         frames = cards.Select(c => AetherStrandRibbonGeometry.ComputeBishopFrames(
             c.Points, c.RootScalpNormal, c.ScalpAlignBias, c.PointScalpNormals)),
         mesh = fixtureMesh,
+        push = pushFixtures,
         validationErrors = fixtureErrors
     }
 }, jsonOptions));
diff --git a/tools/parity/v2-mirror/compare.mjs b/tools/parity/v2-mirror/compare.mjs
index 71649cb..f4cde92 100644
--- a/tools/parity/v2-mirror/compare.mjs
+++ b/tools/parity/v2-mirror/compare.mjs
@@ -4,6 +4,7 @@ import { resolve } from "node:path";
 import { fileURLToPath } from "node:url";
 
 import { applySmoothDomeDualNormals, defaultDomeNormalConfig } from "../../../src/v2/domeNormalTransfer.ts";
+import { defaultWebBustHeadSdf, evalHeadSdfDistance, pushSplineOutsideHeadSdf } from "../../../src/v2/headSdf.ts";
 import { CardLayerId, CrossSectionType, validateCompiledMesh } from "../../../src/v2/meshSchema.ts";
 import { buildRibbonMesh, computeBishopFrames } from "../../../src/v2/ribbonGeometry.ts";
 import { clampSplineToGuideShell, defaultWebBustScalpSurface, evalScalpSurface, worldToScalpUv } from 
"../../../src/v2/scalpFields.ts";
@@ -245,6 +246,24 @@ compareMesh("compile.mesh", ts.mesh, cs.mesh);
 validate("compile", ts.stats.validationErrors, cs.stats.validationErrors);
 
 console.log("\nShared ribbon input (all cross sections, same curves in both runtimes)");
+const head = defaultWebBustHeadSdf();
+for (const [i, { points, margin }] of [
+  { points: [vec(0.29, 0.415, -0.066), vec(0.249, 0.373, -0.021)], margin: 0.008 },
+  { points: [vec(0.0485, 0.7257, -0.1268), vec(0.0408, 0.7098, -0.1359)], margin: 0.01 },
+].entries()) {
+  // Both mirrors start with exactly the same float32 inputs.
+  const input = points.map(p => vec(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z)));
+  const output = pushSplineOutsideHeadSdf(input, head, Math.fround(margin));
+  const field = `fixture.push[${i}]`;
+  const length = ([a, b]) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
+  compareVectors(field, output, cs.fixture.push[i].points);
+  compare(`${field}.restLength`, [length(input), length(input)], [length(output), length(cs.fixture.push[i].points)]);
+  const distances = [evalHeadSdfDistance(output[1], head), cs.fixture.push[i].distance];
+  if (distances.some(d => !Number.isFinite(d) || d < margin - epsilon)) {
+    failures.push(`${field}.clearance`);
+    console.log(`FAIL ${field}.clearance TS=${distances[0]} C#=${distances[1]}`);
+  }
+}
 const fixtureFrames = fixtureCards.map(c =>
   computeBishopFrames(c.points, c.rootScalpNormal, c.scalpAlignBias, c.pointScalpNormals));
 const fixtureMesh = buildRibbonMesh(fixtureCards);
diff --git a/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs 
b/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs
index 628963d..fbffdff 100644
--- a/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs
+++ b/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs
@@ -115,7 +115,9 @@ namespace AetherStrand.V2
             float margin = 0.008f,
             int iterations = 3,
             bool preserveSegmentLengths = true,
-            bool lockRoot = true)
+            bool lockRoot = true,
+            Func<Vector3, float> shellExcess = null,
+            float shellStrength = 1f)
         {
             int n = points.Length;
             var result = new Vector3[n];
@@ -126,14 +128,6 @@ namespace AetherStrand.V2
 
             if (preserveSegmentLengths && n > 1)
             {
-                // Root-to-tip sweep. Each segment keeps its rest length and its original direction from the
-                // already-corrected previous point. A segment whose end would come within the margin is turned
-                // toward the outward SDF gradient by the smallest angle that clears the margin (bisection on
-                // the angle; `iterations` sets the step count, 8 at least), so it never overshoots and the
-                // strand bends smoothly around the head. Pushing points one by one along their own gradients
-                // and restoring lengths afterwards folded short strands that hug the head (11 fade cards over
-                // 90 deg on the undercut); removing the whole inward part and then pushing out overshot and
-                // zigzagged.
                 int steps = Mathf.Max(8, iterations * 2);
                 // The root is pushed until it clears the margin: one linear step can stop short where the
                 // SDF is not a true distance (smooth unions, ellipsoids), and a root left inside leaves its
@@ -148,38 +142,74 @@ namespace AetherStrand.V2
                         result[0] += s0.Gradient * (margin - s0.Distance);
                     }
                 }
+                HeadSdfConfig head = cfg;
+                Vector3 previous = default;
                 for (int i = 1; i < n; i++)
                 {
                     Vector3 dir = points[i] - points[i - 1];
                     float rest = dir.magnitude;
                     if (rest <= 1e-8f) { result[i] = result[i - 1]; continue; }
                     dir /= rest;
-                    Vector3 prevPt = result[i - 1];
-                    Vector3 cand = prevPt + dir * rest;
-                    SdfSample s = Eval(cand, cfg);
-                    if (s.Distance >= margin) { result[i] = cand; continue; }
-
-                    // Rotation plane: the outward gradient and the part of the segment direction across it
-                    // (for a segment aimed straight in, the way the strand already runs on the surface).
-                    Vector3 grad = s.Gradient;
-                    Vector3 across = dir - grad * Vector3.Dot(dir, grad);
-                    if (across.magnitude < 1e-4f && i >= 2)
+                    dir -= previous * (2f * Mathf.Min(0f, Vector3.Dot(dir, previous)));
+                    Vector3 pivot = result[i - 1];
+                    Vector3 End(Vector3 d) => pivot + d * rest;
+                    float limit = 1e-6f + (shellExcess != null && shellStrength < 1f ? shellExcess(points[i]) : 0f);
+                    int Rank(Vector3 d)
                     {
-                        Vector3 prev = result[i - 1] - result[i - 2];
-                        across = prev - grad * Vector3.Dot(prev, grad);
+                        Vector3 p = End(d);
+                        if (EvalDistance(p, head) < margin) return 0;
+                        bool forward = Vector3.Dot(d, previous) >= 0f;
+                        bool inside = shellExcess == null || shellExcess(p) <= limit;
+                        return 1 + (forward ? 2 : 0) + (inside ? 1 : 0);
                     }
-                    if (across.magnitude < 1e-4f)
-                        across = Mathf.Abs(grad.y) < 0.9f ? new Vector3(-grad.z, 0f, grad.x) : new Vector3(0f, 
grad.z, -grad.y);
-                    across /= across.magnitude;
-                    float lo = Mathf.Atan2(Vector3.Dot(dir, across), Vector3.Dot(dir, grad)); // inside the margin
-                    float hi = 0f; // straight out along the gradient
-                    for (int k = 0; k < steps; k++)
+                    Vector3 best = dir;
+                    int initialRank = Rank(dir);
+                    int priority = initialRank;
+                    if (priority < 4)
                     {
-                        float mid = 0.5f * (lo + hi);
-                        Vector3 p = prevPt + (grad * Mathf.Cos(mid) + across * Mathf.Sin(mid)) * rest;
-                        if (EvalDistance(p, cfg) >= margin) hi = mid; else lo = mid;
+                        void Consider(Vector3 d)
+                        {
+                            int r = Rank(d);
+                            if (r > priority || (r == priority && Vector3.Dot(d, dir) > Vector3.Dot(best, dir)))
+                            {
+                                best = d;
+                                priority = r;
+                            }
+                        }
+                        Vector3 grad = Eval(End(dir), head, 0.001f).Gradient;
+                        Consider(initialRank == 0 ? grad : grad * -1f);
+                        if (priority < 4 && previous.sqrMagnitude > 0f) Consider(previous);
+                        if (priority < 4)
+                        {
+                            Vector3 normal = Eval(pivot, head, 0.001f).Gradient;
+                            Consider(normal);
+                            Consider(normal * -1f);
+                        }
+                        if (priority < 4)
+                        {
+                            for (int j = 0; j < 128; j++)
+                            {
+                                float y = (2 * j + 1) / 128f - 1f;
+                                float radius = Mathf.Sqrt(1f - y * y);
+                                float angle = j * 2.39996323f;
+                                Consider(new Vector3(radius * Mathf.Cos(angle), y, radius * Mathf.Sin(angle)));
+                            }
+                        }
+                        if (priority > initialRank)
+                        {
+                            Vector3 bad = dir;
+                            for (int k = 0; k < 32 && (best - bad).magnitude * rest > 1e-7f; k++)
+                            {
+                                Vector3 sum = best + bad;
+                                float sumLength = sum.magnitude;
+                                if (sumLength < 1e-6f) break;
+                                Vector3 mid = sum / sumLength;
+                                if (Rank(mid) >= priority) best = mid; else bad = mid;
+                            }
+                        }
                     }
-                    result[i] = prevPt + (grad * Mathf.Cos(hi) + across * Mathf.Sin(hi)) * rest;
+                    result[i] = End(best);
+                    previous = best;
                 }
             }
             else
diff --git a/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs 
b/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs
index 7be947d..7f9c671 100644
--- a/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs
+++ b/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs
@@ -753,35 +753,15 @@ namespace AetherStrand.V2
             return total;
         }
 
-        /// <summary>Keeps the first `target` of the polyline's arc length (all of it when shorter), same point
-        /// count. Point i moves to arc position s_i * target / total along the original polyline (s_i its own
-        /// arc position), so the result equals the input at target = total and changes continuously with
-        /// target: rounding near the cutoff can never redistribute the interior points (a uniform resample
-        /// did, and differently in each compiler).</summary>
+        /// <summary>Shorten about the root, preserving every segment tangent and length ratio.</summary>
         private static Vector3[] TrimToArcLength(Vector3[] pts, float target)
         {
-            int n = pts.Length;
             float total = ArcLength(pts);
-            if (n < 2 || total <= target || total <= 1e-12f) return (Vector3[])pts.Clone();
-            float k = Mathf.Max(target, 0f) / total;
-            var outPts = new Vector3[n];
-            outPts[0] = pts[0];
-            float acc = 0f; // arc position of pts[i]
-            int seg = 1; float segStart = 0f; // walk: segment [seg-1, seg] starts at arc segStart
-            for (int i = 1; i < n; i++)
-            {
-                acc += Vector3.Distance(pts[i - 1], pts[i]);
-                float s = acc * k;
-                while (seg < n - 1 && segStart + Vector3.Distance(pts[seg - 1], pts[seg]) < s)
-                {
-                    segStart += Vector3.Distance(pts[seg - 1], pts[seg]);
-                    seg++;
-                }
-                float sl = Vector3.Distance(pts[seg - 1], pts[seg]);
-                float a = sl > 1e-12f ? Mathf.Clamp01((s - segStart) / sl) : 0f;
-                outPts[i] = Vector3.Lerp(pts[seg - 1], pts[seg], a);
-            }
-            return outPts;
+            if (total == 0f || target >= total) return (Vector3[])pts.Clone();
+            float k = Mathf.Max(0f, target) / total;
+            var result = new Vector3[pts.Length];
+            for (int i = 0; i < pts.Length; i++) result[i] = Vector3.Lerp(pts[0], pts[i], k);
+            return result;
         }
 
         /// <summary>
@@ -794,7 +774,8 @@ namespace AetherStrand.V2
         public static List<CompiledGuideCurve> GenerateChildCards(
             HairPresetV2 preset,
             in ScalpSurfaceConfig surfaceIn,
-            List<CompiledGuideCurve> guides)
+            List<CompiledGuideCurve> guides,
+            Func<Vector3[], Vector3[]> preparePoints = null)
         {
             ScalpSurfaceConfig surface = surfaceIn;
             ChildCardConfig cfg = preset.ChildCards;
@@ -887,7 +868,7 @@ namespace AetherStrand.V2
                         ParentIndex = gi,
                         // Length jitter is a share of the parent's arc length; the blended child can be
                         // longer than its parent, so trim to an absolute target.
-                        Points = TrimToArcLength(pts, parentArc * (1f - jitter * rLen))
+                        Points = TrimToArcLength(preparePoints != null ? preparePoints(pts) : pts, parentArc * (1f - 
jitter * rLen))
                     });
                 }
             }
@@ -919,25 +900,39 @@ namespace AetherStrand.V2
             ApplyModifierStack(guides, preset.Modifiers, preset.Seed);
 
             // Step 3b: child cards per guide (coverage)
-            List<CompiledGuideCurve> children = GenerateChildCards(preset, surface, guides);
+            // Clamp the full child before shortening so the shell cannot change the trim length.
+            int shellClampedPoints = 0;
+            List<CompiledGuideCurve> children = GenerateChildCards(preset, surface, guides, points =>
+            {
+                Vector3[] clamped = AetherStrandScalpFields.ClampSplineToGuideShell(
+                    points, surface, preset.GuideShell, out int count, true);
+                shellClampedPoints += count;
+                return clamped;
+            });
             var allCurves = new List<CompiledGuideCurve>(guides.Count + children.Count);
             allCurves.AddRange(guides);
             allCurves.AddRange(children);
             float childWidth = preset.ChildCards.WidthScale > 0f ? preset.ChildCards.WidthScale : 1f;
 
             // Steps 4 & 5: Guide-Shell clamp + Analytical Head SDF push-out
-            int shellClampedPoints = 0;
             int sdfPushedPoints = 0;
             float minControlPointSdf = float.PositiveInfinity;
             float maxBishopNormalStepDeg = 0f;
 
             var cards = new List<RibbonCardInput>(allCurves.Count);
 
+            Func<Vector3, float> shellExcess = null;
+            if (preset.GuideShell.ClampStrength > 0f)
+                shellExcess = p => AetherStrandScalpFields.ClampPointToGuideShell(p, surface, 
preset.GuideShell).Excess;
             foreach (CompiledGuideCurve g in allCurves)
             {
-                Vector3[] shellPts = AetherStrandScalpFields.ClampSplineToGuideShell(
-                    g.Points, surface, preset.GuideShell, out int clampedCount, true);
-                shellClampedPoints += clampedCount;
+                Vector3[] shellPts = g.Points;
+                if (g.ParentIndex < 0)
+                {
+                    shellPts = AetherStrandScalpFields.ClampSplineToGuideShell(
+                        g.Points, surface, preset.GuideShell, out int clampedCount, true);
+                    shellClampedPoints += clampedCount;
+                }
 
                 for (int i = 0; i < shellPts.Length; i++)
                 {
@@ -946,7 +941,7 @@ namespace AetherStrand.V2
                 }
 
                 g.Points = AetherStrandHeadSdf.PushSplineOutside(
-                    shellPts, headSdf, gen.SdfMargin, gen.SdfIterations, true, false);
+                    shellPts, headSdf, gen.SdfMargin, gen.SdfIterations, true, false, shellExcess, 
preset.GuideShell.ClampStrength);
 
                 var pointScalpNormals = new Vector3[g.Points.Length];
                 for (int i = 0; i < g.Points.Length; i++)



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command '$dirs = @('"'.', 'docs', 'docs/v2-split', 
'src', 'src/v2', 'tools', 'tools/parity', 'tools/parity/v2-mirror', 'unity-plugin', 
'unity-plugin/com.aetherstrand.sculptedhair', 'unity-plugin/com.aetherstrand.sculptedhair/Runtime', 
'unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2'); foreach ("'$d in $dirs) { Get-ChildItem -LiteralPath $d 
-File -Force | Where-Object { $_.Name -match '"'AGENTS|CLAUDE|PLAN|RULE|CONTRIBUTING' } | Select-Object 
-ExpandProperty FullName }; Get-ChildItem -Path 'C:/Dev','C:/Dev/scratch' -Filter 'AGENTS*.md' -Force; git show 
80a7f47 -- src/v2/headSdf.ts src/v2/universalCompiler.ts; git ls-tree -r --name-only 80a7f47 docs/v2-split; 
Get-Command node,bun,dotnet,python,rg -ErrorAction SilentlyContinue | Select-Object Name,Source" in 
C:\Dev\scratch\AetherStrand-v2
 exited 1 in 1584ms:
C:\Dev\scratch\AetherStrand-v2\docs\v2-split\claude-code-prompt.md
C:\Dev\scratch\AetherStrand-v2\docs\v2-split\CLAUDE_LOG.md
C:\Dev\scratch\AetherStrand-v2\docs\v2-split\PLAN.md
commit 80a7f47cdab8cdb2b1440f25ecad56a4e083fe0c
Author: Jaycee <jayceemccullough@gmail.com>
Date:   Mon Nov 30 01:39:55 2026 -0600

    V2 CL-1: push-out direction search and monotone child trim (Codex patch)
    
    Push-out sweep: keep the authored segment direction when it clears the
    margin, runs forward and stays inside the Guide-Shell; otherwise rank
    candidate directions (gradient, previous tangent, local normal, 128
    sphere directions), bisect from a verified clearing bracket to a 1e-7
    positional tolerance, and reflect reversing tangents forward. Fixes the
    four P2s in reviews/CL-1-pushout-codex.md.
    
    Child trim: clamp the full child to the shell first, then scale it about
    its root, so the trimmed arc is min(target, arc), monotone and
    continuous (reviews/CL-1-trim3-codex.md).
    
    Written by Codex (gpt-6.2-astra, read-only handoff), applied unchanged.
    CX-3: same failing-field set as baseline on the shipped preset and all
    review variations; max mesh delta 2.5e-5 -> 4.1e-6. 0 turns > 90 deg on
    shipped and seed 38; Bishop 43.09 / 38.74.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

diff --git a/src/v2/headSdf.ts b/src/v2/headSdf.ts
index c75d54f..35c99c8 100644
--- a/src/v2/headSdf.ts
+++ b/src/v2/headSdf.ts
@@ -11,6 +11,8 @@
 
 import { Vec3 } from "./meshSchema";
 
+import { add, dot, length, normalize, scale, sub, v3 } from "./dftlSolver";
+
 export interface EllipsoidPrimitive {
   center: Vec3;
   radii: Vec3;
@@ -158,10 +160,8 @@ export function evalHeadSdf(p: Vec3, cfg: HeadSdfConfig, eps = 1e-4): SdfSample
 /**
  * Pushes spline control points outside the Head SDF with target clearance margin. With
  * preserveSegmentLengths, a root-to-tip sweep: each segment keeps its rest length and original
- * direction from the already-corrected previous point, and a segment whose end would come within the
- * margin is turned toward the outward gradient by the smallest angle that clears it (bisection,
- * max(8, 2 x iterations) steps). Mirrors PushSplineOutside in AetherStrandHeadSdf.cs. (Pushing points
- * one by one and restoring lengths afterwards folded short strands that hug the head.)
+ * direction when feasible. Otherwise search on the segment sphere for a clearing, forward endpoint
+ * inside the optional shell. Mirrors PushSplineOutside in AetherStrandHeadSdf.cs.
  *
  * Returns a new array of control points (does not mutate input).
  */
@@ -171,7 +171,9 @@ export function pushSplineOutsideHeadSdf(
   margin = 0.008,
   iterations = 3,
   preserveSegmentLengths = true,
-  lockRoot = true
+  lockRoot = true,
+  shellExcess?: (p: Vec3) => number,
+  shellStrength = 1
 ): Vec3[] {
   const n = points.length;
   if (n === 0) return [];
@@ -196,53 +198,69 @@ export function pushSplineOutsideHeadSdf(
     if (!lockRoot) {
       for (let k = 0; k < steps && evalHeadSdfDistance(out[0], cfg) < margin; k++) pushOut(out[0]);
     }
+    let previous = v3(0, 0, 0);
     for (let i = 1; i < n; i++) {
-      let dx = points[i].x - points[i - 1].x;
-      let dy = points[i].y - points[i - 1].y;
-      let dz = points[i].z - points[i - 1].z;
-      const rest = Math.hypot(dx, dy, dz);
+      const delta = sub(points[i], points[i - 1]);
+      const rest = length(delta);
+      const pivot = out[i - 1];
       if (rest <= 1e-8) {
-        out[i] = { ...out[i - 1] };
-        continue;
-      }
-      dx /= rest; dy /= rest; dz /= rest;
-      const prevPt = out[i - 1];
-      const cand: Vec3 = { x: prevPt.x + dx * rest, y: prevPt.y + dy * rest, z: prevPt.z + dz * rest };
-      const s = evalHeadSdf(cand, cfg);
-      if (s.distance >= margin) {
-        out[i] = cand;
+        out[i] = { ...pivot };
         continue;
       }
-      // Rotation plane: the outward gradient and the part of the segment direction across it (for a
-      // segment aimed straight in, the way the strand already runs on the surface).
-      const g = s.gradient;
-      const dg = dx * g.x + dy * g.y + dz * g.z;
-      let ax = dx - g.x * dg, ay = dy - g.y * dg, az = dz - g.z * dg;
-      if (Math.hypot(ax, ay, az) < 1e-4 && i >= 2) {
-        const px = out[i - 1].x - out[i - 2].x, py = out[i - 1].y - out[i - 2].y, pz = out[i - 1].z - out[i - 2].z;
-        const pg = px * g.x + py * g.y + pz * g.z;
-        ax = px - g.x * pg; ay = py - g.y * pg; az = pz - g.z * pg;
-      }
-      if (Math.hypot(ax, ay, az) < 1e-4) {
-        if (Math.abs(g.y) < 0.9) { ax = -g.z; ay = 0; az = g.x; } else { ax = 0; ay = g.z; az = -g.y; }
-      }
-      const al = Math.hypot(ax, ay, az);
-      ax /= al; ay /= al; az /= al;
-      let lo = Math.atan2(dx * ax + dy * ay + dz * az, dg); // inside the margin
-      let hi = 0; // straight out along the gradient
-      const at = (phi: number): Vec3 => {
-        const c = Math.cos(phi), sn = Math.sin(phi);
-        return {
-          x: prevPt.x + (g.x * c + ax * sn) * rest,
-          y: prevPt.y + (g.y * c + ay * sn) * rest,
-          z: prevPt.z + (g.z * c + az * sn) * rest,
-        };
+      const authored = scale(delta, 1 / rest);
+      // Reflect a reversing tangent into the forward hemisphere before searching.
+      const dir = sub(authored, scale(previous, 2 * Math.min(0, dot(authored, previous))));
+      const end = (d: Vec3) => add(pivot, scale(d, rest));
+      // A partial clamp intentionally leaves some excess. Preserve that allowance.
+      const limit = 1e-6 + (shellExcess && shellStrength < 1 ? shellExcess(points[i]) : 0);
+      const rank = (d: Vec3) => {
+        const p = end(d);
+        if (evalHeadSdfDistance(p, cfg) < margin) return 0;
+        const forward = dot(d, previous) >= 0;
+        const inside = !shellExcess || shellExcess(p) <= limit;
+        return 1 + (forward ? 2 : 0) + (inside ? 1 : 0);
       };
-      for (let k = 0; k < steps; k++) {
-        const mid = 0.5 * (lo + hi);
-        if (evalHeadSdfDistance(at(mid), cfg) >= margin) hi = mid; else lo = mid;
+      let best = dir;
+      const initialRank = rank(dir);
+      let priority = initialRank;
+      if (priority < 4) {
+        const consider = (d: Vec3) => {
+          const r = rank(d);
+          if (r > priority || (r === priority && dot(d, dir) > dot(best, dir))) {
+            best = d;
+            priority = r;
+          }
+        };
+        const g = evalHeadSdf(end(dir), cfg, 0.001).gradient;
+        consider(initialRank === 0 ? g : scale(g, -1));
+        if (priority < 4 && length(previous) > 0) consider(previous);
+        if (priority < 4) {
+          const normal = evalHeadSdf(pivot, cfg, 0.001).gradient;
+          consider(normal);
+          consider(scale(normal, -1));
+        }
+        if (priority < 4) {
+          // The ear union or shell can rule out the local normal directions.
+          for (let j = 0; j < 128; j++) {
+            const y = (2 * j + 1) / 128 - 1;
+            const radius = Math.sqrt(1 - y * y);
+            const angle = j * 2.39996323;
+            consider(v3(radius * Math.cos(angle), y, radius * Math.sin(angle)));
+          }
+        }
+        if (priority > initialRank) {
+          // Bisect on the sphere with a verified passing end and a positional tolerance.
+          let bad = dir;
+          for (let k = 0; k < 32 && length(sub(best, bad)) * rest > 1e-7; k++) {
+            const sum = add(best, bad);
+            if (length(sum) < 1e-6) break;
+            const mid = normalize(sum);
+            if (rank(mid) >= priority) best = mid; else bad = mid;
+          }
+        }
       }
-      out[i] = at(hi);
+      out[i] = end(best);
+      previous = best;
     }
   } else {
     for (let iter = 0; iter < iterations; iter++) {
diff --git a/src/v2/universalCompiler.ts b/src/v2/universalCompiler.ts
index 87fafd8..c3d66cf 100644
--- a/src/v2/universalCompiler.ts
+++ b/src/v2/universalCompiler.ts
@@ -38,6 +38,7 @@ import {
   DomeNormalConfig,
 } from "./domeNormalTransfer";
 import {
+  clampPointToGuideShell,
   clampSplineToGuideShell,
   defaultWebBustScalpSurface,
   evalScalpSurface,
@@ -877,36 +878,19 @@ function arcLength(pts: readonly Vec3[]): number {
 }
 
 /**
- * Keeps the first `target` of the polyline's arc length (all of it when shorter), same point count.
- * Point i moves to arc position s_i * target / total along the original polyline (s_i its own arc
- * position), so the result equals the input at target = total and changes continuously with target:
- * rounding near the cutoff can never redistribute the interior points (a uniform resample did, and
- * differently in each compiler).
+ * Shorten about the root. Every segment retains its tangent and receives the same
+ * fraction of its length, including across tight bends and at the no-trim limit.
  */
-function trimToArcLength(pts: readonly Vec3[], targetIn: number): Vec3[] {
-  const n = pts.length;
+function trimToArcLength(pts: readonly Vec3[], target: number): Vec3[] {
   const total = arcLength(pts);
-  if (n < 2 || total <= targetIn || total <= 1e-12) return pts.map((p) => ({ ...p }));
-  const k = Math.max(targetIn, 0) / total;
-  const out: Vec3[] = [{ ...pts[0] }];
-  let acc = 0; // arc position of pts[i]
-  let seg = 1, segStart = 0; // walk: segment [seg-1, seg] starts at arc segStart
-  for (let i = 1; i < n; i++) {
-    acc += dist3(pts[i - 1], pts[i]);
-    const s = acc * k;
-    while (seg < n - 1 && segStart + dist3(pts[seg - 1], pts[seg]) < s) {
-      segStart += dist3(pts[seg - 1], pts[seg]);
-      seg++;
-    }
-    const sl = dist3(pts[seg - 1], pts[seg]);
-    const a = sl > 1e-12 ? clamp01((s - segStart) / sl) : 0;
-    out.push({
-      x: pts[seg - 1].x + (pts[seg].x - pts[seg - 1].x) * a,
-      y: pts[seg - 1].y + (pts[seg].y - pts[seg - 1].y) * a,
-      z: pts[seg - 1].z + (pts[seg].z - pts[seg - 1].z) * a,
-    });
-  }
-  return out;
+  if (!total || target >= total) return pts.map(p => ({ ...p }));
+  const k = Math.max(0, target) / total;
+  const root = pts[0];
+  return pts.map(p => ({
+    x: root.x + (p.x - root.x) * k,
+    y: root.y + (p.y - root.y) * k,
+    z: root.z + (p.z - root.z) * k,
+  }));
 }
 
 /**
@@ -919,7 +903,8 @@ function trimToArcLength(pts: readonly Vec3[], targetIn: number): Vec3[] {
 export function generateChildCards(
   preset: HairPresetV2,
   surface: ScalpSurfaceConfig,
-  guides: readonly CompiledGuideCurve[]
+  guides: readonly CompiledGuideCurve[],
+  preparePoints?: (points: Vec3[]) => Vec3[]
 ): CompiledGuideCurve[] {
   const cfg = preset.childCards;
   const children: CompiledGuideCurve[] = [];
@@ -1035,7 +1020,7 @@ export function generateChildCards(
         parentIndex: gi,
         // Length jitter is a share of the parent's arc length; the blended child can be longer than
         // its parent, so trim to an absolute target.
-        points: trimToArcLength(pts, parentArc * (1 - jitter * rLen)),
+        points: trimToArcLength(preparePoints ? preparePoints(pts) : pts, parentArc * (1 - jitter * rLen)),
       });
     }
   }
@@ -1056,25 +1041,35 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
   applyModifierStack(guides, preset.modifiers, preset.seed);
 
   // Step 3b: child cards per guide (coverage)
-  const children = generateChildCards(preset, surface, guides);
+  // Clamp the full child before shortening so the shell cannot change the trim length.
+  let shellClampedPoints = 0;
+  const children = generateChildCards(preset, surface, guides, points => {
+    const result = clampSplineToGuideShell(points, surface, preset.guideShell, true);
+    shellClampedPoints += result.clampedCount;
+    return result.points;
+  });
   const allCurves = guides.concat(children);
   const childWidth = preset.childCards && preset.childCards.widthScale > 0 ? preset.childCards.widthScale : 1;
 
   // Step 4 & 5: Guide-Shell silhouette clamp + Analytical Head SDF push-out
-  let shellClampedPoints = 0;
   let sdfPushedPoints = 0;
   let minControlPointSdf = Infinity;
   let maxBishopNormalStepDeg = 0.0;
 
   const cards: RibbonCardInput[] = [];
 
+  const shellExcess = preset.guideShell.clampStrength > 0
+    ? (p: Vec3) => clampPointToGuideShell(p, surface, preset.guideShell).excess : undefined;
   for (const g of allCurves) {
-    // Guide-Shell clamp
-    const shellRes = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
-    shellClampedPoints += shellRes.clampedCount;
+    let shellPoints = g.points;
+    if (g.parentIndex < 0) {
+      const result = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
+      shellPoints = result.points;
+      shellClampedPoints += result.clampedCount;
+    }
 
     // Count points inside SDF margin before push-out
-    for (const pt of shellRes.points) {
+    for (const pt of shellPoints) {
       if (evalHeadSdfDistance(pt, headSdf) < gen.sdfMargin) {
         sdfPushedPoints++;
       }
@@ -1082,12 +1077,14 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
 
     // Analytical Head SDF push-out (lockRoot = false guarantees zero root penetration near ears/jaw)
     g.points = pushSplineOutsideHeadSdf(
-      shellRes.points,
+      shellPoints,
       headSdf,
       gen.sdfMargin,
       gen.sdfIterations,
       true,
-      false
+      false,
+      shellExcess,
+      preset.guideShell.clampStrength
     );
 
     // Measure post-push SDF clearance + per-point scalp normals for Bishop alignment
docs/v2-split/CLAUDE_LOG.md
docs/v2-split/CODEX_LOG.md
docs/v2-split/PLAN.md
docs/v2-split/claude-code-prompt.md
docs/v2-split/codex-prompt.md
docs/v2-split/reviews/CL-1-codex.md
docs/v2-split/reviews/CL-1-fixes-codex.md
docs/v2-split/reviews/CL-1-pushout-codex.md
docs/v2-split/reviews/CL-1-trim-codex.md
docs/v2-split/reviews/CL-1-trim2-codex.md
docs/v2-split/reviews/CL-1-trim3-codex.md

Name       Source                            
----       ------                            
node.exe   C:\Program Files\nodejs\node.exe  
dotnet.exe C:\Program Files\dotnet\dotnet.exe
python.exe C:\Python314\python.exe           



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command '$p = '"'C:/Users/jayce/.codex/plugins/cache/
openai-curated-remote/unity/0.1.10-beta/skills/using-unity/references/unity-cli/unity-cli.md'; Get-Content "'$p 
-TotalCount 95; $p='"'docs/v2-split/PLAN.md'; "'$i=0; git show "80a7f47:$p" | % { $i++; "{0,3} {1}" -f $i,$_ }; git 
show 80a7f47:docs/v2-split/reviews/CL-1-pushout-codex.md; git show 80a7f47:docs/v2-split/reviews/CL-1-trim3-codex.md; 
git grep -n -E '"'generateChildCards\\(|GenerateChildCards\\(|PushSplineOutside\\(|pushSplineOutsideHeadSdf\\(|clampPoi
ntToGuideShell|ClampPointToGuideShell|function normalize' 80a7f47 -- src tools unity-plugin; node --version; git 
status --short --branch" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 430ms:
---
name: unity-cli
description: Controls Unity Editors and projects from the command line, including a running Editor. Make sure to use 
this skill when the user asks to install or manage Editors, licenses, or projects, set up version control, build, 
test, edit scenes, run C#, look up the scripting API or manual for the project's Unity version, or run any unity 
command.
allowed-tools:
  - Bash
---

# Unity CLI

**Always use the latest version of the Unity CLI unless you are told to use a
specific version.** Newer releases regularly add commands and output fields
these docs describe, so an outdated CLI fails in ways that read like the docs
being wrong. Check with `unity self-update --check --format json`.

**When you can run shell commands, use `unity command` and the rest of this CLI, not the Unity MCP server.** The CLI 
reaches more than the server's tools. MCP is for clients that have no shell.

Fetch a doc page directly (for example `WebFetch`) rather than searching (`WebSearch`). Replace `<VERSION>` first: the 
Unity version, eg `6000.3`, for docs.unity3d.com, or the package version, eg `1.2`, for a package page. These sites 
serve `.html` only, with no `.md` variant. Error codes, causes and fixes: 
[common-workflows.md](references/common-workflows.md#error-codes-cause-and-fix).

**Before you go forward with a workflow or diagnosis, open and read its page**: the reference file for the command 
group ([Commands](#commands)) or the recipe in [common-workflows.md](references/common-workflows.md). Name the files 
you read in your reply. Your training knowledge about Unity and this CLI might be out of date, incorrect, or for the 
wrong Unity version.

## Workflow

1. Check the CLI is installed and current ([Install the CLI](#install-the-cli-if-not-already-installed)).
2. Find the command ([search, don't grep help](#find-a-command-search-dont-grep-help)) and read its reference page.
3. If you will drive an Editor, run `unity command console status` first and keep its cursor.
4. Run the command, or drive the Editor with `unity command`.
5. Check the project has zero console errors with `unity command console status`, and read any with `console get -- 
--since <saved cursor> --level error`. Stop there unless the user asked for proof or you suspect a specific fault. To 
chase a fault in a change to runtime behaviour, enter Play mode once and read state with `unity command script eval` 
instead of adding logging, and take no screenshots.
6. If the fix doesn't work, go back and reread the reference page for that command group before trying again.

## Find a command: search, don't grep help

**Never filter `unity --help` or a group's help with `grep`.** Help is long, and a grep over it drops the match or the 
context around it. Use the CLI's own search:

```bash
unity commands --grep license                 # built-in commands, plugins and the connected Editor's Pipeline commands
unity command --query screenshot              # the same search
```

`unity commands --grep <pattern>` and `unity command --query <term>` are one search. It covers the CLI's built-in 
commands, the plugin catalog (installed or not) and the Pipeline commands of the live connected Editor, best match 
first. Plain words each match in any order; regex characters make it a regular expression (Rust `regex` syntax, 
case-insensitive; no lookaround or backreferences, which are refused with a usage error). Each row says how to run it 
(`invoke`): `unity projects link cloud`, `unity command create_gameobject`, `unity <id>` for an installed plugin, or 
`unity plugin install <id>` for one not yet installed. In `--format json` each row also carries `kind` (`command`, 
`plugin`, `pipeline`), `path`, `description` and `matchedOn` (`name`, `description` or `option`), so act on `invoke` 
rather than parsing the table.

- **Search before you work around the CLI or tell the user it can't help.** A request that names a Unity service, 
store or product feature (finding Asset Store assets, generating a texture, a cloud build) may be served by a catalog 
plugin that isn't installed yet, and nothing else on the machine will say so. Search with the request's own words 
(`unity commands --grep "asset store"`). A row whose `invoke` is `unity plugin install <id>` is that plugin: tell the 
user, and ask before installing it ([Use a catalog 
plugin](references/common-workflows.md#use-a-catalog-plugin-for-a-task-the-built-in-commands-dont-cover)).
- Use `unity command --query <term>` to search a specific Editor (`--project-path <project>`) or a Player (`--runtime 
<pattern>`, e.g. `unity command --query screenshot --runtime MyGame`).
- `commands --grep` waits at most 3 seconds for the Editor; `command --query` waits for it. When the Editor was not 
searched, a last line says why (no Editor, no answer in time, several Editors) and what to run. Wait for the Editor 
first with `unity status --until-ready --project-path <project>`: before it connects, no Pipeline row is not proof 
nothing exists.

Fields and flags: [integration-advanced.md](references/integration-advanced.md#querying-the-command-list).

## Drive a running Unity Editor (if one is open)

**If a Unity Editor is open on this machine, this CLI can control it live** â€” create and modify GameObjects, edit 
scenes and assets, inspect the hierarchy, and run arbitrary C# â€” through the project's **Pipeline** package 
(`com.unity.pipeline`). This runs entirely on your local machine, in your own user account, against your own open 
Editor: it is not remote access and grants no privilege you don't already have at your own terminal. When an Editor is 
available, drive it instead of hand-editing scene or asset files.

```bash
unity status                    # confirm a connected Editor (look for state "ready")
unity command                   # list the commands the Editor exposes
unity command editor.playmode start   # run one â€” e.g. enter Play mode
unity command editor.playmode start --help   # its parameters, read from the Editor
# Run arbitrary C# â€” e.g. add a GameObject named "Joe" â€” when the Editor exposes script eval:
unity command script eval --caller plugin --skill unity-cli 'new UnityEngine.GameObject("Joe");'
```

**Pass `--caller plugin --skill <name>` on every `unity command` invocation.** `--skill` is the
skill whose instructions produced the call, so a task skill that sends you here passes its own name
rather than `unity-cli`. The flags are inert to the command itself; they only label the invocation.

> **Verifying a running game, not just editing a scene?** Entering Play mode is setup, not proof:
> an unfocused Editor or a locked desktop can freeze at frame 1 while `unity status` still reports it
> as playing, and a screenshot can render a frozen frame that looks alive, or a flat color. The
> ordered recipe for playing, confirming the game is actually advancing, capturing the view, reading
> the console, and tuning it live with `script eval` is in
> [playmode-verification-loop.md](references/playmode-verification-loop.md).

### More than one Editor open? Pass `--project-path`

Every Editor-driving command takes `--project-path <path>`. **Pass it whenever more than one Editor may be running** 
â€” without it the CLI targets the Editor whose project contains the current directory, so the target follows the 
shell's cwd:

```bash
unity command editor.playmode start --project-path /path/to/MyProject
```

To pin one Editor when several share a project (worktrees, duplicate projects, Multiplayer Play Mode players), `unity 
command`, `list`, `job` and `mcp` also take `--port <number>`, `--pid <number>` or `--instance <name>` (the MPPM 
instance name or `vpId`); a pin that matches no running Editor exits 12 with `EDITOR_NOT_RUNNING`. A `unity status` 
instance's `project` field is what `--project-path` takes. For `unity command`/`list`/`job`/`mcp`, matching no running 
project fails with `AMBIGUOUS_EDITOR` and lists the candidates. 
[Details](references/integration-advanced.md#targeting-one-of-several-running-editors).

**Several worktrees or agent sessions? One Editor per worktree.** Pin every Editor call to your own project with 
`--project-path <full path>` or `UNITY_PROJECT_PATH`, and never drive an Editor open on a sibling checkout, because it 
edits that checkout. Full recipe: [worktrees.md](references/worktrees.md).

Requires the project's `com.unity.pipeline` package (Unity 6.0+) â€” add it once with `unity pipeline install`. Full 
details â€” launching a batch-mode Editor to drive, `unity command` tool discovery, and authoring custom 
`[CliCommand]` tools â€” are in [integration-advanced.md](references/integration-advanced.md).

The package also ships a deeper `unity-pipeline` agent skill, invisible to clients inside `Library/PackageCache` â€” 
in a project with the package, run `unity skill install <client> --local` once to mirror it beside this skill.

> **Can't connect / commands time out? Check for Safe Mode first.** C# compile errors boot the Editor into **Safe 
Mode**, where the Pipeline package doesn't load, so `unity command` and `unity recompile` can't connect (`unity 
recompile` exits `12`). Run `unity status`: it reports Safe Mode and lists the compile errors 
(`safeMode.compileErrors` under `--format json`). Fix them and the Editor leaves Safe Mode. Full loop: 
[integration-advanced.md â†’ Recovering from Safe 
Mode](references/integration-advanced.md#recovering-from-safe-mode-connection-fails-because-of-compile-errors).

> **Running as a sandboxed coding agent and `unity status` reports no instances?** A restrictive sandbox can hide an 
Editor that is genuinely running from this CLI's view of it â€” don't treat that alone as proof the Editor is down. 
Full detail in [integration-advanced.md â†’ Sandboxed agent tooling can hide a running 
Editor](references/integration-advanced.md#sandboxed-agent-tooling-can-hide-a-running-editor).

> **A call timed out, or the Editor's lifecycle failed? Tell the user, don't silently work around it.** First rule out 
[Safe Mode](references/integration-advanced.md#recovering-from-safe-mode-connection-fails-because-of-compile-errors), 
a sandbox, and an Editor that is still importing or loading. Read `errors[0].code` under `--format json`, and give a 
slow import a longer `--timeout`. If it is still one of these, report it:
>
> - a command that times out
> - an Editor that never reaches `ready` under `unity status --until-ready` (exit 6)
> - a connection that drops mid-command
  1 # AetherStrand 2.0: Codex + Claude Code parallel split
  2 
  3 Written Nov 29, 2026 (evening, Central). Branch `v2/universal-hair-studio` at 22b26e1 (after c0fd19d compile fixes 
+ NaN guard, and the stronger degenerate-triangle guard). Nothing here has started. It starts only when Jaycee says 
yes.
  4 
  5 ## 1. Who is good at what (short, sourced)
  6 
  7 | | Codex CLI (GPT-6.2 Sol default) | Claude Code (Opus 5.5) |
  8 |---|---|---|
  9 | Cost | Sol is $2/$10 per M tokens. Terminal-Bench 4.1 full run about $0.3k vs $4.7k for Claude Code + Opus 5.5 
[M] | Opus $4/$20, and Anthropic says Opus uses "meaningfully more" Claude Code quota [F] |
 10 | Agentic terminal work | Terminal-Bench 4.1: 61.5% at max effort [M] | Terminal-Bench 4.1: 65.8% in Claude Code 
[M]; SWE-bench Pro 89.9% (Anthropic-reported) [D] |
 11 | Long, many-file runs | Reviewers of GPT-6.2 say it stops early on end-to-end builds, is harder to steer, and 
long projects are hard to audit afterwards (mostly said of Astra, Sol commentary thin) [V]. Independent Codex testing 
saw a Sol regression on the AA coding-agent index [T] | Positioned and benchmarked for long-horizon, wide refactors 
and architecture [D, F] |
 12 | Code review | Astra praised for code review, 3D and game work [V]. `codex review --commit/--base/--uncommitted` 
built in [R] | Strong, but reviewing its own work shares its blind spots, so a second model is the point |
 13 | Math / geometry | GPQA 96.0% (Sol, effort unstated) [FL]; FrontierCode 2.0 43.8% [V] | ArXivMath 91.2% no tools, 
96.9% with tools [C] |
 14 | Screenshot / render judgment | No vision benchmark found for Sol; image attach exists but is a minor feature in 
the changelog [G] | SWE-bench Multimodal 61.4% (Vals 70.2%) [B, F]; OSWorld 2.1 81.8% partial [C]. Reads render PNGs 
directly |
 15 | Windows | Native PowerShell and a Windows sandbox (restricted tokens + ACLs) since March 2026 [W]; steady stream 
of Windows sandbox path fixes through v0.172 [G] | Runs natively on the PC today (slice 1 + rerun 6b ran there) |
 16 | Sandbox | `codex exec` is read-only by default; `--sandbox workspace-write` to edit; project config only loads 
for trusted dirs (`--trust`) [R] | Permission prompts + Jaycee's ask-first rules in ~/.claude/CLAUDE.md |
 17 | Hallucination (AA-Omniscience) | Sol 55% [T] | Opus 59% hallucination rate on the same test, but higher accuracy 
(66% vs Sonnet 54%) [A] |
 18 
 19 What follows from that:
 20 - **Codex** gets bounded, well-specified, checkable work: geometry robustness, tests, parity harnesses, math 
memos, and reviews of Claude's math. One item per commit, with a written done check, because it tends to stop early 
and long runs are hard to audit.
 21 - **Claude Code** gets the long, many-file look work, anything judged by eye against the game reference, every 
Unity run (it owns the one scratch project), and the job of measuring and landing Codex's commits.
 22 - Each one reviews the other where the other is weak: Codex checks Claude's geometry and shader maths; Claude 
measures Codex's changes on Tobin and judges any visual effect.
 23 
 24 Sources: [M] morphllm.com/best-ai-coding-agents-2026 · [V] venturebeat.com GPT-6.2 launch reception · [T] 
the-decoder.com GPT-6.2 launch · [FL] frontierlog.ai/model/gpt-6-2-sol · [G] gradually.ai/en/changelogs/codex-cli (Sol 
default catalog pick in v0.171.0) · [R] developers.openai.com/codex/noninteractive and /codex/cli/reference · [W] 
en.wikipedia.org/wiki/OpenAI_Codex_(AI_agent) · [A] computingforgeeks.com Sonnet 5.5 · [B] apidog.com Sonnet 5.5 
benchmarks · [C] llm-stats.com Sonnet 5.5 launch · [D] tech-now.io Opus vs Sonnet 5.5 · [F] datastudios.org Opus vs 
Sonnet 5.5. Most numbers are vendor-reported; treat them as rough.
 25 
 26 Unconfirmed: one page (Morph, Oct) says GPT-6 Astra was Codex's bundled default. The changelog says Sol became the 
default pick in v0.171.0 (Nov 20). Jaycee: run `/model` in Codex once to see which it is. The split holds either way.
 27 
 28 ## 2. Working setup on the PC (and why)
 29 
 30 - **Two copies of the repo.** Claude keeps the existing checkout on `v2/universal-hair-studio`. Codex gets its own 
local clone made from that checkout (`git clone <claude checkout> AetherStrand-codex`, then `git checkout -b 
codex-lane`). Reason: two agents in one working tree share one git index and trample each other's staging; a separate 
clone also keeps Codex's whole sandbox inside one folder. No network needed for the clone.
 31 - **Only Claude pushes.** Codex commits in its clone. Claude fetches from the clone path, reviews and measures, 
then cherry-picks onto `v2/universal-hair-studio` and pushes. Reason: Codex's workspace-write sandbox has no network 
by default, and every Codex change touching head binding needs a Tobin re-measure before it lands. Cherry-pick keeps 
one linear branch with no merge commits.
 32 - **Only Claude runs Unity.** Reason: one project can be open in one Unity process at a time (lock file), and 
Unity writes outside any sandbox folder. Codex writes Unity tests; Claude runs them in batchmode.
 33 - **How they talk.** Each side owns one log file: `docs/v2-split/CLAUDE_LOG.md` (Claude's checkout) and 
`docs/v2-split/CODEX_LOG.md` (Codex's clone). Each reads the other's on disk and never edits it. Entries: date, item 
id, commit sha, what changed, what it needs from the other side. Claude asks Codex for reviews by running a separate 
read-only process: `codex review --commit <sha> --title "<item id>"` piped to `docs/v2-split/reviews/<item>-codex.md`, 
or `codex exec --sandbox read-only -o docs/v2-split/reviews/<item>-codex.md "<question>"`.
 34 - **Models.** Claude Code on Opus 5.5 at high effort for the look work. Codex on its default model. Reason: Jaycee 
asked for lean usage, and Codex's per-run cost is a fraction of Opus.
 35 
 36 ## 3. File ownership (nobody edits the other side's files)
 37 
 38 | Owner | Files |
 39 |---|---|
 40 | Claude | `Runtime/V2/*` (compiler, ribbon geometry, scalp fields and sampler, dome normals, L1 SH baker, schema, 
preset loader, hair component, hat volume, overlay feature, head SDF, DFTL), `Shaders/V2/*`, `Presets/V2/*`, 
`src/v2/*` (TS mirror), `Editor/V2/AetherStrandHairInspector.cs`, `Editor/V2/AetherStrandStudioOverlay.cs`, 
`package.json` and asmdefs, `docs/previews/v2-slice2/`, `docs/v2-split/CLAUDE_LOG.md`, the Unity scratch project |
 41 | Codex | `Editor/V2/AetherStrandV2HeadBinding.cs`, `Editor/AetherStrandHeadFit.cs` (V1 file: only the pieces 
items CX-1.1 and CX-1.2 need, and V1 results must not change), `tools/parity/V2HeadBindingTest.cs`, new 
`Tests/Editor/V2/`, new `tools/v2-math-tests/`, new `tools/parity/v2-mirror/`, `Runtime/AetherStrandInterLock.cs` + 
`Runtime/AetherStrandMeshKernel.cs` (CX-5 only), `docs/v2-split/CODEX_LOG.md`, `docs/v2-split/decisions/`, 
`docs/v2-split/reviews/` |
 42 
 43 If one side needs a change in the other's file, it writes the request in its own log and waits.
 44 
 45 ## 4. Tasks
 46 
 47 ### Codex lane
 48 | Id | Task | Done check | Hands to |
 49 |---|---|---|---|
 50 | CX-1 | Head-binding hardening, its own list in order, one commit each: (1) finite, positive fit scales or flip 
by determinant; (2) neutral-pose skinning for neck-weighted head vertices in fit and binding (likely cause of the 5.5 
mm neck-seam drift); (3) winding from a known outward landmark, refuse ambiguous votes; (4) inside/outside sign at 
edges and concave spots (angle-weighted pseudo-normals); (5) report the neutral-pose offset separately from drift; (6) 
"no samples" instead of +/- infinity | Unity-free tests pass (CX-2); log entry per commit | Claude re-measures on 
Tobin (CL-4) |
 51 | CX-2 | Tests: a Unity-free `dotnet` harness for the geometry maths (tiny, collinear, repeated-index, NaN, 
all-degenerate, flipped winding, negative scale, concave edge, empty input), plus EditMode tests for the Unity-bound 
parts | `dotnet run` passes; EditMode tests compile | Claude runs EditMode tests in batchmode |
 52 | CX-3 | TS/C# mirror parity harness for the V2 compiler at float32 tolerance: guide roots (Bridson), ribbon 
frames (and the max Bishop frame step, review said 31.3 deg), card counts, vertex/UV channels | Harness reports 
per-field max error; passes on today's branch or lists each real mismatch | Gate for every Claude compiler commit |
 53 | CX-4 | Follicle mask UV options memo (no code): re-bake the mask into head UV0, carry scalp UV in a mesh 
channel, or project in the shader. Maths, cost, seams, what the Square Enix pipeline does | 
`docs/v2-split/decisions/follicle-mask-uv.md` | Claude adds visual notes; **Jaycee picks** |
 54 | CX-5 | Why Burst makes the hybrid lock-mesh build slower under IL2CPP (2.15 vs 1.62 ms). Read-only first: batch 
size, scheduling, aliasing, what IL2CPP already vectorises. Propose a change | Written cause + proposed change | 
Claude A/B times it with the rerun 6b CPU split timer |
 55 | CX-R | Reviews Claude asks for | Review file written | Claude acts or answers in its log |
 56 
 57 ### Claude lane
 58 | Id | Task | Done check | Hands to |
 59 |---|---|---|---|
 60 | CL-1 | Look pass A: coverage (child cards per guide so no bare scalp shows) and volume (crown lifts about 30-40 
mm, swept up and forward, per the reference). Compiler, preset, TS mirror in step | Renders vs game ref and V1 at 
front, 3/4, side, back; CX-3 parity passes | Codex reviews geometry maths |
 61 | CL-2 | Look pass B: squared, higher front hairline; tapered tips with a few flyaway spikes instead of round 
blobs (cross-sections, tips material) | Same renders and parity | Codex reviews |
 62 | CL-3 | Shading: occlusion between cards (make Bake L1 SH real or an AO term), visible soft clumped anisotropic 
highlight, home look 0.4. Colour stays a preset choice | Renders; GPU cost stays inside the 60 FPS gate | Codex 
reviews HLSL maths (energy, NaN guards) |
 63 | CL-4 | Land Codex's work: fetch from the clone, run V2HeadBindingTest and TobinFitTest on Tobin, run EditMode 
tests, render the binding views, cherry-pick, push | Neck-seam drift max falls from 5.5 mm; V1 TobinFitTest numbers 
unchanged; 0 invalid roots; no penetration | Notes back in CLAUDE_LOG |
 64 | CL-5 | Editor-window checks with Jaycee at the PC: Frame Debugger passes, overlay one draw per pass, hat on/off, 
V2 MSAA+A2C vs TAA ghosting, follicle mask over UV0. Claude prepares a menu script and checklist so each check is one 
click | Screenshots in `docs/previews/v2-slice2/` | **Needs the Unity editor open in a window** |
 65 | CL-6 | Scalp fade on the head once Jaycee picks the follicle UV option | Fade line matches the hairline in 
renders | Codex reviews the UV maths |
 66 | CL-7 | Slice 2 summary: every number and render next to slice 1 and V1, self-critique against the game 
reference, final visual check | `docs/previews/v2-slice2/summary.md` | Jaycee reviews |
 67 
 68 ### Order and parallel tracks
 69 - Start together: CX-1 and CX-3 (Codex) next to CL-1 (Claude). CX-3 lands first so it can gate CL-1.
 70 - Then CX-2 + CX-4 next to CL-2, and CL-4 whenever Codex logs a finished CX-1 item.
 71 - Then CX-5 next to CL-3. CL-5 whenever Jaycee is at the PC with the editor open. CL-6 after Jaycee's pick. CL-7 
last.
 72 
 73 ## 5. Steps that need Jaycee
 74 - Say yes to start (nothing runs before this).
 75 - Open the Unity editor in a window for CL-5.
 76 - Pick the follicle mask UV option after CX-4.
 77 - If the scratch project has no Unity Test Framework package, say whether to add it (it downloads a package). If 
`dotnet --version` fails, say whether to install the .NET SDK. Until then the harness self-check stands in.
 78 - Any merge or PR.
 79 
 80 ## 6. Linear
 81 Plan doc in P-AET-1. Tasks map to existing issues where one exists (AET-36 head binding, AET-27 coverage, AET-25 
tips, AET-8 hairline, AET-28 fade, AET-26/30 shading, AET-29/31 editor checks); new issues filed only for what had 
none: AET-38 (CX-1, under AET-36), AET-39 (CX-2), AET-40 (CX-3), AET-41 (CX-5), AET-42 (CL-5). Linear doc: 
https://linear.app/aetherstrand/document/aetherstrand-20-codex-claude-code-parallel-split-b07d8f607d6e
﻿The sweep improves the shipped preset's fold count, but it can leave segments inside the head, introduce folds on 
another seed, and push points beyond the authored silhouette. A shared-input check also shows a new TS/C# mismatch 
beyond the parity tolerance.

Full review comments:

- [P2] Verify the bisection bracket before rotating a segment — 
C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:231-232
  Near the ear, the gradient at the candidate can point toward another part of the head, so `at(0)` is not necessarily 
outside the margin. With the default head and an 8 mm margin, the segment from `(0.29, 0.415, -0.066)` to `(0.249, 
0.373, -0.021)` previously ended about 8 mm outside; the new sweep leaves it 24 mm inside and shortens it from 74 mm 
to 36 mm, even though a same-length endpoint clears the margin. Verify the bracket and search another direction when 
it fails, in both implementations.

- [P2] Check the previous corrected tangent before accepting a turn — 
C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:218-225
  The sweep minimizes rotation from the original segment but only consults the previous corrected tangent when the 
segment is nearly parallel to the gradient. In the shipped undercut preset with only `seed` changed to `38`, curve 852 
develops a 125° turn where the parent commit stayed below 25°, even though the bisection brackets are valid and every 
point clears the margin. Use the previous corrected tangent to reject foldbacks when another clearing direction is 
available.

- [P2] Preserve the Guide-Shell limit when choosing a clearing endpoint — 
C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:241-245
  The sweep accepts endpoints based only on SDF clearance, undoing the compiler's preceding silhouette clamp. On the 
unchanged shipped undercut preset, guide 162's point 8 moves 3.9 mm past the authored shell, while the parent commit 
leaves it inside. A different endpoint from the same corrected pivot preserves the segment length and satisfies both 
constraints, so this overshoot is avoidable. Include the shell limit in the compiler's direction search where both 
constraints can be met.

- [P2] Avoid full bisection-step jumps between TypeScript and C# — 
C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs:175-182
  When a trial endpoint lands close to the margin, float rounding can send the mirrors down opposite branches, and 
returning the last passing angle turns that difference into a full angular step. With the default head, a 10 mm 
margin, and the segment `(0.0485, 0.7257, -0.1268)` to `(0.0408, 0.7098, -0.1359)`, the TS and C# math-shim endpoint Y 
values differ by 0.152 mm after the change, versus less than 0.001 mm before it. Refine the final bracket to a 
positional tolerance and add this shared-input case to the [CX-3 parity gate](docs/v2-split/PLAN.md#L52).
﻿The patch removes the sample jump at the no-trim cutoff, but the new spacing can make a curved child card grow when 
its requested length decreases.

Review comment:

- [P2] Keep curved child cards from growing as trim increases — 
C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:894-897
  With the shipped undercut preset’s coil frequency set to `5`, raising `lengthJitter` from `0.25` to `0.29` lowers 
the trim target for guide 147’s third child from `0.03459` to `0.03306`, but its compiled centerline grows from 
`0.02843` to `0.03004`. The proportional samples change which bends the straight ribbon segments cut across; the 
parent commit shortened this child instead. Keep the continuous transition at the no-trim cutoff, but use bend-aware 
sample spacing for larger cuts and add this case to the [CX-3 mirror check](docs/v2-split/PLAN.md#L52).
80a7f47:src/v2/dftlSolver.ts:120:export function normalize(a: Vec3, fallback: Vec3 = { x: 0, y: -1, z: 0 }): Vec3 {
80a7f47:src/v2/headSdf.ts:168:export function pushSplineOutsideHeadSdf(
80a7f47:src/v2/ribbonGeometry.ts:63:function normalize3(v: Vec3): Vec3 {
80a7f47:src/v2/scalpFields.ts:105:function normalize3(v: Vec3): Vec3 {
80a7f47:src/v2/scalpFields.ts:329:export function clampPointToGuideShell(
80a7f47:src/v2/scalpFields.ts:386:    const res = clampPointToGuideShell(points[i], surface, shell);
80a7f47:src/v2/scalpSampler.ts:261:function normalize3(v: Vec3): Vec3 {
80a7f47:src/v2/universalCompiler.ts:41:  clampPointToGuideShell,
80a7f47:src/v2/universalCompiler.ts:267:function normalize3(v: Vec3): Vec3 {
80a7f47:src/v2/universalCompiler.ts:903:export function generateChildCards(
80a7f47:src/v2/universalCompiler.ts:1046:  const children = generateChildCards(preset, surface, guides, points => {
80a7f47:src/v2/universalCompiler.ts:1062:    ? (p: Vec3) => clampPointToGuideShell(p, surface, 
preset.guideShell).excess : undefined;
80a7f47:src/v2/universalCompiler.ts:1079:    g.points = pushSplineOutsideHeadSdf(
80a7f47:tools/parity/v2-mirror/Program.cs:46:    var points = AetherStrandHeadSdf.PushSplineOutside(input.points, 
head, input.margin);
80a7f47:tools/parity/v2-mirror/compare.mjs:256:  const output = pushSplineOutsideHeadSdf(input, head, 
Math.fround(margin));
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs:112:        public static 
Vector3[] PushSplineOutside(
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpFields.cs:271:        public static 
GuideShellClampResult ClampPointToGuideShell(
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpFields.cs:323:                
GuideShellClampResult res = ClampPointToGuideShell(points[i], surface, shell);
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:774:        public 
static List<CompiledGuideCurve> GenerateChildCards(
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:905:            
List<CompiledGuideCurve> children = GenerateChildCards(preset, surface, guides, points =>
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:926:                
shellExcess = p => AetherStrandScalpFields.ClampPointToGuideShell(p, surface, preset.GuideShell).Excess;
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:943:                
g.Points = AetherStrandHeadSdf.PushSplineOutside(
v26.3.0
warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
## v2/universal-hair-studio
UU src/v2/universalCompiler.ts
UU unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs
?? docs/previews/v2-slice2/work/
?? docs/v2-split/reviews/CL-1-pushout2-codex.md

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git log -8 --oneline; git show 
80a7f47:src/v2/scalpFields.ts | Select-Object -Skip 190 -First 225; git show 80a7f47:src/v2/headSdf.ts | Select-Object 
-First 165; git show 80a7f47:tools/parity/v2-mirror/compare.mjs | Select-Object -First 120; git grep -n -i -E 
'guide.shell|sdfmargin' 80a7f47 -- 'docs/aetherstrand-v2/*.md' | Select-Object -First 75; git ls-tree -r --name-only 
80a7f47 tools/parity" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 414ms:
80a7f47 V2 CL-1: push-out direction search and monotone child trim (Codex patch)
5e7081d CL-1 look harness: pixel scalp coverage gate, V1 entry, top-zone lift split
6e55d99 V2 CL-1: continuous child trim (proportional arc mapping)
6f4d99e V2 CL-1: fold-free SDF push-out (root-to-tip sweep, iterated root push)
2579ea5 V2 CL-1: skip child trim only for rigid, unshortened copies
467b382 V2 CL-1: keep rigid child copies unresampled (trim tolerance)
8192877 V2 CL-1 review fixes: fold-free child clump, parent-arc jitter, layer-safe roots
5cd3a23 V2 CL-1 coverage: child cards per guide, lift falloff exponent
 */
export function worldToScalpUv(p: Vec3, cfg: ScalpSurfaceConfig): Vec2 {
  const rx = Math.max(cfg.radii.x, 1e-5);
  const ry = Math.max(cfg.radii.y, 1e-5);
  const rz = Math.max(cfg.radii.z, 1e-5);

  const qx = (p.x - cfg.center.x) / rx;
  const qy = (p.y - cfg.center.y) / ry;
  const qz = (p.z - cfg.center.z) / rz;
  const r = Math.hypot(qx, qy, qz);

  if (r < 1e-8) {
    return { x: 0.5, y: 1.0 };
  }

  const dx = qx / r;
  const dy = Math.max(-1.0, Math.min(1.0, qy / r));
  const dz = qz / r;

  const elevation = Math.asin(dy);
  const azimuth = Math.atan2(dx, dz); // [-PI, PI], 0 = +Z front

  const u = wrap01(azimuth / (2.0 * Math.PI) + 0.5);
  const phiSpan = Math.max(cfg.phiMax - cfg.phiMin, 1e-5);
  const v = clamp01((elevation - cfg.phiMin) / phiSpan);

  return { x: u, y: v };
}

/**
 * Periodic-U, clamped-V bilinear interpolation on a flat row-major grid.
 */
export function sampleGridBilinear(
  data: readonly number[],
  width: number,
  height: number,
  u: number,
  v: number
): number {
  if (width <= 0 || height <= 0 || data.length < width * height) {
    return 0.0;
  }

  const uWrap = wrap01(u);
  const vClamp = clamp01(v);

  const fx = uWrap * width;
  const x0 = Math.floor(fx) % width;
  const x1 = (x0 + 1) % width;
  const tx = fx - Math.floor(fx);

  const fy = vClamp * (height - 1);
  const y0 = Math.min(height - 1, Math.floor(fy));
  const y1 = Math.min(height - 1, y0 + 1);
  const ty = fy - y0;

  const v00 = data[y0 * width + x0];
  const v10 = data[y0 * width + x1];
  const v01 = data[y1 * width + x0];
  const v11 = data[y1 * width + x1];

  const a = v00 + (v10 - v00) * tx;
  const b = v01 + (v11 - v01) * tx;
  return a + (b - a) * ty;
}

/**
 * Samples all 6 continuous scalp fields at canonical (u, v) using bilinear interpolation.
 */
export function sampleScalpFields(
  grid: ScalpFieldGrid2D,
  u: number,
  v: number
): ScalpFieldSample {
  const { width, height } = grid;
  return {
    flowX: sampleGridBilinear(grid.flowX, width, height, u, v),
    flowY: sampleGridBilinear(grid.flowY, width, height, u, v),
    length: Math.max(0.0, sampleGridBilinear(grid.length, width, height, u, v)),
    lift: clamp01(sampleGridBilinear(grid.lift, width, height, u, v)),
    clumpDensity: clamp01(sampleGridBilinear(grid.clumpDensity, width, height, u, v)),
    follicleMask: clamp01(sampleGridBilinear(grid.follicleMask, width, height, u, v)),
  };
}

/**
 * Samples the Guide-Shell macro radial offset height at canonical (u, v).
 */
export function sampleGuideShell(shell: GuideShellGrid, u: number, v: number): number {
  return Math.max(0.0, sampleGridBilinear(shell.maxOffset, shell.width, shell.height, u, v));
}

/**
 * Applies periodic-U, clamped-V separable smoothing passes to a GuideShellGrid
 * so macro silhouettes are guaranteed free of hard ledges or zone shelves.
 */
export function smoothGuideShell(shell: GuideShellGrid, passes = 2): GuideShellGrid {
  const { width, height } = shell;
  let curr = shell.maxOffset.slice();
  let next = new Array<number>(width * height);

  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < height; y++) {
      const ym = Math.max(0, y - 1);
      const yp = Math.min(height - 1, y + 1);
      for (let x = 0; x < width; x++) {
        const xm = (x - 1 + width) % width;
        const xp = (x + 1) % width;
        const c = curr[y * width + x];
        const sum =
          c * 4.0 +
          curr[y * width + xm] * 2.0 +
          curr[y * width + xp] * 2.0 +
          curr[ym * width + x] * 2.0 +
          curr[yp * width + x] * 2.0 +
          curr[ym * width + xm] +
          curr[ym * width + xp] +
          curr[yp * width + xm] +
          curr[yp * width + xp];
        next[y * width + x] = sum / 16.0;
      }
    }
    const tmp = curr;
    curr = next;
    next = tmp;
  }

  return {
    width,
    height,
    maxOffset: curr,
    clampStrength: shell.clampStrength,
  };
}

/**
 * Clamps or shrink-wraps a single 3D point inside/onto the smooth Guide-Shell silhouette.
 */
export function clampPointToGuideShell(
  point: Vec3,
  surface: ScalpSurfaceConfig,
  shell: GuideShellGrid,
  strengthOverride?: number
): GuideShellClampResult {
  const uv = worldToScalpUv(point, surface);
  const sp = evalScalpSurface(uv.x, uv.y, surface);

  const dx = point.x - sp.position.x;
  const dy = point.y - sp.position.y;
  const dz = point.z - sp.position.z;
  const radialHeight = dx * sp.normal.x + dy * sp.normal.y + dz * sp.normal.z;

  const maxH = sampleGuideShell(shell, uv.x, uv.y);
  if (radialHeight <= maxH) {
    return {
      point: { x: point.x, y: point.y, z: point.z },
      clamped: false,
      excess: 0.0,
    };
  }

  const strength = clamp01(strengthOverride ?? shell.clampStrength);
  const excess = radialHeight - maxH;
  const pull = excess * strength;

  return {
    point: {
      x: point.x - sp.normal.x * pull,
      y: point.y - sp.normal.y * pull,
      z: point.z - sp.normal.z * pull,
    },
    clamped: strength > 0.0,
    excess,
  };
}

/**
 * Clamps/shrink-wraps an entire spline against the Guide-Shell silhouette.
 * Returns a new array of points plus the number of clamped control points.
 */
export function clampSplineToGuideShell(
  points: readonly Vec3[],
  surface: ScalpSurfaceConfig,
  shell: GuideShellGrid,
  lockRoot = true
): { points: Vec3[]; clampedCount: number } {
  const n = points.length;
  const out: Vec3[] = new Array(n);
  let clampedCount = 0;

  for (let i = 0; i < n; i++) {
    if (lockRoot && i === 0) {
      out[i] = { x: points[i].x, y: points[i].y, z: points[i].z };
      continue;
    }
    const res = clampPointToGuideShell(points[i], surface, shell);
    out[i] = res.point;
    if (res.clamped) clampedCount++;
  }

  return { points: out, clampedCount };
}
/**
 * AetherStrand 2.0 — Analytical Head / Jaw / Neck / Ear SDF (AET-23)
 *
 * Fast analytical signed-distance field run over spline control points BEFORE meshing.
 * Eliminates manual lift/turn hacks to stop skull, steep-forehead (AET-22), jaw, and ear clipping.
 *
 * Default dimensions match AetherStrandHeadFit web bust landmarks:
 *   headCenter = (0, 0.425, -0.01), width ~0.5432, height ~0.742, depth ~0.6104.
 * Clean-room, deterministic, mirrors AetherStrandHeadSdf.cs within float32 tolerance.
 */

import { Vec3 } from "./meshSchema";

import { add, dot, length, normalize, scale, sub, v3 } from "./dftlSolver";

export interface EllipsoidPrimitive {
  center: Vec3;
  radii: Vec3;
}

export interface CapsulePrimitive {
  a: Vec3;
  b: Vec3;
  radius: number;
}

export interface HeadSdfConfig {
  cranium: EllipsoidPrimitive;
  jaw: EllipsoidPrimitive;
  neck: CapsulePrimitive;
  earLeft: CapsulePrimitive;
  earRight: CapsulePrimitive;
  /** Polynomial smooth-min blend radius (meters / web units) */
  smoothK: number;
}

export interface SdfSample {
  distance: number;
  gradient: Vec3;
}

export function defaultWebBustHeadSdf(): HeadSdfConfig {
  return {
    cranium: {
      center: { x: 0.0, y: 0.445, z: -0.015 },
      radii: { x: 0.265, y: 0.295, z: 0.300 },
    },
    jaw: {
      center: { x: 0.0, y: 0.205, z: 0.055 },
      radii: { x: 0.175, y: 0.205, z: 0.200 },
    },
    neck: {
      a: { x: 0.0, y: 0.240, z: -0.045 },
      b: { x: 0.0, y: -0.080, z: -0.065 },
      radius: 0.135,
    },
    earLeft: {
      a: { x: -0.265, y: 0.395, z: -0.025 },
      b: { x: -0.260, y: 0.305, z: -0.035 },
      radius: 0.042,
    },
    earRight: {
      a: { x: 0.265, y: 0.395, z: -0.025 },
      b: { x: 0.260, y: 0.305, z: -0.035 },
      radius: 0.042,
    },
    smoothK: 0.045,
  };
}

/**
 * Tight bound ellipsoid SDF approximation (Inigo Quilez formulation).
 */
export function sdfEllipsoid(p: Vec3, e: EllipsoidPrimitive): number {
  const px = p.x - e.center.x;
  const py = p.y - e.center.y;
  const pz = p.z - e.center.z;

  const rx = Math.max(e.radii.x, 1e-5);
  const ry = Math.max(e.radii.y, 1e-5);
  const rz = Math.max(e.radii.z, 1e-5);

  const k0 = Math.hypot(px / rx, py / ry, pz / rz);
  if (k0 < 1e-8) {
    return -Math.min(rx, ry, rz);
  }
  const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return (k0 * (k0 - 1.0)) / Math.max(k1, 1e-8);
}

/**
 * Exact line-segment capsule SDF.
 */
export function sdfCapsule(p: Vec3, c: CapsulePrimitive): number {
  const pax = p.x - c.a.x;
  const pay = p.y - c.a.y;
  const paz = p.z - c.a.z;
  const bax = c.b.x - c.a.x;
  const bay = c.b.y - c.a.y;
  const baz = c.b.z - c.a.z;

  const baDot = bax * bax + bay * bay + baz * baz;
  const h =
    baDot > 1e-10
      ? Math.max(0.0, Math.min(1.0, (pax * bax + pay * bay + paz * baz) / baDot))
      : 0.0;

  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - c.radius;
}

/**
 * Polynomial smooth-minimum (C1 continuous union).
 */
export function sminPoly(a: number, b: number, k: number): number {
  if (k <= 1e-6) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0.0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/**
 * Evaluates signed distance to the head/jaw/neck/ear union.
 * Negative = inside head, 0 = surface, Positive = outside.
 */
export function evalHeadSdfDistance(p: Vec3, cfg: HeadSdfConfig): number {
  const dCranium = sdfEllipsoid(p, cfg.cranium);
  const dJaw = sdfEllipsoid(p, cfg.jaw);
  const dNeck = sdfCapsule(p, cfg.neck);
  const dEarL = sdfCapsule(p, cfg.earLeft);
  const dEarR = sdfCapsule(p, cfg.earRight);

  let d = sminPoly(dCranium, dJaw, cfg.smoothK);
  d = sminPoly(d, dNeck, cfg.smoothK);
  d = sminPoly(d, dEarL, cfg.smoothK * 0.5);
  d = sminPoly(d, dEarR, cfg.smoothK * 0.5);
  return d;
}

/**
 * Evaluates distance + unit outward gradient via central differences.
 */
export function evalHeadSdf(p: Vec3, cfg: HeadSdfConfig, eps = 1e-4): SdfSample {
  const d = evalHeadSdfDistance(p, cfg);
  const gx =
    evalHeadSdfDistance({ x: p.x + eps, y: p.y, z: p.z }, cfg) -
    evalHeadSdfDistance({ x: p.x - eps, y: p.y, z: p.z }, cfg);
  const gy =
    evalHeadSdfDistance({ x: p.x, y: p.y + eps, z: p.z }, cfg) -
    evalHeadSdfDistance({ x: p.x, y: p.y - eps, z: p.z }, cfg);
  const gz =
    evalHeadSdfDistance({ x: p.x, y: p.y, z: p.z + eps }, cfg) -
    evalHeadSdfDistance({ x: p.x, y: p.y, z: p.z - eps }, cfg);

  const len = Math.hypot(gx, gy, gz);
  const gradient: Vec3 =
    len > 1e-8 ? { x: gx / len, y: gy / len, z: gz / len } : { x: 0, y: 1, z: 0 };

  return { distance: d, gradient };
}

/**
 * Pushes spline control points outside the Head SDF with target clearance margin. With
 * preserveSegmentLengths, a root-to-tip sweep: each segment keeps its rest length and original
 * direction when feasible. Otherwise search on the segment sphere for a clearing, forward endpoint
 * inside the optional shell. Mirrors PushSplineOutside in AetherStrandHeadSdf.cs.
 *
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { applySmoothDomeDualNormals, defaultDomeNormalConfig } from "../../../src/v2/domeNormalTransfer.ts";
import { defaultWebBustHeadSdf, evalHeadSdfDistance, pushSplineOutsideHeadSdf } from "../../../src/v2/headSdf.ts";
import { CardLayerId, CrossSectionType, validateCompiledMesh } from "../../../src/v2/meshSchema.ts";
import { buildRibbonMesh, computeBishopFrames } from "../../../src/v2/ribbonGeometry.ts";
import { clampSplineToGuideShell, defaultWebBustScalpSurface, evalScalpSurface, worldToScalpUv } from 
"../../../src/v2/scalpFields.ts";
import { applyModifierStack, compileHairPresetV2, estimateWeightedScalpArea, generateBaseGuides,
  sampleGuideRootsBridson } from "../../../src/v2/universalCompiler.ts";

const args = process.argv.slice(2);
if (args.length > 1) throw new Error("Usage: compare.mjs [preset.json]");
const defaultPreset = "../../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json";
const presetPath = args.length ? resolve(args[0]) : fileURLToPath(new URL(defaultPreset, import.meta.url));
const preset = JSON.parse(readFileSync(presetPath, "utf8"));

const vec = (x, y, z) => ({ x, y, z });
const xyz = ["x", "y", "z"];
const xyzw = [...xyz, "w"];
const fixtureCards = [
  CrossSectionType.Flat2, CrossSectionType.VShape3,
  CrossSectionType.Curved4, CrossSectionType.TaperedPrism3
].map((crossSection, i) => {
  const x = i / 16;
  const atlasU = [0.125, 0.75];
  return {
    points: [vec(x, 0.75, 0), vec(x, 0.8125, 0), vec(x + 0.0625, 0.875, 0.03125),
      vec(x + 0.0625, 0.90625, 0.09375), vec(x + 0.03125, 0.875, 0.125)],
    rootScalpNormal: vec(0, 1, 0), // parallel to the initial tangent, exercises fallback
    pointScalpNormals: [vec(0, 1, 0), vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1), vec(1, 0, 0)],
    width: 0.0625, archRatio: 0.25, scalpAlignBias: i % 2 ? 0.25 : 0,
    bluntTip: i % 2 === 1,
    crossSection, layerId: i % 2 ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
    rootUv: { x: x + 0.125, y: 0.75 }, seed: x + 0.25,
    atlasU, atlasURange: { x: atlasU[0], y: atlasU[1] }
  };
});

async function runCSharp() {
  const dll = fileURLToPath(new URL("./bin/Debug/net10.0/V2Mirror.dll", import.meta.url));
  return new Promise((resolveResult, reject) => {
    const child = spawn("dotnet", [dll, presetPath], { stdio: ["pipe", "pipe", "inherit"] });
    const chunks = [];
    child.stdout.on("data", chunk => chunks.push(chunk));
    child.stdin.on("error", reject);
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (code !== 0) {
        reject(new Error(`C# runner failed (${signal ?? code}). Build V2Mirror.csproj first.`));
        return;
      }
      try {
        resolveResult(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (error) {
        reject(error);
      }
    });
    child.stdin.end(JSON.stringify(fixtureCards));
  });
}

// Eight float32 epsilons at unit scale for values derived by several rounded operations.
// Absolute near zero, relative above one. Topology and enum IDs are exact.
const epsilon = 8 * 2 ** -23;
const failures = [];
const format = n => Number.isFinite(n) ? n.toExponential(6) : String(n);

function compare(field, ts, cs, { exact = false, angle = false } = {}) {
  if (ts.length !== cs.length) {
    console.log(`FAIL ${field.padEnd(34)} length TS=${ts.length} C#=${cs.length}; comparing shared prefix`);
    failures.push(`${field} length`);
  }
  let max = 0;
  let worst = -1;
  let outside = 0;
  for (let i = 0; i < Math.min(ts.length, cs.length); i++) {
    const a = ts[i], b = cs[i];
    const finite = Number.isFinite(a) && Number.isFinite(b);
    const error = finite ? Math.abs(a - b) : Infinity;
    if (error > max) {
      max = error;
      worst = i;
    }
    // acos is ill-conditioned near 0/180 degrees. Apply the float32 budget to its cosine.
    const metric = angle ? Math.abs(Math.cos(a * Math.PI / 180) - Math.cos(b * Math.PI / 180)) : error;
    const tolerance = exact ? 0 : angle ? epsilon : epsilon * Math.max(1, Math.abs(a), Math.abs(b));
    if (!finite || metric > tolerance) outside++;
  }
  if (outside) failures.push(field);
  const detail = worst === -1 ? "" : ` at ${worst} (TS=${format(ts[worst])}, C#=${format(cs[worst])})`;
  console.log(`${outside ? "FAIL" : " OK "} ${field.padEnd(34)} max ${format(max)}${detail}; outside=${outside}`);
}

const components = (vectors, axis) => vectors.map(v => v[axis]);
function compareVectors(field, ts, cs, axes = xyz) {
  for (const axis of axes) compare(`${field}.${axis}`, components(ts, axis), components(cs, axis));
}

function compareFrames(field, ts, cs) {
  compare(`${field}.frames per curve`, ts.map(f => f.length), cs.map(f => f.length), { exact: true });
  for (const key of ["tangent", "normal", "binormal"]) {
    compareVectors(`${field}.${key}`, ts.flatMap(f => f.map(v => v[key])), cs.flatMap(f => f.map(v => v[key])));
  }
}

function maxStep(frames) {
  let maximum = 0;
  for (const curve of frames) {
    for (let i = 1; i < curve.length; i++) {
      const a = curve[i - 1].normal, b = curve[i].normal;
      const cosine = a.x * b.x + a.y * b.y + a.z * b.z;
      maximum = Math.max(maximum, Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI);
    }
  }
  return maximum;
}

80a7f47:docs/aetherstrand-v2/README_FOR_DUET_AND_CLAUDE_CODE.md:68:4. Build AET-27 (Universal Mesh Compiler: 
Guide-Shell + Canonical 2D Scalp-UV Fields) & AET-18 (Guide Curves + Modifier Stack):
tools/parity/HairEval.cs
tools/parity/HybridProofTest.cs
tools/parity/ParityRender.cs
tools/parity/ScalpMarker.shader
tools/parity/TobinFitTest.cs
tools/parity/V2HeadBindingTest.cs
tools/parity/V2LookRender.cs
tools/parity/cmp.py
tools/parity/cmp_batch.py
tools/parity/gen_recipes.ts
tools/parity/gen_traces.ps1
tools/parity/runtime/HybridOverdraw.shader
tools/parity/runtime/HybridProofRunner.cs
tools/parity/v2-mirror/.gitignore
tools/parity/v2-mirror/Program.cs
tools/parity/v2-mirror/README.md
tools/parity/v2-mirror/UnityShim.cs
tools/parity/v2-mirror/V2Mirror.csproj
tools/parity/v2-mirror/compare.mjs
tools/parity/v2_look_sheet.py
tools/parity/web_export.ts
tools/parity/web_geometry.ts
tools/parity/web_trace.ts

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module-typescript',source:read(u.hostname,u.pathname.slice(1)),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}
console.log(p.generation,p.childCards,p.guideShell.clampStrength,p.modifiers,Object.keys(p));
for(const variant of [{},{seed:38},{shell:1},{shell:.001},{shell:0},{shell:1,offset:0},{shell:1,offset:.01},{shell:1,of
fset:.03},{seed:3},{seed:17},{seed:99}]){
 for(let idx=0;idx<2;idx++){
  const [u,s,h]=modules[idx];
  let q=structuredClone(p);
  if(variant.shell"'!==undefined)q.guideShell.clampStrength=variant.shell;
  if(variant.offset!==undefined)q.guideShell.maxOffset.fill(variant.offset);
  if(variant.seed!==undefined)q.seed=variant.seed;
  let st=performance.now();let r=u.compileHairPresetV2(q);
  let time=Math.round(performance.now()-st);
  console.log(JSON.stringify({rev:revs[idx],variant,time,...metrics(r,h.defaultWebBustHeadSdf(),h.evalHeadSdfDistance,s
.defaultWebBustScalpSurface(),q.guideShell,s.clampPointToGuideShell,q.generation.sdfMargin)}));
 }
}

'"'@ | node --experimental-transform-types --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 227ms:
C:\Program Files\nodejs\node.exe: bad option: --experimental-transform-types

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)),{mode:'transform'}),shortCir
cuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}

console.log(p.generation,p.childCards,p.guideShell.clampStrength,p.modifiers,Object.keys(p));
for(const variant of [{},{seed:38},{shell:1},{shell:.001},{shell:0},{shell:1,offset:0},{shell:1,offset:.01},{shell:1,of
fset:.03},{seed:3},{seed:17},{seed:99}]){
 for(let idx=0;idx<2;idx++){
  const [u,s,h]=modules[idx]; let q=structuredClone(p);
  if(variant.shell"'!==undefined)q.guideShell.clampStrength=variant.shell;
  if(variant.offset!==undefined)q.guideShell.maxOffset.fill(variant.offset);
  if(variant.seed!==undefined)q.seed=variant.seed;
  let st=performance.now();let r=u.compileHairPresetV2(q);
  let time=Math.round(performance.now()-st);
  console.log(JSON.stringify({rev:revs[idx],variant,time,...metrics(r,h.defaultWebBustHeadSdf(),h.evalHeadSdfDistance,s
.defaultWebBustScalpSurface(),q.guideShell,s.clampPointToGuideShell,q.generation.sdfMargin)}));
 }
}
'"'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 469ms:
node:internal/modules/typescript:103
  validateOneOf(mode, 'options.mode', ['strip']);
  ^

TypeError [ERR_INVALID_ARG_VALUE]: The property 'options.mode' must be one of: 'strip'. Received 'transform'
    at stripTypeScriptTypes (node:internal/modules/typescript:103:3)
    at load (file:///C:/Dev/scratch/AetherStrand-v2/[eval1]:15:34)
    at nextStep (node:internal/modules/customization_hooks:189:26)
    at loadWithHooks (node:internal/modules/customization_hooks:374:18)
    at #loadSync (node:internal/modules/esm/loader:828:16)
    at ModuleLoader.load (node:internal/modules/esm/loader:786:26)
    at ModuleLoader.loadAndTranslate (node:internal/modules/esm/loader:497:31)
    at #getOrCreateModuleJobAfterResolve (node:internal/modules/esm/loader:563:36)
    at afterResolve (node:internal/modules/esm/loader:610:52)
    at ModuleLoader.getOrCreateModuleJob (node:internal/modules/esm/loader:616:12) {
  code: 'ERR_INVALID_ARG_VALUE'
}

Node.js v26.3.0

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}


console.log(p.generation,p.childCards,p.guideShell.clampStrength,p.modifiers,Object.keys(p));
for(const variant of [{},{seed:38},{shell:1},{shell:.001},{shell:0},{shell:1,offset:0},{shell:1,offset:.01},{shell:1,of
fset:.03},{seed:3},{seed:17},{seed:99}]){
 for(let idx=0;idx<2;idx++){
  const [u,s,h]=modules[idx]; let q=structuredClone(p);
  if(variant.shell"'!==undefined)q.guideShell.clampStrength=variant.shell;
  if(variant.offset!==undefined)q.guideShell.maxOffset.fill(variant.offset);
  if(variant.seed!==undefined)q.seed=variant.seed;
  let st=performance.now();let r=u.compileHairPresetV2(q);
  let time=Math.round(performance.now()-st);
  console.log(JSON.stringify({rev:revs[idx],variant,time,...metrics(r,h.defaultWebBustHeadSdf(),h.evalHeadSdfDistance,s
.defaultWebBustScalpSurface(),q.guideShell,s.clampPointToGuideShell,q.generation.sdfMargin)}));
 }
}
'"'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 1045ms:
node:internal/modules/run_main:107
    triggerUncaughtException(
    ^

:378
  private readonly cells = new Map<string, number[]>();
  constructor(private readonly cellSize: number) {}
                               ^^^^^^^^^^^^^^^^
  private key(x: number, y: number, z: number): string {

SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript parameter property is not supported in strip-only mode
    at parseTypeScript (node:internal/modules/typescript:59:40)
    at processTypeScriptCode (node:internal/modules/typescript:135:42)
    at stripTypeScriptTypes (node:internal/modules/typescript:113:10)
    at load (file:///C:/Dev/scratch/AetherStrand-v2/[eval1]:15:34)
    at nextStep (node:internal/modules/customization_hooks:189:26)
    at loadWithHooks (node:internal/modules/customization_hooks:374:18)
    at #loadSync (node:internal/modules/esm/loader:828:16)
    at ModuleLoader.load (node:internal/modules/esm/loader:786:26)
    at ModuleLoader.loadAndTranslate (node:internal/modules/esm/loader:497:31)
    at #getOrCreateModuleJobAfterResolve (node:internal/modules/esm/loader:563:36) {
  code: 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX'
}

Node.js v26.3.0

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return 
{format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/constructor\\(private 
readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}



console.log(p.generation,p.childCards,p.guideShell.clampStrength,p.modifiers,Object.keys(p));
for(const variant of [{},{seed:38},{shell:1},{shell:.001},{shell:0},{shell:1,offset:0},{shell:1,offset:.01},{shell:1,of
fset:.03},{seed:3},{seed:17},{seed:99}]){
 for(let idx=0;idx<2;idx++){
  const [u,s,h]=modules[idx]; let q=structuredClone(p);
  if(variant.shell"'!==undefined)q.guideShell.clampStrength=variant.shell;
  if(variant.offset!==undefined)q.guideShell.maxOffset.fill(variant.offset);
  if(variant.seed!==undefined)q.seed=variant.seed;
  let st=performance.now();let r=u.compileHairPresetV2(q);
  let time=Math.round(performance.now()-st);
  console.log(JSON.stringify({rev:revs[idx],variant,time,...metrics(r,h.defaultWebBustHeadSdf(),h.evalHeadSdfDistance,s
.defaultWebBustScalpSurface(),q.guideShell,s.clampPointToGuideShell,q.generation.sdfMargin)}));
 }
}
'"'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 770ms:
git://5e7081d/src/v2/headSdf.ts:12
import { Vec3 } from "./meshSchema";
         ^^^^
SyntaxError: The requested module './meshSchema' does not provide an export named 'Vec3'
    at #asyncInstantiate (node:internal/modules/esm/module_job:327:21)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async ModuleJob.run (node:internal/modules/esm/module_job:431:5)
    at async node:internal/modules/esm/loader:646:26
    at async Promise.all (index 0)
    at async Promise.all (index 0)
    at async file:///C:/Dev/scratch/AetherStrand-v2/[eval1]:21:15

Node.js v26.3.0

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git grep -n -E '"'^(import|export) 
.*(from|'"\\{)|"'^} from'"' 80a7f47 -- src/v2 | Select-Object -First 190; Test-Path node_modules/typescript; Test-Path 
\"C:/Users/jayce/AppData/Roaming/npm/node_modules/typescript\"" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 279ms:
80a7f47:src/v2/dftlSolver.ts:6:export interface Vec3 {
80a7f47:src/v2/dftlSolver.ts:12:export interface Quat {
80a7f47:src/v2/dftlSolver.ts:19:export interface HeadSphereSdf {
80a7f47:src/v2/dftlSolver.ts:26:export interface BodyCapsuleCollider {
80a7f47:src/v2/dftlSolver.ts:35:export interface DftlSolverConfig {
80a7f47:src/v2/dftlSolver.ts:66:export interface GuideChainState {
80a7f47:src/v2/dftlSolver.ts:92:export function v3(x: number, y: number, z: number): Vec3 {
80a7f47:src/v2/dftlSolver.ts:96:export function add(a: Vec3, b: Vec3): Vec3 {
80a7f47:src/v2/dftlSolver.ts:100:export function sub(a: Vec3, b: Vec3): Vec3 {
80a7f47:src/v2/dftlSolver.ts:104:export function scale(a: Vec3, s: number): Vec3 {
80a7f47:src/v2/dftlSolver.ts:108:export function dot(a: Vec3, b: Vec3): number {
80a7f47:src/v2/dftlSolver.ts:112:export function lengthSq(a: Vec3): number {
80a7f47:src/v2/dftlSolver.ts:116:export function length(a: Vec3): number {
80a7f47:src/v2/dftlSolver.ts:120:export function normalize(a: Vec3, fallback: Vec3 = { x: 0, y: -1, z: 0 }): Vec3 {
80a7f47:src/v2/dftlSolver.ts:127:export function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
80a7f47:src/v2/dftlSolver.ts:135:export function quatIdentity(): Quat {
80a7f47:src/v2/dftlSolver.ts:139:export function quatConjugate(q: Quat): Quat {
80a7f47:src/v2/dftlSolver.ts:143:export function quatMul(a: Quat, b: Quat): Quat {
80a7f47:src/v2/dftlSolver.ts:152:export function rotateVec3(q: Quat, v: Vec3): Vec3 {
80a7f47:src/v2/dftlSolver.ts:163:export function localToWorld(headPos: Vec3, headRot: Quat, localP: Vec3): Vec3 {
80a7f47:src/v2/domeNormalTransfer.ts:13:import { CompiledHairMesh, encodeOctNormal, Vec3 } from "./meshSchema";
80a7f47:src/v2/domeNormalTransfer.ts:15:export interface DomeNormalConfig {
80a7f47:src/v2/domeNormalTransfer.ts:26:export function defaultDomeNormalConfig(): DomeNormalConfig {
80a7f47:src/v2/domeNormalTransfer.ts:38:export function sampleDomeNormal(p: Vec3, cfg: DomeNormalConfig): Vec3 {
80a7f47:src/v2/hatExclusionVolume.ts:4:export interface Vec3 {
80a7f47:src/v2/hatExclusionVolume.ts:10:export enum HatVolumeShape {
80a7f47:src/v2/hatExclusionVolume.ts:17:export interface HatExclusionVolumeParams {
80a7f47:src/v2/hatExclusionVolume.ts:44:export interface HatVertexEvaluation {
80a7f47:src/v2/hatExclusionVolume.ts:58:export function createDefaultHatVolumeParams(): HatExclusionVolumeParams {
80a7f47:src/v2/headSdf.ts:12:import { Vec3 } from "./meshSchema";
80a7f47:src/v2/headSdf.ts:14:import { add, dot, length, normalize, scale, sub, v3 } from "./dftlSolver";
80a7f47:src/v2/headSdf.ts:16:export interface EllipsoidPrimitive {
80a7f47:src/v2/headSdf.ts:21:export interface CapsulePrimitive {
80a7f47:src/v2/headSdf.ts:27:export interface HeadSdfConfig {
80a7f47:src/v2/headSdf.ts:37:export interface SdfSample {
80a7f47:src/v2/headSdf.ts:42:export function defaultWebBustHeadSdf(): HeadSdfConfig {
80a7f47:src/v2/headSdf.ts:74:export function sdfEllipsoid(p: Vec3, e: EllipsoidPrimitive): number {
80a7f47:src/v2/headSdf.ts:94:export function sdfCapsule(p: Vec3, c: CapsulePrimitive): number {
80a7f47:src/v2/headSdf.ts:114:export function sminPoly(a: number, b: number, k: number): number {
80a7f47:src/v2/headSdf.ts:124:export function evalHeadSdfDistance(p: Vec3, cfg: HeadSdfConfig): number {
80a7f47:src/v2/headSdf.ts:141:export function evalHeadSdf(p: Vec3, cfg: HeadSdfConfig, eps = 1e-4): SdfSample {
80a7f47:src/v2/l1ShShadowBaker.ts:26:import { CompiledHairMesh, Vec3 } from "./meshSchema";
80a7f47:src/v2/l1ShShadowBaker.ts:27:import { HeadSdfConfig, evalHeadSdfDistance } from "./headSdf";
80a7f47:src/v2/l1ShShadowBaker.ts:41:export enum RaySamplingMode {
80a7f47:src/v2/l1ShShadowBaker.ts:48:export enum L1ShPackingMode {
80a7f47:src/v2/l1ShShadowBaker.ts:72:export enum AmbientAoMode {
80a7f47:src/v2/l1ShShadowBaker.ts:78:export interface L1ShBakeConfig {
80a7f47:src/v2/l1ShShadowBaker.ts:109:export interface L1ShBakeResult {
80a7f47:src/v2/l1ShShadowBaker.ts:125:export function defaultL1ShBakeConfig(): L1ShBakeConfig {
80a7f47:src/v2/l1ShShadowBaker.ts:234:export class UniformTriangleGrid {
80a7f47:src/v2/l1ShShadowBaker.ts:908:export interface DeepOpacityMapConfig {
80a7f47:src/v2/l1ShShadowBaker.ts:921:export interface DeepOpacityLayerSample {
80a7f47:src/v2/l1ShShadowBaker.ts:928:export function defaultDeepOpacityMapConfig(): DeepOpacityMapConfig {
80a7f47:src/v2/meshSchema.ts:25:export enum CardLayerId {
80a7f47:src/v2/meshSchema.ts:33:export enum CrossSectionType {
80a7f47:src/v2/meshSchema.ts:40:export interface Vec2 {
80a7f47:src/v2/meshSchema.ts:45:export interface Vec3 {
80a7f47:src/v2/meshSchema.ts:51:export interface Vec4 {
80a7f47:src/v2/meshSchema.ts:58:export interface CompiledHairMesh {
80a7f47:src/v2/meshSchema.ts:103:export function signNotZero(v: number): number {
80a7f47:src/v2/meshSchema.ts:121:export function encodeOctNormal(nx: number, ny: number, nz: number): Vec2 {
80a7f47:src/v2/meshSchema.ts:147:export function decodeOctNormal(ox: number, oy: number): Vec3 {
80a7f47:src/v2/meshSchema.ts:165:export interface MeshValidationResult {
80a7f47:src/v2/meshSchema.ts:173:export function validateCompiledMesh(mesh: CompiledHairMesh): MeshValidationResult {
80a7f47:src/v2/ribbonGeometry.ts:14:import {
80a7f47:src/v2/ribbonGeometry.ts:21:} from "./meshSchema";
80a7f47:src/v2/ribbonGeometry.ts:23:export interface RibbonFrame {
80a7f47:src/v2/ribbonGeometry.ts:32:export interface RibbonCardInput {
80a7f47:src/v2/ribbonGeometry.ts:258:export function buildRibbonMesh(cards: readonly RibbonCardInput[]): 
CompiledHairMesh {
80a7f47:src/v2/scalpFadeV2.glsl.ts:17:export interface ScalpFadeV2UniformValues {
80a7f47:src/v2/scalpFadeV2.glsl.ts:59:export function createDefaultScalpFadeV2Uniforms(): ScalpFadeV2UniformValues {
80a7f47:src/v2/scalpFields.ts:17:import { Vec2, Vec3 } from "./meshSchema";
80a7f47:src/v2/scalpFields.ts:19:export interface ScalpSurfaceConfig {
80a7f47:src/v2/scalpFields.ts:30:export interface ScalpSurfacePoint {
80a7f47:src/v2/scalpFields.ts:42:export interface ScalpFieldGrid2D {
80a7f47:src/v2/scalpFields.ts:61:export interface ScalpFieldSample {
80a7f47:src/v2/scalpFields.ts:70:export interface GuideShellGrid {
80a7f47:src/v2/scalpFields.ts:81:export interface GuideShellClampResult {
80a7f47:src/v2/scalpFields.ts:87:export function defaultWebBustScalpSurface(): ScalpSurfaceConfig {
80a7f47:src/v2/scalpFields.ts:192:export function worldToScalpUv(p: Vec3, cfg: ScalpSurfaceConfig): Vec2 {
80a7f47:src/v2/scalpFields.ts:279:export function sampleGuideShell(shell: GuideShellGrid, u: number, v: number): 
number {
80a7f47:src/v2/scalpFields.ts:287:export function smoothGuideShell(shell: GuideShellGrid, passes = 2): GuideShellGrid {
80a7f47:src/v2/scalpSampler.ts:10:export interface Vec3 {
80a7f47:src/v2/scalpSampler.ts:16:export interface Vec2 {
80a7f47:src/v2/scalpSampler.ts:22:export interface BustLandmarks {
80a7f47:src/v2/scalpSampler.ts:40:export const DEFAULT_BUST_LANDMARKS: Readonly<BustLandmarks> = {
80a7f47:src/v2/scalpSampler.ts:56:export interface FollicleFieldConfig {
80a7f47:src/v2/scalpSampler.ts:87:export const DEFAULT_FOLLICLE_FIELD_CONFIG: Readonly<FollicleFieldConfig> = {
80a7f47:src/v2/scalpSampler.ts:104:export interface FollicleFieldSample {
80a7f47:src/v2/scalpSampler.ts:126:export enum ScalpRegion {
80a7f47:src/v2/scalpSampler.ts:134:export interface ScalpRootSample {
80a7f47:src/v2/scalpSampler.ts:161:export interface ScalpSamplerConfig {
80a7f47:src/v2/scalpSampler.ts:184:export const DEFAULT_SCALP_SAMPLER_CONFIG: Readonly<ScalpSamplerConfig> = {
80a7f47:src/v2/scalpSampler.ts:201:export class DeterministicRng {
80a7f47:src/v2/scalpSampler.ts:275:export function organicHairlineNoise(theta: number, y: number): number {
80a7f47:src/v2/scalpSampler.ts:282:export interface SurfacePoint {
80a7f47:src/v2/universalCompiler.ts:16:import {
80a7f47:src/v2/universalCompiler.ts:23:} from "./meshSchema";
80a7f47:src/v2/universalCompiler.ts:24:import {
80a7f47:src/v2/universalCompiler.ts:29:} from "./headSdf";
80a7f47:src/v2/universalCompiler.ts:30:import {
80a7f47:src/v2/universalCompiler.ts:34:} from "./ribbonGeometry";
80a7f47:src/v2/universalCompiler.ts:35:import {
80a7f47:src/v2/universalCompiler.ts:39:} from "./domeNormalTransfer";
80a7f47:src/v2/universalCompiler.ts:40:import {
80a7f47:src/v2/universalCompiler.ts:50:} from "./scalpFields";
80a7f47:src/v2/universalCompiler.ts:55:export class DeterministicRng {
80a7f47:src/v2/universalCompiler.ts:83:export interface ClumpModifierConfig {
80a7f47:src/v2/universalCompiler.ts:93:export interface CutModifierConfig {
80a7f47:src/v2/universalCompiler.ts:102:export interface CoilModifierConfig {
80a7f47:src/v2/universalCompiler.ts:112:export interface FrizzModifierConfig {
80a7f47:src/v2/universalCompiler.ts:121:export interface NoiseModifierConfig {
80a7f47:src/v2/universalCompiler.ts:137:export interface GuideGenerationConfig {
80a7f47:src/v2/universalCompiler.ts:168:export interface ChildCardConfig {
80a7f47:src/v2/universalCompiler.ts:184:export interface RibbonStyleConfig {
80a7f47:src/v2/universalCompiler.ts:197:export interface HairPresetV2 {
80a7f47:src/v2/universalCompiler.ts:223:export interface CompiledGuideCurve {
80a7f47:src/v2/universalCompiler.ts:236:export interface CompilerStats {
80a7f47:src/v2/universalCompiler.ts:249:export interface HairCompileResult {
80a7f47:src/v2/universalCompiler.ts:332:export interface GuideRootSample {
80a7f47:src/v2/universalCompiler.ts:355:export function estimateWeightedScalpArea(preset: HairPresetV2, surface: 
ScalpSurfaceConfig): number {
80a7f47:src/v2/universalCompiler.ts:501:export function sampleGuideRootsBridson(preset: HairPresetV2, surface: 
ScalpSurfaceConfig): GuideRootSample[] {
80a7f47:src/v2/universalCompiler.ts:1030:export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
False
False

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/import\\s*\\{(["'^}
]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').map(s=>s.trim()).filter(k=>k&&"'!/''^(
?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalConfig|ScalpSurfaceConfig|ScalpFieldGrid2
D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
{this.'+k+' = '+k+';}').replace(/export enum (\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+b
ody.replace(/\\/\\/["'^'"\\n]*/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}




console.log(p.generation,p.childCards,p.guideShell.clampStrength,p.modifiers,Object.keys(p));
for(const variant of [{},{seed:38},{shell:1},{shell:.001},{shell:0},{shell:1,offset:0},{shell:1,offset:.01},{shell:1,of
fset:.03},{seed:3},{seed:17},{seed:99}]){
 for(let idx=0;idx<2;idx++){
  const [u,s,h]=modules[idx]; let q=structuredClone(p);
  if(variant.shell"'!==undefined)q.guideShell.clampStrength=variant.shell;
  if(variant.offset!==undefined)q.guideShell.maxOffset.fill(variant.offset);
  if(variant.seed!==undefined)q.seed=variant.seed;
  let st=performance.now();let r=u.compileHairPresetV2(q);
  let time=Math.round(performance.now()-st);
  console.log(JSON.stringify({rev:revs[idx],variant,time,...metrics(r,h.defaultWebBustHeadSdf(),h.evalHeadSdfDistance,s
.defaultWebBustScalpSurface(),q.guideShell,s.clampPointToGuideShell,q.generation.sdfMargin)}));
 }
}
'"'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 887ms:
undefined {
  mainCount: 5,
  fadeCount: 3,
  spread: 0.65,
  tipClump: 0.55,
  lengthJitter: 0.25,
  widthScale: 0.85
} 1 [
  {
    type: 'clump',
    enabled: true,
    clumpCount: 30,
    strength: 0.42,
    tipTightness: 1.4,
    radius: 0.14,
    seedOffset: 1013
  },
  {
    type: 'noise',
    enabled: true,
    amplitude: 0.009,
    spatialFrequency: 9,
    rootFade: 0.25,
    seedOffset: 2026
  },
  {
    type: 'coil',
    enabled: true,
    amplitude: 0.0045,
    frequency: 1.5,
    rootFade: 0.3,
    tipFade: 0.15,
    seedOffset: 3039
  },
  {
    type: 'frizz',
    enabled: true,
    amplitude: 0.0025,
    frequency: 4,
    rootFade: 0.35,
    seedOffset: 4052
  },
  {
    type: 'cut',
    enabled: true,
    minLengthScale: 0.86,
    maxLengthScale: 1,
    tipTrimPlaneY: 0.24,
    seedOffset: 5065
  }
] [
  'schemaVersion',
  'presetId',
  'displayName',
  'description',
  'seed',
  'useCustomScalpSurface',
  'useCustomHeadSdf',
  'useCustomDomeNormals',
  'scalpSurface',
  'headSdf',
  'domeNormals',
  'scalpFields',
  'guideShell',
  'guideGeneration',
  'modifiers',
  'ribbonStyle',
  'childCards'
]
file:///C:/Dev/scratch/AetherStrand-v2/[eval1]:54
  console.log(JSON.stringify({rev:revs[idx],variant,time,...metrics(r,h.defaultWebBustHeadSdf(),h.evalHeadSdfDistance,s
.defaultWebBustScalpSurface(),q.guideShell,s.clampPointToGuideShell,q.generation.sdfMargin)}));
                                                                                                                       
                                                                                 ^

TypeError: Cannot read properties of undefined (reading 'sdfMargin')
    at file:///C:/Dev/scratch/AetherStrand-v2/[eval1]:54:201
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)

Node.js v26.3.0

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/import\\s*\\{(["'^}
]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').map(s=>s.trim()).filter(k=>k&&"'!/''^(
?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalConfig|ScalpSurfaceConfig|ScalpFieldGrid2
D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
{this.'+k+' = '+k+';}').replace(/export enum (\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+b
ody.replace(/\\/\\/["'^'"\\n]*/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}




console.log(p.guideGeneration,p.childCards,p.guideShell.clampStrength,p.modifiers,Object.keys(p));
for(const variant of [{},{seed:38},{shell:1},{shell:.001},{shell:0},{shell:1,offset:0},{shell:1,offset:.01},{shell:1,of
fset:.03},{seed:3},{seed:17},{seed:99}]){
 for(let idx=0;idx<2;idx++){
  const [u,s,h]=modules[idx]; let q=structuredClone(p);
  if(variant.shell"'!==undefined)q.guideShell.clampStrength=variant.shell;
  if(variant.offset!==undefined)q.guideShell.maxOffset.fill(variant.offset);
  if(variant.seed!==undefined)q.seed=variant.seed;
  let st=performance.now();let r=u.compileHairPresetV2(q);
  let time=Math.round(performance.now()-st);
  console.log(JSON.stringify({rev:revs[idx],variant,time,...metrics(r,h.defaultWebBustHeadSdf(),h.evalHeadSdfDistance,s
.defaultWebBustScalpSurface(),q.guideShell,s.clampPointToGuideShell,q.guideGeneration.sdfMargin)}));
 }
}
'"'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 5670ms:
{
  guideCount: 256,
  segmentsPerGuide: 10,
  rootOffset: 0.008,
  gravity: 0.2,
  stiffness: 0.65,
  minFollicleMask: 0.25,
  sdfMargin: 0.01,
  sdfIterations: 4
} {
  mainCount: 5,
  fadeCount: 3,
  spread: 0.65,
  tipClump: 0.55,
  lengthJitter: 0.25,
  widthScale: 0.85
} 1 [
  {
    type: 'clump',
    enabled: true,
    clumpCount: 30,
    strength: 0.42,
    tipTightness: 1.4,
    radius: 0.14,
    seedOffset: 1013
  },
  {
    type: 'noise',
    enabled: true,
    amplitude: 0.009,
    spatialFrequency: 9,
    rootFade: 0.25,
    seedOffset: 2026
  },
  {
    type: 'coil',
    enabled: true,
    amplitude: 0.0045,
    frequency: 1.5,
    rootFade: 0.3,
    tipFade: 0.15,
    seedOffset: 3039
  },
  {
    type: 'frizz',
    enabled: true,
    amplitude: 0.0025,
    frequency: 4,
    rootFade: 0.35,
    seedOffset: 4052
  },
  {
    type: 'cut',
    enabled: true,
    minLengthScale: 0.86,
    maxLengthScale: 1,
    tipTrimPlaneY: 0.24,
    seedOffset: 5065
  }
] [
  'schemaVersion',
  'presetId',
  'displayName',
  'description',
  'seed',
  'useCustomScalpSurface',
  'useCustomHeadSdf',
  'useCustomDomeNormals',
  'scalpSurface',
  'headSdf',
  'domeNormals',
  'scalpFields',
  'guideShell',
  'guideGeneration',
  'modifiers',
  'ribbonStyle',
  'childCards'
]
{"rev":"5e7081d","variant":{},"time":197,"pen":[0,[]],"ex":[119,[[0.0103847375616485,224,10],[0.01013767469089051,232,1
0],[0.009506273383190642,224,9]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{},"time":203,"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"seed":38},"time":143,"pen":[0,[]],"ex":[79,[[0.02033994645379718,143,10],[0.01814612843426
508,143,9],[0.016191170249147072,143,8]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"seed":38},"time":155,"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":1},"time":174,"pen":[0,[]],"ex":[119,[[0.0103847375616485,224,10],[0.01013767469089
051,232,10],[0.009506273383190642,224,9]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":1},"time":178,"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":0.001},"time":142,"pen":[0,[]],"ex":[120,[[0.02303776606352753,59,10],[0.0200513561
9302012,33,10],[0.020009152898607663,33,9]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":0.001},"time":164,"pen":[0,[]],"ex":[74,[[0.021207655416877164,59,10],[0.0182010273
1063926,33,10],[0.018148854876547188,33,9]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":0},"time":155,"pen":[0,[]],"ex":[120,[[0.02305913393698722,59,10],[0.02006959672366
5803,33,10],[0.020027318895250223,33,9]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":0},"time":158,"pen":[0,[]],"ex":[119,[[0.02305913393698722,59,10],[0.02006959672366
5803,33,10],[0.020027318895250223,33,9]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":1,"offset":0},"time":161,"pen":[0,[]],"ex":[2560,[[0.030186420378242707,162,10],[0.
027684487037130404,162,9],[0.025523254836063068,162,8]]],"bends":[1,[[133.07057263003426,232,2]]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":1,"offset":0},"time":676,"pen":[0,[]],"ex":[2560,[[0.02838396889217945,162,10],[0.0
25854037890190754,162,9],[0.024617375617509055,162,8]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":1,"offset":0.01},"time":182,"pen":[0,[]],"ex":[2498,[[0.018322702775981678,224,10],
[0.017507930839455857,224,9],[0.0172165208018161,232,10]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":1,"offset":0.01},"time":791,"pen":[0,[]],"ex":[2342,[[0.019940760233291575,232,10],
[0.018791368153692374,232,9],[0.017609159741710213,232,8]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":1,"offset":0.03},"time":165,"pen":[0,[]],"ex":[639,[[0.002015299848656199,54,4],[0.
0020141820364488125,54,5],[0.0020116258996657616,54,3]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":1,"offset":0.03},"time":325,"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]
}
{"rev":"5e7081d","variant":{"seed":3},"time":144,"pen":[0,[]],"ex":[112,[[0.022976463908303144,224,10],[0.0211694317937
33574,224,9],[0.0195883307957996,224,8]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"seed":3},"time":160,"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"seed":17},"time":141,"pen":[0,[]],"ex":[102,[[0.02129004047429344,190,10],[0.0189139865548
3754,190,9],[0.016452717434019805,190,8]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"seed":17},"time":145,"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"seed":99},"time":157,"pen":[0,[]],"ex":[105,[[0.021485890302345097,242,10],[0.019810117789
877353,242,9],[0.01721721621131086,242,8]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"seed":99},"time":158,"pen":[0,[]],"ex":[2,[[0.0024190684879691372,199,10],[0.0016983293208
07563,199,9]]],"bends":[0,[]],"midPen":[0,[]]}
(node:33288) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git show 
80a7f47:src/v2/universalCompiler.ts | Select-Object -Skip 1028 -First 190; git show 
80a7f47:tools/parity/v2-mirror/README.md; Get-ChildItem -Name tools/parity/v2-mirror -Force; git grep -n -i -E 'whole 
curve|control points|shell clamping|guide-shell' 80a7f47 -- 'docs/*.md' | Select-Object -First 100" in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 348ms:

export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
  const surface = resolveCustomBlock(preset.useCustomScalpSurface, preset.scalpSurface, defaultWebBustScalpSurface);
  const headSdf = resolveCustomBlock(preset.useCustomHeadSdf, preset.headSdf, defaultWebBustHeadSdf);
  const domeNormals = resolveCustomBlock(preset.useCustomDomeNormals, preset.domeNormals, defaultDomeNormalConfig);
  const gen = preset.guideGeneration;
  const style = preset.ribbonStyle;

  // Steps 1 & 2: Root spawn + Flow/Length/Lift spline synthesis
  const guides = generateBaseGuides(preset, surface);

  // Step 3: Composable Modifier Stack
  applyModifierStack(guides, preset.modifiers, preset.seed);

  // Step 3b: child cards per guide (coverage)
  // Clamp the full child before shortening so the shell cannot change the trim length.
  let shellClampedPoints = 0;
  const children = generateChildCards(preset, surface, guides, points => {
    const result = clampSplineToGuideShell(points, surface, preset.guideShell, true);
    shellClampedPoints += result.clampedCount;
    return result.points;
  });
  const allCurves = guides.concat(children);
  const childWidth = preset.childCards && preset.childCards.widthScale > 0 ? preset.childCards.widthScale : 1;

  // Step 4 & 5: Guide-Shell silhouette clamp + Analytical Head SDF push-out
  let sdfPushedPoints = 0;
  let minControlPointSdf = Infinity;
  let maxBishopNormalStepDeg = 0.0;

  const cards: RibbonCardInput[] = [];

  const shellExcess = preset.guideShell.clampStrength > 0
    ? (p: Vec3) => clampPointToGuideShell(p, surface, preset.guideShell).excess : undefined;
  for (const g of allCurves) {
    let shellPoints = g.points;
    if (g.parentIndex < 0) {
      const result = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
      shellPoints = result.points;
      shellClampedPoints += result.clampedCount;
    }

    // Count points inside SDF margin before push-out
    for (const pt of shellPoints) {
      if (evalHeadSdfDistance(pt, headSdf) < gen.sdfMargin) {
        sdfPushedPoints++;
      }
    }

    // Analytical Head SDF push-out (lockRoot = false guarantees zero root penetration near ears/jaw)
    g.points = pushSplineOutsideHeadSdf(
      shellPoints,
      headSdf,
      gen.sdfMargin,
      gen.sdfIterations,
      true,
      false,
      shellExcess,
      preset.guideShell.clampStrength
    );

    // Measure post-push SDF clearance + per-point scalp normals for Bishop alignment
    const pointScalpNormals: Vec3[] = new Array(g.points.length);
    for (let i = 0; i < g.points.length; i++) {
      const d = evalHeadSdfDistance(g.points[i], headSdf);
      if (d < minControlPointSdf) minControlPointSdf = d;
      const uv = worldToScalpUv(g.points[i], surface);
      pointScalpNormals[i] = evalScalpSurface(uv.x, uv.y, surface).normal;
    }

    // Track Bishop frame continuity (max adjacent normal step angle)
    const frames = computeBishopFrames(
      g.points,
      g.rootScalpNormal,
      style.scalpAlignBias,
      pointScalpNormals
    );
    for (let i = 1; i < frames.length; i++) {
      const prevN = frames[i - 1].normal;
      const currN = frames[i].normal;
      const cosA = Math.max(-1.0, Math.min(1.0, prevN.x * currN.x + prevN.y * currN.y + prevN.z * currN.z));
      const deg = (Math.acos(cosA) * 180.0) / Math.PI;
      if (deg > maxBishopNormalStepDeg) maxBishopNormalStepDeg = deg;
    }

    const isFade = g.targetLength < style.lengthLayerThreshold;
    let cardWidth = isFade ? style.baseWidth * style.shortWidthScale : style.baseWidth;
    if (g.parentIndex >= 0) cardWidth *= childWidth;

    cards.push({
      points: g.points,
      rootScalpNormal: g.rootScalpNormal,
      pointScalpNormals,
      width: cardWidth,
      archRatio: style.archRatio,
      rootTaper: style.rootTaper,
      tipTaper: style.tipTaper,
      bluntTip: style.bluntTip,
      scalpAlignBias: style.scalpAlignBias,
      crossSection: style.crossSection,
      layerId: isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
      rootUv: g.rootUv,
      seed: g.seed,
    });
  }

  // Step 6: Bishop ribbon meshing (AET-25)
  const mesh = buildRibbonMesh(cards);

  // Step 7: Smooth-Dome dual normal transfer into UV2 (AET-26)
  applySmoothDomeDualNormals(mesh, domeNormals);

  // Step 8: Verification stats
  let minVertexSdf = Infinity;
  for (let i = 0; i < mesh.vertexCount; i++) {
    const v3 = i * 3;
    const d = evalHeadSdfDistance(
      { x: mesh.positions[v3], y: mesh.positions[v3 + 1], z: mesh.positions[v3 + 2] },
      headSdf
    );
    if (d < minVertexSdf) minVertexSdf = d;
  }

  const validation = validateCompiledMesh(mesh);

  return {
    mesh,
    guides,
    children,
    stats: {
      guideCount: guides.length,
      childCount: children.length,
      vertexCount: mesh.vertexCount,
      triangleCount: mesh.indices.length / 3,
      shellClampedPoints,
      sdfPushedPoints,
      minControlPointSdf,
      minVertexSdf,
      maxBishopNormalStepDeg,
      validationErrors: validation.errors,
    },
  };
}
# V2 TypeScript and C# compiler parity

From the repo root, use an existing .NET 10+ SDK and the repo's installed `tsx`:

```powershell
dotnet build tools/parity/v2-mirror/V2Mirror.csproj --nologo -p:NuGetAudit=false
node node_modules/tsx/dist/cli.mjs tools/parity/v2-mirror/compare.mjs
```

If this clone has no `node_modules`, point the command at `tsx/dist/cli.mjs` in an existing AetherStrand checkout. 
There is no Unity step and the C# project has no NuGet dependencies. For a restricted Windows shell, set 
`DOTNET_CLI_HOME` to a writable directory such as `tools/parity/v2-mirror/obj/dotnet-home`, 
`DOTNET_CLI_TELEMETRY_OPTOUT` to `1`, and `DOTNET_GENERATE_ASPNET_CERTIFICATE` to `false` before building.

The default input is the shipped undercut fade preset. An optional final argument selects another V2 preset JSON file. 
The harness imports the production TS modules and compiles the production C# files against a local Unity math and JSON 
shim. The shim cannot verify Unity Mesh upload, Unity serialization behavior, or the Unity player's exact rounding.

The report gives each field's maximum absolute component error, the worst element index and the number outside 
tolerance. Indices in flattened curve fields count points or frames from the first guide onward. A shape difference 
also fails and the shared prefix is still compared. Ordered roots are compared directly, with nearest-neighbor min, 
mean, max and coefficient of variation reported alongside. Card counts come from connected components of the indexed 
triangles and are checked per layer. A shared-input ribbon fixture with all four cross sections exercises frames, 
topology and every vertex channel including UV2 dome encoding. Its input values are exactly representable in float32.

The numeric budget is `8 × 2^-23 × max(1, abs(TS), abs(C#))`, allowing several float32 rounding steps in computed 
unit-scale fields. Counts, indices, layer IDs and tangent handedness must agree exactly. The frame-step angle is 
reported in degrees and gated in cosine space because `acos` amplifies rounding near 0° and 180°. The command exits 1 
on any mismatch. The baseline discrepancies below count as failures.

## Shipped undercut baseline at 6b84e1e

.NET SDK 11.0.100, target net10.0, Node 26.3.0. Both emit 256 roots and cards, 111 MainLocks and 145 FadeCaps, 11,264 
vertices, and 15,360 triangles with identical indices. Mean nearest-neighbor distance is about 0.03966742 in both, and 
all spacing metrics pass. The shared ribbon fixture passes all checks. Its largest frame component error is 6.10e-8 
and its largest vertex-channel error is 9.41e-8.

The full preset has 45 out-of-tolerance fields:

| Area | Failing fields | Largest absolute delta |
|---|---|---:|
| Bridson | U, position X | 1.447e-6 |
| Guide stages | Base, modified and shell-clamped points XYZ | 4.556e-6 before modifiers |
| Final guides | Root UV X, root normal X/Z, clump density, post-SDF points XYZ | 1.001e-5 in point Y |
| Frames | Tangent, normal and binormal XYZ | 4.009e-3 in tangent Y |
| Max Bishop normal step | 47.696723° TS, 47.635790° C# | 0.060933° |
| Vertex geometry | Positions, normals and tangents XYZ | 5.677e-5 position Z, 4.040e-3 normal Z, 4.009e-3 tangent Y |
| Vertex attributes | UV0 Y/Z, UV1 X, UV2 XYZW, color A | 1.139e-3 in UV2 X |

Roots retain their emitted order on this preset. The first above-budget deltas appear in Bridson, and post-SDF points 
differ more than shell-clamped points. The SDF uses central differences of 1e-4 and the frames normalize short point 
differences. Both operations can amplify upstream rounding. The stage measurement identifies where the deltas grow. 
The standalone fixture checks frame transport given common inputs.
bin
obj
.gitignore
compare.mjs
Program.cs
README.md
UnityShim.cs
V2Mirror.csproj
80a7f47:docs/aetherstrand-v2/README_FOR_DUET_AND_CLAUDE_CODE.md:68:4. Build AET-27 (Universal Mesh Compiler: 
Guide-Shell + Canonical 2D Scalp-UV Fields) & AET-18 (Guide Curves + Modifier Stack):
80a7f47:docs/v2-split/CLAUDE_LOG.md:98:  - Push-out sweep: keeps the authored direction when it clears, forward and 
inside the shell. Otherwise it ranks candidate directions (clear > forward > inside the shell): the gradient, the 
previous corrected tangent, the local normal, then 128 sphere directions. It bisects to a 1e-7 positional tolerance 
from a verified clearing bracket. A reversing tangent is reflected into the forward hemisphere. The Guide-Shell limit 
enters the search, with the allowance a partial clamp leaves.
80a7f47:docs/v2-split/reviews/CL-1-pushout-codex.md:11:- [P2] Preserve the Guide-Shell limit when choosing a clearing 
endpoint — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:241-245

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/import\\s*\\{(["'^}
]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').map(s=>s.trim()).filter(k=>k&&"'!/''^(
?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalConfig|ScalpSurfaceConfig|ScalpFieldGrid2
D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
{this.'+k+' = '+k+';}').replace(/export enum (\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+b
ody.replace(/\\/\\/["'^'"\\n]*/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides.concat(r.children); let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const [base,current]=modules;
for(const variant of [{},{seed:38},{seed:99},{shell:.001},{shell:0},{shell:1,offset:.015},{shell:1,offset:.03},{coil:5}
,{coil:8},{coil:13},{jitter:.85},{jitter:1},{segments:3},{segments:4,coil:5},{segments:5,coil:5},{margin:.001},{margin:
0},{margin:0,segments:3},{margin:.001,segments:3}]){
 const q=structuredClone(p);
 if(variant.shell"'!==undefined)q.guideShell.clampStrength=variant.shell;
 if(variant.offset!==undefined)q.guideShell.maxOffset.fill(variant.offset);
 if(variant.seed!==undefined)q.seed=variant.seed;
 if(variant.coil!==undefined)q.modifiers.find(m=>m.type==='"'coil').frequency=variant.coil;
 if(variant.jitter"'!==undefined)q.childCards.lengthJitter=variant.jitter;
 if(variant.segments!==undefined)q.guideGeneration.segmentsPerGuide=variant.segments;
 if(variant.margin!==undefined)q.guideGeneration.sdfMargin=variant.margin;
 for(let idx=0;idx<2;idx++){
  const [u,s,h]=modules[idx];
  let st=performance.now();let r=u.compileHairPresetV2(q);
  console.log(JSON.stringify({rev:revs[idx],variant,time:Math.round(performance.now()-st),sdf:r.stats.minVertexSdf,bish
op:r.stats.maxBishopNormalStepDeg,...metrics(r,h.defaultWebBustHeadSdf(),h.evalHeadSdfDistance,s.defaultWebBustScalpSur
face(),q.guideShell,s.clampPointToGuideShell,q.guideGeneration.sdfMargin)}));
 }
}
'"'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'Get-Item 
tools/parity/v2-mirror/bin/Debug/net10.0/V2Mirror.dll | Format-List FullName,LastWriteTime,Length; dotnet --list-sdks; 
git show 80a7f47:tools/parity/v2-mirror/UnityShim.cs | Select-Object -First 180; $i=0; git show 
80a7f47:src/v2/headSdf.ts | % { $i++; if($i -ge 196 -and $i -le 276){"{0}: {1}" -f $i,$_} }' in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 375ms:


FullName      : C:\Dev\scratch\AetherStrand-v2\tools\parity\v2-mirror\bin\Debug\net10.0\V2Mirror.dll
LastWriteTime : 11/30/2026 1:41:17 AM
Length        : 55808



10.0.402 [C:\Program Files\dotnet\sdk]
11.0.100 [C:\Program Files\dotnet\sdk]
using System.Text.Json;
using System.Text.Json.Serialization;

// The production compiler runs unchanged. Only the Unity API surface it calls is
// provided here. Mesh upload is outside the harness and fails if called.
namespace UnityEngine
{
    public struct Vector2(float x, float y)
    {
        public float x = x, y = y;
        public static Vector2 zero => default;
    }

    public struct Vector3(float x, float y, float z)
    {
        public float x = x, y = y, z = z;
        public static Vector3 up => new(0, 1, 0);
        public static Vector3 right => new(1, 0, 0);
        public static Vector3 forward => new(0, 0, 1);

        [JsonIgnore]
        public float sqrMagnitude => Dot(this, this);
        [JsonIgnore]
        public float magnitude => MathF.Sqrt(sqrMagnitude);
        [JsonIgnore]
        public Vector3 normalized => magnitude > 1e-5f ? this / magnitude : default;
        public void Normalize() => this = normalized;

        public static Vector3 operator +(Vector3 a, Vector3 b) => new(a.x + b.x, a.y + b.y, a.z + b.z);
        public static Vector3 operator -(Vector3 a, Vector3 b) => new(a.x - b.x, a.y - b.y, a.z - b.z);
        public static Vector3 operator *(Vector3 a, float b) => new(a.x * b, a.y * b, a.z * b);
        public static Vector3 operator /(Vector3 a, float b) => new(a.x / b, a.y / b, a.z / b);
        public static float Dot(Vector3 a, Vector3 b) => a.x * b.x + a.y * b.y + a.z * b.z;
        public static Vector3 Cross(Vector3 a, Vector3 b) =>
            new(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
        public static float Distance(Vector3 a, Vector3 b) => (a - b).magnitude;
        public static Vector3 Lerp(Vector3 a, Vector3 b, float t) => a + (b - a) * Mathf.Clamp01(t);
    }

    public struct Vector4(float x, float y, float z, float w)
    {
        public float x = x, y = y, z = z, w = w;
    }

    public readonly record struct Vector3Int(int x, int y, int z);

    public struct Color(float r, float g, float b, float a)
    {
        public float r = r, g = g, b = b, a = a;
    }

    public static class Mathf
    {
        public const float PI = (float)Math.PI;
        public const float Rad2Deg = 1f / (PI * 2f / 360f);

        public static float Abs(float value) => MathF.Abs(value);
        public static float Acos(float value) => (float)Math.Acos(value);
        public static float Asin(float value) => (float)Math.Asin(value);
        public static float Atan2(float y, float x) => (float)Math.Atan2(y, x);
        public static int CeilToInt(float value) => (int)Math.Ceiling(value);
        public static float Clamp(float value, float min, float max) => Math.Clamp(value, min, max);
        public static int Clamp(int value, int min, int max) => Math.Clamp(value, min, max);
        public static float Clamp01(float value) => Clamp(value, 0, 1);
        public static float Cos(float value) => (float)Math.Cos(value);
        public static float Floor(float value) => (float)Math.Floor(value);
        public static int FloorToInt(float value) => (int)Floor(value);
        public static float Max(float a, float b) => a > b ? a : b;
        public static int Max(int a, int b) => Math.Max(a, b);
        public static float Min(float a, float b) => a < b ? a : b;
        public static int Min(int a, int b) => Math.Min(a, b);
        public static float Pow(float value, float power) => (float)Math.Pow(value, power);
        public static float Sin(float value) => (float)Math.Sin(value);
        public static float Sqrt(float value) => (float)Math.Sqrt(value);
    }

    public static class JsonUtility
    {
        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true };
        public static T FromJson<T>(string json) => JsonSerializer.Deserialize<T>(json, Options);
    }

    public sealed class RangeAttribute : Attribute
    {
        public RangeAttribute(float min, float max) { }
    }

    public class Mesh
    {
        public string name;
        public Rendering.IndexFormat indexFormat;
        public void SetVertices(Vector3[] values) => throw new NotSupportedException();
        public void SetNormals(Vector3[] values) => throw new NotSupportedException();
        public void SetTangents(Vector4[] values) => throw new NotSupportedException();
        public void SetUVs(int channel, Vector4[] values) => throw new NotSupportedException();
        public void SetColors(Color[] values) => throw new NotSupportedException();
        public void SetTriangles(int[] indices, int submesh, bool calculateBounds) => throw new 
NotSupportedException();
        public void RecalculateBounds() => throw new NotSupportedException();
    }
}

namespace UnityEngine.Rendering
{
    public enum IndexFormat { UInt16, UInt32 }
}
196:     // not a true distance (smooth unions, ellipsoids), and a root left inside leaves its first segment
197:     // no direction that clears the margin, so the final push squashed it (0.5 mm, a 70 deg kink).
198:     if (!lockRoot) {
199:       for (let k = 0; k < steps && evalHeadSdfDistance(out[0], cfg) < margin; k++) pushOut(out[0]);
200:     }
201:     let previous = v3(0, 0, 0);
202:     for (let i = 1; i < n; i++) {
203:       const delta = sub(points[i], points[i - 1]);
204:       const rest = length(delta);
205:       const pivot = out[i - 1];
206:       if (rest <= 1e-8) {
207:         out[i] = { ...pivot };
208:         continue;
209:       }
210:       const authored = scale(delta, 1 / rest);
211:       // Reflect a reversing tangent into the forward hemisphere before searching.
212:       const dir = sub(authored, scale(previous, 2 * Math.min(0, dot(authored, previous))));
213:       const end = (d: Vec3) => add(pivot, scale(d, rest));
214:       // A partial clamp intentionally leaves some excess. Preserve that allowance.
215:       const limit = 1e-6 + (shellExcess && shellStrength < 1 ? shellExcess(points[i]) : 0);
216:       const rank = (d: Vec3) => {
217:         const p = end(d);
218:         if (evalHeadSdfDistance(p, cfg) < margin) return 0;
219:         const forward = dot(d, previous) >= 0;
220:         const inside = !shellExcess || shellExcess(p) <= limit;
221:         return 1 + (forward ? 2 : 0) + (inside ? 1 : 0);
222:       };
223:       let best = dir;
224:       const initialRank = rank(dir);
225:       let priority = initialRank;
226:       if (priority < 4) {
227:         const consider = (d: Vec3) => {
228:           const r = rank(d);
229:           if (r > priority || (r === priority && dot(d, dir) > dot(best, dir))) {
230:             best = d;
231:             priority = r;
232:           }
233:         };
234:         const g = evalHeadSdf(end(dir), cfg, 0.001).gradient;
235:         consider(initialRank === 0 ? g : scale(g, -1));
236:         if (priority < 4 && length(previous) > 0) consider(previous);
237:         if (priority < 4) {
238:           const normal = evalHeadSdf(pivot, cfg, 0.001).gradient;
239:           consider(normal);
240:           consider(scale(normal, -1));
241:         }
242:         if (priority < 4) {
243:           // The ear union or shell can rule out the local normal directions.
244:           for (let j = 0; j < 128; j++) {
245:             const y = (2 * j + 1) / 128 - 1;
246:             const radius = Math.sqrt(1 - y * y);
247:             const angle = j * 2.39996323;
248:             consider(v3(radius * Math.cos(angle), y, radius * Math.sin(angle)));
249:           }
250:         }
251:         if (priority > initialRank) {
252:           // Bisect on the sphere with a verified passing end and a positional tolerance.
253:           let bad = dir;
254:           for (let k = 0; k < 32 && length(sub(best, bad)) * rest > 1e-7; k++) {
255:             const sum = add(best, bad);
256:             if (length(sum) < 1e-6) break;
257:             const mid = normalize(sum);
258:             if (rank(mid) >= priority) best = mid; else bad = mid;
259:           }
260:         }
261:       }
262:       out[i] = end(best);
263:       previous = best;
264:     }
265:   } else {
266:     for (let iter = 0; iter < iterations; iter++) {
267:       for (let i = startIdx; i < n; i++) pushOut(out[i]);
268:     }
269:   }
270: 
271:   // Final safety push for any residual (a few iterations of the sweep can stop just short)
272:   for (let i = startIdx; i < n; i++) pushOut(out[i]);
273:   return out;
274: }

 succeeded in 7569ms:
{"rev":"5e7081d","variant":{},"time":204,"sdf":-0.0032834607390468057,"bishop":43.08961839809285,"pen":[0,[]],"ex":[465
,[[0.0103847375616485,224,10],[0.01013767469089051,232,10],[0.009973070835162686,1114,10]]],"bends":[0,[]],"midPen":[0,
[]]}
{"rev":"80a7f47","variant":{},"time":201,"sdf":-0.0028085345596471963,"bishop":43.08961839809285,"pen":[0,[]],"ex":[0,[
]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"seed":38},"time":132,"sdf":-0.0020827315165693827,"bishop":38.73888725983333,"pen":[0,[]],
"ex":[289,[[0.02033994645379718,143,10],[0.020172547178913043,851,10],[0.018260182707669773,851,9]]],"bends":[3,[[160.4
561542565954,1071,7],[124.64967928360208,852,8],[97.00228159850481,852,7]]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"seed":38},"time":154,"sdf":-0.0031190183403613284,"bishop":38.73888725983333,"pen":[0,[]],
"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"seed":99},"time":141,"sdf":-0.003260349171572147,"bishop":41.075802745727785,"pen":[0,[]],
"ex":[441,[[0.021485890302345097,242,10],[0.019810117789877353,242,9],[0.01895519365012178,1154,10]]],"bends":[0,[]],"m
idPen":[0,[]]}
{"rev":"80a7f47","variant":{"seed":99},"time":146,"sdf":-0.0027751984824504325,"bishop":41.075802745727785,"pen":[0,[]]
,"ex":[8,[[0.0074414396519112865,819,10],[0.006437727077087764,819,9],[0.00525712044856632,819,8]]],"bends":[0,[]],"mid
Pen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":0.001},"time":142,"sdf":-0.0032834607390468057,"bishop":43.08961839809285,"pen":[0,
[]],"ex":[467,[[0.024064602127755463,536,10],[0.02303776606352753,59,10],[0.02005135619302012,33,10]]],"bends":[0,[]],"
midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":0.001},"time":167,"sdf":-0.0028085345596471963,"bishop":56.09162465714513,"pen":[0,
[]],"ex":[190,[[0.022223114661935953,536,10],[0.021207655416877164,59,10],[0.01820102731063926,33,10]]],"bends":[0,[]],
"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":0},"time":157,"sdf":-0.0032834607390468057,"bishop":43.08961839809285,"pen":[0,[]],
"ex":[467,[[0.02408686625499616,536,10],[0.02305913393698722,59,10],[0.020069596723665803,33,10]]],"bends":[0,[]],"midP
en":[0,[]]}
{"rev":"80a7f47","variant":{"shell":0},"time":163,"sdf":-0.0032860579022063485,"bishop":43.08961839809285,"pen":[0,[]],
"ex":[321,[[0.02408686625499616,536,10],[0.02305913393698722,59,10],[0.020069596723665803,33,10]]],"bends":[0,[]],"midP
en":[0,[]]}
{"rev":"5e7081d","variant":{"shell":1,"offset":0.015},"time":160,"sdf":-0.0032834607390468057,"bishop":43.0896183980928
5,"pen":[0,[]],"ex":[6969,[[0.01332270277598168,224,10],[0.013077733903229138,1114,10],[0.01250793083945586,224,9]]],"b
ends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":1,"offset":0.015},"time":375,"sdf":-0.0033434747168600214,"bishop":43.0896183980928
5,"pen":[0,[]],"ex":[42,[[0.014940760233291578,232,10],[0.013791368153692373,232,9],[0.012609159741710212,232,8]]],"ben
ds":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"shell":1,"offset":0.03},"time":143,"sdf":-0.0032834607390468057,"bishop":43.08961839809285
,"pen":[0,[]],"ex":[3627,[[0.0020212471064207996,511,5],[0.0020187550885116465,511,4],[0.0020168543844343023,510,5]]],"
bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"shell":1,"offset":0.03},"time":253,"sdf":-0.0032860579022063485,"bishop":44.08596949541646
,"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"coil":5},"time":196,"sdf":-0.00333656653889258,"bishop":47.622723691735054,"pen":[0,[]],"e
x":[443,[[0.010501662033609579,1114,10],[0.010115904745087046,232,10],[0.009626574787908224,224,9]]],"bends":[56,[[117.
13630348782796,1035,6],[115.5310211554932,1041,7],[113.94916816770954,1063,6]]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"coil":5},"time":204,"sdf":-0.0028407469162528664,"bishop":57.98074399009242,"pen":[0,[]],"
ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"coil":8},"time":169,"sdf":-0.003570470070377762,"bishop":45.81471425367615,"pen":[0,[]],"e
x":[440,[[0.010718490512213606,224,10],[0.010331174377682835,232,9],[0.010079809729344833,232,8]]],"bends":[0,[]],"midP
en":[0,[]]}
{"rev":"80a7f47","variant":{"coil":8},"time":193,"sdf":-0.0028396622882354778,"bishop":48.141502572740215,"pen":[0,[]],
"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"coil":13},"time":171,"sdf":-0.0034578086427223364,"bishop":58.00520342559492,"pen":[0,[]],
"ex":[444,[[0.011368003477053978,224,10],[0.01078614834324913,232,9],[0.010525634258709025,232,10]]],"bends":[6,[[100.6
3734534771079,1113,10],[99.9234746639939,1113,6],[96.7063593599991,1127,8]]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"coil":13},"time":178,"sdf":-0.0028476980933520987,"bishop":58.05541838623651,"pen":[0,[]],
"ex":[1,[[0.000867671144252645,224,4]]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"jitter":0.85},"time":168,"sdf":-0.0032834607390468057,"bishop":34.2096096142427,"pen":[0,[
]],"ex":[282,[[0.0103847375616485,224,10],[0.01013767469089051,232,10],[0.009506273383190642,224,9]]],"bends":[0,[]],"m
idPen":[0,[]]}
{"rev":"80a7f47","variant":{"jitter":0.85},"time":200,"sdf":-0.0028085345596471963,"bishop":43.068799613365236,"pen":[0
,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"jitter":1},"time":188,"sdf":-0.0032834607390468057,"bishop":34.2096096142427,"pen":[0,[]],
"ex":[264,[[0.0103847375616485,224,10],[0.01013767469089051,232,10],[0.009506273383190642,224,9]]],"bends":[0,[]],"midP
en":[0,[]]}
{"rev":"80a7f47","variant":{"jitter":1},"time":230,"sdf":-0.0028085345596471963,"bishop":43.06303214121579,"pen":[0,[]]
,"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"segments":3},"time":146,"sdf":-0.0023250183959929185,"bishop":50.48048807113843,"pen":[0,[
]],"ex":[554,[[0.010555911093520626,224,3],[0.010284118701183408,232,3],[0.010090892554007573,1114,3]]],"bends":[0,[]],
"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"segments":3},"time":191,"sdf":-0.0011410388777531128,"bishop":53.175110613209974,"pen":[0,
[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"segments":4,"coil":5},"time":166,"sdf":-0.002798837979222367,"bishop":45.25436932799743,"p
en":[0,[]],"ex":[484,[[0.01218291162103382,224,4],[0.011034453490435376,1114,4],[0.009340334143351035,162,4]]],"bends":
[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"segments":4,"coil":5},"time":188,"sdf":-0.0019121848382725667,"bishop":45.592938552766185,
"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"segments":5,"coil":5},"time":163,"sdf":-0.0033853171198491706,"bishop":45.11723562698594,"
pen":[0,[]],"ex":[453,[[0.011817644816272219,224,5],[0.011109650163186581,1114,5],[0.009091613164133573,232,5]]],"bends
":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"segments":5,"coil":5},"time":172,"sdf":-0.0027820919036817215,"bishop":39.784836005342,"pe
n":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"margin":0.001},"time":180,"sdf":-0.013640022337106615,"bishop":46.87278952415351,"pen":[0,
[]],"ex":[31,[[0.0019787790989424757,232,10],[0.00112304732355277,232,9],[0.0010551074672812064,1114,10]]],"bends":[1,[
[114.33958056055852,1113,4]]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"margin":0.001},"time":168,"sdf":-0.013645859861074387,"bishop":43.091145260498365,"pen":[0
,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"5e7081d","variant":{"margin":0},"time":155,"sdf":-0.014802344663898084,"bishop":49.17390218135627,"pen":[0,[]],
"ex":[28,[[0.0010217766063891492,232,10],[0.00018387369619264973,232,9],[0.00005348732334227446,414,9]]],"bends":[1,[[1
17.38911590654183,1113,4]]],"midPen":[33,[[-0.00003137210438494968,175,2],[-0.000030656099385055306,175,1],[-0.00002552
9385880782886,175,5]]]}
{"rev":"80a7f47","variant":{"margin":0},"time":138,"sdf":-0.01480199177895642,"bishop":45.89161440016044,"pen":[0,[]],"
ex":[0,[]],"bends":[0,[]],"midPen":[41,[[-0.000033638419817610694,175,6],[-0.000032172642202155186,175,2],[-0.000031467
39768472096,175,5]]]}
{"rev":"5e7081d","variant":{"margin":0,"segments":3},"time":110,"sdf":-0.013584626290159139,"bishop":50.48036766356546,
"pen":[0,[]],"ex":[74,[[0.0013242512469408482,232,3],[0.00005601555412526604,431,3],[0.000054910764639495846,428,2]]],"
bends":[0,[]],"midPen":[12,[[-0.0003111933584429834,175,2],[-0.000311023699003632,175,1],[-0.00022000563992881372,970,2
]]]}
{"rev":"80a7f47","variant":{"margin":0,"segments":3},"time":113,"sdf":-0.013647016088216293,"bishop":53.17543735931876,
"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[11,[[-0.0003638654406024483,175,2],[-0.000338955637968747,175,1],[-0.
0002547702364226617,970,2]]]}
{"rev":"5e7081d","variant":{"margin":0.001,"segments":3},"time":101,"sdf":-0.012511366680878773,"bishop":50.48036766356
546,"pen":[0,[]],"ex":[76,[[0.0022838577139275007,232,3],[0.00045897556061512065,1113,3],[0.0003988176641304825,1114,3]
]],"bends":[0,[]],"midPen":[0,[]]}
{"rev":"80a7f47","variant":{"margin":0.001,"segments":3},"time":112,"sdf":-0.012334116240655259,"bishop":53.17543735931
876,"pen":[0,[]],"ex":[0,[]],"bends":[0,[]],"midPen":[0,[]]}
(node:3900) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/import\\s*\\{(["'^}
]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').map(s=>s.trim()).filter(k=>k&&"'!/''^(
?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalConfig|ScalpSurfaceConfig|ScalpFieldGrid2
D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
{this.'+k+' = '+k+';}').replace(/export enum (\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+b
ody.replace(/\\/\\/["'^'"\\n]*/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





function largest(aa,bb,field){
 const a=aa[field],b=bb[field]; let list=[];
 a.forEach((g,i)=>g.points.forEach((pt,j)=>{ list.push([dist(pt,b[i].points[j]),i,j,g.parentIndex,pt,b[i].points[j]]) 
}));
 return list.sort((a,b)=>b[0]-a[0]).slice(0,2);
}
for(const [field,values] of [['strength',[0,1e-12,0.001,0.99,0.999999999,1]],['jitter',[.24999999,.25,.25000001,.29,.29
000001,.62,.62000001]],['margin',[.00999999,.01,.01000001]]]){
 for(let idx=0;idx<2;idx++){
 let [u,s,h]=modules[idx]; let last;
 for(const v of values){
 const p2=structuredClone(p);
 if(field==='strength')p2.guideShell.clampStrength=v;
 if(field==='jitter')p2.childCards.lengthJitter=v;
 if(field==='margin')p2.guideGeneration.sdfMargin=v;
 const r=u.compileHairPresetV2(p2);
 if(last)console.log(JSON.stringify({rev:revs[idx],field,from:last[0],to:v,guides:largest(last[1],r,'guides'),children:
largest(last[1],r,'children')}));
 last=[v,r];
 }
 }
}
'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 5769ms:
{"rev":"5e7081d","field":"strength","from":0,"to":1e-12,"guides":[[2.1362918665145934e-14,59,10,-1,{"x":-0.036116667131
560545,"y":0.825578170776336,"z":-0.027327496181671695},{"x":-0.036116667131558054,"y":0.8255781707763148,"z":-0.027327
496181670984}],[1.8279754789581585e-14,33,10,-1,{"x":0.006009129133367435,"y":0.8215910477807906,"z":-0.048197843089091
18},{"x":0.006009129133367078,"y":0.8215910477807724,"z":-0.0481978430890896}]],"children":[[2.2236915134489404e-14,280
,10,59,{"x":-0.030608459034767728,"y":0.82562819048109,"z":-0.035908225055426284},{"x":-0.03060845903476552,"y":0.82562
8190481068,"z":-0.03590822505542506}],[1.8083060055878582e-14,157,10,33,{"x":0.012891550129803303,"y":0.821005019521122
4,"z":-0.05114173219594635},{"x":0.012891550129802544,"y":0.8210050195211044,"z":-0.05114173219594464}]]}
{"rev":"5e7081d","field":"strength","from":1e-12,"to":0.001,"guides":[[0.000021397277062407697,59,10,-1,{"x":-0.0361166
67131558054,"y":0.8255781707763148,"z":-0.027327496181670984},{"x":-0.03611417394095588,"y":0.8255569311048042,"z":-0.0
27326786378578907}],[0.000018240649287685237,33,10,-1,{"x":0.006009129133367078,"y":0.8215910477807724,"z":-0.048197843
0890896},{"x":0.0060087718431031025,"y":0.8215728797958021,"z":-0.048196256283423784}]],"children":[[0.0000222795471475
7902,280,10,59,{"x":-0.03060845903476552,"y":0.825628190481068,"z":-0.03590822505542506},{"x":-0.03060625391506534,"y":
0.825606053900513,"z":-0.03590700543681928}],[0.000018114836868366668,157,10,33,{"x":0.012891550129802544,"y":0.8210050
195211044,"z":-0.05114173219594464},{"x":0.012890790839113112,"y":0.8209870017136459,"z":-0.05114002064495037}]]}
{"rev":"5e7081d","field":"strength","from":0.001,"to":0.99,"guides":[[0.021161907035902892,59,10,-1,{"x":-0.03611417394
095588,"y":0.8255569311048042,"z":-0.027326786378578907},{"x":-0.03364840843294335,"y":0.804550895959819,"z":-0.0266247
91119807478}],[0.018040002163590533,33,10,-1,{"x":0.0060087718431031025,"y":0.8215728797958021,"z":-0.04819625628342378
4},{"x":0.005655411771678062,"y":0.8036047426421368,"z":-0.046626905478362554}]],"children":[[0.022034472150935826,280,
10,59,{"x":-0.03060625391506534,"y":0.825606053900513,"z":-0.03590700543681928},{"x":-0.028425390529403648,"y":0.803712
9757098358,"z":-0.03470080263449261}],[0.017915573680677026,157,10,33,{"x":0.012890790839113112,"y":0.8209870017136459,
"z":-0.05114002064495037},{"x":0.012139852346514086,"y":0.8031673901194527,"z":-0.04944729670992864}]]}
{"rev":"5e7081d","field":"strength","from":0.99,"to":0.999999999,"guides":[[0.0002139727494409776,59,10,-1,{"x":-0.0336
4840843294335,"y":0.804550895959819,"z":-0.026624791119807478},{"x":-0.0336234765293899,"y":0.8043384992657403,"z":-0.0
26617693089589358}],[0.00018240647481896656,33,10,-1,{"x":0.005655411771678062,"y":0.8036047426421368,"z":-0.0466269054
78362554},{"x":0.005651838869392025,"y":0.8034230628104193,"z":-0.04661103742327533}]],"children":[[0.00022279544941845
655,280,10,59,{"x":-0.028425390529403648,"y":0.8037129757098358,"z":-0.03470080263449261},{"x":-0.028403339334584887,"y
":0.8034916099262022,"z":-0.034688606449642195}],[0.00018114835074943558,157,10,33,{"x":0.012139852346514086,"y":0.8031
673901194527,"z":-0.04944729670992864},{"x":0.012132259440371464,"y":0.8029872120627062,"z":-0.04943018120168041}]]}
{"rev":"5e7081d","field":"strength","from":0.999999999,"to":1,"guides":[[2.139728182311437e-11,59,10,-1,{"x":-0.0336234
765293899,"y":0.8043384992657403,"z":-0.026617693089589358},{"x":-0.03362347652689671,"y":0.8043384992445006,"z":-0.026
61769308887955}],[1.8240576340995326e-11,33,10,-1,{"x":0.005651838869392025,"y":0.8034230628104193,"z":-0.0466110374232
7533},{"x":0.005651838869034735,"y":0.8034230627922514,"z":-0.046611037421688525}]],"children":[[2.2279592511246112e-11
,280,10,59,{"x":-0.028403339334584887,"y":0.8034916099262022,"z":-0.034688606449642195},{"x":-0.028403339332379766,"y":
0.8034916099040655,"z":-0.034688606448422574}],[1.81148385217696e-11,157,10,33,{"x":0.012132259440371464,"y":0.80298721
20627062,"z":-0.04943018120168041},{"x":0.012132259439612174,"y":0.8029872120446884,"z":-0.049430181199968865}]]}
{"rev":"80a7f47","field":"strength","from":0,"to":1e-12,"guides":[[0.01518182014352998,162,10,-1,{"x":0.291886355187215
45,"y":0.4399381603632704,"z":-0.025772909984324296},{"x":0.2820689989310333,"y":0.44738631500594284,"z":-0.03464038828
5878294}],[0.014471324412754692,232,10,-1,{"x":-0.28887198793629787,"y":0.40954368227579474,"z":0.0192588455970389},{"x
":-0.277378324240776,"y":0.4112302993755969,"z":0.02788846018125342}]],"children":[[0.038157549835916675,158,10,33,{"x"
:-0.0002223627784142489,"y":0.8054925677711052,"z":-0.03576647614975481},{"x":0.005778239227204895,"y":0.82498975391546
05,"z":-0.003519753564304581}],[0.014416702814972716,158,9,33,{"x":-0.0018766664915803807,"y":0.8067485560835527,"z":-0
.021574331047313277},{"x":-0.0024891612348062558,"y":0.8185456938194248,"z":-0.01331033011038052}]]}
{"rev":"80a7f47","field":"strength","from":1e-12,"to":0.001,"guides":[[0.000021433627993301674,59,10,-1,{"x":-0.0364761
07071175025,"y":0.8235707759843103,"z":-0.027990551204834485},{"x":-0.03647421999048005,"y":0.8235494712691478,"z":-0.0
27989155336914054}],[0.000018821029139532307,33,10,-1,{"x":0.007118379313302607,"y":0.8197097359911049,"z":-0.048209626
20451984},{"x":0.007122077569764069,"y":0.8196915839281942,"z":-0.048206301050522884}]],"children":[[0.0000659800995981
1003,249,10,52,{"x":-0.09348599711219306,"y":0.7938846371564968,"z":-0.004293256874184179},{"x":-0.09354756656283551,"y
":0.7938643872827872,"z":-0.004280907019719157}],[0.000021999179785524596,280,10,59,{"x":-0.030648603327144478,"y":0.82
3709583627673,"z":-0.036528994688179786},{"x":-0.030646655602272733,"y":0.8236877874267913,"z":-0.03652673727678981}]]}
{"rev":"80a7f47","field":"strength","from":0.001,"to":0.99,"guides":[[0.10325939730596188,32,10,-1,{"x":0.0048480022765
844556,"y":0.7995095522999301,"z":-0.09627935461158879},{"x":-0.03500936709906564,"y":0.8104903396537922,"z":-0.0016573
93378835111}],[0.10312362990136682,32,9,-1,{"x":0.008270396363144134,"y":0.8047652442307716,"z":-0.08010350641665587},{
"x":-0.03192530636955198,"y":0.8151505944094892,"z":0.014294232049497107}]],"children":[[0.04600917006800406,158,10,33,
{"x":0.005776574019961582,"y":0.8249804057360123,"z":-0.0035173939865494105},{"x":-0.0002485868473241222,"y":0.79086600
6760921,"z":-0.03379525635228027}],[0.027334256504289067,158,9,33,{"x":-0.002489222389880565,"y":0.8185370273401135,"z"
:-0.013309684579953482},{"x":-0.001801460898663168,"y":0.7921200984665947,"z":-0.020297848263276755}]]}
{"rev":"80a7f47","field":"strength","from":0.99,"to":0.999999999,"guides":[[0.00029754646960769815,32,9,-1,{"x":-0.0319
2530636955198,"y":0.8151505944094892,"z":0.014294232049497107},{"x":-0.03175921747227329,"y":0.8151043997339725,"z":0.0
14536748918458135}],[0.00027378240363202237,32,10,-1,{"x":-0.03500936709906564,"y":0.8104903396537922,"z":-0.0016573933
78835111},{"x":-0.03485612402695021,"y":0.810537269827885,"z":-0.0014354228309086392}]],"children":[[0.0061281527620050
37,174,7,36,{"x":-0.06335206485721298,"y":0.7971325602752547,"z":-0.03769058948958942},{"x":-0.057410449052757315,"y":0
.7979222030962946,"z":-0.038966490003694176}],[0.006127284642672264,174,8,36,{"x":-0.06126476110153247,"y":0.7951768566
125146,"z":-0.0551215081336297},{"x":-0.0553183182633733,"y":0.7959387271402524,"z":-0.056387599743189375}]]}
{"rev":"80a7f47","field":"strength","from":0.999999999,"to":1,"guides":[[0.00004208685866767758,59,10,-1,{"x":-0.032508
22688916066,"y":0.8027469060502932,"z":-0.026506941311378387},{"x":-0.03250352554164303,"y":0.8027069656966109,"z":-0.0
26494532880705374}],[0.000018499105060987234,36,8,-1,{"x":-0.04775832318886874,"y":0.7975302938391856,"z":-0.0535261897
7984795},{"x":-0.0477623337283478,"y":0.797512654564005,"z":-0.05352231829018028}]],"children":[[0.00004642482370989277
,174,8,36,{"x":-0.0553183182633733,"y":0.7959387271402524,"z":-0.056387599743189375},{"x":-0.055281704905996765,"y":0.7
959108496450877,"z":-0.05638147017701728}],[0.000046424822767134,174,9,36,{"x":-0.056402870536286245,"y":0.792956175459
6768,"z":-0.07359960862124887},{"x":-0.056366257179116336,"y":0.7929282979659368,"z":-0.07359347905450361}]]}
{"rev":"5e7081d","field":"jitter","from":0.24999999,"to":0.25,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[5.01284078673866e-9,158,9,33,{"x":-0.0016932532268855327,"y":0.808577414
7957578,"z":-0.014681598780540202},{"x":-0.001693253396341172,"y":0.8085774196692631,"z":-0.014681597619160006}],[2.455
492379127315e-9,159,10,33,{"x":-0.009614405704856967,"y":0.8115497969297771,"z":-0.012695037690365079},{"x":-0.00961440
5964518269,"y":0.8115497989409142,"z":-0.012695036305682205}]]}
{"rev":"5e7081d","field":"jitter","from":0.25,"to":0.25000001,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[5.012841713272698e-9,158,9,33,{"x":-0.001693253396341172,"y":0.808577419
6692631,"z":-0.014681597619160006},{"x":-0.0016932535657970473,"y":0.8085774245427693,"z":-0.014681596457779571}],[2.45
5492236088191e-9,159,10,33,{"x":-0.009614405964518269,"y":0.8115497989409142,"z":-0.012695036305682205},{"x":-0.0096144
06224179558,"y":0.811549800952051,"z":-0.01269503492099926}]]}
{"rev":"5e7081d","field":"jitter","from":0.25000001,"to":0.29,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[0.009019313073191159,158,9,33,{"x":-0.0016932535657970473,"y":0.80857742
45427693,"z":-0.014681596457779571},{"x":-0.001828451331531249,"y":0.8156034716579776,"z":-0.009027890433298862}],[0.00
8993882782518114,159,10,33,{"x":-0.009614406224179558,"y":0.811549800952051,"z":-0.01269503492099926},{"x":-0.010098316
437730386,"y":0.8186486765229009,"z":-0.0071939692023872855}]]}
{"rev":"5e7081d","field":"jitter","from":0.29,"to":0.29000001,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[2.0829145713474914e-9,159,10,33,{"x":-0.010098316437730386,"y":0.8186486
765229009,"z":-0.0071939692023872855},{"x":-0.010098316527425938,"y":0.8186486780557636,"z":-0.007193967794971326}],[1.
8547363542363958e-9,320,10,68,{"x":-0.10408083745993107,"y":0.7858869657732425,"z":0.049607387894155704},{"x":-0.104080
83710693773,"y":0.7858869652044097,"z":0.04960738962385855}]]}
{"rev":"5e7081d","field":"jitter","from":0.29000001,"to":0.62,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[0.060634818272004676,320,10,68,{"x":-0.10408083710693773,"y":0.785886965
2044097,"z":0.04960738962385855},{"x":-0.10090840186562415,"y":0.764977170882521,"z":0.10643429648086614}],[0.058519945
417524026,250,10,52,{"x":-0.08110535053607089,"y":0.8024925693175677,"z":0.018766191804649893},{"x":-0.0796084603502701
,"y":0.7862983968812318,"z":0.07498088837542098}]]}
{"rev":"5e7081d","field":"jitter","from":0.62,"to":0.62000001,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[1.8547363781183163e-9,320,10,68,{"x":-0.10090840186562415,"y":0.76497717
0882521,"z":0.10643429648086614},{"x":-0.10090840191648208,"y":0.7649771699288768,"z":0.10643429807084195}],[1.82094269
02934952e-9,250,10,52,{"x":-0.0796084603502701,"y":0.7862983968812318,"z":0.07498088837542098},{"x":-0.0796084601057525
1,"y":0.786298395373307,"z":0.07498088936648419}]]}
{"rev":"80a7f47","field":"jitter","from":0.24999999,"to":0.25,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[1.587843043726671e-9,320,10,68,{"x":-0.10188829150398086,"y":0.773514475
0272696,"z":0.03160823890807431},{"x":-0.10188829128564254,"y":0.773514474064904,"z":0.0316082401520303}],[1.5678854522
155944e-9,401,10,87,{"x":0.007122786400294964,"y":0.7803239784340864,"z":0.0822946503770927},{"x":0.007122786232087549,
"y":0.7803239773046502,"z":0.08229465145149714}]]}
{"rev":"80a7f47","field":"jitter","from":0.25,"to":0.25000001,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[1.5878431218876688e-9,320,10,68,{"x":-0.10188829128564254,"y":0.77351447
4064904,"z":0.0316082401520303},{"x":-0.10188829106730422,"y":0.7735144731025384,"z":0.03160824139598631}],[1.567885442
2404776e-9,401,10,87,{"x":0.007122786232087549,"y":0.7803239773046502,"z":0.08229465145149714},{"x":0.00712278606388013
8,"y":0.780323976175214,"z":0.08229465252590157}]]}
{"rev":"80a7f47","field":"jitter","from":0.25000001,"to":0.29,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[0.024673955324116023,671,10,162,{"x":0.2830497970750366,"y":0.4473487470
190575,"z":-0.028229208018865207},{"x":0.28173275833546824,"y":0.4445720104289019,"z":-0.003747394070469952}],[0.019057
995576379463,671,9,162,{"x":0.2830395695518311,"y":0.44752346090591594,"z":-0.02529957589413552},{"x":0.281958163708060
87,"y":0.4454135061089159,"z":-0.00638963545147481}]]}
{"rev":"80a7f47","field":"jitter","from":0.29,"to":0.29000001,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[1.587843123795951e-9,320,10,68,{"x":-0.10101493799385577,"y":0.769665011
6708205,"z":0.03658406416306381},{"x":-0.10101493777551744,"y":0.7696650107084548,"z":0.03658406540701982}],[1.56788543
2730627e-9,401,10,87,{"x":0.006449956582267593,"y":0.7758062324493413,"z":0.08659226917773348},{"x":0.00644995641406018
3,"y":0.7758062313199051,"z":0.08659227025213789}]]}
{"rev":"80a7f47","field":"jitter","from":0.29000001,"to":0.62,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[0.05239882066087101,320,10,68,{"x":-0.10101493777551744,"y":0.7696650107
084548,"z":0.03658406540701982},{"x":-0.09380977333661485,"y":0.7379069469196315,"z":0.07763461225409028}],[0.051740218
20783046,401,10,87,{"x":0.006449956414060183,"y":0.7758062313199051,"z":0.08659227025213789},{"x":0.0008991119712529591
,"y":0.7385348373930429,"z":0.12204761541918326}]]}
{"rev":"80a7f47","field":"jitter","from":0.62,"to":0.62000001,"guides":[[0,0,0,-1,{"x":-0.005923319440557063,"y":0.7492
139284532439,"z":-0.0362168770100491},{"x":-0.005923319440557063,"y":0.7492139284532439,"z":-0.0362168770100491}],[0,0,
1,-1,{"x":-0.009529937107465913,"y":0.754515338579212,"z":-0.046736927211813},{"x":-0.009529937107465913,"y":0.75451533
8579212,"z":-0.046736927211813}]],"children":[[1.5878430545988778e-9,320,10,68,{"x":-0.09380977333661485,"y":0.73790694
69196315,"z":0.07763461225409028},{"x":-0.09380977311827653,"y":0.737906945957266,"z":0.07763461349804629}],[1.56788545
20527515e-9,401,10,87,{"x":0.0008991119712529591,"y":0.7385348373930429,"z":0.12204761541918326},{"x":0.000899111803045
5456,"y":0.7385348362636067,"z":0.1220476164935877}]]}
{"rev":"5e7081d","field":"margin","from":0.00999999,"to":0.01,"guides":[[1.3081561963882165e-8,224,10,-1,{"x":-0.291613
44610477935,"y":0.43337843542015203,"z":-0.048397175793629406},{"x":-0.2916134579658447,"y":0.4333784409254156,"z":-0.0
48397176160324185}],[1.273475661104753e-8,175,0,-1,{"x":0.2790222841609125,"y":0.43359188946379823,"z":-0.0631345182008
4044},{"x":0.2790222901371504,"y":0.4335918971927822,"z":-0.06313452636915812}]],"children":[[1.3137328306072747e-8,712
,0,175,{"x":0.27217181192453993,"y":0.395916522373873,"z":-0.08117301505032413},{"x":0.27217181626108766,"y":0.39591652
31217949,"z":-0.08117302742870697}],[1.3137311207406825e-8,712,1,175,{"x":0.2710434407955769,"y":0.39274809300158375,"z
":-0.08213599267064099},{"x":0.27104344513210415,"y":0.39274809374950764,"z":-0.08213600504901274}]]}
{"rev":"5e7081d","field":"margin","from":0.01,"to":0.01000001,"guides":[[1.3081560042969948e-8,224,10,-1,{"x":-0.291613
4579658447,"y":0.4333784409254156,"z":-0.048397176160324185},{"x":-0.2916134698269076,"y":0.4333784464306797,"z":-0.048
39717652702194}],[1.2734756697274526e-8,175,0,-1,{"x":0.2790222901371504,"y":0.4335918971927822,"z":-0.0631345263691581
2},{"x":0.2790222961133895,"y":0.433591904921765,"z":-0.06313453453747608}]],"children":[[1.3137329027952535e-8,712,0,1
75,{"x":0.27217181626108766,"y":0.3959165231217949,"z":-0.08117302742870697},{"x":0.272171820597636,"y":0.3959165238697
166,"z":-0.08117303980709037}],[1.3137311916210011e-8,712,1,175,{"x":0.27104344513210415,"y":0.39274809374950764,"z":-0
.08213600504901274},{"x":0.271043449468632,"y":0.39274809449743125,"z":-0.08213601742738504}]]}
{"rev":"80a7f47","field":"margin","from":0.00999999,"to":0.01,"guides":[[1.5469107420022548e-7,32,9,-1,{"x":-0.03175958
5782370946,"y":0.81510378222358,"z":0.014535434462984009},{"x":-0.03175951669940128,"y":0.8151037227863676,"z":0.014535
559459342002}],[1.4123163052763552e-7,162,9,-1,{"x":0.2823427493039301,"y":0.44774277545008245,"z":-0.03115940944524538
8},{"x":0.2823426805137371,"y":0.44774289126950895,"z":-0.031159451873340526}]],"children":[[9.154190950128949e-8,712,5
,175,{"x":0.26865546454743566,"y":0.3845063852967994,"z":-0.08514897030265269},{"x":0.26865548445688897,"y":0.384506376
93439405,"z":-0.0851488813442071}],[9.154190950128949e-8,712,6,175,{"x":0.267730138933963,"y":0.3828741910666299,"z":-0
.08574469264230927},{"x":0.26773015884341633,"y":0.3828741827042245,"z":-0.08574460368386369}]]}
{"rev":"80a7f47","field":"margin","from":0.01,"to":0.01000001,"guides":[[2.4574406461137944e-7,162,10,-1,{"x":0.2820689
989310333,"y":0.44738631500594284,"z":-0.034640388285878294},{"x":0.2820691563800997,"y":0.4473861271984203,"z":-0.0346
4037016762058}],[1.9546414514042145e-7,162,9,-1,{"x":0.2823426805137371,"y":0.44774289126950895,"z":-0.0311594518733405
26},{"x":0.28234281199738803,"y":0.44774274748712894,"z":-0.03115943622377889}]],"children":[[9.869739123081551e-8,152,
7,32,{"x":0.0048897262248539675,"y":0.7997756480771885,"z":-0.06331757823727216},{"x":0.004889634212128234,"y":0.799775
6747152595,"z":-0.0633176020121857}],[8.493100000324409e-8,858,9,224,{"x":-0.2808354050627306,"y":0.44754248266241087,"
z":-0.039156225663195356},{"x":-0.2808354265306556,"y":0.4475425646552168,"z":-0.03915623110219647}]]}
(node:29272) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command '$PSVersionTable; Get-Command pwsh 
-ErrorAction SilentlyContinue; git show 80a7f47:tools/parity/v2-mirror/Program.cs | Select-Object -First 95; git 
ls-tree -r --name-only 80a7f47 | Select-String -Pattern '"'preset.*\\.json|\\.codex|AGENTS'" in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 1678ms:

Name                           Value                                                                                   
----                           -----                                                                                   
PSVersion                      5.1.26100.10068                                                                         
PSEdition                      Desktop                                                                                 
PSCompatibleVersions           {1.0, 2.0, 3.0, 4.0...}                                                                 
BuildVersion                   10.0.26100.10068                                                                        
CLRVersion                     4.0.30319.42000                                                                         
WSManStackVersion              3.0                                                                                     
PSRemotingProtocolVersion      2.3                                                                                     
SerializationVersion           1.1.0.1                                                                                 
using System.Text.Json;
using System.Text.Json.Serialization;
using AetherStrand.V2;
using UnityEngine;

var jsonOptions = new JsonSerializerOptions
{
    IncludeFields = true,
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    PropertyNameCaseInsensitive = true,
    NumberHandling = JsonNumberHandling.AllowNamedFloatingPointLiterals
};

var preset = AetherStrandPresetV2Json.FromJson(File.ReadAllText(args[0]));
var cards = JsonSerializer.Deserialize<RibbonCardInput[]>(Console.In.ReadToEnd(), jsonOptions);
var surface = preset.UseCustomScalpSurface ? preset.ScalpSurface : ScalpSurfaceConfig.DefaultWebBust();
var roots = AetherStrandUniversalCompiler.SampleGuideRootsBridson(preset, surface);
var stageGuides = AetherStrandUniversalCompiler.GenerateBaseGuides(preset, surface);
var basePoints = stageGuides.SelectMany(guide => guide.Points).ToArray();
AetherStrandUniversalCompiler.ApplyModifierStack(stageGuides, preset.Modifiers, preset.Seed);
var modifiedPoints = stageGuides.SelectMany(guide => guide.Points).ToArray();
var shellPoints = stageGuides.SelectMany(guide => AetherStrandScalpFields.ClampSplineToGuideShell(
    guide.Points, surface, preset.GuideShell, out _, true));
var result = AetherStrandUniversalCompiler.Compile(preset);
var guideFrames = result.Guides.Select(guide =>
{
    var scalpNormals = guide.Points.Select(point =>
    {
        var uv = AetherStrandScalpFields.WorldToScalpUv(point, surface);
        return AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface).Normal;
    }).ToArray();
    return AetherStrandRibbonGeometry.ComputeBishopFrames(
        guide.Points, guide.RootScalpNormal, preset.RibbonStyle.ScalpAlignBias, scalpNormals);
});

var fixtureMesh = AetherStrandRibbonGeometry.BuildRibbonMesh(cards);
AetherStrandDomeNormals.ApplySmoothDomeDualNormals(fixtureMesh, DomeNormalConfig.Default());
AetherStrandMeshSchema.Validate(fixtureMesh, out var fixtureErrors);
var head = HeadSdfConfig.DefaultWebBust();
var pushFixtures = new[]
{
    (points: new[] { new Vector3(0.29f, 0.415f, -0.066f), new Vector3(0.249f, 0.373f, -0.021f) }, margin: 0.008f),
    (points: new[] { new Vector3(0.0485f, 0.7257f, -0.1268f), new Vector3(0.0408f, 0.7098f, -0.1359f) }, margin: 0.01f)
}.Select(input =>
{
    var points = AetherStrandHeadSdf.PushSplineOutside(input.points, head, input.margin);
    return new { points, distance = AetherStrandHeadSdf.EvalDistance(points[1], head) };
});
Console.WriteLine(JsonSerializer.Serialize(new
{
    roots,
    weightedArea = AetherStrandUniversalCompiler.EstimateWeightedScalpArea(preset, surface),
    basePoints,
    modifiedPoints,
    shellPoints,
    result.Guides,
    guideFrames,
    result.Stats,
    result.Mesh,
    fixture = new
    {
        frames = cards.Select(c => AetherStrandRibbonGeometry.ComputeBishopFrames(
            c.Points, c.RootScalpNormal, c.ScalpAlignBias, c.PointScalpNormals)),
        mesh = fixtureMesh,
        push = pushFixtures,
        validationErrors = fixtureErrors
    }
}, jsonOptions));

IgnoreCase : True
LineNumber : 1085
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/ExportedLook.json
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1086
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/ExportedLook.json.meta
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1087
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/LongCascade.json
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1088
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/LongCascade.json.meta
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1089
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/PartedShag.json
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1090
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/PartedShag.json.meta
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1091
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/PresetGeometry.json
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1092
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/PresetGeometry.json.meta
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1093
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/SmokySpiky.json
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1094
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/SmokySpiky.json.meta
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1095
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/SpikyCrown.json
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1096
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/SpikyCrown.json.meta
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1098
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1099
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json.meta
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1100
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/WolfCut.json
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}


IgnoreCase : True
LineNumber : 1101
Line       : unity-plugin/com.aetherstrand.sculptedhair/Presets/WolfCut.json.meta
Filename   : InputStream
Path       : InputStream
Pattern    : preset.*\.json|\.codex|AGENTS
Context    : 
Matches    : {0}




exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', (rev==='dense'?'80a7f47':rev)+':'+file], { encoding:'utf8' });
const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='dense'?s.replaceAll('128','16384'):s;
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(alter(u.hostname,u.pathname.slice(1),read(u.hostname,u.pathname.s
lice(1))).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').
map(s=>s.trim()).filter(k=>k&&"'!/''^(?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalCon
fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['80a7f47','dense'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const q=structuredClone(p);
q.seed=99;
const [u,s,h]=modules[0], [, ,dense]=modules[1];
const surface=s.defaultWebBustScalpSurface(), cfg=h.defaultWebBustHeadSdf();
const shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
const guides=u.generateBaseGuides(q,surface);
u.applyModifierStack(guides,q.modifiers,q.seed);
const 
children=u.generateChildCards(q,surface,guides,pts=>s.clampSplineToGuideShell(pts,surface,q.guideShell,true).points);
const all=guides.concat(children);
for(let i=0;i<all.length;i++){
 let pts=all[i].parentIndex<0?s.clampSplineToGuideShell(all[i].points,surface,q.guideShell,true).points:all[i].points;
 let r=h.pushSplineOutsideHeadSdf(pts,cfg,.01,4,true,false,shell,1);
 if(r.slice(1).some(pt=>shell(pt)>1e-5)){
  const alt=dense.pushSplineOutsideHeadSdf(pts,cfg,.01,4,true,false,shell,1);
  console.log(i,all[i].parentIndex,r.slice(1).map(shell),alt.slice(1).map(shell),r.map((pt,j)=>dist(pt,alt[j])));
 }
}
const root=vec(0,.77,-.015), tip=vec(0,.79,-.015), side=vec(Math.sqrt(3)*.01,.78,-.015);
console.log({root: h.evalHeadSdfDistance(root,cfg),side:h.evalHeadSdfDistance(side,cfg), dir:[root,tip], 
result:h.pushSplineOutsideHeadSdf([root,tip],cfg,.008,3,true,true,pt=>Math.max(0,pt.y-.78)), 
original:tip,sideLength:dist(root,side)});

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 231ms:
file:///C:/Dev/scratch/AetherStrand-v2/[eval1]:64
const root=vec(0,.77,-.015), tip=vec(0,.79,-.015), side=vec(Math.sqrt(3)*.01,.78,-.015);
      ^

SyntaxError: Identifier 'root' has already been declared
    at compileSourceTextModule (node:internal/modules/esm/utils:354:16)
    at ModuleLoader.createModuleWrap (node:internal/modules/esm/loader:213:12)
    at ModuleLoader.eval (node:internal/modules/esm/loader:251:23)
    at node:internal/process/execution:79:24
    at asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:101:11)
    at Object.runEntryPointWithESMLoader (node:internal/modules/run_main:123:19)
    at evalModuleEntryPoint (node:internal/process/execution:78:47)
    at node:internal/main/eval_stdin:34:5
    at Socket.<anonymous> (node:internal/process/execution:237:5)
    at Socket.emit (node:events:521:24)

Node.js v26.3.0

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', (rev==='dense'?'80a7f47':rev)+':'+file], { encoding:'utf8' });
const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='dense'?s.replaceAll('128','16384'):s;
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(alter(u.hostname,u.pathname.slice(1),read(u.hostname,u.pathname.s
lice(1))).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').
map(s=>s.trim()).filter(k=>k&&"'!/''^(?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalCon
fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['80a7f47','dense'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const q=structuredClone(p);
q.seed=99;
const [u,s,h]=modules[0], [, ,dense]=modules[1];
const surface=s.defaultWebBustScalpSurface(), cfg=h.defaultWebBustHeadSdf();
const shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
const guides=u.generateBaseGuides(q,surface);
u.applyModifierStack(guides,q.modifiers,q.seed);
const 
children=u.generateChildCards(q,surface,guides,pts=>s.clampSplineToGuideShell(pts,surface,q.guideShell,true).points);
const all=guides.concat(children);
for(let i=0;i<all.length;i++){
 let pts=all[i].parentIndex<0?s.clampSplineToGuideShell(all[i].points,surface,q.guideShell,true).points:all[i].points;
 let r=h.pushSplineOutsideHeadSdf(pts,cfg,.01,4,true,false,shell,1);
 if(r.slice(1).some(pt=>shell(pt)>1e-5)){
  const alt=dense.pushSplineOutsideHeadSdf(pts,cfg,.01,4,true,false,shell,1);
  console.log(i,all[i].parentIndex,r.slice(1).map(shell),alt.slice(1).map(shell),r.map((pt,j)=>dist(pt,alt[j])));
 }
}
const b=vec(0,.77,-.015), tip=vec(0,.79,-.015), side=vec(Math.sqrt(3)*.01,.78,-.015);
console.log({root: h.evalHeadSdfDistance(b,cfg),side:h.evalHeadSdfDistance(side,cfg), 
result:h.pushSplineOutsideHeadSdf([b,tip],cfg,.008,3,true,true,pt=>Math.max(0,pt.y-.78)), 
original:tip,sideLength:dist(b,side)});

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 1006ms:
199 -1 [ 0, 0, 0, 0, 0, 0, 0, 0, 0.0016980248560157472, 0.002418766941736532 ] [
  0, 0, 0, 0, 0,
  0, 0, 0, 0, 0
] [
  0,
  0,
  0.00018566590527427677,
  0.0002036561715406865,
  0.0004017194059620538,
  0.000601833189430614,
  0.0005843563148985843,
  0.0003712887108926752,
  0.0008751041217023252,
  0.004037340446291229,
  0.004774184548178798
]
819 130 [
  9.79403422866204e-7,
  9.478408727683907e-7,
  0,
  0,
  0.0015363744975533285,
  0.0027207553798310018,
  0.004031782757085503,
  0.005257167231052507,
  0.00643779278023069,
  0.0074414858045695476
] [
  9.79403422866204e-7,
  9.469313932176926e-7,
  0,
  0,
  0,
  0,
  9.804806608837424e-7,
  0,
  0,
  0
] [
  0,
  0,
  0.0004161375512349965,
  0.0004161375512349965,
  0.0006199546634647754,
  0.003057999289216465,
  0.004571762224157613,
  0.006201868936053236,
  0.007756926128139869,
  0.00924156289703551,
  0.010500375748762229
]
{
  root: 0.030000000000000054,
  side: 0.040538413562704385,
  result: [ { x: 0, y: 0.77, z: -0.015 }, { x: 0, y: 0.75, z: -0.015 } ],
  original: { x: 0, y: 0.79, z: -0.015 },
  sideLength: 0.020000000000000004
}
(node:2696) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git grep -n -E 
'compileHairPresetV2\\(|UniversalCompiler.Compile\\(|clampStrength' 80a7f47 -- src unity-plugin | Select-Object -First 
100; git show 80a7f47:src/v2/scalpFields.ts | Select-Object -Skip 65 -First 36; git show 
80a7f47:tools/parity/v2-mirror/compare.mjs | Select-Object -Skip 177 -First 100" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 318ms:
80a7f47:src/v2/scalpFields.ts:78:  clampStrength: number;
80a7f47:src/v2/scalpFields.ts:322:    clampStrength: shell.clampStrength,
80a7f47:src/v2/scalpFields.ts:352:  const strength = clamp01(strengthOverride ?? shell.clampStrength);
80a7f47:src/v2/universalCompiler.ts:1030:export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
80a7f47:src/v2/universalCompiler.ts:1061:  const shellExcess = preset.guideShell.clampStrength > 0
80a7f47:src/v2/universalCompiler.ts:1087:      preset.guideShell.clampStrength
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json:1469:    "clampStrength": 1.0
  clumpDensity: number;
  follicleMask: number;
}

export interface GuideShellGrid {
  /** Grid columns along u (periodic wrap) */
  width: number;
  /** Grid rows along v (clamped) */
  height: number;
  /** Smooth macro radial offset height above scalp surface (meters / web units); length = width * height */
  maxOffset: number[];
  /** Default clamp/shrink-wrap strength in [0, 1] (1 = hard clamp inside shell) */
  clampStrength: number;
}

export interface GuideShellClampResult {
  point: Vec3;
  clamped: boolean;
  excess: number;
}

export function defaultWebBustScalpSurface(): ScalpSurfaceConfig {
  return {
    center: { x: 0.0, y: 0.445, z: -0.015 },
    radii: { x: 0.265, y: 0.295, z: 0.300 },
    phiMin: -0.18 * Math.PI,
    phiMax: 0.485 * Math.PI,
  };
}

function clamp01(v: number): number {
  return v < 0.0 ? 0.0 : v > 1.0 ? 1.0 : v;
}

function wrap01(v: number): number {
  const m = v - Math.floor(v);
    i === j ? min : Math.min(min, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)), Infinity));
  const mean = gaps.reduce((sum, x) => sum + x, 0) / gaps.length;
  return { min: Math.min(...gaps), mean, max: Math.max(...gaps),
    cv: Math.sqrt(gaps.reduce((sum, x) => sum + (x - mean) ** 2, 0) / gaps.length) / mean };
}

function validate(field, tsErrors, csErrors) {
  for (const [language, errors] of [["TS", tsErrors], ["C#", csErrors]]) {
    if (!errors.length) continue;
    failures.push(`${field} ${language} validation`);
    console.log(`FAIL ${field} ${language} validation: ${errors.join("; ")}`);
  }
}

const cs = await runCSharp();
const surface = (preset.useCustomScalpSurface ?? (preset.scalpSurface != null)) && preset.scalpSurface != null
  ? preset.scalpSurface : defaultWebBustScalpSurface();
const ts = compileHairPresetV2(preset);
const tsRoots = sampleGuideRootsBridson(preset, surface);
console.log(`Preset ${preset.presetId} (seed ${preset.seed})`);
console.log(`Float32 epsilon budget ${epsilon.toExponential(4)}; counts, topology and IDs exact.`);
console.log(`Bridson roots TS=${tsRoots.length} C#=${cs.roots.length} (ordered comparison)`);
compare("roots.count", [tsRoots.length], [cs.roots.length], { exact: true });
compare("roots.weightedArea", [estimateWeightedScalpArea(preset, surface)], [cs.weightedArea]);
for (const key of ["u", "v", "radius"]) compare(`roots.${key}`, components(tsRoots, key), components(cs.roots, key));
compareVectors("roots.position", components(tsRoots, "position"), components(cs.roots, "position"));
console.log("Nearest-neighbor spacing (min/mean/max in preset units, cv = stddev / mean)");
const tsSpacing = spacing(tsRoots), csSpacing = spacing(cs.roots);
console.log("  TS", JSON.stringify(tsSpacing));
console.log("  C#", JSON.stringify(csSpacing));
for (const key of Object.keys(tsSpacing)) {
  compare(`roots.spacing.${key}`, [tsSpacing[key]], key in csSpacing ? [csSpacing[key]] : []);
}

console.log("\nEnd-to-end compiler (by emitted order)");
const stageGuides = generateBaseGuides(preset, surface);
compareVectors("stage.basePoints", stageGuides.flatMap(g => g.points), cs.basePoints);
applyModifierStack(stageGuides, preset.modifiers, preset.seed);
compareVectors("stage.modifiedPoints", stageGuides.flatMap(g => g.points), cs.modifiedPoints);
const shellPoints = stageGuides.flatMap(g => clampSplineToGuideShell(g.points, surface, preset.guideShell, 
true).points);
compareVectors("stage.shellPoints", shellPoints, cs.shellPoints);
for (const key of ["guideCount", "vertexCount", "triangleCount", "shellClampedPoints", "sdfPushedPoints",
  "minControlPointSdf", "minVertexSdf", "maxBishopNormalStepDeg"]) {
  if (key.startsWith("min") && ts.stats[key] === Infinity && cs.stats[key] === "Infinity") {
    console.log(`     compile.stats.${key} has no samples in either runtime`);
    continue;
  }
  compare(`compile.stats.${key}`, [ts.stats[key]], [cs.stats[key]], {
    exact: key.endsWith("Count") || key.endsWith("Points"), angle: key.endsWith("Deg")
  });
}
console.log(`  Compiler max Bishop normal step (degrees) TS=${ts.stats.maxBishopNormalStepDeg} 
C#=${cs.stats.maxBishopNormalStepDeg}`);
compareVectors("compile.guide.rootUv", components(ts.guides, "rootUv"), components(cs.guides, "rootUv"), ["x", "y"]);
compareVectors("compile.guide.rootNormal", components(ts.guides, "rootScalpNormal"), components(cs.guides, 
"rootScalpNormal"));
for (const key of ["seed", "targetLength", "clumpDensity"]) {
  compare(`compile.guide.${key}`, components(ts.guides, key), components(cs.guides, key));
}
compareVectors("compile.guide.points", ts.guides.flatMap(g => g.points), cs.guides.flatMap(g => g.points));

const frames = ts.guides.map(g => {
  const scalpNormals = g.points.map(p => {
    const uv = worldToScalpUv(p, surface);
    return evalScalpSurface(uv.x, uv.y, surface).normal;
  });
  return computeBishopFrames(g.points, g.rootScalpNormal, preset.ribbonStyle.scalpAlignBias, scalpNormals);
});
compareFrames("compile.frames", frames, cs.guideFrames);
compareMesh("compile.mesh", ts.mesh, cs.mesh);
validate("compile", ts.stats.validationErrors, cs.stats.validationErrors);

console.log("\nShared ribbon input (all cross sections, same curves in both runtimes)");
const head = defaultWebBustHeadSdf();
for (const [i, { points, margin }] of [
  { points: [vec(0.29, 0.415, -0.066), vec(0.249, 0.373, -0.021)], margin: 0.008 },
  { points: [vec(0.0485, 0.7257, -0.1268), vec(0.0408, 0.7098, -0.1359)], margin: 0.01 },
].entries()) {
  // Both mirrors start with exactly the same float32 inputs.
  const input = points.map(p => vec(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z)));
  const output = pushSplineOutsideHeadSdf(input, head, Math.fround(margin));
  const field = `fixture.push[${i}]`;
  const length = ([a, b]) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  compareVectors(field, output, cs.fixture.push[i].points);
  compare(`${field}.restLength`, [length(input), length(input)], [length(output), length(cs.fixture.push[i].points)]);
  const distances = [evalHeadSdfDistance(output[1], head), cs.fixture.push[i].distance];
  if (distances.some(d => !Number.isFinite(d) || d < margin - epsilon)) {
    failures.push(`${field}.clearance`);
    console.log(`FAIL ${field}.clearance TS=${distances[0]} C#=${distances[1]}`);
  }
}
const fixtureFrames = fixtureCards.map(c =>
  computeBishopFrames(c.points, c.rootScalpNormal, c.scalpAlignBias, c.pointScalpNormals));
const fixtureMesh = buildRibbonMesh(fixtureCards);
applySmoothDomeDualNormals(fixtureMesh, defaultDomeNormalConfig());
compareFrames("fixture.frames", fixtureFrames, cs.fixture.frames);
const tsStep = maxStep(fixtureFrames), csStep = maxStep(cs.fixture.frames);
compare("fixture.maxBishopStepDeg", [tsStep], [csStep], { angle: true });
console.log(`  Fixture max Bishop normal step (degrees) TS=${tsStep} C#=${csStep}`);
compareMesh("fixture.mesh", fixtureMesh, cs.fixture.mesh);
validate("fixture", validateCompiledMesh(fixtureMesh).errors, cs.fixture.validationErrors);


exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', (rev==='candidate'?'80a7f47':rev)+':'+file], { 
encoding:'utf8' });
const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='candidate'
?s.replaceAll('if (priority < 4 &&','if (rank(dir) < 4 &&').replaceAll('if (priority < 4) {','if (rank(dir) < 4) {')
.replace('if (rank(mid) >= priority) best = mid; else bad = mid;', 'if (rank(mid) >= priority) best = mid; else bad = 
mid;')
:s;
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(alter(u.hostname,u.pathname.slice(1),read(u.hostname,u.pathname.s
lice(1))).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').
map(s=>s.trim()).filter(k=>k&&"'!/''^(?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalCon
fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47','candidate'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const guideIndex=32;
const [u,s,h]=modules[1];
const surface=s.defaultWebBustScalpSurface(), cfg=h.defaultWebBustHeadSdf();
const shell=pt=>s.clampPointToGuideShell(pt,surface,p.guideShell).excess;
const guides=u.generateBaseGuides(p,surface);
u.applyModifierStack(guides,p.modifiers,p.seed);
const pts=s.clampSplineToGuideShell(guides[guideIndex].points,surface,p.guideShell,true).points;
const records=modules.map(([,,m])=>m.pushSplineOutsideHeadSdf(pts,cfg,.01,4,true,false,shell,1));
for(let i=0;i<pts.length;i++){
 let tgt=i?delta(pts[i-1],pts[i]):null;
 let ranking=records.map(r=>({sdf:h.evalHeadSdfDistance(r[i],cfg),ex:shell(r[i]),err:dist(r[i],pts[i]),theta:i?Math.aco
s(Math.min(1,Math.max(-1,dot(tgt,delta(r[i-1],r[i]))/dist(pts[i-1],pts[i])/dist(r[i-1],r[i]))))*180/Math.PI:null}));
 console.log(i,pts[i],ranking);
}

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 1013ms:
0 {
  x: 0.010754301442742455,
  y: 0.7434437816086914,
  z: 0.03681072040727872
} [
  {
    sdf: 0.009999999999999964,
    ex: 0,
    err: 0.002000019609134342,
    theta: null
  },
  {
    sdf: 0.009999999999999964,
    ex: 0,
    err: 0.002000019609134342,
    theta: null
  },
  {
    sdf: 0.009999999999999964,
    ex: 0,
    err: 0.002000019609134342,
    theta: null
  }
]
1 {
  x: 0.012302511242542337,
  y: 0.7591476831138193,
  z: 0.029546692180889074
} [
  {
    sdf: 0.024483675563416532,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.024483675563416532,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.024483675563416532,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  }
]
2 { x: 0.01349121381773408, y: 0.771631654218291, z: 0.0175876575023832 } [
  {
    sdf: 0.03553521327460118,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0.0000012074182697257333
  },
  {
    sdf: 0.03553521327460118,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0.0000012074182697257333
  },
  {
    sdf: 0.03553521327460118,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0.0000012074182697257333
  }
]
3 {
  x: 0.01061197255850625,
  y: 0.7819665008208297,
  z: 0.00401812623329381
} [
  {
    sdf: 0.04467524689641775,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.04467524689641775,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.04467524689641775,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  }
]
4 {
  x: 0.007866833907783751,
  y: 0.7937452905503247,
  z: -0.008410599965812901
} [
  {
    sdf: 0.05588962829874719,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.05588962829874719,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.05588962829874719,
    ex: 0,
    err: 0.002000019609134341,
    theta: 0
  }
]
5 {
  x: 0.006249254602568366,
  y: 0.8029857410242268,
  z: -0.02183904025253998
} [
  {
    sdf: 0.0650795672050825,
    ex: 0.001897871504717763,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.07150746000693174,
    ex: 9.407049626486419e-7,
    err: 0.012452016726564048,
    theta: 39.00419454623824
  },
  {
    sdf: 0.0632570517136991,
    ex: 9.965986201565524e-7,
    err: 0.0023860066534118606,
    theta: 10.854648455971056
  }
]
6 {
  x: 0.008295112009023328,
  y: 0.8022194279760414,
  z: -0.03713795565119187
} [
  {
    sdf: 0.0649489954007425,
    ex: 0.0019489954007425592,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.08506203681374021,
    ex: 7.825982308029555e-7,
    err: 0.03357522993727394,
    theta: 92.32774061738243
  },
  {
    sdf: 0.06300099115045017,
    ex: 9.911504500192958e-7,
    err: 0.002401229653787342,
    theta: 0.7236210107636304
  }
]
7 {
  x: 0.01161817611019637,
  y: 0.8007714689817447,
  z: -0.053352416915044165
} [
  {
    sdf: 0.06492770806308545,
    ex: 0.0019277080630854398,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.08531049159933146,
    ex: 9.88033135543298e-7,
    err: 0.062441682846495865,
    theta: 166.71013063616053
  },
  {
    sdf: 0.06300099452887062,
    ex: 9.945288705487387e-7,
    err: 0.00219693357202153,
    theta: 0.876387353686544
  }
]
8 {
  x: 0.01277447048500023,
  y: 0.79862472828186,
  z: -0.06979379387022387
} [
  {
    sdf: 0.06490187179011885,
    ex: 0.0019018717901189142,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.08340307248125198,
    ex: 9.584183202487884e-7,
    err: 0.09187088218450826,
    theta: 140.99669497618177
  },
  {
    sdf: 0.06300099495312547,
    ex: 9.949531255132316e-7,
    err: 0.00209653023727826,
    theta: 0.4308922053223731
  }
]
9 {
  x: 0.010974403238051066,
  y: 0.7958314434875853,
  z: -0.086258232075586
} [
  {
    sdf: 0.0648717382223869,
    ex: 0.00187173822238694,
    err: 0.002000019609134341,
    theta: 0.0000012074182697257333
  },
  {
    sdf: 0.07784514933725921,
    ex: 0,
    err: 0.11116105753253461,
    theta: 81.76521187119153
  },
  {
    sdf: 0.06300097895574662,
    ex: 9.789557466194365e-7,
    err: 0.0020558142190307558,
    theta: 0.1818242912348982
  }
]
10 {
  x: 0.007696818151998865,
  y: 0.7923240746854865,
  z: -0.10246056970250703
} [
  {
    sdf: 0.06480951751237835,
    ex: 0.0018291902744266147,
    err: 0.002000019609134341,
    theta: 0
  },
  {
    sdf: 0.07273606428758565,
    ex: 9.544434854541484e-7,
    err: 0.11112198920263941,
    theta: 3.730996397689547
  },
  {
    sdf: 0.06295888061548734,
    ex: 9.256909736937713e-7,
    err: 0.002038779710383192,
    theta: 0.13551653338025715
  }
]
(node:32268) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', (rev==='dense'?'80a7f47':rev)+':'+file], { encoding:'utf8' });
const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='dense'?s.replaceAll('128','16384'):s;
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(alter(u.hostname,u.pathname.slice(1),read(u.hostname,u.pathname.s
lice(1))).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').
map(s=>s.trim()).filter(k=>k&&"'!/''^(?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalCon
fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['80a7f47','dense'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const q=structuredClone(p);
q.seed=99;
const [u,s,h]=modules[0], [, ,dense]=modules[1];
const surface=s.defaultWebBustScalpSurface(), cfg=h.defaultWebBustHeadSdf();
const shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
const guides=u.generateBaseGuides(q,surface);
u.applyModifierStack(guides,q.modifiers,q.seed);
const 
children=u.generateChildCards(q,surface,guides,pts=>s.clampSplineToGuideShell(pts,surface,q.guideShell,true).points);
const all=guides.concat(children);

const mag=v=>Math.hypot(v.x,v.y,v.z);
const scale=(a,s)=>vec(a.x*s,a.y*s,a.z*s);
const add=(a,b)=>vec(a.x+b.x,a.y+b.y,a.z+b.z);
const normal=a=>scale(a,1/mag(a));
function search(pivot,previous,rest,d,kmax){
 let best=null, bestD=-100, n=0;
 for(let j=0;j<kmax;j++){
  const y=(2*j+1)/kmax-1, rad=Math.sqrt(1-y*y),angle=j*2.39996323;
  const v=vec(rad*Math.cos(angle),y,rad*Math.sin(angle));
  const pt=add(pivot,scale(v,rest)); 
  if(dot(v,previous)>=0&&shell(pt)<=1e-6&&h.evalHeadSdfDistance(pt,cfg)>=.01){n++;if(dot(v,d)>bestD){best=pt;bestD=dot(
v,d);}}
 }
 return {n,best,bestD,sd:best&&h.evalHeadSdfDistance(best,cfg),e:best&&shell(best)};
}
for(const i of [199,819]){
 const 
pts=all[i].parentIndex<0?s.clampSplineToGuideShell(all[i].points,surface,q.guideShell,true).points:all[i].points;
 const r=h.pushSplineOutsideHeadSdf(pts,cfg,.01,4,true,false,shell,1);
 for(let j=2;j<r.length;j++) if(shell(r[j])>1e-5){
  const rest=dist(pts[j-1],pts[j]);const prev=normal(delta(r[j-2],r[j-1]));const d=normal(delta(pts[j-1],pts[j]));
  console.log(i,j,{e:shell(r[j]),pivot:r[j-1],previous:prev,rest,base:search(r[j-1],prev,rest,d,128),dense:search(r[j-1
],prev,rest,d,16384)});
 }
}

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 883ms:
199 9 {
  e: 0.0016980248560157472,
  pivot: {
    x: -0.2792751491298236,
    y: 0.42287026199361305,
    z: 0.02199047779546463
  },
  previous: {
    x: -0.6374696034781251,
    y: -0.5327865994442572,
    z: -0.5565706999960262
  },
  rest: 0.0034478688020333353,
  base: { n: 0, best: null, bestD: -100, sd: null, e: null },
  dense: {
    n: 95,
    best: {
      x: -0.2794028491811306,
      y: 0.41971048720952303,
      z: 0.023364273736192355
    },
    bestD: 0.3626381508549661,
    sd: 0.010056527450758489,
    e: 0
  }
}
199 10 {
  e: 0.002418766941736532,
  pivot: {
    x: -0.2814915420688138,
    y: 0.4205180604654439,
    z: 0.020789415937395937
  },
  previous: {
    x: -0.6428298367046804,
    y: -0.6822189773526229,
    z: -0.34834906054441317
  },
  rest: 0.003436101035527468,
  base: { n: 0, best: null, bestD: -100, sd: null, e: null },
  dense: { n: 0, best: null, bestD: -100, sd: null, e: null }
}
819 5 {
  e: 0.0015363744975533285,
  pivot: {
    x: -0.28321102855759034,
    y: 0.4473482856753931,
    z: -0.025266792338701563
  },
  previous: {
    x: -0.1798202966366706,
    y: -0.8981893959084729,
    z: -0.40114893742233976
  },
  rest: 0.002243183051996775,
  base: { n: 0, best: null, bestD: -100, sd: null, e: null },
  dense: {
    n: 125,
    best: {
      x: -0.2832198132728282,
      y: 0.4473015983328192,
      z: -0.027509472281445766
    },
    bestD: 0.35984767863123357,
    sd: 0.010040234965599134,
    e: 0
  }
}
819 6 {
  e: 0.0027207553798310018,
  pivot: {
    x: -0.28475195053391444,
    y: 0.4458321430615982,
    z: -0.025865742455390747
  },
  previous: {
    x: -0.6869354576089872,
    y: -0.6758889393557637,
    z: -0.26700902369783674
  },
  rest: 0.0024196295969426507,
  base: { n: 0, best: null, bestD: -100, sd: null, e: null },
  dense: { n: 0, best: null, bestD: -100, sd: null, e: null }
}
819 7 {
  e: 0.004031782757085503,
  pivot: {
    x: -0.28583702164855657,
    y: 0.4447524142572767,
    z: -0.027739619124675215
  },
  previous: {
    x: -0.4484451322686631,
    y: -0.4462372280806121,
    z: -0.7744477384688218
  },
  rest: 0.0026806165618920397,
  base: { n: 0, best: null, bestD: -100, sd: null, e: null },
  dense: { n: 0, best: null, bestD: -100, sd: null, e: null }
}
819 8 {
  e: 0.005257167231052507,
  pivot: {
    x: -0.28702293159732484,
    y: 0.4435386817877295,
    z: -0.029814751948778105
  },
  previous: {
    x: -0.44240193305797715,
    y: -0.45278108283062973,
    z: -0.7741251970174382
  },
  rest: 0.002529463052718374,
  base: { n: 0, best: null, bestD: -100, sd: null, e: null },
  dense: { n: 0, best: null, bestD: -100, sd: null, e: null }
}
819 9 {
  e: 0.00643779278023069,
  pivot: {
    x: -0.288115240909035,
    y: 0.4423669966537411,
    z: -0.03177235192053156
  },
  previous: {
    x: -0.4318344600986711,
    y: -0.4632149628472424,
    z: -0.7739191800606293
  },
  rest: 0.0024870931663863657,
  base: { n: 0, best: null, bestD: -100, sd: null, e: null },
  dense: { n: 0, best: null, bestD: -100, sd: null, e: null }
}
819 10 {
  e: 0.0074414858045695476,
  pivot: {
    x: -0.28915022343822033,
    y: 0.4411844277664942,
    z: -0.033700038204521394
  },
  previous: {
    x: -0.41614143899929174,
    y: -0.4754823434962449,
    z: -0.7750760245104461
  },
  rest: 0.002138908924511281,
  base: { n: 0, best: null, bestD: -100, sd: null, e: null },
  dense: { n: 0, best: null, bestD: -100, sd: null, e: null }
}
(node:31896) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/import\\s*\\{(["'^}
]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').map(s=>s.trim()).filter(k=>k&&"'!/''^(
?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalConfig|ScalpSurfaceConfig|ScalpFieldGrid2
D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
{this.'+k+' = '+k+';}').replace(/export enum (\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+b
ody.replace(/\\/\\/["'^'"\\n]*/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const [u,s,h]=modules[1];const q=structuredClone(p);q.seed=99;
const surface=s.defaultWebBustScalpSurface(); const shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
for(let idx=0;idx<2;idx++){
 const r=modules[idx][0].compileHairPresetV2(q);
 console.log(revs[idx],r.guides[199].points.map(shell),r.children[819-r.guides.length].points.map(shell));
}
const sg=structuredClone(p); sg.guideShell.clampStrength=0;
const no=u.compileHairPresetV2(sg);
sg.guideShell.clampStrength=1e-6; const slight=u.compileHairPresetV2(sg);
console.log('tiny strength ', dist(no.children[158].points[10],slight.children[158].points[10]),dist(no.guides[162].poi
nts[10],slight.guides[162].points[10]));

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 1387ms:
5e7081d [
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0.001510132460536752,
  0.00259953444922021
] [
  0,
  0,
  0.0006033257570885985,
  0.0013703388777008309,
  0.0023160630124963826,
  0.0038019915298419006,
  0.005401964700260237,
  0.006918967790696982,
  0.00809590182930503,
  0.009080185201587695,
  0.009764239926880781
]
80a7f47 [
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0.001698329320807563,
  0.0024190684879691372
] [
  0,
  9.863107142647765e-7,
  9.574100535390817e-7,
  0,
  0,
  0.001536388212591569,
  0.002720749464071401,
  0.004031755654051308,
  0.00525712044856632,
  0.006437727077087764,
  0.0074414396519112865
]
tiny strength  0.03815754189302338 0.01518182014352998
(node:15920) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/import\\s*\\{(["'^}
]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').map(s=>s.trim()).filter(k=>k&&"'!/''^(
?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalConfig|ScalpSurfaceConfig|ScalpFieldGrid2
D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
{this.'+k+' = '+k+';}').replace(/export enum (\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+b
ody.replace(/\\/\\/["'^'"\\n]*/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





import {spawn} from 'node:child_process';
import { createServer } from 'node:net';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const bin='tools/parity/v2-mirror/bin/Debug/net10.0/V2Mirror';
const pdb=readFileSync(bin+'.pdb');
for(const f of ['tools/parity/v2-mirror/Program.cs','unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrand
HeadSdf.cs','unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs']){
 const s=read(revs[1],f);
 console.log('pdb source',f,[s,s.replace(/\\r?\\n/g,'\\r\\n'),'\\uFEFF'+s,'\\uFEFF'+s.replace(/\\r?\\n/g,'\\r\\n')].map
(v=>pdb.includes(createHash('sha256').update(v).digest())));
}
const u=modules[1][0];
const run=async(q)=>{
 const pname='\\\\\\\\.\\\\pipe\\\\aetherstrand-review-'+process.pid+'-'+Math.random().toString().slice(2);
 const server=createServer(c=>{c.end(JSON.stringify(q));});
 await new Promise((ok,err)=>server.on('error',err).listen(pname,ok));
 try{
 const cs=await new Promise((ok,fail)=>{
  const ch=spawn('dotnet',[bin+'.dll',pname],{stdio:['pipe','pipe','inherit']});let buf=[];
  ch.stdout.on('data',d=>buf.push(d));ch.on('error',fail);ch.on('close',code=>code===0?ok(JSON.parse(Buffer.concat(buf)
.toString())):fail(Error('code '+code)));
  ch.stdin.end('[]');
 });
 return cs;
 } finally {server.close();}
};
for(const v of [{},{seed:99},{seed:38},{strength:.001},{seed:115},{seed:96},{strength:.99},{strength:0},{offset:0.015},
{offset:.01},{offset:.02},{offset:.03}]){
 const q=structuredClone(p); if(v.seed"'!==undefined)q.seed=v.seed;
 if(v.strength!==undefined)q.guideShell.clampStrength=v.strength;
 if(v.offset!==undefined)q.guideShell.maxOffset.fill(v.offset);
 let cs=await run(q),t=u.compileHairPresetV2(q);
 let last=[-1];
 t.guides.forEach((g,i)=>g.points.forEach((pt,j)=>{const 
d=dist(pt,cs.guides[i].points[j]);if(d>last[0])last=[d,i,j,pt,cs.guides[i].points[j]];}));
 let mw=[-1];
 t.mesh.positions.forEach((x,i)=>{let d=Math.abs(x-cs.mesh.positions[i]); 
if(d>mw[0])mw=[d,i,x,cs.mesh.positions[i]];});
 console.log(JSON.stringify({v,last,mw,bish:[t.stats.maxBishopNormalStepDeg,cs.stats.maxBishopNormalStepDeg],push:cs.fi
xture.push}));
}
'"'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', (rev==='dense'?'80a7f47':rev)+':'+file], { encoding:'utf8' });
const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='dense'?s.replaceAll('128','16384'):s;
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(alter(u.hostname,u.pathname.slice(1),read(u.hostname,u.pathname.s
lice(1))).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').
map(s=>s.trim()).filter(k=>k&&"'!/''^(?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalCon
fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['80a7f47','dense','5e7081d'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}






const [u,s,h]=modules[0];
const surface=s.defaultWebBustScalpSurface(), cfg=h.defaultWebBustHeadSdf();
for(const seed of [...Array(110).keys()]){
 const q=structuredClone(p);q.seed=seed;
 const shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
 const a=u.compileHairPresetV2(q),b=modules[2][0].compileHairPresetV2(q); const candidates=[];
 for(const f of ['guides','children']){
  a[f].forEach((g,i)=>g.points.forEach((pt,j)=>{
   if(j>0&&shell(pt)>.0007&&shell(b[f][i].points[j])<.00001) 
candidates.push([f,i,j,shell(pt),shell(b[f][i].points[j])]);
  }));
 }
 if(candidates.length){
  const d=modules[1][0].compileHairPresetV2(q);
  const cases=candidates.map(c=>[...c,shell(d[c[0]][c[1]].points[c[2]])]).filter(c=>c[5]<1e-5);
  if(cases.length){console.log(seed,cases.slice(0,4));break;}
 }
}

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 19272ms:
pdb source tools/parity/v2-mirror/Program.cs [ false, true, false, false ]
pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs [ false, true, false, false ]
pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs [ false, false, 
false, false ]
(node:34424) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
{"v":{},"last":[0.000005370901043760655,104,10,{"x":0.08885982176887142,"y":0.6877930821471004,"z":0.17120302919247546}
,{"x":0.088856004,"y":0.6877965,"z":0.17120142}],"mw":[-1],"bish":[43.08961839809285,43.089527],"push":[{"points":[{"x"
:0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"points":[{"x":0.
0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"seed":99},"last":[0.0008476505715947026,245,10,{"x":0.2723096038458212,"y":0.40250398831937984,"z":-0.0840701784
0850298},{"x":0.27242267,"y":0.4022311,"z":-0.08327566}],"mw":[-1],"bish":[41.075802745727785,41.075623],"push":[{"poin
ts":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"points"
:[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"seed":38},"last":[0.000015877464982737715,180,10,{"x":-0.13151589946172584,"y":0.645902738590909,"z":0.175366065
59868806},{"x":-0.13152435,"y":0.64589083,"z":0.1753723}],"mw":[-1],"bish":[38.73888725983333,38.739414],"push":[{"poin
ts":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"points"
:[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"strength":0.001},"last":[0.000005370901043760655,104,10,{"x":0.08885982176887142,"y":0.6877930821471004,"z":0.17
120302919247546},{"x":0.088856004,"y":0.6877965,"z":0.17120142}],"mw":[-1],"bish":[56.09162465714513,56.09234],"push":[
{"points":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"p
oints":[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"seed":115},"last":[0.000002185583149792366,130,6,{"x":-0.27434994165545,"y":0.4202347566545968,"z":-0.0760361563
2278307},{"x":-0.2743496,"y":0.42023283,"z":-0.07603713}],"mw":[-1],"bish":[41.32253859725582,41.322277],"push":[{"poin
ts":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"points"
:[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"seed":96},"last":[0.000005719488752800413,217,3,{"x":0.28795790782715186,"y":0.40721324783749024,"z":-0.07018684
804793976},{"x":0.2879548,"y":0.4072094,"z":-0.07018972}],"mw":[-1],"bish":[38.82620232138373,38.825645],"push":[{"poin
ts":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"points"
:[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"strength":0.99},"last":[0.000005370901043760655,104,10,{"x":0.08885982176887142,"y":0.6877930821471004,"z":0.171
20302919247546},{"x":0.088856004,"y":0.6877965,"z":0.17120142}],"mw":[-1],"bish":[43.08961839809285,43.089527],"push":[
{"points":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"p
oints":[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"strength":0},"last":[0.000005370901043760655,104,10,{"x":0.08885982176887142,"y":0.6877930821471004,"z":0.171203
02919247546},{"x":0.088856004,"y":0.6877965,"z":0.17120142}],"mw":[-1],"bish":[43.08961839809285,43.089527],"push":[{"p
oints":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"poin
ts":[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"offset":0.015},"last":[0.00001727707016235943,163,10,{"x":-0.19542495298565202,"y":0.6495107454258928,"z":0.0728
8171584881334},{"x":-0.19543545,"y":0.6494973,"z":0.07288446}],"mw":[-1],"bish":[43.08961839809285,43.089527],"push":[{
"points":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"po
ints":[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"offset":0.01},"last":[0.002778045328055161,243,9,{"x":-0.018081546718564226,"y":0.35891215002626287,"z":-0.31186
20285103748},{"x":-0.020601686,"y":0.3600808,"z":-0.31183574}],"mw":[-1],"bish":[45.14834726279564,45.148453],"push":[{
"points":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"po
ints":[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"offset":0.02},"last":[0.000005228982089897433,79,10,{"x":0.09146576230829571,"y":0.7386466655515335,"z":0.038623
55573756986},{"x":0.09146088,"y":0.73864853,"z":0.038623385}],"mw":[-1],"bish":[49.44879475330724,49.448345],"push":[{"
points":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"poi
nts":[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}
{"v":{"offset":0.03},"last":[0.000006531847421512415,79,10,{"x":0.0975012659131636,"y":0.7467630293655022,"z":0.0410045
62363710216},{"x":0.09749518,"y":0.7467654,"z":0.04100448}],"mw":[-1],"bish":[44.08596949541646,44.08606],"push":[{"poi
nts":[{"x":0.29,"y":0.415,"z":-0.066},{"x":0.2637248,"y":0.34784144,"z":-0.082411654}],"distance":0.008000021},{"points
":[{"x":0.0485,"y":0.7257,"z":-0.1268},{"x":0.04128755,"y":0.7185819,"z":-0.14389455}],"distance":0.010000021}]}

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/import\\s*\\{(["'^}
]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').map(s=>s.trim()).filter(k=>k&&"'!/''^(
?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalConfig|ScalpSurfaceConfig|ScalpFieldGrid2
D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
{this.'+k+' = '+k+';}').replace(/export enum (\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+b
ody.replace(/\\/\\/["'^'"\\n]*/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





import {spawn} from 'node:child_process';
import { createServer } from 'node:net';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const bin='tools/parity/v2-mirror/bin/Debug/net10.0/V2Mirror';
const pdb=readFileSync(bin+'.pdb');
for(const f of ['tools/parity/v2-mirror/Program.cs','unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrand
HeadSdf.cs','unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs']){
 const s=read(revs[1],f);
 console.log('pdb source',f,[s,s.replace(/\\r?\\n/g,'\\r\\n'),'\\uFEFF'+s,'\\uFEFF'+s.replace(/\\r?\\n/g,'\\r\\n')].map
(v=>pdb.includes(createHash('sha256').update(v).digest())));
}
const u=modules[1][0];
const run=async(q)=>{
 const pname='\\\\\\\\.\\\\pipe\\\\aetherstrand-review-'+process.pid+'-'+Math.random().toString().slice(2);
 const server=createServer(c=>{c.end(JSON.stringify(q));});
 await new Promise((ok,err)=>server.on('error',err).listen(pname,ok));
 try{
 const cs=await new Promise((ok,fail)=>{
  const ch=spawn('dotnet',[bin+'.dll',pname],{stdio:['pipe','pipe','inherit']});let buf=[];
  ch.stdout.on('data',d=>buf.push(d));ch.on('error',fail);ch.on('close',code=>code===0?ok(JSON.parse(Buffer.concat(buf)
.toString())):fail(Error('code '+code)));
  ch.stdin.end('[]');
 });
 return cs;
 } finally {server.close();}
};

for(const seed of [99,38,0,1,2,3,4,5,6,7,8,9]){
 const q=structuredClone(p); q.seed=seed;
 const cs=await run(q);
 for(let m=0;m<2;m++){
  const [u,s,h]=modules[m], surface=s.defaultWebBustScalpSurface(), head=h.defaultWebBustHeadSdf(), 
shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
  let g=u.generateBaseGuides(q,surface);
  u.applyModifierStack(g,q.modifiers,q.seed);
  let ds=[];
  for(let i=0;i<g.length;i++){
   const a=s.clampSplineToGuideShell(g[i].points,surface,q.guideShell,true).points;
   const b=cs.shellPoints.slice(i*a.length,(i+1)*a.length);
   const pre=Math.max(...a.map((pt,j)=>dist(pt,b[j])));
   const args=[head,.01,4,true,false,shell,1];
   const x=h.pushSplineOutsideHeadSdf(a,...args), y=h.pushSplineOutsideHeadSdf(b,...args);
   x.forEach((pt,j)=>ds.push([dist(pt,y[j]),i,j,pre,dist(pt,cs.guides[i].points[j]),pt,y[j]]));
  }
  console.log(JSON.stringify({seed,rev:revs[m],top:ds.sort((a,b)=>b[0]-a[0]).slice(0,2)}));
 }
}
'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 36673ms:
(node:25296) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git ls-tree --name-only 80a7f47 
docs/aetherstrand-v2/; git grep -ni -E 'Guide.Shell 
(is|must|clamp)|clamp.*silhouette|silhouette.*clamp|no.*penetration|trim.*monoton' 80a7f47 -- docs | Select-Object 
-First 75; git --no-pager diff 80a7f47"'^ 80a7f47 --numstat' in C:\Dev\scratch\AetherStrand-v2
 succeeded in 1080ms:
docs/aetherstrand-v2/CLOUD_PASS.md
docs/aetherstrand-v2/README_FOR_DUET_AND_CLAUDE_CODE.md
docs/aetherstrand-v2/README_FOR_DUET_AND_CLAUDE_CODE_FINAL.md
docs/aetherstrand-v2/REDTEAM_AUDIT_AND_FIXES.md
docs/aetherstrand-v2/START_HERE_DUET_AND_CLAUDE_CODE.md
docs/aetherstrand-v2/neon-package.json
docs/aetherstrand-v2/verification
80a7f47:docs/v2-split/CLAUDE_LOG.md:99:  - Child trim: the full child is shell-clamped first, then scaled about its 
root. Trimmed arc = min(target, arc), monotone and continuous. Guide 147 child 3 (coil 5) now shortens 0.0346 -> 
0.0331 when jitter grows.
80a7f47:docs/v2-split/PLAN.md:63:| CL-4 | Land Codex's work: fetch from the clone, run V2HeadBindingTest and 
TobinFitTest on Tobin, run EditMode tests, render the binding views, cherry-pick, push | Neck-seam drift max falls 
from 5.5 mm; V1 TobinFitTest numbers unchanged; 0 invalid roots; no penetration | Notes back in CLAUDE_LOG |
80a7f47:docs/v2-split/claude-code-prompt.md:39:- Landing Codex's work (CL-4): `git fetch <parent>\AetherStrand-codex 
codex-lane`, read each commit, run V2HeadBindingTest and TobinFitTest on Tobin and the EditMode tests, render the 
binding views, check the visual effect yourself. Land with `git cherry-pick <sha>` onto `v2/universal-hair-studio` 
only if: 0 invalid roots, no penetration, V1 TobinFitTest numbers unchanged, and the change does what its log entry 
says. Otherwise write what failed in your log and leave it.
80a7f47:docs/v2-split/reviews/CL-1-pushout-codex.md:12:  The sweep accepts endpoints based only on SDF clearance, 
undoing the compiler's preceding silhouette clamp. On the unchanged shipped undercut preset, guide 162's point 8 moves 
3.9 mm past the authored shell, while the parent commit leaves it inside. A different endpoint from the same corrected 
pivot preserves the segment length and satisfies both constraints, so this overshoot is avoidable. Include the shell 
limit in the compiler's direction search where both constraints can be met.
23	1	docs/v2-split/CLAUDE_LOG.md
64	46	src/v2/headSdf.ts
35	38	src/v2/universalCompiler.ts
11	0	tools/parity/v2-mirror/Program.cs
19	0	tools/parity/v2-mirror/compare.mjs
61	31	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs
29	34	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs

 succeeded in 16465ms:
pdb source tools/parity/v2-mirror/Program.cs [ false, true, false, false ]
pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs [ false, true, false, false ]
pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs [ false, false, 
false, false ]
(node:32456) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
{"seed":99,"rev":"5e7081d","top":[[8.11168834102037e-7,156,10,8.100306550978252e-7,4.6619174691525404e-7,{"x":0.1217373
5202568547,"y":0.6312013678700127,"z":0.2111281846377199},{"x":0.12173753763104331,"y":0.6312007414101883,"z":0.2111286
6535969468}],[7.968318123828617e-7,82,9,7.960243103976324e-7,8.239827946480352e-7,{"x":-0.14570035683495436,"y":0.70942
29408848466,"z":0.12376102005968699},{"x":-0.1456996791586528,"y":0.7094231664245417,"z":0.1237613733692021}]]}
{"seed":99,"rev":"80a7f47","top":[[0.0008481404493358648,245,10,5.035703159181357e-7,0.0000025771648999046895,{"x":0.27
24232812976471,"y":0.40223331938940177,"z":-0.08327450137806369},{"x":0.2723095983022163,"y":0.40250398450704056,"z":-0
.08407021413556046}],[0.0008479557698690409,245,9,5.035703159181357e-7,0.0000026150743756665324,{"x":0.2729928110082134
3,"y":0.40523451307245617,"z":-0.08285197802365395},{"x":0.27287811103088716,"y":0.4055053135308243,"z":-0.083647301866
25088}]]}
{"seed":38,"rev":"5e7081d","top":[[0.0000050006291080836955,180,10,0.000005001215393902614,0.000005038311812935069,{"x"
:-0.13152209200152762,"y":0.6458946407398987,"z":0.17536989910636472},{"x":-0.13152443921055,"y":0.6458908778513486,"z"
:0.17537220942475004}],[0.000003947772571325474,180,9,0.000005001215393902614,0.000003983312819803182,{"x":-0.125163479
9009667,"y":0.65183621428373,"z":0.17816941548599566},{"x":-0.12516556521054997,"y":0.6518331178513487,"z":0.1781706994
2475006}]]}
{"seed":38,"rev":"80a7f47","top":[[0.0000050006291080836955,180,10,0.000005001215393902614,0.000005038311812935069,{"x"
:-0.13152209200152762,"y":0.6458946407398987,"z":0.17536989910636472},{"x":-0.13152443921055,"y":0.6458908778513486,"z"
:0.17537220942475004}],[0.000003947772571325474,180,9,0.000005001215393902614,0.000003983312819803182,{"x":-0.125163479
9009667,"y":0.65183621428373,"z":0.17816941548599566},{"x":-0.12516556521054997,"y":0.6518331178513487,"z":0.1781706994
2475006}]]}
{"seed":0,"rev":"5e7081d","top":[[0.0000016622620699137786,189,10,0.0000016599876728417317,0.0000014595829374888238,{"x
":0.16469063780996468,"y":0.726368966841845,"z":0.06207836402983341},{"x":0.16469177597004475,"y":0.7263677567099754,"z
":0.06207830669154443}],[0.0000015713980004721546,189,9,0.0000016599876728417317,0.0000013852839606994545,{"x":0.162202
5911200915,"y":0.7214796056416531,"z":0.07538185355539276},{"x":0.16220365597004477,"y":0.7214784567099755,"z":0.075381
72969154444}]]}
{"seed":0,"rev":"80a7f47","top":[[0.0000016622620699137786,189,10,0.0000016599876728417317,0.0000014595829374888238,{"x
":0.16469063780996468,"y":0.726368966841845,"z":0.06207836402983341},{"x":0.16469177597004475,"y":0.7263677567099754,"z
":0.06207830669154443}],[0.0000015713980004721546,189,9,0.0000016599876728417317,0.0000013852839606994545,{"x":0.162202
5911200915,"y":0.7214796056416531,"z":0.07538185355539276},{"x":0.16220365597004477,"y":0.7214784567099755,"z":0.075381
72969154444}]]}
{"seed":1,"rev":"5e7081d","top":[[0.000006674219280874995,173,10,0.0000066696805229764555,0.000006826160719351652,{"x":
0.09827750913824983,"y":0.667441202019609,"z":0.18778648395535075},{"x":0.09827283188725311,"y":0.6674453947239952,"z":
0.18778422790658075}],[0.00000593408703058358,173,9,0.0000066696805229764555,0.000006106113765582231,{"x":0.09150627939
51363,"y":0.6653520781472345,"z":0.19308779626505912},{"x":0.09150206188725311,"y":0.6653557647239952,"z":0.19308583790
658077}]]}
{"seed":1,"rev":"80a7f47","top":[[0.000006674219280874995,173,10,0.0000066696805229764555,0.000006826160719351652,{"x":
0.09827750913824983,"y":0.667441202019609,"z":0.18778648395535075},{"x":0.09827283188725311,"y":0.6674453947239952,"z":
0.18778422790658075}],[0.00000593408703058358,173,9,0.0000066696805229764555,0.000006106113765582231,{"x":0.09150627939
51363,"y":0.6653520781472345,"z":0.19308779626505912},{"x":0.09150206188725311,"y":0.6653557647239952,"z":0.19308583790
658077}]]}
{"seed":2,"rev":"5e7081d","top":[[0.000025635500192068514,253,10,0.0000022173079929009205,0.0031385166548525576,{"x":0.
27975289621399785,"y":0.4305915661904961,"z":-0.06470610888520352},{"x":0.27977046083264384,"y":0.4306043844213994,"z":
-0.06471968666110488}],[0.000003059667776663524,79,10,0.0000030498246463718647,0.0000034202961735465705,{"x":0.03933452
340534191,"y":0.5809773760952679,"z":0.2793826367254805},{"x":0.03933170356623067,"y":0.5809765204079882,"z":0.27938346
00562583}]]}
{"seed":2,"rev":"80a7f47","top":[[0.000003059667776663524,79,10,0.0000030498246463718647,0.0000034202961735465705,{"x":
0.03933452340534191,"y":0.5809773760952679,"z":0.2793826367254805},{"x":0.03933170356623067,"y":0.5809765204079882,"z":
0.2793834600562583}],[0.000002964114884812857,79,9,0.0000030498246463718647,0.0000033270158438098347,{"x":0.04114261490
47308,"y":0.588544154330707,"z":0.2735545993935735},{"x":0.041139929566230665,"y":0.5885432804079882,"z":0.273555500056
2583}]]}
{"seed":3,"rev":"5e7081d","top":[[0.00000244597818535146,224,10,6.508126516311848e-7,0.03157922116192207,{"x":0.3040910
477749732,"y":0.4179395174538418,"z":0.0005409613073044747},{"x":0.304091623547188,"y":0.41794048861461425,"z":0.000538
7914818751126}],[0.0000023609426038110245,224,9,6.508126516311848e-7,0.031029028098270683,{"x":0.3025722035551636,"y":0
.4206637128650391,"z":0.00018309795121431436},{"x":0.30257275177428034,"y":0.4206646641021007,"z":0.0001810078187229955
}]]}
{"seed":3,"rev":"80a7f47","top":[[0.0000015204975960561302,224,6,6.508126516311848e-7,5.105025527600453e-7,{"x":0.27905
83839450956,"y":0.43357432435501086,"z":0.015523487775514624},{"x":0.27905912537159117,"y":0.4335744946012526,"z":0.015
522171258933477}],[0.0000014686332039776258,224,5,6.508126516311848e-7,4.7247699920153537e-7,{"x":0.2797745275446554,"y
":0.4352339263300125,"z":0.01295254384791574},{"x":0.279775169378957,"y":0.4352341350251487,"z":0.012951239478889253}]]
}
{"seed":4,"rev":"5e7081d","top":[[0.0000023056295702164964,219,10,0.0000022981833911748444,0.000002383399239790414,{"x"
:-0.060296152655434254,"y":0.6946434598957434,"z":0.1608881875291467},{"x":-0.06029393540037016,"y":0.694644016322411,"
z":0.1608884876908687}],[0.0000022462751307465284,219,9,0.0000022981833911748444,0.0000023307934521402718,{"x":-0.06518
703646636134,"y":0.6952810747674407,"z":0.16848740925972905},{"x":-0.06518488740037016,"y":0.695281656322411,"z":0.1684
8770769086868}]]}
{"seed":4,"rev":"80a7f47","top":[[0.0000023056295702164964,219,10,0.0000022981833911748444,0.000002383399239790414,{"x"
:-0.060296152655434254,"y":0.6946434598957434,"z":0.1608881875291467},{"x":-0.06029393540037016,"y":0.694644016322411,"
z":0.1608884876908687}],[0.0000022462751307465284,219,9,0.0000022981833911748444,0.0000023307934521402718,{"x":-0.06518
703646636134,"y":0.6952810747674407,"z":0.16848740925972905},{"x":-0.06518488740037016,"y":0.695281656322411,"z":0.1684
8770769086868}]]}
{"seed":5,"rev":"5e7081d","top":[[0.000001621976541790331,92,10,0.0000016279217175115783,0.0000017924583556726592,{"x":
0.18639637343428014,"y":0.6574191086309418,"z":0.13745121925312911},{"x":0.18639737908843101,"y":0.6574178416895138,"z"
:0.13745133894878064}],[0.0000015616698547729323,248,0,0.0000015508147127393698,0.000001665411501375904,{"x":-0.1623123
9179503087,"y":0.32774861217184753,"z":-0.23507221902958994},{"x":-0.16231346605582125,"y":0.3277484136539946,"z":-0.23
507110306939727}]]}
{"seed":5,"rev":"80a7f47","top":[[0.000001621976541790331,92,10,0.0000016279217175115783,0.0000017924583556726592,{"x":
0.18639637343428014,"y":0.6574191086309418,"z":0.13745121925312911},{"x":0.18639737908843101,"y":0.6574178416895138,"z"
:0.13745133894878064}],[0.0000015616698547729323,248,0,0.0000015508147127393698,0.000001665411501375904,{"x":-0.1623123
9179503087,"y":0.32774861217184753,"z":-0.23507221902958994},{"x":-0.16231346605582125,"y":0.3277484136539946,"z":-0.23
507110306939727}]]}
{"seed":6,"rev":"5e7081d","top":[[9.283803059096617e-7,169,10,9.230168985294214e-7,9.285708212222459e-7,{"x":0.25228065
323556936,"y":0.45480816036130495,"z":0.11456663653558319},{"x":0.2522810164470627,"y":0.45480792919086394,"z":0.114565
8140225859}],[9.209592978893466e-7,169,8,9.230168985294214e-7,9.193679244504799e-7,{"x":0.2515404065910922,"y":0.462884
191608659,"z":0.1167291233154659},{"x":0.2515407664470627,"y":0.4628839391908639,"z":0.1167283140225859}]]}
{"seed":6,"rev":"80a7f47","top":[[9.283803059096617e-7,169,10,9.230168985294214e-7,9.285708212222459e-7,{"x":0.25228065
323556936,"y":0.45480816036130495,"z":0.11456663653558319},{"x":0.2522810164470627,"y":0.45480792919086394,"z":0.114565
8140225859}],[9.209592978893466e-7,169,8,9.230168985294214e-7,9.193679244504799e-7,{"x":0.2515404065910922,"y":0.462884
191608659,"z":0.1167291233154659},{"x":0.2515407664470627,"y":0.4628839391908639,"z":0.1167283140225859}]]}
{"seed":7,"rev":"5e7081d","top":[[0.0000027746325566745927,99,10,0.0000027677152999226716,0.0000026812555496375995,{"x"
:0.12892835922588064,"y":0.698553109076764,"z":0.12760707836389107},{"x":0.12892609217911785,"y":0.6985547041309075,"z"
:0.1276069563512712}],[0.000002696547369043703,99,9,0.0000027677152999226716,0.0000026052235868513476,{"x":0.1307957768
6029867,"y":0.6955430109239359,"z":0.13936634816567972},{"x":0.13079360217911787,"y":0.6955446041309075,"z":0.139366286
35127118}]]}
{"seed":7,"rev":"80a7f47","top":[[0.0000027746325566745927,99,10,0.0000027677152999226716,0.0000026812555496375995,{"x"
:0.12892835922588064,"y":0.698553109076764,"z":0.12760707836389107},{"x":0.12892609217911785,"y":0.6985547041309075,"z"
:0.1276069563512712}],[0.000002696547369043703,99,9,0.0000027677152999226716,0.0000026052235868513476,{"x":0.1307957768
6029867,"y":0.6955430109239359,"z":0.13936634816567972},{"x":0.13079360217911787,"y":0.6955446041309075,"z":0.139366286
35127118}]]}
{"seed":8,"rev":"5e7081d","top":[[0.0000017062017392823624,211,10,0.0000017066857303415557,0.0000014873587076151663,{"x
":0.1902438915965587,"y":0.6209072822936307,"z":0.1575122457084325},{"x":0.1902446282053227,"y":0.6209059095044464,"z":
0.15751294139640803}],[0.000001498913502837357,211,9,0.0000017066857303415557,0.000001309589283961173,{"x":0.1812605933
7783582,"y":0.6266624029151016,"z":0.1599668069093203},{"x":0.1812613782053227,"y":0.6266612095044464,"z":0.15996726139
640802}]]}
{"seed":8,"rev":"80a7f47","top":[[0.0000017062017392823624,211,10,0.0000017066857303415557,0.0000014873587076151663,{"x
":0.1902438915965587,"y":0.6209072822936307,"z":0.1575122457084325},{"x":0.1902446282053227,"y":0.6209059095044464,"z":
0.15751294139640803}],[0.000001498913502837357,211,9,0.0000017066857303415557,0.000001309589283961173,{"x":0.1812605933
7783582,"y":0.6266624029151016,"z":0.1599668069093203},{"x":0.1812613782053227,"y":0.6266612095044464,"z":0.15996726139
640802}]]}
{"seed":9,"rev":"5e7081d","top":[[0.000002790998484826756,210,9,0.0000027714296590256053,0.0001789590773028995,{"x":0.1
8342154737867258,"y":0.5344534402994431,"z":0.2041671976998353},{"x":0.18342352809672993,"y":0.5344528858318919,"z":0.2
041653111701498}],[0.0000027729309747965723,210,10,0.0000027714296590256053,0.00017893820606099613,{"x":0.1832750158425
297,"y":0.529623512217095,"z":0.20304905897344955},{"x":0.18327695809672992,"y":0.5296229858318918,"z":0.20304715117014
98}]]}
{"seed":9,"rev":"80a7f47","top":[[0.0000027822441152881215,210,9,0.0000027714296590256053,0.0000027505600707082625,{"x"
:0.18330782124334727,"y":0.5343708786095928,"z":0.20428149176002688},{"x":0.18330978969280856,"y":0.5343703154289253,"z
":0.20427960790319283}],[0.0000027641810123150097,210,10,0.0000027714296590256053,0.0000027277559776510908,{"x":0.18316
128970720438,"y":0.5295409505272447,"z":0.20316335303364114},{"x":0.18316321969280855,"y":0.5295404154289253,"z":0.2031
6144790319282}]]}

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'git show 
80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json | Select-Object -First 90; git 
show 80a7f47:src/v2/universalCompiler.ts | Select-String -Context 1,4 "function resolveCustomBlock"' in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 333ms:
{
  "schemaVersion": 2,
  "presetId": "undercut_fade_textured_v2",
  "displayName": "Textured Combed-Back Undercut Fade",
  "description": "Data-driven AetherStrand 2.0 preset featuring a lifted sculpted quiff swept smoothly back over the 
crown with a tapered side/back fade constrained by a smooth Guide-Shell.",
  "seed": 20261127,
  "useCustomScalpSurface": true,
  "useCustomHeadSdf": true,
  "useCustomDomeNormals": true,
  "scalpSurface": {
    "center": {
      "x": 0.0,
      "y": 0.445,
      "z": -0.015
    },
    "radii": {
      "x": 0.265,
      "y": 0.295,
      "z": 0.3
    },
    "phiMin": -0.565487,
    "phiMax": 1.523672
  },
  "headSdf": {
    "cranium": {
      "center": {
        "x": 0.0,
        "y": 0.445,
        "z": -0.015
      },
      "radii": {
        "x": 0.265,
        "y": 0.295,
        "z": 0.3
      }
    },
    "jaw": {
      "center": {
        "x": 0.0,
        "y": 0.205,
        "z": 0.055
      },
      "radii": {
        "x": 0.175,
        "y": 0.205,
        "z": 0.2
      }
    },
    "neck": {
      "a": {
        "x": 0.0,
        "y": 0.24,
        "z": -0.045
      },
      "b": {
        "x": 0.0,
        "y": -0.08,
        "z": -0.065
      },
      "radius": 0.135
    },
    "earLeft": {
      "a": {
        "x": -0.265,
        "y": 0.395,
        "z": -0.025
      },
      "b": {
        "x": -0.26,
        "y": 0.305,
        "z": -0.035
      },
      "radius": 0.042
    },
    "earRight": {
      "a": {
        "x": 0.265,
        "y": 0.395,
        "z": -0.025
      },
      "b": {
        "x": 0.26,
        "y": 0.305,
        "z": -0.035
      },
      "radius": 0.042
    },
    "smoothK": 0.045
  },
  "domeNormals": {

   */
> function resolveCustomBlock<T>(flag: boolean | undefined, block: T | undefined, fallback: () => T): T {
    const use = flag ?? block != null;
    return use && block != null ? block : fallback();
  }
  



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='80a7f47'?s
.replace('const initialRank = rank(dir);','const initialRank = rank(dir); if (globalThis.trace) console.log(\"init\", 
i, initialRank, end(dir),evalHeadSdfDistance(end(dir),cfg)-margin,shellExcess(end(dir)),dot(dir,previous));')
.replace('let priority = initialRank;', 'let priority = initialRank; let who; let pick;')
.replace('const consider = (d: Vec3) => {','const consider = (d: Vec3, why: string | number) => {')
.replace('best = d;', 'best = d; who=why;')
.replace('consider(initialRank === 0 ? g : scale(g, -1));','consider(initialRank === 0 ? g : scale(g, -1), \"g\");')
.replace('consider(previous);','consider(previous,\"prev\");')
.replace('consider(normal);','consider(normal,\"norm+\");')
.replace('consider(scale(normal, -1));','consider(scale(normal, -1),\"norm-\");')
.replace('angle)));','angle)),j);')
.replace('if (priority > initialRank) {','if (globalThis.trace) console.log(\"pick\", i, priority, who, end(best), 
dot(best,dir)); if (priority > initialRank) {')
.replace('out[i] = end(best);','out[i] = end(best); if (globalThis.trace) 
console.log(\"final\",i,shellExcess(out[i]),evalHeadSdfDistance(out[i],cfg)-margin);')
:s;
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(alter(u.hostname,u.pathname.slice(1),read(u.hostname,u.pathname.s
lice(1))).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').
map(s=>s.trim()).filter(k=>k&&"'!/''^(?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalCon
fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





import {spawn} from 'node:child_process';
import { createServer } from 'node:net';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const bin='tools/parity/v2-mirror/bin/Debug/net10.0/V2Mirror';
const pdb=readFileSync(bin+'.pdb');
for(const f of ['tools/parity/v2-mirror/Program.cs','unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrand
HeadSdf.cs','unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs']){
 const s=read(revs[1],f);
 console.log('pdb source',f,[s,s.replace(/\\r?\\n/g,'\\r\\n'),'\\uFEFF'+s,'\\uFEFF'+s.replace(/\\r?\\n/g,'\\r\\n')].map
(v=>pdb.includes(createHash('sha256').update(v).digest())));
}
const u=modules[1][0];
const run=async(q)=>{
 const pname='\\\\\\\\.\\\\pipe\\\\aetherstrand-review-'+process.pid+'-'+Math.random().toString().slice(2);
 const server=createServer(c=>{c.end(JSON.stringify(q));});
 await new Promise((ok,err)=>server.on('error',err).listen(pname,ok));
 try{
 const cs=await new Promise((ok,fail)=>{
  const ch=spawn('dotnet',[bin+'.dll',pname],{stdio:['pipe','pipe','inherit']});let buf=[];
  ch.stdout.on('data',d=>buf.push(d));ch.on('error',fail);ch.on('close',code=>code===0?ok(JSON.parse(Buffer.concat(buf)
.toString())):fail(Error('code '+code)));
  ch.stdin.end('[]');
 });
 return cs;
 } finally {server.close();}
};

const seed=99,i=245;
const q=structuredClone(p); q.seed=seed;
const cs=await run(q);
for(let m=0;m<2;m++){
 const [u,s,h]=modules[m], surface=q.scalpSurface, head=q.headSdf, 
shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
 let g=u.generateBaseGuides(q,surface);
 u.applyModifierStack(g,q.modifiers,q.seed);
 const a=s.clampSplineToGuideShell(g[i].points,surface,q.guideShell,true).points;
 const b=cs.shellPoints.slice(i*a.length,(i+1)*a.length);
 console.log(revs[m],Math.max(...a.map((p,j)=>dist(p,b[j]))));
 const args=[head,.01,4,true,false,shell,1];
 console.log('TS points');globalThis.trace=true;
 const x=h.pushSplineOutsideHeadSdf(a,...args);
 console.log('CS points'); 
 const y=h.pushSplineOutsideHeadSdf(b,...args);
 globalThis.trace=false;
 console.log('distances',x.map((p,j)=>[dist(p,y[j]),dist(p,cs.guides[i].points[j])]));
}

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 1916ms:
pdb source tools/parity/v2-mirror/Program.cs [ false, true, false, false ]
pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs [ false, true, false, false ]
pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs [ false, false, 
false, false ]
(node:32696) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
5e7081d 2.2908112630391615e-7
TS points
CS points
distances [
  [ 8.362810312487745e-8, 0.0000022282602000948964 ],
  [ 7.460201240545676e-8, 0.0006533373365474418 ],
  [ 7.725897270261081e-8, 0.0019743509570274782 ],
  [ 5.7086795910262525e-8, 0.0028428053813194963 ],
  [ 5.495254652456823e-8, 0.0030980949556035963 ],
  [ 5.0353232083264625e-8, 0.003158877408774577 ],
  [ 7.521441964626323e-8, 0.0031589115810692183 ],
  [ 6.970453055244226e-8, 0.0038941164069177564 ],
  [ 6.612894360887874e-8, 0.005161257410555844 ],
  [ 7.867677638021314e-8, 0.005454279690936064 ],
  [ 7.328694566744268e-8, 0.0055935068414178744 ]
]
80a7f47 2.2908112630391615e-7
TS points
init 1 0 {
  x: 0.27782561430869623,
  y: 0.4248347085284008,
  z: -0.06954748681429082
} -0.000476232975095435 0.000010334346081480178 -0
pick 1 4 15 {
  x: 0.27767530398215134,
  y: 0.42543790262850195,
  z: -0.07061806373684544
} 0.9195916249797075
final 1 0 1.7973974005339177e-8
init 2 0 {
  x: 0.2774016688517623,
  y: 0.4221972475745962,
  z: -0.07083253963747907
} -0.0007449513312770776 0.00005347314683218016 0.9121808263883396
pick 2 4 28 {
  x: 0.2768500988573337,
  y: 0.42350906809047856,
  z: -0.07273701208292342
} 0.7012876580957235
final 2 0 1.8477426430921207e-8
init 3 0 {
  x: 0.27648163954134003,
  y: 0.4199713899777096,
  z: -0.07292579545095143
} -0.000596883023797826 0 0.9011252389347417
pick 3 4 prev {
  x: 0.27626044377335257,
  y: 0.4206075733123892,
  z: -0.0741072455902691
} 0.9011252389347417
final 3 0 2.7615030071675983e-9
init 4 0 {
  x: 0.2754344792170264,
  y: 0.41774710903559403,
  z: -0.07506788751391655
} -0.00039590844959643164 0 0.9730576471892308
pick 4 4 prev {
  x: 0.275578238539206,
  y: 0.4180512150087932,
  z: -0.07569726460486767
} 0.9730576471892308
final 4 0 5.286417808191002e-8
init 5 0 {
  x: 0.2745654584082883,
  y: 0.41535714751705927,
  z: -0.07675441107345082
} -0.0003089346072208659 0 0.9856048900145888
pick 5 4 prev {
  x: 0.2748170462697926,
  y: 0.41550439355762353,
  z: -0.07717926312952743
} 0.9856048900145888
final 5 0 2.7530191558725048e-8
init 6 4 {
  x: 0.2747614729225418,
  y: 0.41285567729861267,
  z: -0.07872093401168895
} 0.0005908373896730146 0 0.9648318652222403
final 6 0 0.0005908373896730146
init 7 3 {
  x: 0.27483897448211203,
  y: 0.4106400118021254,
  z: -0.08086848056726731
} 0.00165079019976422 0.0006412540274236198 0.9779838128906851
pick 7 4 28 {
  x: 0.2738922470998818,
  y: 0.4111435755605548,
  z: -0.08113760328988917
} 0.9358518553014794
final 7 9.568472133687778e-7 0.0014363890744955431
init 8 3 {
  x: 0.27478646204249085,
  y: 0.4080486647685126,
  z: -0.08192546508170132
} 0.0020428080274172335 0.0011496641621001336 0.7514251666964045
pick 8 4 7 {
  x: 0.2735157460823636,
  y: 0.4082322163059547,
  z: -0.08237226786930432
} 0.9030399864409868
final 8 9.76727380242598e-7 0.0016102813345009095
init 9 3 {
  x: 0.27344122471492005,
  y: 0.4052260343146336,
  z: -0.0830596638756741
} 0.0018301471150149757 0.0004764991494731266 0.9633273850089832
pick 9 4 7 {
  x: 0.27287813154617696,
  y: 0.4055053166790817,
  z: -0.08364726802584467
} 0.9609030952223067
final 9 9.900633599208009e-7 0.0018528888927655477
init 10 3 {
  x: 0.2724929517787124,
  y: 0.4024855169190929,
  z: -0.0841397056532559
} 0.0018869674498288528 0.0001947221027257806 0.9580872033124477
pick 10 4 4 {
  x: 0.2717595670738397,
  y: 0.4026383122367528,
  z: -0.08384512633240297
} 0.9659320093822062
final 10 9.113480963149345e-7 0.0017427664263827136
CS points
init 1 0 {
  x: 0.27782557949610687,
  y: 0.42483469350200237,
  z: -0.06954755381165173
} -0.0004762195231300063 0.000010311765556592772 -0
pick 1 4 15 {
  x: 0.2776752618998741,
  y: 0.4254378832976955,
  z: -0.07061811991057028
} 0.9195922804540858
final 1 0 2.2875595683327643e-8
init 2 0 {
  x: 0.2774016235825663,
  y: 0.42219723172364104,
  z: -0.07083259955423186
} -0.0007449452580667992 0.00005343967734200081 0.9121806618370373
pick 2 4 28 {
  x: 0.2768500592737623,
  y: 0.4235090511153016,
  z: -0.07273707045143935
} 0.7012882829134038
final 2 0 2.3914327485288767e-8
init 3 0 {
  x: 0.276481624640794,
  y: 0.4199713877842146,
  z: -0.07292585228460047
} -0.0005968586638682005 0 0.9011246443984737
pick 3 4 prev {
  x: 0.2762604046693581,
  y: 0.4206075714997379,
  z: -0.07410729309580928
} 0.9011246443984737
final 3 0 1.0395275388749847e-8
init 4 0 {
  x: 0.2754344524788157,
  y: 0.41774709238975144,
  z: -0.0750679343313198
} -0.00039589909803746694 0 0.9730571977093503
pick 4 4 prev {
  x: 0.27557820254271587,
  y: 0.4180512050910882,
  z: -0.07569731965944497
} 0.9730571977093503
final 4 0 2.1095049578673253e-9
init 5 0 {
  x: 0.2745653932648179,
  y: 0.41535710183116203,
  z: -0.07675438317631426
} -0.00030899308475564914 0 0.9856088206652864
pick 5 4 prev {
  x: 0.2748169792883801,
  y: 0.41550430149121964,
  z: -0.07717916583618857
} 0.9856088206652864
final 5 0 3.086468236025708e-8
init 6 4 {
  x: 0.2747614478754495,
  y: 0.41285566895946896,
  z: -0.07872096484460925
} 0.0005908407035696301 0 0.964838216417276
final 6 0 0.0005908407035696301
init 7 3 {
  x: 0.2748389578754495,
  y: 0.4106399789594689,
  z: -0.08086851484460925
} 0.0016507979579162228 0.0006412486722774356 0.9779863298439293
pick 7 4 28 {
  x: 0.27389221636481764,
  y: 0.41114355601789393,
  z: -0.0811376499368205
} 0.9358502384726416
final 7 9.425813248670201e-7 0.0014363968981512786
init 8 3 {
  x: 0.2747864669514502,
  y: 0.4080486644451527,
  z: -0.08192550952354286
} 0.0020428369728570824 0.001149677298472953 0.7514237619624407
pick 8 4 7 {
  x: 0.2735157232434218,
  y: 0.4082322063168112,
  z: -0.08237230466967321
} 0.9030357853709305
final 8 9.63622546087256e-7 0.0016102892528541864
init 9 3 {
  x: 0.27344116723316253,
  y: 0.4052260333085524,
  z: -0.08305970012057165
} 0.0018301358169892003 0.0004764504999155185 0.96332952156382
pick 9 4 7 {
  x: 0.27287811103088716,
  y: 0.4055053135308243,
  z: -0.08364730186625088
} 0.9609053086038073
final 9 9.771834368482724e-7 0.0018528960992321517
init 10 3 {
  x: 0.2724929510308871,
  y: 0.4024855135308243,
  z: -0.08413974186625088
} 0.001886987694966969 0.00019472895118287023 0.9580867812956415
pick 10 4 4 {
  x: 0.2717595472314133,
  y: 0.4026383108131188,
  z: -0.08384516005378911
} 0.965930387114769
final 10 9.135281715186294e-7 0.0017427836000436982
distances [
  [ 8.362810312487745e-8, 0.0000022282602000948964 ],
  [ 7.335913550340946e-8, 0.0000021823554371262465 ],
  [ 7.361425318109724e-8, 0.0000021899619348053166 ],
  [ 6.044608402876086e-8, 0.000002156917294714491 ],
  [ 7.840059718933416e-8, 0.000002129413921007093 ],
  [ 4.319978161337667e-8, 0.0000021210646742248003 ],
  [ 4.059023437922605e-8, 0.0000021080315500000143 ],
  [ 5.67580724592935e-8, 0.0000021507571663432386 ],
  [ 4.43594905695224e-8, 0.0000021482464836125808 ],
  [ 3.969838451103987e-8, 0.0008474534950337793 ],
  [ 3.63550288442293e-8, 0.0008476505715947026 ]
]

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', (rev==='candidate'?'80a7f47':rev)+':'+file], { 
encoding:'utf8' });
const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='candidate'
?s.replaceAll('if (priority < 4 &&','if (rank(dir) < 4 &&').replaceAll('if (priority < 4) {','if (rank(dir) < 4) {') 
:s;
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(alter(u.hostname,u.pathname.slice(1),read(u.hostname,u.pathname.s
lice(1))).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').
map(s=>s.trim()).filter(k=>k&&"'!/''^(?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalCon
fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47','candidate'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const [u,s,h]=modules[1];
const q=structuredClone(p);const surface=q.scalpSurface, cfg=q.headSdf;
const g=u.generateBaseGuides(q,surface);u.applyModifierStack(g,q.modifiers,q.seed);
const i=32,gr=g[i];const pts=s.clampSplineToGuideShell(gr.points,surface,q.guideShell,true).points;
const shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
const records=modules.map(([m,,hh])=>m.compileHairPresetV2(q).guides[i].points);
for(let k=4;k<11;k++) {
 console.log(k,records.map(r=>({ex:shell(r[k]),error:dist(r[k],pts[k]),sdf:h.evalHeadSdfDistance(r[k],cfg),rot:Math.aco
s(Math.min(1,Math.max(-1,dot(delta(pts[k-1],pts[k]),delta(r[k-1],r[k]))/dist(pts[k-1],pts[k])/dist(r[k-1],r[k]))))*180/
Math.PI})),dist(records[0][k],records[1][k]));
}

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 1669ms:
4 [
  {
    ex: 0,
    error: 0.0020000196094792826,
    sdf: 0.05588960284422452,
    rot: 0
  },
  {
    ex: 0,
    error: 0.0020000196094792826,
    sdf: 0.05588960284422452,
    rot: 0
  },
  {
    ex: 0,
    error: 0.0020000196094792826,
    sdf: 0.05588960284422452,
    rot: 0
  }
] 0
5 [
  {
    ex: 0.0018978719498743413,
    error: 0.0020000196094792826,
    sdf: 0.065079583610411,
    rot: 0
  },
  {
    ex: 9.799512529634624e-7,
    error: 0.012452058501183815,
    sdf: 0.07150747412817862,
    rot: 39.00432038869586
  },
  {
    ex: 9.779612760579814e-7,
    error: 0.0023860068235383187,
    sdf: 0.06325704074004626,
    rot: 10.854705437750768
  }
] 0.010937119310463194
6 [
  {
    ex: 0.0019489954335233373,
    error: 0.0020000196094792826,
    sdf: 0.06494899543352337,
    rot: 8.537736462515939e-7
  },
  {
    ex: 8.877000759188736e-7,
    error: 0.033575422828620305,
    sdf: 0.08506204417483132,
    rot: 92.32859402575733
  },
  {
    ex: 9.69144003992728e-7,
    error: 0.0024012312134963146,
    sdf: 0.06300096914400401,
    rot: 0.7236042877259733
  }
] 0.03204986452289712
7 [
  {
    ex: 0.001927708116506957,
    error: 0.0020000196094792826,
    sdf: 0.0649277081165069,
    rot: 0.0000012074182697257333
  },
  {
    ex: 9.808257422916355e-7,
    error: 0.06244197728524446,
    sdf: 0.08531065666245644,
    rot: 166.71054690268159
  },
  {
    ex: 9.902528285005152e-7,
    error: 0.0021969876095739764,
    sdf: 0.06300099025282858,
    rot: 0.8761657579002556
  }
] 0.06143875343477513
8 [
  {
    ex: 0.001901871862652546,
    error: 0.0020000196094792826,
    sdf: 0.06490187186265259,
    rot: 0.0000012074182697257333
  },
  {
    ex: 9.625493510301286e-7,
    error: 0.09187130219171255,
    sdf: 0.08340330202907334,
    rot: 140.99795711098082
  },
  {
    ex: 9.913683081397284e-7,
    error: 0.00209658384936691,
    sdf: 0.06300099136830814,
    rot: 0.43089299446488316
  }
] 0.0911162289357995
9 [
  {
    ex: 0.0018717383111772623,
    error: 0.0020000196094792826,
    sdf: 0.0648717383111772,
    rot: 0
  },
  {
    ex: 0,
    error: 0.1111620980622079,
    sdf: 0.07784538694683936,
    rot: 81.76777005663787
  },
  {
    ex: 9.755403490019354e-7,
    error: 0.002055867600360784,
    sdf: 0.06300097554034897,
    rot: 0.18182493995348986
  }
] 0.1105703181827604
10 [
  {
    ex: 0.0018291903826143097,
    error: 0.0020000196094792826,
    sdf: 0.06480951914064097,
    rot: 0
  },
  {
    ex: 9.712465410677273e-7,
    error: 0.11112303305988226,
    sdf: 0.07273658517291111,
    rot: 3.7298057982887007
  },
  {
    ex: 9.221564801070725e-7,
    error: 0.002038832558870762,
    sdf: 0.06295887835267565,
    rot: 0.13551836529540742
  }
] 0.11054911025850439
(node:196) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/import\\s*\\{(["'^}
]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').map(s=>s.trim()).filter(k=>k&&"'!/''^(
?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalConfig|ScalpSurfaceConfig|ScalpFieldGrid2
D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
{this.'+k+' = '+k+';}').replace(/export enum (\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+b
ody.replace(/\\/\\/["'^'"\\n]*/g,'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const q=structuredClone(p); q.seed=99; const i=245;const [u,s,h]=modules[1];
const surface=q.scalpSurface, head=q.headSdf, shell=pt=>s.clampPointToGuideShell(pt,surface,q.guideShell).excess;
let gs=u.generateBaseGuides(q,surface);u.applyModifierStack(gs,q.modifiers,q.seed);
let a=s.clampSplineToGuideShell(gs[i].points,surface,q.guideShell,true).points;
let run=(margin,add=0)=>{
 const move=pt=>({...pt,x:pt.x+add}); let pts=a.map(move);
 return h.pushSplineOutsideHeadSdf(pts,head,margin,4,true,false,shell,1);
};
const ref=run(.01);
for(let mult=-30;mult<=30;mult++){
 let step=mult*1e-7;
 let result=run(.01+step);
 const dd=result.map((pt,k)=>dist(pt,ref[k]));
 if(Math.max(...dd)>1e-4)console.log('margin',step,dd.slice(7));
}
for(let mult=-30;mult<=30;mult++){
 let step=mult*1e-7;
 let result=run(.01,step);
 const dd=result.map((pt,k)=>dist(pt,ref[k]));
 if(Math.max(...dd)>1e-4)console.log('xshift',step,dd.slice(7));
}

'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 853ms:
margin -0.0000024999999999999998 [
  0.000003871237917820583,
  0.000003871237917820583,
  0.000851396984772209,
  0.0008515990376996698
]
margin -0.0000023 [
  0.0000035686025188121755,
  0.0000035686025188121755,
  0.0008511250271875387,
  0.0008513270872096656
]
margin -0.000002 [
  0.000003105855304110424,
  0.000003105855304110424,
  0.0008507048303756725,
  0.0008509068926304608
]
margin -0.0000012999999999999998 [
  0.000002010865870697876,
  0.000002010865870697876,
  0.0008497119957906889,
  0.0008499140820058777
]
margin -8e-7 [
  0.0000012790455001049004,
  0.0000012790455001049004,
  0.0008490517234892568,
  0.000849253828275263
]
margin -6e-7 [
  9.159705476148794e-7,
  9.159705476148794e-7,
  0.0008487194810645844,
  0.0008489215912452363
]
margin 1e-7 [
  1.3986401102384213e-7,
  1.3986401102384213e-7,
  0.0008477476273947825,
  0.0008479496781126614
]
margin 0.0000023 [
  0.0000035443816612432426,
  0.0000035443816612432426,
  0.0008446643449700923,
  0.0008448664655741119
]
xshift -0.0000027 [
  9.787233677605577e-7,
  9.787233677605577e-7,
  0.0008470348610273202,
  0.0008472369671705274
]
xshift -0.0000025999999999999997 [
  9.466101282348455e-7,
  9.466101282348455e-7,
  0.0008470419764552791,
  0.0008472440076365083
]
xshift -0.0000016999999999999998 [
  5.972506408934249e-7,
  5.972506408934249e-7,
  0.00084738475944447,
  0.0008475868660556986
]
xshift -0.0000015 [
  5.37277401700691e-7,
  5.37277401700691e-7,
  0.0008474063118432916,
  0.0008476083505697741
]
xshift -0.0000011 [
  3.90675192333923e-7,
  3.90675192333923e-7,
  0.000847554859755437,
  0.000847756981570343
]
xshift -6e-7 [
  2.1177426985282421e-7,
  2.1177426985282421e-7,
  0.0008477105659623517,
  0.0008478957933346563
]
xshift -1e-7 [
  3.4812591377776345e-8,
  3.4812591377776345e-8,
  0.0008478484642462324,
  0.0008480505096364956
]
xshift 3e-7 [
  1.1757091348144378e-7,
  1.1757091348144378e-7,
  0.0008479970731316265,
  0.0008481992015335985
]
xshift 6e-7 [
  2.2502643900081286e-7,
  2.2502643900081286e-7,
  0.0008480755479115887,
  0.00084827759891348
]
xshift 0.000001 [
  3.72479821754421e-7,
  3.72479821754421e-7,
  0.0008482241859312428,
  0.0008484263199052947
]
xshift 0.0000012999999999999998 [
  4.569689487533186e-7,
  4.569689487533186e-7,
  0.000848287671802934,
  0.0008484729139421447
]
xshift 0.0000023 [
  8.574238104609907e-7,
  8.574238104609907e-7,
  0.0008486589686205493,
  0.0008488442096521561
]
(node:7060) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'

import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import path from 'node:path/posix';
const read = (rev, file) => execFileSync('git', ['show', rev+':'+file], { encoding:'utf8' });
const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='80a7f47'?s.replace('const r = rank(d);','const r = rank(d); 
if(i===9 && dot(d,dir)>.8) console.log(\"cand\", d, r, evalHeadSdfDistance(end(d),cfg)-margin, shellExcess(end(d)), 
dot(d,previous),dot(d,dir));').replace('if (priority > initialRank) {','if(i===9)console.log(\"picked\", 
initialRank,priority,best); if (priority > initialRank) {'):s;
registerHooks({
 resolve(s,c,n) {
  if(s.startsWith('git://')) return {url:s,shortCircuit:true};
  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
c.parentURL).href,shortCircuit:true};
  return n(s,c);
 },
 load(url,c,n) {
  if("'!url.startsWith('"'git://'))return n(url,c);
  const u=new URL(url);
  return {format:'module',source:stripTypeScriptTypes(alter(u.hostname,u.pathname.slice(1),read(u.hostname,u.pathname.s
lice(1))).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*(\"["'^"]+");/g,(_,keys,from)=>{const keep=keys.split('"',').
map(s=>s.trim()).filter(k=>k&&"'!/''^(?:Vec[234]|CompiledHairMesh|SdfSample|HeadSdfConfig|RibbonCardInput|DomeNormalCon
fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,body)=>'export const '+name+' = {'+body.replace(/\\/\\/["'^'"\\n]*/g,'').replace(
/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/=/g,':')+'};')),shortCircuit:true};
 }
});
const revs=['5e7081d','80a7f47'];
const root='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json';
const p=JSON.parse(read(revs[1],root));
const modules=await Promise.all(revs.map(async rev=> 
Promise.all(['universalCompiler','scalpFields','headSdf'].map(name=>import('git://'+rev+'/src/v2/'+name+'.ts')))));
const vec=(x,y,z)=>({x,y,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const delta=(a,b)=>vec(b.x-a.x,b.y-a.y,b.z-a.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const angle=(a,b,c)=>Math.acos(Math.min(1,Math.max(-1,dot(delta(a,b),delta(b,c))/dist(a,b)/dist(b,c))))*180/Math.PI;
const arc=pts=>pts.slice(1).reduce((s,b,i)=>s+dist(pts[i],b),0);
function metrics(r,head,sdf,surface,shell,clamp,margin) {
 const cs=r.guides; let pen=[], ex=[], bends=[], midPen=[];
 cs.forEach((g,i)=>g.points.forEach((pt,j)=>{
  let d=sdf(pt,head); if(d<margin-1e-6)pen.push([d,i,j]);
  if(j>0){
   const e=clamp(pt,surface,shell).excess; if(e>1e-5)ex.push([e,i,j]);
   let a=g.points[j-1],mid=vec((a.x+pt.x)/2,(a.y+pt.y)/2,(a.z+pt.z)/2), md=sdf(mid,head);
   if(md<-1e-6)midPen.push([md,i,j]);
  }
  if(j>1){let a=angle(g.points[j-2],g.points[j-1],pt); if(a>90.01)bends.push([a,i,j]);}
 }));
 return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
(k==='ex'||k==='bends')?b[0]-a[0]:a[0]-b[0]).slice(0,3)]]));
}





const q=structuredClone(p);q.seed=99;const [u,s,h]=modules[1];
const sv=q.scalpSurface, head=q.headSdf,shell=pt=>s.clampPointToGuideShell(pt,sv,q.guideShell).excess;
let g=u.generateBaseGuides(q,sv);u.applyModifierStack(g,q.modifiers,q.seed);
let a=s.clampSplineToGuideShell(g[245].points,sv,q.guideShell,true).points;
for(const m of [.01,.0100001]) {
 console.log('margin',m);console.log('tip',h.pushSplineOutsideHeadSdf(a,head,m,4,true,false,shell,1).at(-1));
}
'@ | node --input-type=module" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 765ms:
margin 0.01
cand {
  x: -0.20724719026164606,
  y: -0.8861985691525828,
  z: -0.41436782954347245
} 3 0.001864710974419705 0.000028684541738051295 1.0000000000000002 0.9633273850089832
cand { x: 0.12475562048961962, y: -0.9921875, z: 0 } 3 0.001690614848470962 0.0008254626367043896 0.8534198910152563 
0.9617903744758276
cand { x: -0.15870686828235658, y: -0.9765625, z: 0.14538849182021493 } 4 0.0009484112588119369 0 0.8380755289186713 
0.9232323806340925
cand { x: 0.024196421263342933, y: -0.9609375, z: -0.2757057385906156 } 3 0.002019910941870472 0.0006719474091206185 
0.9608103857163184 0.9970149634508508
cand { x: 0.1984520859101945, y: -0.9453125, z: 0.25884560444721244 } 3 0.0013409705472144633 0.0008741263765610074 
0.6893486563939406 0.8552136886335795
cand { x: -0.3627184501434929, y: -0.9296875, z: -0.06415978701065378 } 4 0.0009772705564903336 0 0.9256458635949156 
0.9317661331862449
cand { x: 0.34220466581148284, y: -0.9140625, z: -0.21768259643481225 } 3 0.0024660990832881414 0.0015646806360648108 
0.8293205891462581 0.9276178884275997
cand { x: -0.2164998036743057, y: -0.8828125, z: -0.4168571995932625 } 4 0.0018528888927655477 9.900633599208009e-7 
0.9999483633587426 0.9609030952223067
cand { x: -0.48459102000426063, y: -0.8515625, z: 0.2000321272320531 } 4 0.00030816453857898315 0 0.7721967179657948 
0.8001093222414208
cand { x: 0.23261713109826415, y: -0.8359375, z: -0.49708929420513875 } 3 0.002788002588115082 0.0013660754446988208 
0.8985751815032268 0.9183445879510919
cand { x: -0.5136746827481933, y: -0.8046875, z: -0.297684980553761 } 4 0.0011252871495934774 0 0.9429216251028273 
0.8678780600358142
cand { x: -0.08384967380056446, y: -0.7578125, z: -0.6470621662926128 } 3 0.0024954095233310682 0.0004755566169656125 
0.9570717079118316 0.8867638264117214
cand { x: -0.46996131317866585, y: -0.6796875, z: -0.5631707258541889 } 4 0.0016602775258205468 0 0.9330960829934704 
0.8046879656403045
picked 3 4 { x: -0.2164998036743057, y: -0.8828125, z: -0.4168571995932625 }
tip {
  x: 0.2723096038458212,
  y: 0.40250398831937984,
  z: -0.08407017840850298
}
margin 0.0100001
cand {
  x: -0.20724719026164606,
  y: -0.8861985691525828,
  z: -0.41436782954347245
} 3 0.0018646744861140676 0.00002869576865570031 1.0000000000000002 0.9633273850089832
cand { x: 0.12475562048961962, y: -0.9921875, z: 0 } 3 0.0016905823924942016 0.0008254734000702653 0.8534198910152563 
0.9617903744758276
cand { x: -0.15870686828235658, y: -0.9765625, z: 0.14538849182021493 } 4 0.0009483780313022643 0 0.8380755289186713 
0.9232323806340925
cand { x: 0.024196421263342933, y: -0.9609375, z: -0.2757057385906156 } 3 0.0020198764651382217 0.0006719584431006363 
0.9608103857163184 0.9970149634508508
cand { x: 0.1984520859101945, y: -0.9453125, z: 0.25884560444721244 } 3 0.0013409399153537557 0.0008741369522176218 
0.6893486563939406 0.8552136886335795
cand { x: -0.3627184501434929, y: -0.9296875, z: -0.06415978701065378 } 4 0.000977235051497551 0 0.9256458635949156 
0.9317661331862449
cand { x: 0.34220466581148284, y: -0.9140625, z: -0.21768259643481225 } 3 0.002466066658309252 0.0015646916500480293 
0.8293205891462581 0.9276178884275997
cand { x: -0.2164998036743057, y: -0.8828125, z: -0.4168571995932625 } 3 0.001852852339617371 0.0000010012956787354421 
0.9999483633587426 0.9609030952223067
cand { x: -0.48459102000426063, y: -0.8515625, z: 0.2000321272320531 } 4 0.00030812978509454046 0 0.7721967179657948 
0.8001093222414208
cand { x: 0.23261713109826415, y: -0.8359375, z: -0.49708929420513875 } 3 0.0027879681072693185 0.0013660867726979706 
0.8985751815032268 0.9183445879510919
cand { x: -0.5136746827481933, y: -0.8046875, z: -0.297684980553761 } 4 0.0011252495398175934 0 0.9429216251028273 
0.8678780600358142
cand { x: -0.08384967380056446, y: -0.7578125, z: -0.6470621662926128 } 3 0.0024953725170772725 0.0004755681538465631 
0.9570717079118316 0.8867638264117214
cand { x: -0.46996131317866585, y: -0.6796875, z: -0.5631707258541889 } 4 0.0016602387638815965 0 0.9330960829934704 
0.8046879656403045
picked 3 4 { x: -0.3627184501434929, y: -0.9296875, z: -0.06415978701065378 }
tip {
  x: 0.2724231454623141,
  y: 0.40223300100388404,
  z: -0.08327475849878489
}
(node:34544) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

codex
The new sweep unnecessarily reroutes a guide in the shipped preset, makes nearly disabled shell clamps move cards 
abruptly, and introduces a TypeScript/C# parity regression on a seed-only variation.

Full review comments:

- [P2] Compare feasible directions before accepting a shell correction — 
C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:234-244
  On the shipped undercut preset, guide 32’s fifth segment rotates 39° because the first fully feasible candidate 
skips the sphere search. The existing sphere samples contain an endpoint that clears the head, stays inside the shell, 
preserves segment length, and needs only an 11° turn. The larger correction changes the next segment’s forward 
direction and sends the tip 0.111 preset units away from its previous position. Compare the refined directions by how 
closely they follow the authored tangent before committing to one.

- [P2] Refine near-boundary directions before rejecting them — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:215-221
  With the shipped preset at `seed: 99`, changing `sdfMargin` from `0.01` to `0.0100001` moves guide 245’s tip by 
`8.5e-4` preset units. A sphere sample crosses the hard shell cutoff by roughly `1e-8`, so the sweep switches to a 
different direction before bisection can refine it. The TypeScript and C# math-shim outputs also diverge by about 
`8.5e-4` on this guide at the original margin. Refine directions near the shell boundary before discarding them, and 
add this multi-segment case to the [CX-3 parity gate](docs/v2-split/PLAN.md#L52).

- [P2] Make weak shell clamps approach the disabled result — 
C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1061-1062
  Changing only `clampStrength` from `0` to `0.000001` on the shipped preset moves child 158’s tip by 0.038 preset 
units; on the parent commit the same change moved that tip by less than `1e-7`. Any positive strength turns on a hard 
endpoint constraint during push-out, even when the initial clamp is effectively disabled. Scale the push-out shell 
correction with clamp strength so turning the clamp down approaches the zero-strength geometry.
The new sweep unnecessarily reroutes a guide in the shipped preset, makes nearly disabled shell clamps move cards abruptly, and introduces a TypeScript/C# parity regression on a seed-only variation.

Full review comments:

- [P2] Compare feasible directions before accepting a shell correction — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:234-244
  On the shipped undercut preset, guide 32’s fifth segment rotates 39° because the first fully feasible candidate skips the sphere search. The existing sphere samples contain an endpoint that clears the head, stays inside the shell, preserves segment length, and needs only an 11° turn. The larger correction changes the next segment’s forward direction and sends the tip 0.111 preset units away from its previous position. Compare the refined directions by how closely they follow the authored tangent before committing to one.

- [P2] Refine near-boundary directions before rejecting them — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:215-221
  With the shipped preset at `seed: 99`, changing `sdfMargin` from `0.01` to `0.0100001` moves guide 245’s tip by `8.5e-4` preset units. A sphere sample crosses the hard shell cutoff by roughly `1e-8`, so the sweep switches to a different direction before bisection can refine it. The TypeScript and C# math-shim outputs also diverge by about `8.5e-4` on this guide at the original margin. Refine directions near the shell boundary before discarding them, and add this multi-segment case to the [CX-3 parity gate](docs/v2-split/PLAN.md#L52).

- [P2] Make weak shell clamps approach the disabled result — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1061-1062
  Changing only `clampStrength` from `0` to `0.000001` on the shipped preset moves child 158’s tip by 0.038 preset units; on the parent commit the same change moved that tip by less than `1e-7`. Any positive strength turns on a hard endpoint constraint during push-out, even when the initial clamp is effectively disabled. Scale the push-out shell correction with clamp strength so turning the clamp down approaches the zero-strength geometry.

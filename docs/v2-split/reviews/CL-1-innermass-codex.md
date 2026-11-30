codex : OpenAI Codex v0.171.0-alpha.13.2
At line:1 char:302
+ ... tch {} } }; codex review --commit b138fe6 -c model="gpt-6.2-sol" -c m ...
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
session id: 01a22b6f-e990-7281-a072-048527a43f25
--------
user
commit b138fe6
exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'git status --short; git show --stat 
--oneline b138fe6; git rev-parse --show-toplevel; Get-ChildItem -Force -Name; Get-ChildItem -Path 
AGENTS.override.md,AGENTS.md -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName; $i=0; Get-Content 
-LiteralPath $_.FullName | ForEach-Object { '"'{0}: {1}' -f (++"'$i),$_ } }' in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 289ms:
warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
?? docs/previews/v2-slice2/work/
?? docs/v2-split/reviews/CL-1-innermass-codex.md
b138fe6 V2 CL-1: InnerMass under-layer (flat scalp-laid cards, preset opt-in)
 docs/v2-split/CLAUDE_LOG.md                        |   10 +
 docs/v2-split/reviews/CL-1-pushout2-codex.md       | 6839 ++++++++++++++++++++
 src/v2/universalCompiler.ts                        |  279 +-
 tools/parity/V2LookRender.cs                       |   87 +-
 .../Runtime/V2/AetherStrandUniversalCompiler.cs    |  249 +-
 5 files changed, 7375 insertions(+), 89 deletions(-)
C:/Dev/scratch/AetherStrand-v2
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
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 
'$p='"'C:/Users/jayce/.codex/plugins/cache/openai-curated-remote/unity/0.1.10-beta/skills/using-unity/SKILL.md'; 
if(Test-Path "'$p){Get-Content $p}; git config --get-regexp '"'agents|fallback'; git ls-tree -r --name-only b138fe6 | 
Select-String '(?i)("'^|/)(AGENTS('"\\.override)?\\.md|CLAUDE\\.md|GEMINI\\.md)"'$'"'; git rev-parse --short HEAD; git 
show --format=fuller --no-patch b138fe6; git show b138fe6 -- docs/v2-split/CLAUDE_LOG.md" in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 424ms:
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
b138fe6
commit b138fe63114f4176403b1cb96c87b092d4e0da41
Author:     Jaycee <jayceemccullough@gmail.com>
AuthorDate: Mon Nov 30 01:51:16 2026 -0600
Commit:     Jaycee <jayceemccullough@gmail.com>
CommitDate: Mon Nov 30 01:51:16 2026 -0600

    V2 CL-1: InnerMass under-layer (flat scalp-laid cards, preset opt-in)
    
    Per main-lock guide, wide Flat2 cards root on the scalp, follow the
    guide's flow laid onto the head SDF, and stop at the main-lock zone
    edge. Off unless preset.innerMass is set, so the shipped preset
    compiles unchanged. TS and C# mirror; look harness walks cards by
    their own column count and logs root gap to skin.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
commit b138fe63114f4176403b1cb96c87b092d4e0da41
Author: Jaycee <jayceemccullough@gmail.com>
Date:   Mon Nov 30 01:51:16 2026 -0600

    V2 CL-1: InnerMass under-layer (flat scalp-laid cards, preset opt-in)
    
    Per main-lock guide, wide Flat2 cards root on the scalp, follow the
    guide's flow laid onto the head SDF, and stop at the main-lock zone
    edge. Off unless preset.innerMass is set, so the shipped preset
    compiles unchanged. TS and C# mirror; look harness walks cards by
    their own column count and logs root gap to skin.
    
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

diff --git a/docs/v2-split/CLAUDE_LOG.md b/docs/v2-split/CLAUDE_LOG.md
index 1c4b031..0e0aeb0 100644
--- a/docs/v2-split/CLAUDE_LOG.md
+++ b/docs/v2-split/CLAUDE_LOG.md
@@ -102,3 +102,13 @@ CX-3 on this commit: same 46 FAIL fields as the pre-CL-1 baseline, exact counts
   - Unity `cg1`: 0 invalid roots, 0 inside, Bishop 43.09, pixel coverage top/fade all 0.947/0.767 (was 0.945/0.766). 
Sheet `work/sheet_cg1.png` (top before, bottom after): same look, no new artefacts.
 - Known limit (Codex): if no same-length clearing direction exists, the fallback can change a segment's length. 0 
cases measured on these presets.
 
+
+## 2026-11-30 CL-1 InnerMass under-layer (geometry, off unless the preset asks)
+
+- Codex review of 80a7f47 (`reviews/CL-1-pushout2-codex.md`): 3 P2s, all one root. The push-out direction choice is 
discrete (rank tiers, first-feasible early exit, hard shell cutoff), so small input changes jump the result: guide 32 
turns 39 deg where 11 deg was available; seed 99 TS/C# differ 8.5e-4 on guide 245; clampStrength 0 -> 1e-6 moves child 
158 by 0.038. Handed to Codex (gpt-6.2-astra high, read-only) for a continuous direction choice; lands as its own 
commit with CX-3 on seed 99 and clampStrength 1e-6 added.
+- Commit (this entry): InnerMass cards (`CardLayerId.InnerMass`, `preset.innerMass`), TS and C# mirror. This is the 
game pipeline's flat inner layer: per main-lock guide, `perGuide` wide Flat2 cards root on the scalp between the 
guide's children, copy the guide's flow, are laid onto the head at the push-out margin (4 SDF steps), and stop where 
they leave the main-lock zone (bisected). Frames fully scalp-aligned, no arch. Absent block or perGuide 0 = no cards, 
so the shipped preset compiles exactly as before.
+  - Self-set limits: lay clearance 1e-4 web above the margin (1000x float32 SDF rounding; without it points sit 
exactly at the margin and CX-3 `sdfPushedPoints` flips between compilers); lay gradient epsilon 1e-3 (gradient noise 
times lift height moved tangents 4e-3 between compilers); cards cut below 10 % of their intended length are dropped 
(no stable frame).
+  - Codex's trim scales a child about its root, which would lift a head-hugging card off the head; InnerMass cuts by 
arc prefix instead (`arcPrefix`).
+- Checks with `innerMass {perGuide 2, lengthScale 0.55, widthScale 1.6, spread 0.5, tipTaper 0.6}` (scratch preset 
`p_inner.json`): 210 cards, arc p50 28.3 mm, +4,200 triangles (76,500 total). CX-3: same 45 failing fields and maxima 
as 80a7f47, layer 0 count 210/210. Unity `inner1`: 0 invalid roots, 0 inside after push, Bishop 43.09, outer lift 
unchanged (main p50 12.0, front-top p50 20.45 mm). Pixel coverage top front/3-4/side/back 0.887/0.935/0.996/1.000 (was 
0.833/0.912/0.978/0.999); fade unchanged (CL-6). Sheet `work/sheet_inner1.png`.
+- Harness: `V2LookRender.cs` walks cards by their own column count (Flat2 InnerMass has fewer), reports InnerMass 
lift separately, and logs `rootGapMm` (root distance to Tobin skin before the binding push): front-top p50 1.73 / p90 
2.94 mm, other top 1.39, fade p50 4.36 / p90 7.23 mm.
+- Open: a bare patch at the front-top hairline remains in the front view although the InnerMass UV map covers 0.999 
of the top zone. Standoff does not explain it (1.7 mm). Next: check the marker's polygon offset at grazing angles, 
InnerMass frames turning edge-on, and cuts at the hairline. InnerMass is not yet in the shipped preset.

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'git show --format= b138fe6 -- 
src/v2/universalCompiler.ts; git show --format= b138fe6 -- tools/parity/V2LookRender.cs' in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 88ms:
diff --git a/src/v2/universalCompiler.ts b/src/v2/universalCompiler.ts
index c3d66cf..2f11b80 100644
--- a/src/v2/universalCompiler.ts
+++ b/src/v2/universalCompiler.ts
@@ -23,6 +23,7 @@ import {
 } from "./meshSchema";
 import {
   defaultWebBustHeadSdf,
+  evalHeadSdf,
   evalHeadSdfDistance,
   HeadSdfConfig,
   pushSplineOutsideHeadSdf,
@@ -181,6 +182,26 @@ export interface ChildCardConfig {
   widthScale: number;
 }
 
+/**
+ * InnerMass cards (CardLayerId.InnerMass): the flat under-layer of game hair cards. Per main-lock
+ * guide, wide cards root on the scalp, follow the guide's flow laid onto the head at the push-out
+ * margin, and stop at the edge of the main-lock zone. They hide the scalp under lifted outer locks,
+ * so the outer layer keeps its lift. Absent or perGuide 0 = none, so presets without this block
+ * compile exactly as before.
+ */
+export interface InnerMassConfig {
+  /** InnerMass cards per main-lock guide. 0 = off. */
+  perGuide: number;
+  /** Card length as a share of its guide's arc length (cut shorter at the main-lock zone edge). */
+  lengthScale: number;
+  /** Card width relative to ribbonStyle.baseWidth. */
+  widthScale: number;
+  /** Root offset from the guide root, as a fraction of the guide's blue-noise radius. */
+  spread: number;
+  /** Width at the tip relative to full width. 0 means ribbonStyle.tipTaper. */
+  tipTaper: number;
+}
+
 export interface RibbonStyleConfig {
   baseWidth: number;
   shortWidthScale: number;
@@ -218,6 +239,7 @@ export interface HairPresetV2 {
   modifiers: HairModifierConfig[];
   ribbonStyle: RibbonStyleConfig;
   childCards?: ChildCardConfig;
+  innerMass?: InnerMassConfig;
 }
 
 export interface CompiledGuideCurve {
@@ -251,6 +273,8 @@ export interface HairCompileResult {
   guides: CompiledGuideCurve[];
   /** Child cards (empty when childCards is off). Meshed after the guides, in this order. */
   children: CompiledGuideCurve[];
+  /** InnerMass cards (empty when innerMass is off). Meshed after the children, in this order. */
+  innerMass: CompiledGuideCurve[];
   stats: CompilerStats;
 }
 
@@ -900,6 +924,50 @@ function trimToArcLength(pts: readonly Vec3[], target: number): Vec3[] {
  * guides are identical with or without children. Every child draws 4 numbers whether or not its
  * root is accepted, so one rejection never shifts the others.
  */
+/**
+ * Rigid copy of a guide's shape at a new root, turned by the minimal rotation from the guide's scalp
+ * normal to the new root's (guide interpolation in the local scalp frame). Also returns the largest
+ * distance between a copied point and the guide point it came from.
+ */
+function rigidCopyAtRoot(
+  g: CompiledGuideCurve,
+  root: Vec3,
+  nc: Vec3
+): { copy: Vec3[]; maxOffset: number } {
+  const n = g.points.length;
+  const ng = g.rootScalpNormal;
+  const axis: Vec3 = {
+    x: ng.y * nc.z - ng.z * nc.y,
+    y: ng.z * nc.x - ng.x * nc.z,
+    z: ng.x * nc.y - ng.y * nc.x,
+  };
+  const sinT = Math.hypot(axis.x, axis.y, axis.z);
+  const cosT = Math.max(-1, Math.min(1, ng.x * nc.x + ng.y * nc.y + ng.z * nc.z));
+  const kx = sinT > 1e-6 ? axis.x / sinT : 0;
+  const ky = sinT > 1e-6 ? axis.y / sinT : 0;
+  const kz = sinT > 1e-6 ? axis.z / sinT : 0;
+  const copy: Vec3[] = new Array(n);
+  let maxOffset = 0;
+  for (let i = 0; i < n; i++) {
+    let rx = g.points[i].x - g.points[0].x;
+    let ry = g.points[i].y - g.points[0].y;
+    let rz = g.points[i].z - g.points[0].z;
+    if (sinT > 1e-6) {
+      const kd = kx * rx + ky * ry + kz * rz;
+      const cx = ky * rz - kz * ry;
+      const cy = kz * rx - kx * rz;
+      const cz = kx * ry - ky * rx;
+      const nx = rx * cosT + cx * sinT + kx * kd * (1 - cosT);
+      const ny = ry * cosT + cy * sinT + ky * kd * (1 - cosT);
+      const nz = rz * cosT + cz * sinT + kz * kd * (1 - cosT);
+      rx = nx; ry = ny; rz = nz;
+    }
+    copy[i] = { x: root.x + rx, y: root.y + ry, z: root.z + rz };
+    maxOffset = Math.max(maxOffset, dist3(copy[i], g.points[i]));
+  }
+  return { copy, maxOffset };
+}
+
 export function generateChildCards(
   preset: HairPresetV2,
   surface: ScalpSurfaceConfig,
@@ -962,37 +1030,7 @@ export function generateChildCards(
       // guide's scalp normal to the child's (guide interpolation in the local scalp frame), then
       // blended toward the guide toward the tip (smoothstep: no kink at either end). A rigid copy
       // keeps the guide's own bends, so it cannot fold (carrying the offset along Bishop frames did).
-      const ng = g.rootScalpNormal;
-      const nc = csp.normal;
-      const axis: Vec3 = {
-        x: ng.y * nc.z - ng.z * nc.y,
-        y: ng.z * nc.x - ng.x * nc.z,
-        z: ng.x * nc.y - ng.y * nc.x,
-      };
-      const sinT = Math.hypot(axis.x, axis.y, axis.z);
-      const cosT = Math.max(-1, Math.min(1, ng.x * nc.x + ng.y * nc.y + ng.z * nc.z));
-      const kx = sinT > 1e-6 ? axis.x / sinT : 0;
-      const ky = sinT > 1e-6 ? axis.y / sinT : 0;
-      const kz = sinT > 1e-6 ? axis.z / sinT : 0;
-      const copy: Vec3[] = new Array(n);
-      let maxOffset = 0;
-      for (let i = 0; i < n; i++) {
-        let rx = g.points[i].x - g.points[0].x;
-        let ry = g.points[i].y - g.points[0].y;
-        let rz = g.points[i].z - g.points[0].z;
-        if (sinT > 1e-6) {
-          const kd = kx * rx + ky * ry + kz * rz;
-          const cx = ky * rz - kz * ry;
-          const cy = kz * rx - kx * rz;
-          const cz = kx * ry - ky * rx;
-          const nx = rx * cosT + cx * sinT + kx * kd * (1 - cosT);
-          const ny = ry * cosT + cy * sinT + ky * kd * (1 - cosT);
-          const nz = rz * cosT + cz * sinT + kz * kd * (1 - cosT);
-          rx = nx; ry = ny; rz = nz;
-        }
-        copy[i] = { x: childRoot.x + rx, y: childRoot.y + ry, z: childRoot.z + rz };
-        maxOffset = Math.max(maxOffset, dist3(copy[i], g.points[i]));
-      }
+      const { copy, maxOffset } = rigidCopyAtRoot(g, childRoot, csp.normal);
 
       // Convergence must not turn the child back on itself. Along the strand the child moves at about
       // g' - w' * d (g' = guide arc per unit t, d = child-to-guide offset, w' <= 1.5 x clump for
@@ -1027,6 +1065,155 @@ export function generateChildCards(
   return children;
 }
 
+/**
+ * The first `target` of a polyline's arc length (all of it when shorter): its points up to that arc
+ * position plus the interpolated end point, so the cut follows the curve itself. Point count varies;
+ * callers resample. (trimToArcLength scales about the root, which suits a lifted child but sinks a
+ * curve that hugs the head: the scaled chord dips under it.)
+ */
+function arcPrefix(pts: readonly Vec3[], target: number): Vec3[] {
+  const out: Vec3[] = [{ ...pts[0] }];
+  let acc = 0;
+  for (let i = 1; i < pts.length; i++) {
+    const sl = dist3(pts[i - 1], pts[i]);
+    if (acc + sl >= target) {
+      const a = sl > 1e-12 ? clamp01((target - acc) / sl) : 0;
+      out.push({
+        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * a,
+        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * a,
+        z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * a,
+      });
+      return out;
+    }
+    out.push({ ...pts[i] });
+    acc += sl;
+  }
+  return out;
+}
+
+/** Iterations that lay an InnerMass point onto the head SDF (one linear step falls short where the
+ * SDF is not a true distance: smooth unions, ellipsoids). */
+const INNER_MASS_LAY_ITERATIONS = 4;
+/** Laid InnerMass points sit this far (preset units, 1e-4 = 0.034 mm on Tobin) outside the push-out
+ * margin, 1000x float32 SDF rounding, so both compilers agree that push-out leaves them alone (a point laid
+ * exactly on the margin is inside it in one compiler and outside in the other). */
+const INNER_MASS_LAY_CLEARANCE = 1e-4;
+/** Central-difference step for the laying gradient. Laying moves a point up to the full lift height along
+ * the gradient, so gradient noise is multiplied by that height; the default 1e-4 step leaves float32
+ * gradients about 5e-4 rad off, 1e-3 cuts that tenfold on a head whose curvature radius is ~0.3. */
+const INNER_MASS_LAY_GRADIENT_EPS = 1e-3;
+/** Bisection steps that find where an InnerMass card leaves the main-lock zone. */
+const INNER_MASS_EDGE_STEPS = 12;
+/** An InnerMass card cut shorter than this share of its intended length is dropped: a stub that
+ * short has near-zero segments and no stable frame. */
+const INNER_MASS_MIN_SHARE = 0.1;
+
+export function generateInnerMassCards(
+  preset: HairPresetV2,
+  surface: ScalpSurfaceConfig,
+  headSdf: HeadSdfConfig,
+  guides: readonly CompiledGuideCurve[]
+): CompiledGuideCurve[] {
+  const cfg = preset.innerMass;
+  const out: CompiledGuideCurve[] = [];
+  if (!cfg || cfg.perGuide <= 0) return out;
+
+  const threshold = preset.ribbonStyle.lengthLayerThreshold;
+  const rootOffset = preset.guideGeneration.rootOffset;
+  const height = preset.guideGeneration.sdfMargin + INNER_MASS_LAY_CLEARANCE;
+  const lengthScale = Math.max(cfg.lengthScale, 0);
+  const inMainZone = (u: number, v: number): boolean =>
+    rootIsValid(preset, u, v) >= 0 && sampleScalpFields(preset.scalpFields, u, v).length >= threshold;
+  const pointInMainZone = (p: Vec3): boolean => {
+    const uv = worldToScalpUv(p, surface);
+    return inMainZone(uv.x, uv.y);
+  };
+
+  for (let gi = 0; gi < guides.length; gi++) {
+    const g = guides[gi];
+    const n = g.points.length;
+    if (g.targetLength < threshold || n < 2) continue;
+
+    const gsp = evalScalpSurface(g.rootUv.x, g.rootUv.y, surface);
+    const parentArc = arcLength(g.points);
+    const want = lengthScale * parentArc;
+    if (want <= 1e-9) continue;
+
+    for (let k = 0; k < cfg.perGuide; k++) {
+      // Roots spread evenly around the guide, starting opposite its phase so they fall between children.
+      const ang = g.seed * 2 * Math.PI + Math.PI + (2 * Math.PI * k) / cfg.perGuide;
+      const dist = cfg.spread * g.rootRadius;
+      const ca = Math.cos(ang) * dist;
+      const sa = Math.sin(ang) * dist;
+      const cand: Vec3 = {
+        x: gsp.position.x + gsp.tangentU.x * ca + gsp.tangentV.x * sa,
+        y: gsp.position.y + gsp.tangentU.y * ca + gsp.tangentV.y * sa,
+        z: gsp.position.z + gsp.tangentU.z * ca + gsp.tangentV.z * sa,
+      };
+      const uv = worldToScalpUv(cand, surface);
+      if (!inMainZone(uv.x, uv.y)) continue;
+
+      const csp = evalScalpSurface(uv.x, uv.y, surface);
+      const root: Vec3 = {
+        x: csp.position.x + csp.normal.x * rootOffset,
+        y: csp.position.y + csp.normal.y * rootOffset,
+        z: csp.position.z + csp.normal.z * rootOffset,
+      };
+      const { copy } = rigidCopyAtRoot(g, root, csp.normal);
+
+      // Lay the copy onto the head at the push-out margin: same flow, no lift.
+      const laid: Vec3[] = copy.map((q) => {
+        let p = { x: q.x, y: q.y, z: q.z };
+        for (let it = 0; it < INNER_MASS_LAY_ITERATIONS; it++) {
+          const s = evalHeadSdf(p, headSdf, INNER_MASS_LAY_GRADIENT_EPS);
+          const d = s.distance - height;
+          p = { x: p.x - s.gradient.x * d, y: p.y - s.gradient.y * d, z: p.z - s.gradient.z * d };
+        }
+        return p;
+      });
+
+      // Stop at the main-lock zone edge (hairline, fade boundary): bisect the first segment that leaves it.
+      let limit = arcLength(laid);
+      let acc = 0;
+      for (let i = 1; i < n; i++) {
+        const a = laid[i - 1];
+        const b = laid[i];
+        const segLen = dist3(a, b);
+        if (!pointInMainZone(b)) {
+          let lo = 0;
+          let hi = 1;
+          for (let it = 0; it < INNER_MASS_EDGE_STEPS; it++) {
+            const t = 0.5 * (lo + hi);
+            const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
+            if (pointInMainZone(q)) lo = t;
+            else hi = t;
+          }
+          limit = acc + segLen * lo;
+          break;
+        }
+        acc += segLen;
+      }
+
+      const target = Math.min(want, limit);
+      if (target < INNER_MASS_MIN_SHARE * want) continue;
+
+      out.push({
+        rootUv: { x: uv.x, y: uv.y },
+        rootScalpNormal: csp.normal,
+        seed: g.seed,
+        targetLength: g.targetLength,
+        clumpDensity: g.clumpDensity,
+        rootRadius: g.rootRadius,
+        parentIndex: gi,
+        // Laying collapses the lifted part of the copy, so points bunch: cut to the target, then
+        // space the points evenly so every segment has a stable frame.
+        points: resamplePolyline(arcPrefix(laid, target), n),
+      });
+    }
+  }
+  return out;
+}
+
 export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
   const surface = resolveCustomBlock(preset.useCustomScalpSurface, preset.scalpSurface, defaultWebBustScalpSurface);
   const headSdf = resolveCustomBlock(preset.useCustomHeadSdf, preset.headSdf, defaultWebBustHeadSdf);
@@ -1048,7 +1235,11 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
     shellClampedPoints += result.clampedCount;
     return result.points;
   });
-  const allCurves = guides.concat(children);
+  // Step 3c: InnerMass under-layer
+  const innerMass = generateInnerMassCards(preset, surface, headSdf, guides);
+  const allCurves = guides.concat(children, innerMass);
+  const innerStart = guides.length + children.length;
+  const im = preset.innerMass;
   const childWidth = preset.childCards && preset.childCards.widthScale > 0 ? preset.childCards.widthScale : 1;
 
   // Step 4 & 5: Guide-Shell silhouette clamp + Analytical Head SDF push-out
@@ -1060,7 +1251,13 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
 
   const shellExcess = preset.guideShell.clampStrength > 0
     ? (p: Vec3) => clampPointToGuideShell(p, surface, preset.guideShell).excess : undefined;
-  for (const g of allCurves) {
+  for (let ci = 0; ci < allCurves.length; ci++) {
+    const g = allCurves[ci];
+    const isInner = ci >= innerStart;
+    // InnerMass lies flat on the scalp: flat section, frames fully aligned to the scalp normal.
+    const alignBias = isInner ? 1 : style.scalpAlignBias;
+    // Guides are clamped here; children were clamped before their trim, and InnerMass lies on the
+    // head, under the shell by construction.
     let shellPoints = g.points;
     if (g.parentIndex < 0) {
       const result = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
@@ -1100,7 +1297,7 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
     const frames = computeBishopFrames(
       g.points,
       g.rootScalpNormal,
-      style.scalpAlignBias,
+      alignBias,
       pointScalpNormals
     );
     for (let i = 1; i < frames.length; i++) {
@@ -1113,20 +1310,21 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
 
     const isFade = g.targetLength < style.lengthLayerThreshold;
     let cardWidth = isFade ? style.baseWidth * style.shortWidthScale : style.baseWidth;
-    if (g.parentIndex >= 0) cardWidth *= childWidth;
+    if (isInner && im) cardWidth = style.baseWidth * im.widthScale;
+    else if (g.parentIndex >= 0) cardWidth *= childWidth;
 
     cards.push({
       points: g.points,
       rootScalpNormal: g.rootScalpNormal,
       pointScalpNormals,
       width: cardWidth,
-      archRatio: style.archRatio,
+      archRatio: isInner ? 0 : style.archRatio,
       rootTaper: style.rootTaper,
-      tipTaper: style.tipTaper,
+      tipTaper: isInner && im && im.tipTaper > 0 ? im.tipTaper : style.tipTaper,
       bluntTip: style.bluntTip,
-      scalpAlignBias: style.scalpAlignBias,
-      crossSection: style.crossSection,
-      layerId: isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
+      scalpAlignBias: alignBias,
+      crossSection: isInner ? CrossSectionType.Flat2 : style.crossSection,
+      layerId: isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
       rootUv: g.rootUv,
       seed: g.seed,
     });
@@ -1155,6 +1353,7 @@ export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
     mesh,
     guides,
     children,
+    innerMass,
     stats: {
       guideCount: guides.length,
       childCount: children.length,
diff --git a/tools/parity/V2LookRender.cs b/tools/parity/V2LookRender.cs
index 271f86d..09be4a8 100644
--- a/tools/parity/V2LookRender.cs
+++ b/tools/parity/V2LookRender.cs
@@ -79,25 +79,56 @@ public static class V2LookRender
         int moved = AetherStrandV2HeadBinding.PushOutOfHead(surface, mesh, margin, out int pushSkipped);
         var after = AetherStrandV2HeadBinding.MeasurePenetration(surface, mesh.Positions);
 
-        // Roots: every card's first centre-line vertex is bound, so children count too.
-        int cols = CardColumns(mesh);
-        int rows = Mathf.Max(2, preset.GuideGeneration.SegmentsPerGuide) + 1;
-        int vpc = rows * cols;
-        int cardCount = mesh.VertexCount / vpc;
+        // One card per curve, meshed in this order: guides, children, InnerMass. Cards differ in columns (InnerMass
+        // is Flat2), so each card's first vertex is found by walking rows x columns.
         int childCount = result.Children == null ? 0 : result.Children.Count;
-        var roots = new Vector3[result.Guides.Count + childCount];
-        for (int i = 0; i < result.Guides.Count; i++) roots[i] = AetherStrandV2HeadBinding.WebToHead(fit, 
result.Guides[i].Points[0]);
-        for (int i = 0; i < childCount; i++) roots[result.Guides.Count + i] = 
AetherStrandV2HeadBinding.WebToHead(fit, result.Children[i].Points[0]);
+        int innerCount = result.InnerMass == null ? 0 : result.InnerMass.Count;
+        var curves = new List<CompiledGuideCurve>(result.Guides);
+        if (result.Children != null) curves.AddRange(result.Children);
+        if (result.InnerMass != null) curves.AddRange(result.InnerMass);
+        int innerStart = result.Guides.Count + childCount;
+        int cardCount = curves.Count;
+        var cardBase = new int[cardCount];
+        {
+            int v = 0;
+            for (int c = 0; c < cardCount; c++)
+            {
+                cardBase[c] = v;
+                int cols = 1;
+                while (v + cols < mesh.VertexCount && mesh.Uv0[v + cols].x > mesh.Uv0[v + cols - 1].x) cols++;
+                v += curves[c].Points.Length * cols;
+            }
+            if (v != mesh.VertexCount) throw new Exception("card walk ended at vertex " + v + " of " + 
mesh.VertexCount);
+        }
+        // Roots: every card's first centre-line vertex is bound, so children and InnerMass count too.
+        var roots = new Vector3[cardCount];
+        for (int i = 0; i < cardCount; i++) roots[i] = AetherStrandV2HeadBinding.WebToHead(fit, curves[i].Points[0]);
         AetherStrandV2HeadBinding.ProjectRoots(surface, roots, out var rootStats);
+        // Root gap to Tobin's skin by zone (head mm, + = above the skin). The fit is affine, so where the web
+        // head and Tobin's skull differ the whole card hovers or sinks there; push-out only fixes the sinking.
+        var gapFrontTop = new List<float>(); var gapTop = new List<float>(); var gapFade = new List<float>();
+        for (int i = 0; i < cardCount; i++)
+        {
+            var hit = AetherStrandV2HeadBinding.Closest(surface, roots[i]);
+            if (hit.Triangle < 0) continue;
+            float mm = hit.SignedDistance * 1000f; Vector2 ruv = curves[i].RootUv;
+            if (curves[i].TargetLength < preset.RibbonStyle.LengthLayerThreshold) gapFade.Add(mm);
+            else if (ruv.y >= 0.7f && Mathf.Abs(ruv.x - 0.5f) <= 0.2f) gapFrontTop.Add(mm);
+            else gapTop.Add(mm);
+        }
+        gapFrontTop.Sort(); gapTop.Sort(); gapFade.Sort();
+        Func<List<float>, string> Q3 = l => "{ \"n\": " + l.Count + ", \"p10\": " + F(P(l, 0.1f)) + ", \"p50\": " + 
F(P(l, 0.5f)) + ", \"p90\": " + F(P(l, 0.9f)) + " }";
+        string rootGapJson = "{ \"frontTop\": " + Q3(gapFrontTop) + ", \"otherTop\": " + Q3(gapTop) + ", \"fade\": " 
+ Q3(gapFade) + " }";
+        Debug.Log("V2LOOK root gap to skin mm (before push-out) " + rootGapJson);
 
         // ---- lift per card (centre line), by layer
-        var liftMain = new List<float>(); var liftFade = new List<float>(); var liftFront = new List<float>(); var 
liftBack = new List<float>();
+        var liftMain = new List<float>(); var liftFade = new List<float>(); var liftFront = new List<float>(); var 
liftBack = new List<float>(); var liftInner = new List<float>();
         // Measured on the compiled spline (guide or child points, fitted to the head), not on a ribbon vertex:
         // Curved4 has no vertex on the spline, so a ribbon vertex moves with card width and arch.
         for (int c = 0; c < cardCount; c++)
         {
-            int b = c * vpc;
-            Vector3[] spline = c < result.Guides.Count ? result.Guides[c].Points : result.Children[c - 
result.Guides.Count].Points;
+            int b = cardBase[c];
+            Vector3[] spline = curves[c].Points;
             float maxH = float.NegativeInfinity;
             foreach (Vector3 q in spline)
             {
@@ -106,33 +137,37 @@ public static class V2LookRender
             }
             if (float.IsInfinity(maxH)) continue;
             int layer = Mathf.RoundToInt(mesh.Uv3[b].w);
+            // InnerMass lies on the scalp by design: its own list, kept out of the outer-layer lift numbers.
+            if (layer == (int)CardLayerId.InnerMass) { liftInner.Add(maxH * 1000f); continue; }
             (layer == (int)CardLayerId.FadeCaps ? liftFade : liftMain).Add(maxH * 1000f);
             // Top zones by root UV (u = 0.5 is the front): front-top = the quiff (v >= 0.7, |u - 0.5| <= 0.2),
             // back-top = the anatomical crown (v >= 0.7, u <= 0.15 or u >= 0.85). Cards are meshed guides
             // first, then children, one card per curve.
-            Vector2 ruv = c < result.Guides.Count ? result.Guides[c].RootUv : result.Children[c - 
result.Guides.Count].RootUv;
+            Vector2 ruv = curves[c].RootUv;
             if (ruv.y >= 0.7f && Mathf.Abs(ruv.x - 0.5f) <= 0.2f) liftFront.Add(maxH * 1000f);
             if (ruv.y >= 0.7f && (ruv.x <= 0.15f || ruv.x >= 0.85f)) liftBack.Add(maxH * 1000f);
         }
 
         // ---- arc length per card (head space, mm) and the curve with the worst Bishop frame step
-        var arcMain = new List<float>(); var arcFade = new List<float>();
+        var arcMain = new List<float>(); var arcFade = new List<float>(); var arcInner = new List<float>();
         for (int c = 0; c < cardCount; c++)
         {
-            int b = c * vpc; float arc = 0f;
-            Vector3[] spline = c < result.Guides.Count ? result.Guides[c].Points : result.Children[c - 
result.Guides.Count].Points;
+            int b = cardBase[c]; float arc = 0f;
+            Vector3[] spline = curves[c].Points;
             for (int r = 1; r < spline.Length; r++)
                 arc += (AetherStrandV2HeadBinding.WebToHead(fit, spline[r]) - 
AetherStrandV2HeadBinding.WebToHead(fit, spline[r - 1])).magnitude;
-            (Mathf.RoundToInt(mesh.Uv3[b].w) == (int)CardLayerId.FadeCaps ? arcFade : arcMain).Add(arc * 1000f);
+            int layer = Mathf.RoundToInt(mesh.Uv3[b].w);
+            (layer == (int)CardLayerId.InnerMass ? arcInner : layer == (int)CardLayerId.FadeCaps ? arcFade : 
arcMain).Add(arc * 1000f);
         }
-        arcMain.Sort(); arcFade.Sort();
+        arcMain.Sort(); arcFade.Sort(); arcInner.Sort();
         {
-            var all = new List<CompiledGuideCurve>(result.Guides);
-            if (result.Children != null) all.AddRange(result.Children);
+            var all = curves;
             float worst = 0f; int wi = -1, wseg = -1;
             for (int i = 0; i < all.Count; i++)
             {
-                var fr = AetherStrandRibbonGeometry.ComputeBishopFrames(all[i].Points, all[i].RootScalpNormal, 
preset.RibbonStyle.ScalpAlignBias);
+                // Same frame bias the compiler meshes with: InnerMass is fully scalp-aligned.
+                float bias = i >= innerStart ? 1f : preset.RibbonStyle.ScalpAlignBias;
+                var fr = AetherStrandRibbonGeometry.ComputeBishopFrames(all[i].Points, all[i].RootScalpNormal, bias);
                 for (int k = 1; k < fr.Length; k++)
                 {
                     float deg = Mathf.Acos(Mathf.Clamp(Vector3.Dot(fr[k - 1].Normal, fr[k].Normal), -1f, 1f)) * 
Mathf.Rad2Deg;
@@ -143,12 +178,12 @@ public static class V2LookRender
             {
                 var w = all[wi]; var sbp = new StringBuilder();
                 foreach (var q in w.Points) sbp.Append(q.ToString("F4")).Append(' ');
-                Debug.Log("V2LOOK worst bishop " + F(worst) + " deg at curve " + wi + (w.ParentIndex >= 0 ? " (child 
of " + w.ParentIndex + ")" : " (guide)") +
+                Debug.Log("V2LOOK worst bishop " + F(worst) + " deg at curve " + wi + (wi >= innerStart ? " 
(InnerMass of " + w.ParentIndex + ")" : w.ParentIndex >= 0 ? " (child of " + w.ParentIndex + ")" : " (guide)") +
                           " seg " + wseg + " len " + F(w.TargetLength) + " uv " + w.RootUv + " pts " + sbp);
             }
         }
         Debug.Log("V2LOOK arc main p10/p50/p90 " + F(P(arcMain, 0.1f)) + "/" + F(P(arcMain, 0.5f)) + "/" + 
F(P(arcMain, 0.9f)) +
-                  " mm, fade p50 " + F(P(arcFade, 0.5f)) + " mm");
+                  " mm, fade p50 " + F(P(arcFade, 0.5f)) + " mm, InnerMass p50 " + F(P(arcInner, 0.5f)) + " mm");
 
         // ---- scene: hair parented to the head bone (positions are head-bone space)
         Mesh unityMesh = mesh.ToUnityMesh("V2_" + tag);
@@ -210,27 +245,29 @@ public static class V2LookRender
             new Renderer[0], cam, rt, outDir, tag, out string pixLog);
 
         // ---- report
-        liftMain.Sort(); liftFade.Sort(); liftFront.Sort(); liftBack.Sort();
+        liftMain.Sort(); liftFade.Sort(); liftFront.Sort(); liftBack.Sort(); liftInner.Sort();
         var sb = new StringBuilder();
         sb.Append("{\n");
         sb.AppendFormat("  \"tag\": \"{0}\", \"preset\": \"{1}\",\n", tag, preset.PresetId);
-        sb.AppendFormat("  \"children\": {0},\n", childCount);
+        sb.AppendFormat("  \"children\": {0}, \"innerMass\": {1},\n", childCount, innerCount);
         sb.AppendFormat("  \"guides\": {0}, \"cards\": {1}, \"vertices\": {2}, \"triangles\": {3}, \"compileMs\": 
{4},\n",
             result.Guides.Count, cardCount, mesh.VertexCount, mesh.Indices.Length / 3, F(compileMs));
         sb.AppendFormat("  \"compiler\": {{ \"shellClampedPoints\": {0}, \"sdfPushedPoints\": {1}, 
\"maxBishopStepDeg\": {2}, \"schemaErrors\": {3} }},\n",
             result.Stats.ShellClampedPoints, result.Stats.SdfPushedPoints, F(result.Stats.MaxBishopNormalStepDeg),
             result.Stats.ValidationErrors == null ? 0 : result.Stats.ValidationErrors.Count);
         sb.AppendFormat("  \"roots\": {{ \"invalid\": {0}, \"minMm\": {1}, \"maxMm\": {2} }},\n", 
rootStats.InvalidBindings, F(rootStats.MinDistanceMm), F(rootStats.MaxDistanceMm));
+        sb.Append("  \"rootGapMm\": ").Append(rootGapJson).Append(",\n");
         sb.AppendFormat("  \"pushOut\": {{ \"moved\": {0}, \"skipped\": {1} }}, \"penetrationAfter\": {2},\n", moved, 
pushSkipped, after.VerticesInside);
         sb.AppendFormat("  \"liftMainMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", 
liftMain.Count, F(P(liftMain, 0.5f)), F(P(liftMain, 0.9f)), F(P(liftMain, 1f)));
         sb.AppendFormat("  \"liftFadeMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", 
liftFade.Count, F(P(liftFade, 0.5f)), F(P(liftFade, 0.9f)), F(P(liftFade, 1f)));
         sb.AppendFormat("  \"liftFrontTopMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", 
liftFront.Count, F(P(liftFront, 0.5f)), F(P(liftFront, 0.9f)), F(P(liftFront, 1f)));
+        sb.AppendFormat("  \"liftInnerMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3}, \"arcP50\": 
{4} }},\n", liftInner.Count, F(P(liftInner, 0.5f)), F(P(liftInner, 0.9f)), F(P(liftInner, 1f)), F(P(arcInner, 0.5f)));
         sb.AppendFormat("  \"liftBackTopMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", 
liftBack.Count, F(P(liftBack, 0.5f)), F(P(liftBack, 0.9f)), F(P(liftBack, 1f)));
         sb.AppendFormat("  \"rayCoverageGeom\": {{ \"topSamples\": {0}, \"top\": {1}, \"fadeSamples\": {2}, \"fade\": 
{3} }},\n", topN, F(topCov), fadeN, F(fadeCov));
         sb.Append("  \"pixelCoverage\": ").Append(pixJson).Append("\n");
         sb.Append("}\n");
         File.WriteAllText(Path.Combine(outDir, tag + "_look.json"), sb.ToString(), new UTF8Encoding(false));
-        Debug.Log("V2LOOK " + tag + " guides " + result.Guides.Count + " children " + childCount + " cards " + 
cardCount + " verts " + mesh.VertexCount +
+        Debug.Log("V2LOOK " + tag + " guides " + result.Guides.Count + " children " + childCount + " innerMass " + 
innerCount + " cards " + cardCount + " verts " + mesh.VertexCount +
                   " | lift main p50/p90/max " + F(P(liftMain, 0.5f)) + "/" + F(P(liftMain, 0.9f)) + "/" + 
F(P(liftMain, 1f)) + " mm" +
                   " | front-top " + F(P(liftFront, 0.5f)) + "/" + F(P(liftFront, 0.9f)) + "/" + F(P(liftFront, 1f)) +
                   " | back-top " + F(P(liftBack, 0.5f)) + "/" + F(P(liftBack, 0.9f)) + "/" + F(P(liftBack, 1f)) +

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git show --format= b138fe6 -- unity-plugin; 
git ls-tree -r --name-only b138fe6 | Select-String -Pattern 'test|spec|v2-split|parity|AGENTS'" in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 330ms:
diff --git a/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs 
b/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs
index 7f9c671..dcd6fb3 100644
--- a/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs
+++ b/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs
@@ -85,6 +85,28 @@ namespace AetherStrand.V2
         public float WidthScale;
     }
 
+    /// <summary>
+    /// InnerMass cards (CardLayerId.InnerMass): the flat under-layer of game hair cards. Per main-lock
+    /// guide, wide cards root on the scalp, follow the guide's flow laid onto the head at the push-out
+    /// margin, and stop at the edge of the main-lock zone. They hide the scalp under lifted outer locks,
+    /// so the outer layer keeps its lift. PerGuide 0 = none, so presets without this block compile
+    /// exactly as before.
+    /// </summary>
+    [Serializable]
+    public struct InnerMassConfig
+    {
+        /// <summary>InnerMass cards per main-lock guide. 0 = off.</summary>
+        public int PerGuide;
+        /// <summary>Card length as a share of its guide's arc length (cut shorter at the main-lock zone 
edge).</summary>
+        public float LengthScale;
+        /// <summary>Card width relative to RibbonStyle.BaseWidth.</summary>
+        public float WidthScale;
+        /// <summary>Root offset from the guide root, as a fraction of the guide's blue-noise radius.</summary>
+        public float Spread;
+        /// <summary>Width at the tip relative to full width. 0 means RibbonStyle.TipTaper.</summary>
+        public float TipTaper;
+    }
+
     [Serializable]
     public struct RibbonStyleConfig
     {
@@ -119,6 +141,7 @@ namespace AetherStrand.V2
         public List<HairModifierConfig> Modifiers = new List<HairModifierConfig>();
         public RibbonStyleConfig RibbonStyle;
         public ChildCardConfig ChildCards;
+        public InnerMassConfig InnerMass;
     }
 
     public sealed class CompiledGuideCurve
@@ -155,6 +178,8 @@ namespace AetherStrand.V2
         public List<CompiledGuideCurve> Guides;
         /// <summary>Child cards (empty when ChildCards is off). Meshed after the guides, in this order.</summary>
         public List<CompiledGuideCurve> Children;
+        /// <summary>InnerMass cards (empty when InnerMass is off). Meshed after the children, in this 
order.</summary>
+        public List<CompiledGuideCurve> InnerMass;
         public CompilerStats Stats;
     }
 
@@ -764,6 +789,30 @@ namespace AetherStrand.V2
             return result;
         }
 
+        /// <summary>Rigid copy of a guide's shape at a new root, turned by the minimal rotation from the guide's
+        /// scalp normal to the new root's (guide interpolation in the local scalp frame). maxOffset is the
+        /// largest distance between a copied point and the guide point it came from.</summary>
+        private static Vector3[] RigidCopyAtRoot(CompiledGuideCurve g, Vector3 root, Vector3 nc, out float maxOffset)
+        {
+            int n = g.Points.Length;
+            Vector3 ng = g.RootScalpNormal;
+            Vector3 axis = Vector3.Cross(ng, nc);
+            float sinT = axis.magnitude;
+            float cosT = Mathf.Clamp(Vector3.Dot(ng, nc), -1f, 1f);
+            Vector3 kAxis = sinT > 1e-6f ? axis / sinT : axis; // only read when sinT > 1e-6
+            var copy = new Vector3[n];
+            maxOffset = 0f;
+            for (int i = 0; i < n; i++)
+            {
+                Vector3 rel = g.Points[i] - g.Points[0];
+                if (sinT > 1e-6f)
+                    rel = rel * cosT + Vector3.Cross(kAxis, rel) * sinT + kAxis * (Vector3.Dot(kAxis, rel) * (1f - 
cosT));
+                copy[i] = root + rel;
+                maxOffset = Mathf.Max(maxOffset, Vector3.Distance(copy[i], g.Points[i]));
+            }
+            return copy;
+        }
+
         /// <summary>
         /// Step 3b: child cards per guide (AET-27 coverage). Runs after the modifier stack, so children
         /// inherit the final guide shape, and before the shell clamp and SDF push-out, so they get the
@@ -829,21 +878,7 @@ namespace AetherStrand.V2
                     // A rigid copy keeps the guide's own bends, so it cannot fold; carrying the offset along the
                     // guide's Bishop frames did fold (133 deg) where a short kinked guide turned faster than
                     // its segment length allows for a root offset of several segments.
-                    Vector3 ng = g.RootScalpNormal, nc = csp.Normal;
-                    Vector3 axis = Vector3.Cross(ng, nc);
-                    float sinT = axis.magnitude;
-                    float cosT = Mathf.Clamp(Vector3.Dot(ng, nc), -1f, 1f);
-                    Vector3 kAxis = sinT > 1e-6f ? axis / sinT : axis; // only read when sinT > 1e-6
-                    var copy = new Vector3[n];
-                    float maxOffset = 0f;
-                    for (int i = 0; i < n; i++)
-                    {
-                        Vector3 rel = g.Points[i] - g.Points[0];
-                        if (sinT > 1e-6f)
-                            rel = rel * cosT + Vector3.Cross(kAxis, rel) * sinT + kAxis * (Vector3.Dot(kAxis, rel) * 
(1f - cosT));
-                        copy[i] = childRoot + rel;
-                        maxOffset = Mathf.Max(maxOffset, Vector3.Distance(copy[i], g.Points[i]));
-                    }
+                    Vector3[] copy = RigidCopyAtRoot(g, childRoot, csp.Normal, out float maxOffset);
 
                     // Convergence must not turn the child back on itself. Along the strand the child moves at
                     // about g' - w' * d (g' = guide arc per unit t, d = child-to-guide offset, w' <= 1.5 x clump
@@ -875,6 +910,159 @@ namespace AetherStrand.V2
             return children;
         }
 
+        /// <summary>The first `target` of a polyline's arc length (all of it when shorter): its points up to that
+        /// arc position plus the interpolated end point, so the cut follows the curve itself. Point count varies;
+        /// callers resample. (TrimToArcLength scales about the root, which suits a lifted child but sinks a curve
+        /// that hugs the head: the scaled chord dips under it.)</summary>
+        private static List<Vector3> ArcPrefix(Vector3[] pts, float target)
+        {
+            var outPts = new List<Vector3>(pts.Length) { pts[0] };
+            float acc = 0f;
+            for (int i = 1; i < pts.Length; i++)
+            {
+                float sl = Vector3.Distance(pts[i - 1], pts[i]);
+                if (acc + sl >= target)
+                {
+                    float a = sl > 1e-12f ? Mathf.Clamp01((target - acc) / sl) : 0f;
+                    outPts.Add(Vector3.Lerp(pts[i - 1], pts[i], a));
+                    return outPts;
+                }
+                outPts.Add(pts[i]);
+                acc += sl;
+            }
+            return outPts;
+        }
+
+        /// <summary>Iterations that lay an InnerMass point onto the head SDF (one linear step falls short where
+        /// the SDF is not a true distance: smooth unions, ellipsoids).</summary>
+        private const int InnerMassLayIterations = 4;
+        /// <summary>Laid InnerMass points sit this far (preset units, 1e-4 = 0.034 mm on Tobin) outside the
+        /// push-out margin, 1000x float32 SDF rounding, so both compilers agree that push-out leaves them alone
+        /// (a point laid exactly on the margin is inside it in one compiler and outside in the other).</summary>
+        private const float InnerMassLayClearance = 1e-4f;
+        /// <summary>Central-difference step for the laying gradient. Laying moves a point up to the full lift
+        /// height along the gradient, so gradient noise is multiplied by that height; the default 1e-4 step
+        /// leaves float32 gradients about 5e-4 rad off, 1e-3 cuts that tenfold on a head whose curvature
+        /// radius is ~0.3.</summary>
+        private const float InnerMassLayGradientEps = 1e-3f;
+        /// <summary>Bisection steps that find where an InnerMass card leaves the main-lock zone.</summary>
+        private const int InnerMassEdgeSteps = 12;
+        /// <summary>An InnerMass card cut shorter than this share of its intended length is dropped: a stub that
+        /// short has near-zero segments and no stable frame.</summary>
+        private const float InnerMassMinShare = 0.1f;
+
+        private static bool InMainZone(HairPresetV2 preset, float u, float v, float threshold)
+        {
+            return RootMask(preset, u, v) >= 0f
+                && AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, u, v).Length >= threshold;
+        }
+
+        private static bool PointInMainZone(HairPresetV2 preset, Vector3 p, in ScalpSurfaceConfig surface, float 
threshold)
+        {
+            Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(p, surface);
+            return InMainZone(preset, uv.x, uv.y, threshold);
+        }
+
+        /// <summary>
+        /// Step 3c: InnerMass under-layer (see InnerMassConfig). Deterministic without an RNG: roots sit
+        /// evenly around each main-lock guide, starting opposite its phase so they fall between children.
+        /// </summary>
+        public static List<CompiledGuideCurve> GenerateInnerMassCards(
+            HairPresetV2 preset,
+            in ScalpSurfaceConfig surfaceIn,
+            in HeadSdfConfig headSdfIn,
+            List<CompiledGuideCurve> guides)
+        {
+            ScalpSurfaceConfig surface = surfaceIn;
+            HeadSdfConfig headSdf = headSdfIn;
+            InnerMassConfig cfg = preset.InnerMass;
+            var outCards = new List<CompiledGuideCurve>();
+            if (cfg.PerGuide <= 0) return outCards;
+
+            float threshold = preset.RibbonStyle.LengthLayerThreshold;
+            float rootOffset = preset.GuideGeneration.RootOffset;
+            float height = preset.GuideGeneration.SdfMargin + InnerMassLayClearance;
+            float lengthScale = Mathf.Max(cfg.LengthScale, 0f);
+
+            for (int gi = 0; gi < guides.Count; gi++)
+            {
+                CompiledGuideCurve g = guides[gi];
+                int n = g.Points.Length;
+                if (g.TargetLength < threshold || n < 2) continue;
+
+                ScalpSurfacePoint gsp = AetherStrandScalpFields.EvalScalpSurface(g.RootUv.x, g.RootUv.y, surface);
+                float parentArc = ArcLength(g.Points);
+                float want = lengthScale * parentArc;
+                if (want <= 1e-9f) continue;
+
+                for (int k = 0; k < cfg.PerGuide; k++)
+                {
+                    float ang = g.Seed * 2f * Mathf.PI + Mathf.PI + 2f * Mathf.PI * k / cfg.PerGuide;
+                    float dist = cfg.Spread * g.RootRadius;
+                    Vector3 cand = gsp.Position + gsp.TangentU * (Mathf.Cos(ang) * dist) + gsp.TangentV * 
(Mathf.Sin(ang) * dist);
+                    Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(cand, surface);
+                    if (!InMainZone(preset, uv.x, uv.y, threshold)) continue;
+
+                    ScalpSurfacePoint csp = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface);
+                    Vector3 root = csp.Position + csp.Normal * rootOffset;
+                    Vector3[] laid = RigidCopyAtRoot(g, root, csp.Normal, out _);
+
+                    // Lay the copy onto the head at the push-out margin: same flow, no lift.
+                    for (int i = 0; i < n; i++)
+                    {
+                        Vector3 p = laid[i];
+                        for (int it = 0; it < InnerMassLayIterations; it++)
+                        {
+                            SdfSample sm = AetherStrandHeadSdf.Eval(p, headSdf, InnerMassLayGradientEps);
+                            p -= sm.Gradient * (sm.Distance - height);
+                        }
+                        laid[i] = p;
+                    }
+
+                    // Stop at the main-lock zone edge (hairline, fade boundary): bisect the first segment that
+                    // leaves it.
+                    float limit = ArcLength(laid);
+                    float acc = 0f;
+                    for (int i = 1; i < n; i++)
+                    {
+                        Vector3 a = laid[i - 1], b = laid[i];
+                        float segLen = Vector3.Distance(a, b);
+                        if (!PointInMainZone(preset, b, surface, threshold))
+                        {
+                            float lo = 0f, hi = 1f;
+                            for (int it = 0; it < InnerMassEdgeSteps; it++)
+                            {
+                                float t = 0.5f * (lo + hi);
+                                if (PointInMainZone(preset, a + (b - a) * t, surface, threshold)) lo = t;
+                                else hi = t;
+                            }
+                            limit = acc + segLen * lo;
+                            break;
+                        }
+                        acc += segLen;
+                    }
+
+                    float target = Mathf.Min(want, limit);
+                    if (target < InnerMassMinShare * want) continue;
+
+                    outCards.Add(new CompiledGuideCurve
+                    {
+                        RootUv = uv,
+                        RootScalpNormal = csp.Normal,
+                        Seed = g.Seed,
+                        TargetLength = g.TargetLength,
+                        ClumpDensity = g.ClumpDensity,
+                        RootRadius = g.RootRadius,
+                        ParentIndex = gi,
+                        // Laying collapses the lifted part of the copy, so points bunch: cut to the target, then
+                        // space the points evenly so every segment has a stable frame.
+                        Points = ResamplePolyline(ArcPrefix(laid, target), n)
+                    });
+                }
+            }
+            return outCards;
+        }
+
         /// <summary>
         /// End-to-end Universal Hair Compiler (AET-27 + AET-18).
         /// </summary>
@@ -909,9 +1097,14 @@ namespace AetherStrand.V2
                 shellClampedPoints += count;
                 return clamped;
             });
-            var allCurves = new List<CompiledGuideCurve>(guides.Count + children.Count);
+            // Step 3c: InnerMass under-layer
+            List<CompiledGuideCurve> innerMass = GenerateInnerMassCards(preset, surface, headSdf, guides);
+            var allCurves = new List<CompiledGuideCurve>(guides.Count + children.Count + innerMass.Count);
             allCurves.AddRange(guides);
             allCurves.AddRange(children);
+            allCurves.AddRange(innerMass);
+            int innerStart = guides.Count + children.Count;
+            InnerMassConfig im = preset.InnerMass;
             float childWidth = preset.ChildCards.WidthScale > 0f ? preset.ChildCards.WidthScale : 1f;
 
             // Steps 4 & 5: Guide-Shell clamp + Analytical Head SDF push-out
@@ -924,8 +1117,14 @@ namespace AetherStrand.V2
             Func<Vector3, float> shellExcess = null;
             if (preset.GuideShell.ClampStrength > 0f)
                 shellExcess = p => AetherStrandScalpFields.ClampPointToGuideShell(p, surface, 
preset.GuideShell).Excess;
-            foreach (CompiledGuideCurve g in allCurves)
+            for (int ci = 0; ci < allCurves.Count; ci++)
             {
+                CompiledGuideCurve g = allCurves[ci];
+                bool isInner = ci >= innerStart;
+                // InnerMass lies flat on the scalp: flat section, frames fully aligned to the scalp normal.
+                float alignBias = isInner ? 1f : style.ScalpAlignBias;
+                // Guides are clamped here; children were clamped before their trim, and InnerMass lies on the
+                // head, under the shell by construction.
                 Vector3[] shellPts = g.Points;
                 if (g.ParentIndex < 0)
                 {
@@ -953,7 +1152,7 @@ namespace AetherStrand.V2
                 }
 
                 RibbonFrame[] frames = AetherStrandRibbonGeometry.ComputeBishopFrames(
-                    g.Points, g.RootScalpNormal, style.ScalpAlignBias, pointScalpNormals);
+                    g.Points, g.RootScalpNormal, alignBias, pointScalpNormals);
                 for (int i = 1; i < frames.Length; i++)
                 {
                     float cosA = Mathf.Clamp(Vector3.Dot(frames[i - 1].Normal, frames[i].Normal), -1f, 1f);
@@ -963,7 +1162,8 @@ namespace AetherStrand.V2
 
                 bool isFade = g.TargetLength < style.LengthLayerThreshold;
                 float cardWidth = isFade ? style.BaseWidth * style.ShortWidthScale : style.BaseWidth;
-                if (g.ParentIndex >= 0) cardWidth *= childWidth;
+                if (isInner) cardWidth = style.BaseWidth * im.WidthScale;
+                else if (g.ParentIndex >= 0) cardWidth *= childWidth;
 
                 cards.Add(new RibbonCardInput
                 {
@@ -971,13 +1171,13 @@ namespace AetherStrand.V2
                     RootScalpNormal = g.RootScalpNormal,
                     PointScalpNormals = pointScalpNormals,
                     Width = cardWidth,
-                    ArchRatio = style.ArchRatio,
+                    ArchRatio = isInner ? 0f : style.ArchRatio,
                     RootTaper = style.RootTaper,
-                    TipTaper = style.TipTaper,
+                    TipTaper = isInner && im.TipTaper > 0f ? im.TipTaper : style.TipTaper,
                     BluntTip = style.BluntTip,
-                    ScalpAlignBias = style.ScalpAlignBias,
-                    CrossSection = style.CrossSection,
-                    LayerId = isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
+                    ScalpAlignBias = alignBias,
+                    CrossSection = isInner ? CrossSectionType.Flat2 : style.CrossSection,
+                    LayerId = isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
                     RootUv = g.RootUv,
                     Seed = g.Seed,
                     AtlasURange = new Vector2(0f, 1f)
@@ -1005,6 +1205,7 @@ namespace AetherStrand.V2
                 Mesh = mesh,
                 Guides = guides,
                 Children = children,
+                InnerMass = innerMass,
                 Stats = new CompilerStats
                 {
                     GuideCount = guides.Count,

docs/previews/hybrid-phase2/rerun5/close_fadecap_test.png
docs/previews/hybrid-phase2/rerun6/close_fadecap_test.png
docs/unity-parity/AI_AUTHORING_TASK.md
docs/unity-parity/PHYSICS_PORT.md
docs/unity-parity/PIPELINE.md
docs/v2-split/CLAUDE_LOG.md
docs/v2-split/CODEX_LOG.md
docs/v2-split/PLAN.md
docs/v2-split/claude-code-prompt.md
docs/v2-split/codex-prompt.md
docs/v2-split/reviews/CL-1-codex.md
docs/v2-split/reviews/CL-1-fixes-codex.md
docs/v2-split/reviews/CL-1-pushout-codex.md
docs/v2-split/reviews/CL-1-pushout2-codex.md
docs/v2-split/reviews/CL-1-trim-codex.md
docs/v2-split/reviews/CL-1-trim2-codex.md
docs/v2-split/reviews/CL-1-trim3-codex.md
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
tools/unity-parity/README.md
tools/unity-parity/cmp.py
tools/unity-parity/cmp_batch.py
tools/unity-parity/conform_test/ConformTest.csproj
tools/unity-parity/conform_test/Program.cs
tools/unity-parity/conform_test/bin/Debug/net8.0/ConformTest
tools/unity-parity/conform_test/bin/Debug/net8.0/ConformTest.deps.json
tools/unity-parity/conform_test/bin/Debug/net8.0/ConformTest.dll
tools/unity-parity/conform_test/bin/Debug/net8.0/ConformTest.pdb
tools/unity-parity/conform_test/bin/Debug/net8.0/ConformTest.runtimeconfig.json
tools/unity-parity/conform_test/obj/ConformTest.csproj.nuget.dgspec.json
tools/unity-parity/conform_test/obj/ConformTest.csproj.nuget.g.props
tools/unity-parity/conform_test/obj/ConformTest.csproj.nuget.g.targets
tools/unity-parity/conform_test/obj/Debug/net8.0/.NETCoreApp,Version=v8.0.AssemblyAttributes.cs
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.AssemblyInfo.cs
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.AssemblyInfoInputs.cache
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.GeneratedMSBuildEditorConfig.editorconfig
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.assets.cache
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.csproj.CoreCompileInputs.cache
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.csproj.FileListAbsolute.txt
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.dll
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.genruntimeconfig.cache
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.pdb
tools/unity-parity/conform_test/obj/Debug/net8.0/ConformTest.sourcelink.json
tools/unity-parity/conform_test/obj/Debug/net8.0/apphost
tools/unity-parity/conform_test/obj/Debug/net8.0/ref/ConformTest.dll
tools/unity-parity/conform_test/obj/Debug/net8.0/refint/ConformTest.dll
tools/unity-parity/conform_test/obj/project.assets.json
tools/unity-parity/conform_test/obj/project.nuget.cache
tools/unity-parity/conform_vectors.ts
tools/unity-parity/gen_recipes.ts
tools/unity-parity/mass_roundtrip.ts
tools/unity-parity/mass_test/.gitignore
tools/unity-parity/mass_test/MassTest.csproj
tools/unity-parity/mass_test/Program.cs
tools/unity-parity/recipes/coily-afro.json
tools/unity-parity/recipes/curtain-part.json
tools/unity-parity/recipes/halfup059.json
tools/unity-parity/recipes/rope-locs.json
tools/unity-parity/unity/BustWeb.shader
tools/unity-parity/unity/CharacterFitTest.cs
tools/unity-parity/unity/HairEval.cs
tools/unity-parity/unity/HeadWiggle.cs
tools/unity-parity/unity/ParityRender.cs
tools/unity-parity/web_export.ts
tools/unity-parity/web_geometry.ts
tools/unity-parity/web_trace.ts
tools/unity-parity/zip_check.ts
unity-plugin/com.aetherstrand.sculptedhair/Editor/AetherStrandWebParity.cs
unity-plugin/com.aetherstrand.sculptedhair/Editor/AetherStrandWebParity.cs.meta
unity-plugin/com.aetherstrand.sculptedhair/Editor/AetherStrandWebParityBatch.cs
unity-plugin/com.aetherstrand.sculptedhair/Editor/AetherStrandWebParityBatch.cs.meta
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandHairInspector.cs
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandHairInspector.cs.meta



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "rg -n 
'ChildCards|childCards|InnerMass|innerMass' src unity-plugin tools/parity --glob '"'!*.meta'"'; rg -n 
'ProjectRoots|Closest\\(' unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2; Get-Content package.json; Get-Command 
bun,node,dotnet -ErrorAction SilentlyContinue | Select-Object Name,Source; git status --short --untracked-files=no; 
foreach("'$d in @('"'C:/','C:/Dev','C:/Dev/scratch','.', 'docs','docs/v2-split','docs/v2-split/reviews','src','src/v2',
'tools','tools/parity','unity-plugin','unity-plugin/com.aetherstrand.sculptedhair','unity-plugin/com.aetherstrand.sculp
tedhair/Runtime','unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2')){Get-ChildItem -Path "'$d -Name -Force -File 
-ErrorAction SilentlyContinue | Where-Object {$_ -match '"'"'^(AGENTS|CLAUDE|GEMINI)('"\\..+)?\\.md"'$'"'} | 
ForEach-Object { \""'$d/$_" }}' in C:\Dev\scratch\AetherStrand-v2
 succeeded in 1604ms:
rg : The term 'rg' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the 
spelling of the name, or if a path was included, verify that the path is correct and try again.
At line:2 char:1
+ rg -n 'ChildCards|childCards|InnerMass|innerMass' src unity-plugin to ...
+ ~~
    + CategoryInfo          : ObjectNotFound: (rg:String) [], CommandNotFoundException
    + FullyQualifiedErrorId : CommandNotFoundException
 
rg : The term 'rg' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the 
spelling of the name, or if a path was included, verify that the path is correct and try again.
At line:2 char:99
+ ... innerMass' src unity-plugin tools/parity --glob '!*.meta'; rg -n 'Pro ...
+                                                                ~~
    + CategoryInfo          : ObjectNotFound: (rg:String) [], CommandNotFoundException
    + FullyQualifiedErrorId : CommandNotFoundException
 
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --port=3000 --host=0.0.0.0",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.3.3",
    "@types/three": "^0.187.0",
    "@vitejs/plugin-react": "^6.1.1",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "jszip": "^3.10.2",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "three": "^0.187.0",
    "vite": "^8.3.0"
  },
  "devDependencies": {
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2",
    "@types/express": "^4.17.21"
  }
}

warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
Name       Source                            
----       ------                            
node.exe   C:\Program Files\nodejs\node.exe  
dotnet.exe C:\Program Files\dotnet\dotnet.exe



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git grep -n -E 
'ChildCards|childCards|InnerMass|innerMass' -- src unity-plugin tools/parity; git grep -n -E 'ProjectRoots|Closest\\(' 
-- '*HeadBinding*'; Get-Content docs/v2-split/PLAN.md | Select-String -Pattern 'InnerMass|CL-1|parity' -Context 1,2; 
node --version; git show --format= b138fe6 -- docs/v2-split/reviews/CL-1-pushout2-codex.md | Select-Object -First 85" 
in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 415ms:
src/v2/meshSchema.ts:26:  InnerMass = 0,
src/v2/universalCompiler.ts:186: * InnerMass cards (CardLayerId.InnerMass): the flat under-layer of game hair cards. 
Per main-lock
src/v2/universalCompiler.ts:192:export interface InnerMassConfig {
src/v2/universalCompiler.ts:193:  /** InnerMass cards per main-lock guide. 0 = off. */
src/v2/universalCompiler.ts:241:  childCards?: ChildCardConfig;
src/v2/universalCompiler.ts:242:  innerMass?: InnerMassConfig;
src/v2/universalCompiler.ts:274:  /** Child cards (empty when childCards is off). Meshed after the guides, in this 
order. */
src/v2/universalCompiler.ts:276:  /** InnerMass cards (empty when innerMass is off). Meshed after the children, in 
this order. */
src/v2/universalCompiler.ts:277:  innerMass: CompiledGuideCurve[];
src/v2/universalCompiler.ts:921: * Step 3b: child cards per guide (AET-27 coverage). Mirrors GenerateChildCards in
src/v2/universalCompiler.ts:971:export function generateChildCards(
src/v2/universalCompiler.ts:977:  const cfg = preset.childCards;
src/v2/universalCompiler.ts:1094:/** Iterations that lay an InnerMass point onto the head SDF (one linear step falls 
short where the
src/v2/universalCompiler.ts:1097:/** Laid InnerMass points sit this far (preset units, 1e-4 = 0.034 mm on Tobin) 
outside the push-out
src/v2/universalCompiler.ts:1105:/** Bisection steps that find where an InnerMass card leaves the main-lock zone. */
src/v2/universalCompiler.ts:1107:/** An InnerMass card cut shorter than this share of its intended length is dropped: 
a stub that
src/v2/universalCompiler.ts:1111:export function generateInnerMassCards(
src/v2/universalCompiler.ts:1117:  const cfg = preset.innerMass;
src/v2/universalCompiler.ts:1233:  const children = generateChildCards(preset, surface, guides, points => {
src/v2/universalCompiler.ts:1238:  // Step 3c: InnerMass under-layer
src/v2/universalCompiler.ts:1239:  const innerMass = generateInnerMassCards(preset, surface, headSdf, guides);
src/v2/universalCompiler.ts:1240:  const allCurves = guides.concat(children, innerMass);
src/v2/universalCompiler.ts:1242:  const im = preset.innerMass;
src/v2/universalCompiler.ts:1243:  const childWidth = preset.childCards && preset.childCards.widthScale > 0 ? 
preset.childCards.widthScale : 1;
src/v2/universalCompiler.ts:1257:    // InnerMass lies flat on the scalp: flat section, frames fully aligned to the 
scalp normal.
src/v2/universalCompiler.ts:1259:    // Guides are clamped here; children were clamped before their trim, and 
InnerMass lies on the
src/v2/universalCompiler.ts:1327:      layerId: isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : 
CardLayerId.MainLocks,
src/v2/universalCompiler.ts:1356:    innerMass,
tools/parity/V2LookRender.cs:82:        // One card per curve, meshed in this order: guides, children, InnerMass. 
Cards differ in columns (InnerMass
tools/parity/V2LookRender.cs:85:        int innerCount = result.InnerMass == null ? 0 : result.InnerMass.Count;
tools/parity/V2LookRender.cs:88:        if (result.InnerMass != null) curves.AddRange(result.InnerMass);
tools/parity/V2LookRender.cs:103:        // Roots: every card's first centre-line vertex is bound, so children and 
InnerMass count too.
tools/parity/V2LookRender.cs:140:            // InnerMass lies on the scalp by design: its own list, kept out of the 
outer-layer lift numbers.
tools/parity/V2LookRender.cs:141:            if (layer == (int)CardLayerId.InnerMass) { liftInner.Add(maxH * 1000f); 
continue; }
tools/parity/V2LookRender.cs:160:            (layer == (int)CardLayerId.InnerMass ? arcInner : layer == 
(int)CardLayerId.FadeCaps ? arcFade : arcMain).Add(arc * 1000f);
tools/parity/V2LookRender.cs:168:                // Same frame bias the compiler meshes with: InnerMass is fully 
scalp-aligned.
tools/parity/V2LookRender.cs:181:                Debug.Log("V2LOOK worst bishop " + F(worst) + " deg at curve " + wi + 
(wi >= innerStart ? " (InnerMass of " + w.ParentIndex + ")" : w.ParentIndex >= 0 ? " (child of " + w.ParentIndex + ")" 
: " (guide)") +
tools/parity/V2LookRender.cs:186:                  " mm, fade p50 " + F(P(arcFade, 0.5f)) + " mm, InnerMass p50 " + 
F(P(arcInner, 0.5f)) + " mm");
tools/parity/V2LookRender.cs:252:        sb.AppendFormat("  \"children\": {0}, \"innerMass\": {1},\n", childCount, 
innerCount);
tools/parity/V2LookRender.cs:270:        Debug.Log("V2LOOK " + tag + " guides " + result.Guides.Count + " children " + 
childCount + " innerMass " + innerCount + " cards " + cardCount + " verts " + mesh.VertexCount +
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandHairInspector.cs:207:            
page.Add(CreatePropertyField("enableInnerMass", "0. InnerMass"));
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandHairInspector.cs:354:                $"Layers: 
InnerMass={(comp.enableInnerMass ? "On" : "Off")} | " +
unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json:1536:  "childCards": {
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHairComponent.cs:60:        public bool 
enableInnerMass = true;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHairComponent.cs:148:                
(enableInnerMass ? 1 : 0) +
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandMeshSchema.cs:27:        InnerMass = 0,
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:89:    /// InnerMass cards 
(CardLayerId.InnerMass): the flat under-layer of game hair cards. Per main-lock
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:96:    public struct 
InnerMassConfig
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:98:        /// 
<summary>InnerMass cards per main-lock guide. 0 = off.</summary>
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:143:        public 
ChildCardConfig ChildCards;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:144:        public 
InnerMassConfig InnerMass;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:179:        /// <summary>Child 
cards (empty when ChildCards is off). Meshed after the guides, in this order.</summary>
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:181:        /// 
<summary>InnerMass cards (empty when InnerMass is off). Meshed after the children, in this order.</summary>
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:182:        public 
List<CompiledGuideCurve> InnerMass;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:823:        public static 
List<CompiledGuideCurve> GenerateChildCards(
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:830:            ChildCardConfig 
cfg = preset.ChildCards;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:936:        /// 
<summary>Iterations that lay an InnerMass point onto the head SDF (one linear step falls short where
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:938:        private const int 
InnerMassLayIterations = 4;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:939:        /// <summary>Laid 
InnerMass points sit this far (preset units, 1e-4 = 0.034 mm on Tobin) outside the
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:942:        private const float 
InnerMassLayClearance = 1e-4f;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:947:        private const float 
InnerMassLayGradientEps = 1e-3f;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:948:        /// 
<summary>Bisection steps that find where an InnerMass card leaves the main-lock zone.</summary>
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:949:        private const int 
InnerMassEdgeSteps = 12;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:950:        /// <summary>An 
InnerMass card cut shorter than this share of its intended length is dropped: a stub that
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:952:        private const float 
InnerMassMinShare = 0.1f;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:967:        /// Step 3c: 
InnerMass under-layer (see InnerMassConfig). Deterministic without an RNG: roots sit
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:970:        public static 
List<CompiledGuideCurve> GenerateInnerMassCards(
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:978:            InnerMassConfig 
cfg = preset.InnerMass;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:984:            float height = 
preset.GuideGeneration.SdfMargin + InnerMassLayClearance;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1014:                        
for (int it = 0; it < InnerMassLayIterations; it++)
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1016:                           
 SdfSample sm = AetherStrandHeadSdf.Eval(p, headSdf, InnerMassLayGradientEps);
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1033:                           
 for (int it = 0; it < InnerMassEdgeSteps; it++)
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1046:                    if 
(target < InnerMassMinShare * want) continue;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1093:            
List<CompiledGuideCurve> children = GenerateChildCards(preset, surface, guides, points =>
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1100:            // Step 3c: 
InnerMass under-layer
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1101:            
List<CompiledGuideCurve> innerMass = GenerateInnerMassCards(preset, surface, headSdf, guides);
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1102:            var allCurves 
= new List<CompiledGuideCurve>(guides.Count + children.Count + innerMass.Count);
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1105:            
allCurves.AddRange(innerMass);
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1107:            
InnerMassConfig im = preset.InnerMass;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1108:            float 
childWidth = preset.ChildCards.WidthScale > 0f ? preset.ChildCards.WidthScale : 1f;
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1124:                // 
InnerMass lies flat on the scalp: flat section, frames fully aligned to the scalp normal.
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1126:                // Guides 
are clamped here; children were clamped before their trim, and InnerMass lies on the
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1180:                    
LayerId = isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1208:                InnerMass 
= innerMass,
tools/parity/V2HeadBindingTest.cs:76:        var bindings = AetherStrandV2HeadBinding.ProjectRoots(surface, roots, out 
var rootStats);
tools/parity/V2HeadBindingTest.cs:147:    // Closest() on synthetic meshes: degenerate triangles must never win, and 
an all-degenerate
tools/parity/V2HeadBindingTest.cs:165:            var hit = AetherStrandV2HeadBinding.Closest(S(c.v, c.t), q);
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandV2HeadBinding.cs:149:        public static SurfaceHit 
Closest(HeadSurface s, Vector3 p)
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandV2HeadBinding.cs:311:                SurfaceHit hit = 
Closest(s, p);
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandV2HeadBinding.cs:348:                SurfaceHit hit = 
Closest(s, p);
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandV2HeadBinding.cs:392:        public static 
List<RootBinding> ProjectRoots(HeadSurface s, IList<Vector3> roots, out RootProjectionStats stats)
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandV2HeadBinding.cs:398:                SurfaceHit hit = 
Closest(s, r);

  What follows from that:
> - **Codex** gets bounded, well-specified, checkable work: geometry robustness, tests, parity harnesses, math memos, 
and reviews of Claude's math. One item per commit, with a written done check, because it tends to stop early and long 
runs are hard to audit.
  - **Claude Code** gets the long, many-file look work, anything judged by eye against the game reference, every Unity 
run (it owns the one scratch project), and the job of measuring and landing Codex's commits.
  - Each one reviews the other where the other is weak: Codex checks Claude's geometry and shader maths; Claude 
measures Codex's changes on Tobin and judges any visual effect.
  | Claude | `Runtime/V2/*` (compiler, ribbon geometry, scalp fields and sampler, dome normals, L1 SH baker, schema, 
preset loader, hair component, hat volume, overlay feature, head SDF, DFTL), `Shaders/V2/*`, `Presets/V2/*`, 
`src/v2/*` (TS mirror), `Editor/V2/AetherStrandHairInspector.cs`, `Editor/V2/AetherStrandStudioOverlay.cs`, 
`package.json` and asmdefs, `docs/previews/v2-slice2/`, `docs/v2-split/CLAUDE_LOG.md`, the Unity scratch project |
> | Codex | `Editor/V2/AetherStrandV2HeadBinding.cs`, `Editor/AetherStrandHeadFit.cs` (V1 file: only the pieces items 
CX-1.1 and CX-1.2 need, and V1 results must not change), `tools/parity/V2HeadBindingTest.cs`, new `Tests/Editor/V2/`, 
new `tools/v2-math-tests/`, new `tools/parity/v2-mirror/`, `Runtime/AetherStrandInterLock.cs` + 
`Runtime/AetherStrandMeshKernel.cs` (CX-5 only), `docs/v2-split/CODEX_LOG.md`, `docs/v2-split/decisions/`, 
`docs/v2-split/reviews/` |
  
  If one side needs a change in the other's file, it writes the request in its own log and waits.
  | CX-2 | Tests: a Unity-free `dotnet` harness for the geometry maths (tiny, collinear, repeated-index, NaN, 
all-degenerate, flipped winding, negative scale, concave edge, empty input), plus EditMode tests for the Unity-bound 
parts | `dotnet run` passes; EditMode tests compile | Claude runs EditMode tests in batchmode |
> | CX-3 | TS/C# mirror parity harness for the V2 compiler at float32 tolerance: guide roots (Bridson), ribbon frames 
(and the max Bishop frame step, review said 31.3 deg), card counts, vertex/UV channels | Harness reports per-field max 
error; passes on today's branch or lists each real mismatch | Gate for every Claude compiler commit |
  | CX-4 | Follicle mask UV options memo (no code): re-bake the mask into head UV0, carry scalp UV in a mesh channel, 
or project in the shader. Maths, cost, seams, what the Square Enix pipeline does | 
`docs/v2-split/decisions/follicle-mask-uv.md` | Claude adds visual notes; **Jaycee picks** |
  | CX-5 | Why Burst makes the hybrid lock-mesh build slower under IL2CPP (2.15 vs 1.62 ms). Read-only first: batch 
size, scheduling, aliasing, what IL2CPP already vectorises. Propose a change | Written cause + proposed change | 
Claude A/B times it with the rerun 6b CPU split timer |
  |---|---|---|---|
> | CL-1 | Look pass A: coverage (child cards per guide so no bare scalp shows) and volume (crown lifts about 30-40 
mm, swept up and forward, per the reference). Compiler, preset, TS mirror in step | Renders vs game ref and V1 at 
front, 3/4, side, back; CX-3 parity passes | Codex reviews geometry maths |
> | CL-2 | Look pass B: squared, higher front hairline; tapered tips with a few flyaway spikes instead of round blobs 
(cross-sections, tips material) | Same renders and parity | Codex reviews |
  | CL-3 | Shading: occlusion between cards (make Bake L1 SH real or an AO term), visible soft clumped anisotropic 
highlight, home look 0.4. Colour stays a preset choice | Renders; GPU cost stays inside the 60 FPS gate | Codex 
reviews HLSL maths (energy, NaN guards) |
  | CL-4 | Land Codex's work: fetch from the clone, run V2HeadBindingTest and TobinFitTest on Tobin, run EditMode 
tests, render the binding views, cherry-pick, push | Neck-seam drift max falls from 5.5 mm; V1 TobinFitTest numbers 
unchanged; 0 invalid roots; no penetration | Notes back in CLAUDE_LOG |
  ### Order and parallel tracks
> - Start together: CX-1 and CX-3 (Codex) next to CL-1 (Claude). CX-3 lands first so it can gate CL-1.
  - Then CX-2 + CX-4 next to CL-2, and CL-4 whenever Codex logs a finished CX-1 item.
  - Then CX-5 next to CL-3. CL-5 whenever Jaycee is at the PC with the editor open. CL-6 after Jaycee's pick. CL-7 
last.
v26.3.0
diff --git a/docs/v2-split/reviews/CL-1-pushout2-codex.md b/docs/v2-split/reviews/CL-1-pushout2-codex.md
new file mode 100644
index 0000000..1d67320
--- /dev/null
+++ b/docs/v2-split/reviews/CL-1-pushout2-codex.md
@@ -0,0 +1,6839 @@
+﻿codex : OpenAI Codex v0.171.0-alpha.13.2
+At line:1 char:302
++ ... tch {} } }; codex review --commit 80a7f47 --title "CL-1 push-out and  ...
++                 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
+    + CategoryInfo          : NotSpecified: (OpenAI Codex v0.171.0-alpha.13.2:String) [], RemoteException
+    + FullyQualifiedErrorId : NativeCommandError
+ 
+--------
+workdir: C:\Dev\scratch\AetherStrand-v2
+model: gpt-6.2-sol
+provider: openai
+approval: never
+sandbox: read-only
+reasoning effort: high
+reasoning summaries: none
+session id: 01a22b65-9039-7240-9672-321690094bc2
+--------
+user
+commit 80a7f47: CL-1 push-out and trim (Codex patch)
+exec
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'git status --short; git rev-parse 
+--show-toplevel; git show --stat --oneline 80a7f47; git config --get-all core.excludesfile; Get-ChildItem -Force 
+-Name' in C:\Dev\scratch\AetherStrand-v2
+ succeeded in 320ms:
+warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
+warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
+?? docs/previews/v2-slice2/work/
+?? docs/v2-split/reviews/CL-1-pushout2-codex.md
+?? src/v2/_head_uc.ts
+C:/Dev/scratch/AetherStrand-v2
+80a7f47 V2 CL-1: push-out direction search and monotone child trim (Codex patch)
+ docs/v2-split/CLAUDE_LOG.md                        |  24 ++++-
+ src/v2/headSdf.ts                                  | 110 ++++++++++++---------
+ src/v2/universalCompiler.ts                        |  73 +++++++-------
+ tools/parity/v2-mirror/Program.cs                  |  11 +++
+ tools/parity/v2-mirror/compare.mjs                 |  19 ++++
+ .../Runtime/V2/AetherStrandHeadSdf.cs              |  92 +++++++++++------
+ .../Runtime/V2/AetherStrandUniversalCompiler.cs    |  63 ++++++------
+ 7 files changed, 242 insertions(+), 150 deletions(-)
+docs
+public
+src
+tools
+unity-plugin
+.env.example
+.git
+.gitignore
+bun.lock
+index.html
+metadata.json
+package.json
+tsconfig.json
+vite.config.ts
+
+exec
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "Get-Content 
+'C:/Users/jayce/.codex/plugins/cache/openai-curated-remote/unity/0.1.10-beta/skills/using-unity/SKILL.md'; git 
ls-tree 
+-r --name-only 80a7f47 | Select-String -Pattern 'AGENTS|CLAUDE|README'; git log -5 --oneline; git show 
--format=fuller 
+--no-ext-diff 80a7f47" in C:\Dev\scratch\AetherStrand-v2
+ succeeded in 406ms:
+---
+name: using-unity
+description: "Index of Unity's full library of skills and guides, with every skill's description and file. Make sure 
+to use this skill for any Unity game development task, from gameplay, graphics and UI to multiplayer, live services, 
+monetization, user acquisition, builds and performance, including advice questions, before writing code or answering."
+---
+
+# Using Unity
+
+Unity's skills live in this skill's `references/` folder. They aren't listed individually, so this index is the only 
+way to reach them.
+
+## Step 1: Pick one skill
+
+Read the request, then scan the index below for the skill whose description fits it most exactly. Prefer the skill 
+that covers the whole request; choose a narrower skill only when the request is specifically about its topic.
+
+## Step 2: Read it and follow it
+



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git ls-files '*Preset*V2*' '*V2*Preset*' 
'*v2-mirror*'; git grep -n -i 'childcards\\|child cards\\|child_cards' -- '*Loader*' tools/parity/v2-mirror; 
Get-Content src/v2/universalCompiler.ts | Select-Object -Skip 1240 -First 115; Get-Content 
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHairComponent.cs | Select-Object -Skip 100 -First 
170; Get-Content tools/parity/V2LookRender.cs | Select-Object -First 82" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 309ms:
tools/parity/v2-mirror/.gitignore
tools/parity/v2-mirror/Program.cs
tools/parity/v2-mirror/README.md
tools/parity/v2-mirror/UnityShim.cs
tools/parity/v2-mirror/V2Mirror.csproj
tools/parity/v2-mirror/compare.mjs
unity-plugin/com.aetherstrand.sculptedhair/Presets/V2.meta
unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json
unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json.meta
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandPresetV2Json.cs
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandPresetV2Json.cs.meta
tools/parity/v2-mirror/compare.mjs:122:// including CL-1 child cards when emitted, without assuming one card per guide.
  const innerStart = guides.length + children.length;
  const im = preset.innerMass;
  const childWidth = preset.childCards && preset.childCards.widthScale > 0 ? preset.childCards.widthScale : 1;

  // Step 4 & 5: Guide-Shell silhouette clamp + Analytical Head SDF push-out
  let sdfPushedPoints = 0;
  let minControlPointSdf = Infinity;
  let maxBishopNormalStepDeg = 0.0;

  const cards: RibbonCardInput[] = [];

  const shellExcess = preset.guideShell.clampStrength > 0
    ? (p: Vec3) => clampPointToGuideShell(p, surface, preset.guideShell).excess : undefined;
  for (let ci = 0; ci < allCurves.length; ci++) {
    const g = allCurves[ci];
    const isInner = ci >= innerStart;
    // InnerMass lies flat on the scalp: flat section, frames fully aligned to the scalp normal.
    const alignBias = isInner ? 1 : style.scalpAlignBias;
    // Guides are clamped here; children were clamped before their trim, and InnerMass lies on the
    // head, under the shell by construction.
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
      alignBias,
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
    if (isInner && im) cardWidth = style.baseWidth * im.widthScale;
    else if (g.parentIndex >= 0) cardWidth *= childWidth;

    cards.push({
      points: g.points,
      rootScalpNormal: g.rootScalpNormal,
      pointScalpNormals,
      width: cardWidth,
      archRatio: isInner ? 0 : style.archRatio,
      rootTaper: style.rootTaper,
      tipTaper: isInner && im && im.tipTaper > 0 ? im.tipTaper : style.tipTaper,
      bluntTip: style.bluntTip,
      scalpAlignBias: alignBias,
      crossSection: isInner ? CrossSectionType.Flat2 : style.crossSection,
      layerId: isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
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

        public string DisplayName => gameObject.name;

        public Bounds WorldBounds
        {
            get
            {
                Renderer r = GetComponentInChildren<Renderer>();
                return r != null ? r.bounds : new Bounds(transform.position + headSdfLocalOffset, Vector3.one * 0.35f);
            }
        }

        public Vector3 HeadSdfCenterWorld => transform.TransformPoint(headSdfLocalOffset);
        public float HeadSdfRadius => headSdfRadius;

        public int TriangleCount
        {
            get
            {
                MeshFilter mf = GetComponent<MeshFilter>();
                if (mf != null && mf.sharedMesh != null)
                {
                    return mf.sharedMesh.triangles.Length / 3;
                }

                return currentTriangles;
            }
        }

        public int VertexCount
        {
            get
            {
                MeshFilter mf = GetComponent<MeshFilter>();
                if (mf != null && mf.sharedMesh != null)
                {
                    return mf.sharedMesh.vertexCount;
                }

                return currentVertices;
            }
        }

        public void RecompileHairMesh()
        {
            // Estimate only: this does not run AetherStrandUniversalCompiler yet (open, see 
docs/aetherstrand-v2/CLOUD_PASS.md).
            int activeLayers =
                (enableInnerMass ? 1 : 0) +
                (enableMainLocks ? 1 : 0) +
                (enableEdgeCards ? 1 : 0) +
                (enableStrandCards ? 1 : 0) +
                (enableFadeCaps ? 1 : 0);

            float tierScale = qualityTier switch
            {
                HairQualityTier.Hero => 1.35f,
                HairQualityTier.Gameplay => 1.00f,
                HairQualityTier.Crowd => 0.55f,
                HairQualityTier.Mobile => 0.35f,
                _ => 1.00f
            };

            currentTriangles = Mathf.RoundToInt(activeLayers * 3600f * tierScale);
            currentVertices = Mathf.RoundToInt(currentTriangles * 1.28f);
        }

        public void BakeL1SphericalHarmonics()
        {
            // Not wired yet: AetherStrandL1ShBaker.Bake needs the compiled CompiledHairMeshData, which this
            // component doesn't hold until RecompileHairMesh runs the real compiler (open, see 
docs/aetherstrand-v2/CLOUD_PASS.md).
#if UNITY_EDITOR
            UnityEditor.EditorUtility.SetDirty(this);
#endif
        }
    }
}
// AetherStrand 2.0 slice 2 look harness (Claude lane, CL-1..CL-3). Scratch tool, not game code.
// Copy into the Unity project's Assets/Editor next to ParityRender.cs and run:
//   Unity -batchmode -projectPath <proj> -executeMethod V2LookRender.Run -quit -logFile <log>
// Env: SC_V2_PRESET (preset JSON path), SC_V2_TAG, SC_V2_MARGIN (push-out margin, m, default 0.003),
//      SC_PARITY_OUT (output folder), SC_PARITY_RIG (web studio rig JSON).
// Does the same fit + push-out as tools/parity/V2HeadBindingTest.cs (so the binding is identical), then:
//  - renders the slice 1 cameras: wide sheet r 0.68 m, target head + up 0.08, FOV 33, pitch 8,
//    yaw 0 / 35 / 90 / 180 (front, 3/4, side, back); proof close camera r 0.408 m, target + up 0.06, yaw 0 / 35;
//  - measures lift: per card, max signed distance of its centre line above the head surface (mm),
//    split by layer (main locks vs fade caps), p50 / p90 / max;
//  - pixel coverage (the CL-1 gate, PixelCoverage): share of the hair zone's visible scalp pixels that hair hides
//    at front / 3/4 / side / back, top zone (main-lock length) and fade zone; masks in <tag>_cov_<view>.png.
//    Needs tools/parity/ScalpMarker.shader in the project (Assets/Parity).
//  - rayCoverageGeom (reference only, not a gate): outward rays from hair-zone head vertices against the card
//    quads. It reads high: per vertex not per visible area, counts the cards' transparent parts, and counts any
//    card up to 20 cm out.
// RunV1: V1 (web export through ApplyLive) on the same cameras and pixel coverage, zones from the V2 preset.
// Output: <out>/<tag>_{front,34,side,back}.png, <tag>_close_{front,34}.png, <tag>_look.json, "V2LOOK ..." log lines.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using AetherStrand.V2;
using AetherStrand.V2.Editor;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using HeadFit = global::AetherStrand.Editor.AetherStrandHeadFit;

public static class V2LookRender
{
    [Serializable] class V3 { public float x, y, z; }
    [Serializable] class Rig { public string bg, keyC, fillC, rimC, skyC, gndC; public V3 keyD, fillD, rimD; public 
float keyI, fillI, rimI, hemiI; }

    public static void Run()
    {
        try { Inner(); Debug.Log("V2LOOK RESULT PASS"); }
        catch (Exception e) { Debug.LogError("V2LOOK EXCEPTION " + e); }
    }

    // Unavailable metrics (empty sample set) are written as JSON null, not NaN.
    static string F(float v) { return float.IsNaN(v) || float.IsInfinity(v) ? "null" : v.ToString("0.###", 
CultureInfo.InvariantCulture); }

    static void Inner()
    {
        if (GraphicsSettings.currentRenderPipeline == null) throw new Exception("no URP asset active");
        ShaderUtil.allowAsyncCompilation = false;
        string presetPath = ParityRender.Env("SC_V2_PRESET", 
"Packages/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json");
        string tag = ParityRender.Env("SC_V2_TAG", "v2look");
        string outDir = ParityRender.Env("SC_PARITY_OUT", "<scratch>/parity_out");
        float margin = float.Parse(ParityRender.Env("SC_V2_MARGIN", "0.003"), CultureInfo.InvariantCulture);
        Directory.CreateDirectory(outDir);
        Directory.CreateDirectory("Assets/Parity");

        HairPresetV2 preset = AetherStrandPresetV2Json.FromJson(File.ReadAllText(presetPath));
        if (preset == null) throw new Exception("preset failed to load: " + presetPath);
        var sw = System.Diagnostics.Stopwatch.StartNew();
        HairCompileResult result = AetherStrandUniversalCompiler.Compile(preset);
        float compileMs = (float)sw.Elapsed.TotalMilliseconds;
        CompiledHairMeshData mesh = result.Mesh;
        ScalpSurfaceConfig surfaceCfg = preset.UseCustomScalpSurface ? preset.ScalpSurface : 
ScalpSurfaceConfig.DefaultWebBust();

        EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var prefab = AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Tobin/TobinBase.fbx");
        if (prefab == null) throw new Exception("Assets/Tobin/TobinBase.fbx not found");
        var tobin = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
        tobin.transform.SetPositionAndRotation(Vector3.zero, Quaternion.identity);
        Transform head = null;
        foreach (var t in tobin.GetComponentsInChildren<Transform>(true)) if (t.name == "Head") head = t;
        if (head == null) throw new Exception("no Head bone");
        if (!HeadFit.TryCompute(tobin, head, out HeadFit.Fit fit)) throw new Exception("HeadFit.TryCompute failed");
        var surface = AetherStrandV2HeadBinding.BuildHeadSurface(tobin, head);
        if (surface == null) throw new Exception("no head surface");

        AetherStrandV2HeadBinding.FitMeshToHead(mesh, fit);
        int moved = AetherStrandV2HeadBinding.PushOutOfHead(surface, mesh, margin, out int pushSkipped);
        var after = AetherStrandV2HeadBinding.MeasurePenetration(surface, mesh.Positions);

        // One card per curve, meshed in this order: guides, children, InnerMass. Cards differ in columns (InnerMass

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "Get-Content 
unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandPresetV2Json.cs; Get-Content 
tools/parity/v2-mirror/compare.mjs; Get-Content src/v2/headSdf.ts | Select-String -Pattern 'function 
evalHeadSdf|function pushSpline' -Context 0,65; git grep -n -E 'function 
(worldToScalpUv|resamplePolyline|rootIsValid|sampleScalpFields|buildRibbonMesh)|CardColumns|RayCoverage' -- src/v2 
tools/parity/V2LookRender.cs" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 302ms:
using System.Text.RegularExpressions;
using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// Loads the camelCase HairPresetV2 JSON that the web tool writes (same file the TS compiler
    /// reads) into the PascalCase C# preset. JsonUtility is case-sensitive and cannot tell a missing
    /// field from a default one, so this:
    /// - capitalises every key except the x/y/z/w components of vectors;
    /// - sets UseCustom* from the JSON when the flag is written, otherwise from whether the block
    ///   is present (the same fallback the TS compiler uses);
    /// - sets HasTipTrimPlaneY on each modifier that carries a numeric tipTrimPlaneY.
    /// No new package dependency (Newtonsoft is not required).
    /// </summary>
    public static class AetherStrandPresetV2Json
    {
        private static readonly Regex s_Key = new Regex("\"([a-z])([A-Za-z0-9_]*)\"\\s*:", RegexOptions.Compiled);
        private static readonly Regex s_TipTrimNull = new Regex("\"TipTrimPlaneY\"\\s*:\\s*null", 
RegexOptions.Compiled);
        private static readonly Regex s_TipTrim = new Regex("\"TipTrimPlaneY\"\\s*:\\s*(-?[0-9.eE+-]+)", 
RegexOptions.Compiled);

        public static HairPresetV2 FromJson(string json)
        {
            if (string.IsNullOrEmpty(json)) return null;

            string pascal = s_Key.Replace(json, m =>
            {
                string rest = m.Groups[2].Value;
                string first = m.Groups[1].Value;
                bool vectorComponent = rest.Length == 0 && (first == "x" || first == "y" || first == "z" || first == 
"w");
                return vectorComponent ? m.Value : "\"" + first.ToUpperInvariant() + rest + "\":";
            });
            pascal = s_TipTrim.Replace(pascal, m => "\"HasTipTrimPlaneY\": true, " + m.Value);
            // After the flag pass: TS allows null (no plane); JsonUtility needs a number.
            pascal = s_TipTrimNull.Replace(pascal, "\"TipTrimPlaneY\": 0");

            HairPresetV2 preset = JsonUtility.FromJson<HairPresetV2>(pascal);
            if (preset == null) return null;

            if (!pascal.Contains("\"UseCustomScalpSurface\"")) preset.UseCustomScalpSurface = 
pascal.Contains("\"ScalpSurface\"");
            if (!pascal.Contains("\"UseCustomHeadSdf\"")) preset.UseCustomHeadSdf = pascal.Contains("\"HeadSdf\"");
            if (!pascal.Contains("\"UseCustomDomeNormals\"")) preset.UseCustomDomeNormals = 
pascal.Contains("\"DomeNormals\"");
            return preset;
        }
    }
}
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

// Each emitted ribbon is a disconnected indexed component. Count the mesh cards,
// including CL-1 child cards when emitted, without assuming one card per guide.
function countCards(vertexCount, indices, layerAt) {
  const parent = Array.from({ length: vertexCount }, (_, i) => i);
  const find = i => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const used = new Set();
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
    if (![a, b, c].every(v => Number.isInteger(v) && v >= 0 && v < vertexCount)) {
      throw new Error(`Invalid triangle at index ${i}`);
    }
    parent[find(b)] = find(a);
    parent[find(c)] = find(a);
    used.add(a).add(b).add(c);
  }
  const cards = new Map();
  for (const vertex of used) {
    const root = find(vertex), layer = layerAt(vertex);
    if (cards.has(root) && cards.get(root) !== layer) throw new Error(`Mixed layers on card at vertex ${root}`);
    cards.set(root, layer);
  }
  return { total: cards.size, layers: [...cards.values()] };
}

function compareMesh(field, ts, cs) {
  const tsCards = countCards(ts.vertexCount, ts.indices, i => ts.uv3[i * 4 + 3]);
  const csCards = countCards(cs.vertexCount, cs.indices, i => cs.uv3[i].w);
  console.log(`  ${field} card counts TS=${tsCards.total} C#=${csCards.total}`);
  compare(`${field}.cards`, [tsCards.total], [csCards.total], { exact: true });
  for (const layer of new Set([...tsCards.layers, ...csCards.layers])) {
    const count = cards => cards.layers.filter(id => id === layer).length;
    console.log(`  ${field} layer ${layer} card counts TS=${count(tsCards)} C#=${count(csCards)}`);
    compare(`${field}.cards layer ${layer}`, [count(tsCards)], [count(csCards)], { exact: true });
  }
  compare(`${field}.vertices`, [ts.vertexCount], [cs.vertexCount], { exact: true });
  compare(`${field}.indices`, ts.indices, cs.indices, { exact: true });
  for (const fieldName of ["positions", "normals", "tangents", "uv0", "uv1", "uv2", "uv3", "colors"]) {
    const axes = fieldName === "colors" ? ["r", "g", "b", "a"] :
      ["positions", "normals"].includes(fieldName) ? xyz : xyzw;
    for (const [index, axis] of axes.entries()) {
      const values = Array.from({ length: Math.ceil((ts[fieldName].length - index) / axes.length) },
        (_, i) => ts[fieldName][i * axes.length + index]);
      compare(`${field}.${fieldName}.${axis}`, values, components(cs[fieldName], axis),
        { exact: (fieldName === "uv3" || fieldName === "tangents") && axis === "w" });
    }
  }
}

function spacing(roots) {
  if (roots.length < 2) return {};
  const gaps = roots.map(({ position: p }, i) => roots.reduce((min, { position: q }, j) =>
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

if (failures.length) {
  console.log(`\nFAIL: ${failures.length} checks outside parity: ${failures.join(", ")}`);
  process.exitCode = 1;
} else {
  console.log("\nPASS: all parity checks");
}

> export function evalHeadSdfDistance(p: Vec3, cfg: HeadSdfConfig): number {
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
> export function evalHeadSdf(p: Vec3, cfg: HeadSdfConfig, eps = 1e-4): SdfSample {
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
   * Returns a new array of control points (does not mutate input).
   */
> export function pushSplineOutsideHeadSdf(
    points: readonly Vec3[],
    cfg: HeadSdfConfig,
    margin = 0.008,
    iterations = 3,
    preserveSegmentLengths = true,
    lockRoot = true,
    shellExcess?: (p: Vec3) => number,
    shellStrength = 1
  ): Vec3[] {
    const n = points.length;
    if (n === 0) return [];
  
    const out: Vec3[] = points.map((p) => ({ x: p.x, y: p.y, z: p.z }));
    const startIdx = lockRoot ? 1 : 0;
    const pushOut = (p: Vec3) => {
      const sample = evalHeadSdf(p, cfg);
      if (sample.distance < margin) {
        const push = margin - sample.distance;
        p.x += sample.gradient.x * push;
        p.y += sample.gradient.y * push;
        p.z += sample.gradient.z * push;
      }
    };
  
    if (preserveSegmentLengths && n > 1) {
      const steps = Math.max(8, iterations * 2);
      // The root is pushed until it clears the margin: one linear step can stop short where the SDF is
      // not a true distance (smooth unions, ellipsoids), and a root left inside leaves its first segment
      // no direction that clears the margin, so the final push squashed it (0.5 mm, a 70 deg kink).
      if (!lockRoot) {
        for (let k = 0; k < steps && evalHeadSdfDistance(out[0], cfg) < margin; k++) pushOut(out[0]);
      }
      let previous = v3(0, 0, 0);
      for (let i = 1; i < n; i++) {
        const delta = sub(points[i], points[i - 1]);
        const rest = length(delta);
        const pivot = out[i - 1];
        if (rest <= 1e-8) {
          out[i] = { ...pivot };
          continue;
        }
        const authored = scale(delta, 1 / rest);
        // Reflect a reversing tangent into the forward hemisphere before searching.
        const dir = sub(authored, scale(previous, 2 * Math.min(0, dot(authored, previous))));
        const end = (d: Vec3) => add(pivot, scale(d, rest));
        // A partial clamp intentionally leaves some excess. Preserve that allowance.
        const limit = 1e-6 + (shellExcess && shellStrength < 1 ? shellExcess(points[i]) : 0);
        const rank = (d: Vec3) => {
          const p = end(d);
          if (evalHeadSdfDistance(p, cfg) < margin) return 0;
          const forward = dot(d, previous) >= 0;
          const inside = !shellExcess || shellExcess(p) <= limit;
          return 1 + (forward ? 2 : 0) + (inside ? 1 : 0);
        };
        let best = dir;
        const initialRank = rank(dir);
        let priority = initialRank;
        if (priority < 4) {
          const consider = (d: Vec3) => {
            const r = rank(d);
            if (r > priority || (r === priority && dot(d, dir) > dot(best, dir))) {
              best = d;
              priority = r;
            }
          };
src/v2/ribbonGeometry.ts:258:export function buildRibbonMesh(cards: readonly RibbonCardInput[]): CompiledHairMesh {
src/v2/scalpFields.ts:192:export function worldToScalpUv(p: Vec3, cfg: ScalpSurfaceConfig): Vec2 {
src/v2/scalpFields.ts:260:export function sampleScalpFields(
src/v2/universalCompiler.ts:301:function resamplePolyline(points: readonly Vec3[], targetCount: number): Vec3[] {
src/v2/universalCompiler.ts:371:function rootIsValid(preset: HairPresetV2, u: number, v: number): number {
tools/parity/V2LookRender.cs:388:    static int CardColumns(CompiledHairMeshData m)



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command '$f='"'src/v2/universalCompiler.ts'; 
Get-Content "'$f | Select-Object -Skip 290 -First 116; Get-Content src/v2/scalpFields.ts | Select-Object -Skip 158 
-First 152; Get-Content src/v2/ribbonGeometry.ts | Select-Object -Skip 70 -First 290; Get-Content 
tools/parity/V2LookRender.cs | Select-Object -Skip 365 -First 110' in C:\Dev\scratch\AetherStrand-v2
 succeeded in 268ms:
function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return { x: 0.0, y: 1.0, z: 0.0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function resamplePolyline(points: readonly Vec3[], targetCount: number): Vec3[] {
  const n = points.length;
  if (n === 0 || targetCount <= 0) return [];
  if (n === 1 || targetCount === 1) return [{ ...points[0] }];

  const cum = new Float64Array(n);
  let total = 0.0;
  for (let i = 1; i < n; i++) {
    total += dist3(points[i - 1], points[i]);
    cum[i] = total;
  }

  if (total < 1e-8) {
    const out: Vec3[] = [];
    for (let k = 0; k < targetCount; k++) out.push({ ...points[0] });
    return out;
  }

  const out: Vec3[] = new Array(targetCount);
  let seg = 0;
  for (let k = 0; k < targetCount; k++) {
    const targetDist = (k / (targetCount - 1)) * total;
    while (seg < n - 2 && cum[seg + 1] < targetDist) {
      seg++;
    }
    const segLen = Math.max(cum[seg + 1] - cum[seg], 1e-8);
    const alpha = clamp01((targetDist - cum[seg]) / segLen);
    out[k] = {
      x: points[seg].x + (points[seg + 1].x - points[seg].x) * alpha,
      y: points[seg].y + (points[seg + 1].y - points[seg].y) * alpha,
      z: points[seg].z + (points[seg + 1].z - points[seg].z) * alpha,
    };
  }
  return out;
}

/**
 * Step 1 + 2: Spawns deterministic Scalp-UV roots and synthesizes guide splines
 * by continuously marching through the 2D Flow, Length, and Lift fields.
 */
function resolveCustomBlock<T>(flag: boolean | undefined, block: T | undefined, fallback: () => T): T {
  const use = flag ?? block != null;
  return use && block != null ? block : fallback();
}

// ---------------------------------------------------------------------------
// Blue-noise guide roots (Bridson variable-radius Poisson disk on the scalp surface)
// Mirrors AetherStrandUniversalCompiler.SampleGuideRootsBridson in C#. Distances are measured
// in 3D on the scalp, so no cos(elevation) area correction is needed. Local radius grows as
// 1/sqrt(follicleMask), so root density follows the mask. The exact guide count is reached by
// tuning the base radius, then thinning the closest roots, which keeps the blue-noise spacing.
// Parity with C# is statistical (count, spacing), not point-by-point: float32 vs float64 can
// flip an accept/reject at a threshold and the sequences then diverge.
// ---------------------------------------------------------------------------

export interface GuideRootSample {
  u: number;
  v: number;
  position: Vec3;
  radius: number;
}

const BRIDSON_ATTEMPTS = 24;
const BRIDSON_SEED_GRID = 16;
const BRIDSON_AREA_GRID = 64;
const BRIDSON_MAX_TUNING_RUNS = 8;
const BRIDSON_MIN_MASK_FOR_RADIUS = 0.05;
/** Random close packing of Poisson disks: N â‰ˆ 0.891 Â· A / rÂ² (disk radius r/2, ~70% fill). */
const BRIDSON_PACKING = 0.891;

function rootIsValid(preset: HairPresetV2, u: number, v: number): number {
  if (v < 0 || v > 1) return -1;
  const field = sampleScalpFields(preset.scalpFields, u, v);
  if (field.follicleMask < preset.guideGeneration.minFollicleMask || field.length < 0.008) return -1;
  return field.follicleMask;
}

/** Follicle-mask-weighted scalp area (mÂ²) over the canonical UV square. */
export function estimateWeightedScalpArea(preset: HairPresetV2, surface: ScalpSurfaceConfig): number {
  const n = BRIDSON_AREA_GRID;
  const du = 1.0 / n;
  let area = 0.0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * du;
      const v = (j + 0.5) * du;
      const mask = rootIsValid(preset, u, v);
      if (mask < 0) continue;
      const p = evalScalpSurface(u, v, surface).position;
      const pu = evalScalpSurface(u + du * 0.5, v, surface).position;
      const pv = evalScalpSurface(u, Math.min(1, v + du * 0.5), surface).position;
      const ax = (pu.x - p.x) * 2, ay = (pu.y - p.y) * 2, az = (pu.z - p.z) * 2;
      const bx = (pv.x - p.x) * 2, by = (pv.y - p.y) * 2, bz = (pv.z - p.z) * 2;
      const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
      area += Math.hypot(cx, cy, cz) * Math.max(mask, BRIDSON_MIN_MASK_FOR_RADIUS);
    }
  }
  return area;
}

class RootHash {
  private readonly cells = new Map<string, number[]>();
  constructor(private readonly cellSize: number) {}
  private key(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }
    x: dx / rx,
    y: dy / ry,
    z: dz / rz,
  });

  // Azimuthal tangent dP/du projected perpendicular to normal
  const rawTu: Vec3 = {
    x: rx * cosAz,
    y: 0.0,
    z: -rz * sinAz,
  };
  const projU = dot3(rawTu, normal);
  const tangentU = normalize3({
    x: rawTu.x - normal.x * projU,
    y: rawTu.y - normal.y * projU,
    z: rawTu.z - normal.z * projU,
  });

  // Right-handed elevation tangent (+v toward crown): cross(normal, tangentU)
  const tangentV = normalize3(cross3(normal, tangentU));

  return {
    position,
    normal,
    tangentU,
    tangentV,
    cosElevation: Math.max(cosEl, 1e-4),
  };
}

/**
 * Projects any 3D world/local point onto canonical scalp coordinates (u, v) in [0, 1]^2.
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

function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/**
 * Rotates vector v around unit axis k by angle theta (Rodrigues' formula).
 */
function rotateAroundAxis(v: Vec3, k: Vec3, cosT: number, sinT: number): Vec3 {
  const kCrossV = cross3(k, v);
  const kDotV = dot3(k, v);
  const oneMinusC = 1.0 - cosT;
  return {
    x: v.x * cosT + kCrossV.x * sinT + k.x * kDotV * oneMinusC,
    y: v.y * cosT + kCrossV.y * sinT + k.y * kDotV * oneMinusC,
    z: v.z * cosT + kCrossV.z * sinT + k.z * kDotV * oneMinusC,
  };
}

/**
 * Computes flip-free Parallel Transport (Bishop) frames along a 3D spline.
 */
export function computeBishopFrames(
  points: readonly Vec3[],
  rootScalpNormal: Vec3,
  scalpAlignBias = 0.18,
  pointScalpNormals?: readonly Vec3[]
): RibbonFrame[] {
  const n = points.length;
  if (n < 2) return [];

  // 1. Compute smoothed unit tangents along the polyline
  const tangents: Vec3[] = new Array(n);
  for (let i = 0; i < n; i++) {
    if (i === 0) {
      tangents[i] = normalize3(sub3(points[1], points[0]));
    } else if (i === n - 1) {
      tangents[i] = normalize3(sub3(points[n - 1], points[n - 2]));
    } else {
      tangents[i] = normalize3(sub3(points[i + 1], points[i - 1]));
    }
  }

  // 2. Initialize root normal by projecting rootScalpNormal perpendicular to T[0]
  const t0 = tangents[0];
  let refN = normalize3(rootScalpNormal);
  let proj = dot3(refN, t0);
  let n0: Vec3 = {
    x: refN.x - t0.x * proj,
    y: refN.y - t0.y * proj,
    z: refN.z - t0.z * proj,
  };

  if (Math.hypot(n0.x, n0.y, n0.z) < 1e-4) {
    // Fallback axis least parallel to t0
    const fallback: Vec3 =
      Math.abs(t0.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    n0 = normalize3(cross3(fallback, t0));
  } else {
    n0 = normalize3(n0);
  }
  const b0 = normalize3(cross3(t0, n0));

  const frames: RibbonFrame[] = new Array(n);
  frames[0] = { tangent: t0, normal: n0, binormal: b0 };

  // 3. Parallel transport step from i-1 to i
  for (let i = 1; i < n; i++) {
    const prevT = frames[i - 1].tangent;
    const currT = tangents[i];
    let currN = frames[i - 1].normal;

    const axisRaw = cross3(prevT, currT);
    const sinT = Math.hypot(axisRaw.x, axisRaw.y, axisRaw.z);
    const cosT = Math.max(-1.0, Math.min(1.0, dot3(prevT, currT)));

    if (sinT > 1e-6) {
      const axis = {
        x: axisRaw.x / sinT,
        y: axisRaw.y / sinT,
        z: axisRaw.z / sinT,
      };
      currN = rotateAroundAxis(currN, axis, cosT, sinT);
    }

    // Gentle scalp-normal alignment bias so side cards lay flush against skull
    if (scalpAlignBias > 0) {
      const targetScalp =
        pointScalpNormals && pointScalpNormals[i]
          ? pointScalpNormals[i]
          : rootScalpNormal;
      const sDot = dot3(targetScalp, currT);
      const perpScalp: Vec3 = {
        x: targetScalp.x - currT.x * sDot,
        y: targetScalp.y - currT.y * sDot,
        z: targetScalp.z - currT.z * sDot,
      };
      const perpLen = Math.hypot(perpScalp.x, perpScalp.y, perpScalp.z);
      if (perpLen > 1e-4) {
        const sn = {
          x: perpScalp.x / perpLen,
          y: perpScalp.y / perpLen,
          z: perpScalp.z / perpLen,
        };
        // Only bias toward same hemisphere to prevent sudden flips
        if (dot3(currN, sn) > 0.0) {
          currN = normalize3({
            x: currN.x * (1.0 - scalpAlignBias) + sn.x * scalpAlignBias,
            y: currN.y * (1.0 - scalpAlignBias) + sn.y * scalpAlignBias,
            z: currN.z * (1.0 - scalpAlignBias) + sn.z * scalpAlignBias,
          });
        }
      }
    }

    // Re-orthonormalize
    const reProj = dot3(currN, currT);
    currN = normalize3({
      x: currN.x - currT.x * reProj,
      y: currN.y - currT.y * reProj,
      z: currN.z - currT.z * reProj,
    });
    const currB = normalize3(cross3(currT, currN));

    frames[i] = { tangent: currT, normal: currN, binormal: currB };
  }

  return frames;
}

interface ProfileSample {
  /** Lateral offset in [-0.5, +0.5] along binormal */
  bx: number;
  /** Arch offset along normal */
  ny: number;
  /** Local normal tilt along binormal */
  nbx: number;
  /** Local normal weight along frame normal */
  nny: number;
  /** Normalized U across card [0, 1] */
  u: number;
}

function getCrossSectionProfile(type: CrossSectionType, archRatio: number): ProfileSample[] {
  const a = archRatio;
  switch (type) {
    case CrossSectionType.Flat2:
      return [
        { bx: -0.5, ny: 0, nbx: 0, nny: 1, u: 0.0 },
        { bx: 0.5, ny: 0, nbx: 0, nny: 1, u: 1.0 },
      ];
    case CrossSectionType.VShape3:
      return [
        { bx: -0.5, ny: -a * 0.5, nbx: -0.45, nny: 0.89, u: 0.0 },
        { bx: 0.0, ny: a * 0.5, nbx: 0.0, nny: 1.0, u: 0.5 },
        { bx: 0.5, ny: -a * 0.5, nbx: 0.45, nny: 0.89, u: 1.0 },
      ];
    case CrossSectionType.Curved4:
      return [
        { bx: -0.5, ny: -a * 0.5, nbx: -0.60, nny: 0.80, u: 0.0 },
        { bx: -0.17, ny: a * 0.45, nbx: -0.20, nny: 0.98, u: 0.3333 },
        { bx: 0.17, ny: a * 0.45, nbx: 0.20, nny: 0.98, u: 0.6667 },
        { bx: 0.5, ny: -a * 0.5, nbx: 0.60, nny: 0.80, u: 1.0 },
      ];
    case CrossSectionType.TaperedPrism3:
      // Closed 3-sided prism (4 verts with UV seam duplicated at wrap)
      return [
        { bx: -0.5, ny: -a * 0.35, nbx: -0.866, nny: -0.5, u: 0.0 },
        { bx: 0.0, ny: a * 0.65, nbx: 0.0, nny: 1.0, u: 0.3333 },
        { bx: 0.5, ny: -a * 0.35, nbx: 0.866, nny: -0.5, u: 0.6667 },
        { bx: -0.5, ny: -a * 0.35, nbx: -0.866, nny: -0.5, u: 1.0 },
      ];
  }
}

/**
 * Compiles an array of RibbonCardInputs into a single canonical CompiledHairMesh.
 */
export function buildRibbonMesh(cards: readonly RibbonCardInput[]): CompiledHairMesh {
  let totalVerts = 0;
  let totalIndices = 0;

  for (const card of cards) {
    const n = card.points.length;
    if (n < 2) continue;
    const cols = getCrossSectionProfile(card.crossSection, card.archRatio).length;
    totalVerts += n * cols;
    totalIndices += (n - 1) * (cols - 1) * 6;
  }

  const mesh = allocateCompiledHairMesh(totalVerts, totalIndices);
  let vCursor = 0;
  let iCursor = 0;

  for (const card of cards) {
    const n = card.points.length;
    if (n < 2) continue;

    const profile = getCrossSectionProfile(card.crossSection, card.archRatio);
    const cols = profile.length;
    const frames = computeBishopFrames(
      card.points,
      card.rootScalpNormal,
      card.scalpAlignBias ?? 0.18,
      card.pointScalpNormals
    );

    const rootTaper = card.rootTaper ?? 0.85;
    const tipTaper = card.bluntTip ? (card.tipTaper ?? 0.55) : (card.tipTaper ?? 0.05);
    const uMin = card.atlasU ? card.atlasU[0] : 0.0;
    const uMax = card.atlasU ? card.atlasU[1] : 1.0;

    // Precompute normalized arc-length coordU [0..1]
    const arc = new Float32Array(n);
    let totalArc = 0;
    for (let r = 1; r < n; r++) {
      totalArc += Math.hypot(
        card.points[r].x - card.points[r - 1].x,
        card.points[r].y - card.points[r - 1].y,
        card.points[r].z - card.points[r - 1].z
      );
      arc[r] = totalArc;
    }
    const invArc = totalArc > 1e-8 ? 1.0 / totalArc : 1.0;

    const baseVertex = vCursor;

    for (let r = 0; r < n; r++) {
      const coordU = arc[r] * invArc;
      // Smooth root swell then taper to tip
      const widthScale =
        coordU < 0.15
          ? rootTaper + (1.0 - rootTaper) * (coordU / 0.15)
          : 1.0 + (tipTaper - 1.0) * Math.pow((coordU - 0.15) / 0.85, 1.35);
      const w = card.width * widthScale;

      const p = card.points[r];
      const f = frames[r];
      // Default root-to-tip AO gradient (darker at root, brighter toward tip)
      const bakedAo = 0.35 + 0.65 * Math.sqrt(coordU);

      for (let c = 0; c < cols; c++) {
        const s = profile[c];
        const px = p.x + f.binormal.x * (s.bx * w) + f.normal.x * (s.ny * w);
        const py = p.y + f.binormal.y * (s.bx * w) + f.normal.y * (s.ny * w);
        const pz = p.z + f.binormal.z * (s.bx * w) + f.normal.z * (s.ny * w);

        const geoN = normalize3({
          x: f.binormal.x * s.nbx + f.normal.x * s.nny,
          y: f.binormal.y * s.nbx + f.normal.y * s.nny,
          z: f.binormal.z * s.nbx + f.normal.z * s.nny,
        });

        const v3 = vCursor * 3;
        const v4 = vCursor * 4;

        mesh.positions[v3] = px;
        mesh.positions[v3 + 1] = py;
        mesh.positions[v3 + 2] = pz;

        mesh.normals[v3] = geoN.x;
        mesh.normals[v3 + 1] = geoN.y;
        mesh.normals[v3 + 2] = geoN.z;

        // Tangent = root-to-tip flow vector, handedness +1
        mesh.tangents[v4] = f.tangent.x;
        mesh.tangents[v4 + 1] = f.tangent.y;
        mesh.tangents[v4 + 2] = f.tangent.z;
        mesh.tangents[v4 + 3] = 1.0;

        // UV0: cardU, coordU, bakedAO (heuristic root darkening, ambient light only), reserved
        mesh.uv0[v4] = uMin + (uMax - uMin) * s.u;
        mesh.uv0[v4 + 1] = coordU;
        mesh.uv0[v4 + 2] = bakedAo;
        mesh.uv0[v4 + 3] = 0.0;

        // UV1: rootU, rootV, shL0, seed
        mesh.uv1[v4] = card.rootUv.x;
        mesh.uv1[v4 + 1] = card.rootUv.y;
        mesh.uv1[v4 + 2] = 1.0; // shL0: fully visible until the L1 SH baker runs
        mesh.uv1[v4 + 3] = card.seed;
            var th = new Texture2D(1024, 1024, TextureFormat.RGBAHalf, false); th.ReadPixels(new Rect(0, 0, 1024, 
1024), 0, 0); th.Apply();
            File.WriteAllBytes(Path.Combine(outDir, tag + "_" + name + ".png"), ParityRender.ToneMapDownsample(th, 
bg).EncodeToPNG());
        };
        Shot("warmup", 0.68f, 0.08f, 0f); File.Delete(Path.Combine(outDir, tag + "_warmup.png"));
        Shot("front", 0.68f, 0.08f, 0f); Shot("34", 0.68f, 0.08f, 35f); Shot("side", 0.68f, 0.08f, 90f); Shot("back", 
0.68f, 0.08f, 180f);
        RenderTexture.active = null;

        string pixJson = PixelCoverage(tobin, head, surface, fit, preset, surfaceCfg, added.ToArray(), new 
Renderer[0], cam, rt, outDir, tag, out string pixLog);
        File.WriteAllText(Path.Combine(outDir, tag + "_look.json"),
            "{\n  \"tag\": \"" + tag + "\", \"v1Geo\": \"" + Path.GetFileName(Path.GetDirectoryName(geo)) + "\", 
\"scalpPaint\": " + (paint && paintR != null ? "true" : "false") +
            ",\n  \"pixelCoverage\": " + pixJson + "\n}\n", new UTF8Encoding(false));
        Debug.Log("V2LOOK " + tag + " V1 " + geo + " paint " + (paint && paintR != null) + " | pixel coverage " + 
pixLog);
    }

    static float P(List<float> sorted, float q)
    {
        if (sorted.Count == 0) return float.NaN;
        int i = Mathf.Clamp(Mathf.RoundToInt(q * (sorted.Count - 1)), 0, sorted.Count - 1);
        return sorted[i];
    }

    // Columns per card row: UV0.x of a row runs 0..1 across the cross-section, so count until it wraps to 0 again.
    static int CardColumns(CompiledHairMeshData m)
    {
        int c = 1;
        while (c < m.VertexCount && m.Uv0[c].x > m.Uv0[c - 1].x) c++;
        return c;
    }

    // Hair zone of a head-bone-space rest vertex, from the zone preset's scalp fields: 0 none, 1 top (main-lock
    // length), 2 fade. Same rule as the ray coverage: follicle mask >= 0.5, split at lengthLayerThreshold.
    static int Zone(Vector3 h, HeadFit.Fit fit, HairPresetV2 preset, ScalpSurfaceConfig surfaceCfg)
    {
        Vector3 web = new Vector3((h.x - fit.offset.x) / fit.scale.x, (h.y - fit.offset.y) / fit.scale.y, (h.z - 
fit.offset.z) / fit.scale.z);
        web.x = -web.x; // undo the V1 X mirror
        Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(web, surfaceCfg);
        ScalpFieldSample f = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, uv.x, uv.y);
        if (f.FollicleMask < 0.5f) return 0;
        return f.Length >= preset.RibbonStyle.LengthLayerThreshold ? 1 : 2;
    }

    // Visible-scalp coverage from the picture (the CL-1 gate). The head patch is drawn unlit in marker colours
    // (green = top zone, blue = fade zone) exactly on the skin; every other character renderer is unlit black;
    // the hair keeps its real materials, so alpha clip and blended tips count as they render. Per view: one render
    // with the hair, one without; raw half-float read before tone mapping. A pixel is scalp in a zone when that
    // marker channel is > 0.5 and over twice the other two (hair colours never pass). Coverage = 1 - visible scalp
    // pixels with hair / scalp pixels without hair. `keep` renderers keep their materials (hair, V1 scalp paint);
    // `hide` renderers are switched off. Writes <tag>_cov_<view>.png: bright = scalp seen, dark red = covered.
    static string PixelCoverage(GameObject tobin, Transform head, AetherStrandV2HeadBinding.HeadSurface s, HeadFit.Fit 
fit,
        HairPresetV2 zonePreset, ScalpSurfaceConfig surfaceCfg, Renderer[] keep, Renderer[] hide, Camera cam, 
RenderTexture rt,
        string outDir, string tag, out string log)
    {
        var shader = Shader.Find("Hidden/AetherStrand/ScalpMarker");
        if (shader == null) throw new Exception("Hidden/AetherStrand/ScalpMarker not imported (copy 
tools/parity/ScalpMarker.shader into Assets/Parity)");
        var black = new Material(shader); black.SetColor("_Color", Color.black); black.SetFloat("_UseVC", 0f); 
black.SetFloat("_OffsetUnits", 0f);
        var marker = new Material(shader); marker.SetFloat("_UseVC", 1f);

        // marker patch: the head surface itself (rest pose, head-bone space), coloured by zone
        var cols = new Color[s.RestVertices.Length];
        for (int i = 0; i < cols.Length; i++)
        {
            int z = Zone(s.RestVertices[i], fit, zonePreset, surfaceCfg);
            cols[i] = z == 1 ? Color.green : z == 2 ? Color.blue : Color.black;
        }
        var mm = new Mesh { indexFormat = IndexFormat.UInt32 };
        mm.SetVertices(s.RestVertices); mm.SetColors(cols); mm.SetTriangles(s.Triangles, 0);
        var mgo = new GameObject("scalpMarker");
        mgo.transform.SetParent(head, false);
        mgo.AddComponent<MeshFilter>().sharedMesh = mm;
        mgo.AddComponent<MeshRenderer>().sharedMaterial = marker;

        var keepSet = new HashSet<Renderer>(keep);
        var saved = new List<KeyValuePair<Renderer, Material[]>>();
        foreach (var r in tobin.GetComponentsInChildren<Renderer>(true))
        {
            if (keepSet.Contains(r) || r.gameObject == mgo) continue;
            saved.Add(new KeyValuePair<Renderer, Material[]>(r, r.sharedMaterials));
            var arr = new Material[r.sharedMaterials.Length]; for (int k = 0; k < arr.Length; k++) arr[k] = black;
            r.sharedMaterials = arr;
        }
        var hideWas = new bool[hide.Length];
        for (int k = 0; k < hide.Length; k++) { hideWas[k] = hide[k].enabled; hide[k].enabled = false; }
        Color clearWas = cam.backgroundColor; cam.backgroundColor = Color.black;

        string[] names = { "front", "34", "side", "back" }; float[] yaws = { 0f, 35f, 90f, 180f };
        var sb = new StringBuilder("{ ");
        var lg = new StringBuilder();
        long allTopSeen = 0, allTop = 0, allFadeSeen = 0, allFade = 0;
        for (int v = 0; v < 4; v++)
        {
            Place(cam, head, tobin, 0.68f, 0.08f, yaws[v]);
            Color[] with = Grab(cam, rt);
            foreach (var r in keep) r.enabled = false;
            Color[] without = Grab(cam, rt);
            foreach (var r in keep) r.enabled = true;
            long topSeen = 0, top = 0, fadeSeen = 0, fade = 0;
            var png = new Texture2D(1024, 1024, TextureFormat.RGB24, false);
            var px = new Color32[with.Length];
            for (int i = 0; i < with.Length; i++)
            {
                int z0 = MarkerZone(without[i]);
                int z1 = MarkerZone(with[i]);
                if (z0 == 1) { top++; if (z1 == 1) topSeen++; }
                else if (z0 == 2) { fade++; if (z1 == 2) fadeSeen++; }
                px[i] = z0 == 0 ? new Color32(0, 0, 0, 255)
                      : z1 == 1 ? new Color32(60, 255, 60, 255)
                      : z1 == 2 ? new Color32(70, 120, 255, 255)
                      : new Color32(90, 20, 20, 255);
            }
            png.SetPixels32(px); png.Apply();

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "Get-Content tools/parity/V2LookRender.cs | 
Select-Object -Skip 185 -First 65; git grep -n -i -E 'layerid|layer.?id|cardlayer' -- 'unity-plugin/*/Shaders/V2/*' 
'src/v2/*'; Get-Content docs/v2-split/claude-code-prompt.md | Select-String -Pattern 'InnerMass|parity|review' 
-Context 0,1; git grep -n -i 'flat inner\\|inner.mass\\|innermass' -- docs/aetherstrand-v2 | Select-Object -First 45" 
in C:\Dev\scratch\AetherStrand-v2
 succeeded in 319ms:
                  " mm, fade p50 " + F(P(arcFade, 0.5f)) + " mm, InnerMass p50 " + F(P(arcInner, 0.5f)) + " mm");

        // ---- scene: hair parented to the head bone (positions are head-bone space)
        Mesh unityMesh = mesh.ToUnityMesh("V2_" + tag);
        AssetDatabase.CreateAsset(unityMesh, "Assets/Parity/V2Look_" + tag + ".asset");
        var core = new Material(Shader.Find("AetherStrand/HairV2_URP"));
        var tips = new Material(Shader.Find("AetherStrand/HairV2Tips_URP"));
        AssetDatabase.CreateAsset(core, "Assets/Parity/V2Look_" + tag + "_Core.mat");
        AssetDatabase.CreateAsset(tips, "Assets/Parity/V2Look_" + tag + "_Tips.mat");
        var hairGo = new GameObject("V2Hair_" + tag);
        hairGo.transform.SetParent(head, false);
        hairGo.AddComponent<MeshFilter>().sharedMesh = unityMesh;
        hairGo.AddComponent<MeshRenderer>().sharedMaterials = new[] { core, tips };

        // ---- geometric ray coverage (kept for reference only, not a gate: see PixelCoverage)
        Coverage(surface, head, fit, preset, surfaceCfg, mesh, out int topN, out float topCov, out int fadeN, out 
float fadeCov);

        // ---- lights and renders (TobinFitTest's web studio rig)
        var rig = JsonUtility.FromJson<Rig>(File.ReadAllText(ParityRender.Env("SC_PARITY_RIG", 
"<scratch>/web_out/rig_studio.json")));
        Color bg; ColorUtility.TryParseHtmlString(rig.bg, out bg);
        Action<string, V3, string, float> Dir = (n, d, col, inten) =>
        {
            var g = new GameObject(n); var l = g.AddComponent<Light>(); l.type = LightType.Directional;
            Color c; ColorUtility.TryParseHtmlString(col, out c); l.color = c; l.intensity = inten / Mathf.PI; 
l.shadows = LightShadows.None;
            var dd = new Vector3(-d.x, d.y, d.z); g.transform.rotation = Quaternion.LookRotation(-dd.normalized);
        };
        Dir("key", rig.keyD, rig.keyC, rig.keyI); Dir("fill", rig.fillD, rig.fillC, rig.fillI); Dir("rim", rig.rimD, 
rig.rimC, rig.rimI);
        RenderSettings.ambientMode = AmbientMode.Trilight;
        Color sky, gnd; ColorUtility.TryParseHtmlString(rig.skyC, out sky); ColorUtility.TryParseHtmlString(rig.gndC, 
out gnd);
        float hi = rig.hemiI / Mathf.PI;
        RenderSettings.ambientSkyColor = sky.linear * hi; RenderSettings.ambientEquatorColor = Color.Lerp(sky.linear, 
gnd.linear, 0.5f) * hi; RenderSettings.ambientGroundColor = gnd.linear * hi;
        RenderSettings.fog = false;

        var camGo = new GameObject("cam"); var cam = camGo.AddComponent<Camera>();
        cam.fieldOfView = 33; cam.aspect = 1; cam.nearClipPlane = 0.02f; cam.farClipPlane = 20;
        cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = ParityRender.InverseBg(bg).gamma; 
cam.allowHDR = true; cam.allowMSAA = false;
        camGo.AddComponent<UniversalAdditionalCameraData>().renderPostProcessing = false;
        var rt = new RenderTexture(1024, 1024, 24, RenderTextureFormat.ARGBHalf, RenderTextureReadWrite.Linear);

        Action<string, float, float, float> Shot = (name, radius, up, yawDeg) =>
        {
            Vector3 target = head.position + head.up * up;
            // yaw 0 = in front of the face (+z), positive yaw swings toward the character's right (+x); camera 8 deg 
above, looking down
            Vector3 dir = Quaternion.AngleAxis(yawDeg, Vector3.up) * tobin.transform.forward;
            float pitch = 8f * Mathf.Deg2Rad;
            Vector3 pos = target + (dir * Mathf.Cos(pitch) + Vector3.up * Mathf.Sin(pitch)) * radius;
            cam.transform.position = pos; cam.transform.LookAt(target);
            cam.targetTexture = rt; cam.Render(); RenderTexture.active = rt;
            var th = new Texture2D(1024, 1024, TextureFormat.RGBAHalf, false); th.ReadPixels(new Rect(0, 0, 1024, 
1024), 0, 0); th.Apply();
            var tt = ParityRender.ToneMapDownsample(th, bg);
            File.WriteAllBytes(Path.Combine(outDir, tag + "_" + name + ".png"), tt.EncodeToPNG());
        };
        // Warm-up: the very first Render() after scene setup came out unlit (black hair) in the first run,
        // so render once and discard before the saved views.
        Shot("warmup", 0.68f, 0.08f, 0f); File.Delete(Path.Combine(outDir, tag + "_warmup.png"));
        Shot("front", 0.68f, 0.08f, 0f); Shot("34", 0.68f, 0.08f, 35f); Shot("side", 0.68f, 0.08f, 90f); Shot("back", 
0.68f, 0.08f, 180f);
        Shot("close_front", 0.408f, 0.06f, 0f); Shot("close_34", 0.408f, 0.06f, 35f);
        RenderTexture.active = null;
        string pixJson = PixelCoverage(tobin, head, surface, fit, preset, surfaceCfg, new Renderer[] { 
hairGo.GetComponent<Renderer>() },
            new Renderer[0], cam, rt, outDir, tag, out string pixLog);

        // ---- report
        liftMain.Sort(); liftFade.Sort(); liftFront.Sort(); liftBack.Sort(); liftInner.Sort();
        var sb = new StringBuilder();
        sb.Append("{\n");
src/v2/l1ShShadowBaker.ts:12: *   - UV3.w  : CardLayerId — ALWAYS preserved untouched!
src/v2/l1ShShadowBaker.ts:53:   * - UV3.w   = CardLayerId (preserved untouched)
src/v2/l1ShShadowBaker.ts:61:   * - UV3.w   = CardLayerId (preserved untouched)
src/v2/l1ShShadowBaker.ts:122:  preservedLayerIdCount: number;
src/v2/l1ShShadowBaker.ts:738: * Explicitly preserves `mesh.uv3[i * 4 + 3]` (`CardLayerId`) untouched for every vertex.
src/v2/l1ShShadowBaker.ts:767:  let preservedLayerIdCount = 0;
src/v2/l1ShShadowBaker.ts:863:    // Preserve UV3.w (CardLayerId) untouched
src/v2/l1ShShadowBaker.ts:865:    const originalLayerId = mesh.uv3[uv3Base + 3];
src/v2/l1ShShadowBaker.ts:869:    mesh.uv3[uv3Base + 3] = originalLayerId;
src/v2/l1ShShadowBaker.ts:870:    preservedLayerIdCount++;
src/v2/l1ShShadowBaker.ts:900:    preservedLayerIdCount,
src/v2/l1ShShadowBaker.ts:1036:// --- AetherStrand 2.0 L1 SH Self-Shadow Evaluation (UV1.z = L0, UV3.xyz = L1, UV3.w = 
CardLayerId) ---
src/v2/meshSchema.ts:12: * - UV3 (float4)                : [shL1x, shL1y, shL1z, layerId] (offline L1 SH self-shadow 
or bent normal + CardLayerId)
src/v2/meshSchema.ts:25:export enum CardLayerId {
src/v2/meshSchema.ts:73:  /** UV3: [shL1x, shL1y, shL1z, layerId]; length = vertexCount * 4 */
src/v2/ribbonGeometry.ts:16:  CardLayerId,
src/v2/ribbonGeometry.ts:53:  /** Card layer ID stored in UV3.w */
src/v2/ribbonGeometry.ts:54:  layerId: CardLayerId;
src/v2/ribbonGeometry.ts:363:        // UV3: shL1 xyz = 1 (neutral visibility until offline L1 SH bake), w = layerId
src/v2/ribbonGeometry.ts:368:        mesh.uv3[v4 + 3] = card.layerId;
src/v2/universalCompiler.ts:17:  CardLayerId,
src/v2/universalCompiler.ts:186: * InnerMass cards (CardLayerId.InnerMass): the flat under-layer of game hair cards. 
Per main-lock
src/v2/universalCompiler.ts:214:  /** Strands shorter than this threshold are tagged CardLayerId.FadeCaps (4) */
src/v2/universalCompiler.ts:1327:      layerId: isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : 
CardLayerId.MainLocks,
unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrandHairV2Common.hlsl:79:    float4 uv3        : 
TEXCOORD3;  // [shL1x, shL1y, shL1z, CardLayerId]

> - CL-7 `docs/previews/v2-slice2/summary.md` and `notes.md`: every number and render next to slice 1 and V1, 
self-critique, final visual check.
  
> - Before each compiler or geometry commit lands, run Codex's parity harness (CX-3) once it exists, then ask for a 
review in a separate read-only process:
>   `codex review --commit <sha> --title "CL-n" | Out-File docs/v2-split/reviews/CL-n-codex.md`
>   or for a specific question: `codex exec --sandbox read-only -o docs/v2-split/reviews/CL-n-codex.md "<question>"`.
    Act on real findings, answer the rest in your log with reasons.
docs/aetherstrand-v2/neon-package.json:32:      "description": "Canonical 5-layer hair card presets (InnerMass, 
MainLocks, EdgeCards, StrandCards, FadeCaps) with pre-configured Style Dial and Short-Hair Fade profiles.",



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks} from 'node:module';
import fs from 'node:fs';
registerHooks({resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
const surf=S.defaultWebBustScalpSurface(), head=H.defaultWebBustHeadSdf();
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const raw=U.generateBaseGuides(p,surf);
U.applyModifierStack(raw,p.modifiers,p.seed);
const pre=U.generateInnerMassCards(p,surf,head,raw);
const res=U.compileHairPresetV2(p);
const measure=cards=>{
 const outside=cards.flatMap((g,i)=>g.points.flatMap((pt,j)=>"'!ok(pt)?[{i,j,...field(pt)}]:[]));
 const gaps=cards.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const n=cards.map(c=>c.points.map(q=>{const uv=S.worldToScalpUv(q,surf);return 
S.evalScalpSurface(uv.x,uv.y,surf).normal}));
 const frameMax=(aligned)=>Math.max(...cards.map((g,i)=>{const 
fr=R.computeBishopFrames(g.points,g.rootScalpNormal,1,aligned?n[i]:undefined); return 
Math.max(...fr.slice(1).map((f,j)=>Math.acos(Math.min(1,Math.max(-1,dot(f.normal,fr[j].normal))))*180/Math.PI));}));
 console.log({outside:outside.length,cardsOutside:new 
Set(outside.map(x=>x.i)).size,rootsOutside:outside.filter(x=>x.j===0).length, minLength:Math.min(...outside.map(x=>x.le
ngth)),minMask:Math.min(...outside.map(x=>x.follicleMask)),samples:outside.slice(0,4),gapMin:Math.min(...gaps),gapMax:M
ath.max(...gaps),frameActual:frameMax(true),frameHarness:frameMax(false)});
};
console.log(p.useCustomScalpSurface,p.useCustomHeadSdf,p.guideGeneration,p.ribbonStyle,res.stats,pre.length);
measure(pre);measure(res.innerMass);
const vs=[]; const ts=[];
for(let i=0;i<res.mesh.vertexCount;i++)if(res.mesh.uv3[4*i+3]===0) { const 
pt={x:res.mesh.positions[3*i],y:res.mesh.positions[3*i+1],z:res.mesh.positions[3*i+2]}; if(!ok(pt)) 
vs.push(field(pt));ts.push(H.evalHeadSdfDistance(pt,head));}
console.log({innerVerts:ts.length,outVerts:vs.length,outMinMask:Math.min(...vs.map(x=>x.follicleMask)),outMinLen:Math.m
in(...vs.map(x=>x.length)),innerVertMin:Math.min(...ts),vInside:ts.filter(x=>x<0).length,vBelowMargin:ts.filter(x=>x<p.
guideGeneration.sdfMargin).length});
const worst=pre.flatMap((g,i)=>g.points.map((q,j)=>({i,j,v:d(q,res.innerMass[i].points[j])}))).sort((a,b)=>b.v-a.v);con
sole.log(worst.slice(0,4));
'"'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 276ms:
node:internal/modules/run_main:107
    triggerUncaughtException(
    ^

file:///C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:403
  private readonly cells = new Map<string, number[]>();
  constructor(private readonly cellSize: number) {}
                               ^^^^^^^^^^^^^^^^
  private key(x: number, y: number, z: number): string {


SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript parameter property is not supported in strip-only mode
    at parseTypeScript (node:internal/modules/typescript:59:40)
    at processTypeScriptCode (node:internal/modules/typescript:135:42)
    at stripTypeScriptModuleTypes (node:internal/modules/typescript:184:22)
    at ModuleLoader.<anonymous> (node:internal/modules/esm/translators:681:29)
    at #translate (node:internal/modules/esm/loader:437:20)
    at afterLoad (node:internal/modules/esm/loader:505:29)
    at ModuleLoader.loadAndTranslate (node:internal/modules/esm/loader:510:12)
    at #getOrCreateModuleJobAfterResolve (node:internal/modules/esm/loader:563:36)
    at afterResolve (node:internal/modules/esm/loader:610:52)
    at ModuleLoader.getOrCreateModuleJob (node:internal/modules/esm/loader:616:12) {
  code: 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX'
}

Node.js v26.3.0

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "node --help | Select-String 'type'; npm 
root -g; Get-ChildItem 'C:/Program Files/nodejs/node_modules' -Name; git grep -n -E '"'^export (const 
)?enum|constructor'"\\(private|"'^import'"' -- src/v2" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 504ms:

  --disable-proto=...         disable Object.prototype.__proto__
  --input-type=...            set module type for string input
  --experimental-strip-types, --no-strip-types
                              Type-stripping for TypeScript files.
                              configures the type of test isolation
node:internal/modules/cjs/loader:1522
  throw err;
  ^

Error: Cannot find module 'C:\Users\jayce\AppData\Roaming\npm\node_modules\npm\bin\npm-cli.js'
    at Module._resolveFilename (node:internal/modules/cjs/loader:1519:15)
    at wrapResolveFilename (node:internal/modules/cjs/loader:1073:27)
    at defaultResolveImplForCJSLoading (node:internal/modules/cjs/loader:1097:10)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1124:12)
    at Module._load (node:internal/modules/cjs/loader:1296:5)
    at wrapModuleLoad (node:internal/modules/cjs/loader:255:19)
    at Module.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:154:5)
    at node:internal/main/run_main_module:33:47 {
  code: 'MODULE_NOT_FOUND',
  requireStack: []
}

Node.js v26.3.0
npm
src/v2/domeNormalTransfer.ts:13:import { CompiledHairMesh, encodeOctNormal, Vec3 } from "./meshSchema";
src/v2/hatExclusionVolume.ts:10:export enum HatVolumeShape {
src/v2/headSdf.ts:12:import { Vec3 } from "./meshSchema";
src/v2/headSdf.ts:14:import { add, dot, length, normalize, scale, sub, v3 } from "./dftlSolver";
src/v2/l1ShShadowBaker.ts:26:import { CompiledHairMesh, Vec3 } from "./meshSchema";
src/v2/l1ShShadowBaker.ts:27:import { HeadSdfConfig, evalHeadSdfDistance } from "./headSdf";
src/v2/l1ShShadowBaker.ts:41:export enum RaySamplingMode {
src/v2/l1ShShadowBaker.ts:48:export enum L1ShPackingMode {
src/v2/l1ShShadowBaker.ts:72:export enum AmbientAoMode {
src/v2/meshSchema.ts:25:export enum CardLayerId {
src/v2/meshSchema.ts:33:export enum CrossSectionType {
src/v2/ribbonGeometry.ts:14:import {
src/v2/scalpFields.ts:17:import { Vec2, Vec3 } from "./meshSchema";
src/v2/scalpSampler.ts:126:export enum ScalpRegion {
src/v2/universalCompiler.ts:16:import {
src/v2/universalCompiler.ts:24:import {
src/v2/universalCompiler.ts:31:import {
src/v2/universalCompiler.ts:36:import {
src/v2/universalCompiler.ts:41:import {
src/v2/universalCompiler.ts:403:  constructor(private readonly cellSize: number) {}



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
const surf=S.defaultWebBustScalpSurface(), head=H.defaultWebBustHeadSdf();
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const raw=U.generateBaseGuides(p,surf);
U.applyModifierStack(raw,p.modifiers,p.seed);
const pre=U.generateInnerMassCards(p,surf,head,raw);
const res=U.compileHairPresetV2(p);
const measure=cards=>{
 const outside=cards.flatMap((g,i)=>g.points.flatMap((pt,j)=>"'!ok(pt)?[{i,j,...field(pt)}]:[]));
 const gaps=cards.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const n=cards.map(c=>c.points.map(q=>{const uv=S.worldToScalpUv(q,surf);return 
S.evalScalpSurface(uv.x,uv.y,surf).normal}));
 const frameMax=(aligned)=>Math.max(...cards.map((g,i)=>{const 
fr=R.computeBishopFrames(g.points,g.rootScalpNormal,1,aligned?n[i]:undefined); return 
Math.max(...fr.slice(1).map((f,j)=>Math.acos(Math.min(1,Math.max(-1,dot(f.normal,fr[j].normal))))*180/Math.PI));}));
 console.log({outside:outside.length,cardsOutside:new Set(outside.map(x=>x.i)).size,rootsOutside:outside.filter(x=>x.j=
==0).length,minLength:Math.min(...outside.map(x=>x.length)),minMask:Math.min(...outside.map(x=>x.follicleMask)),samples
:outside.slice(0,4),gapMin:Math.min(...gaps),gapMax:Math.max(...gaps),frameActual:frameMax(true),frameHarness:frameMax(
false)});
};
console.log(p.useCustomScalpSurface,p.useCustomHeadSdf,p.guideGeneration,p.ribbonStyle,res.stats,pre.length);
measure(pre);measure(res.innerMass);
const vs=[]; const ts=[];
for(let i=0;i<res.mesh.vertexCount;i++)if(res.mesh.uv3[4*i+3]===0) { const 
pt={x:res.mesh.positions[3*i],y:res.mesh.positions[3*i+1],z:res.mesh.positions[3*i+2]}; if(!ok(pt)) 
vs.push(field(pt));ts.push(H.evalHeadSdfDistance(pt,head));}
console.log({innerVerts:ts.length,outVerts:vs.length,outMinMask:Math.min(...vs.map(x=>x.follicleMask)),outMinLen:Math.m
in(...vs.map(x=>x.length)),innerVertMin:Math.min(...ts),vInside:ts.filter(x=>x<0).length,vBelowMargin:ts.filter(x=>x<p.
guideGeneration.sdfMargin).length});
const worst=pre.flatMap((g,i)=>g.points.map((q,j)=>({i,j,v:d(q,res.innerMass[i].points[j])}))).sort((a,b)=>b.v-a.v);con
sole.log(worst.slice(0,4));
'"'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 660ms:
true true {
  guideCount: 256,
  segmentsPerGuide: 10,
  rootOffset: 0.008,
  gravity: 0.2,
  stiffness: 0.65,
  minFollicleMask: 0.25,
  sdfMargin: 0.01,
  sdfIterations: 4
} {
  baseWidth: 0.045,
  shortWidthScale: 0.72,
  archRatio: 0.26,
  rootTaper: 0.85,
  tipTaper: 0.14,
  bluntTip: false,
  scalpAlignBias: 0.22,
  crossSection: 2,
  lengthLayerThreshold: 0.085
} {
  guideCount: 256,
  childCount: 949,
  vertexCount: 57640,
  triangleCount: 76500,
  shellClampedPoints: 421,
  sdfPushedPoints: 4983,
  minControlPointSdf: 0.009999992046284802,
  minVertexSdf: -0.0028085345596471963,
  maxBishopNormalStepDeg: 43.08961839809285,
  validationErrors: []
} 210
{
  outside: 0,
  cardsOutside: 0,
  rootsOutside: 0,
  minLength: Infinity,
  minMask: Infinity,
  samples: [],
  gapMin: 0.00998622225937815,
  gapMax: 0.010100000000000118,
  frameActual: 2.3278744460028093,
  frameHarness: 2.7124093545998496
}
{
  outside: 2,
  cardsOutside: 2,
  rootsOutside: 0,
  minLength: 0.08499991746471248,
  minMask: 1,
  samples: [
    {
      i: 12,
      j: 10,
      flowX: 0.5394321403264984,
      flowY: -0.8168000004097205,
      length: 0.08499992642396764,
      lift: 0.2406903086501612,
      clumpDensity: 0.5451478364342563,
      follicleMask: 1
    },
    {
      i: 168,
      j: 10,
      flowX: -0.39906919480480557,
      flowY: -0.9076864126152996,
      length: 0.08499991746471248,
      lift: 0.2406583190089491,
      clumpDensity: 0.545153304911966,
      follicleMask: 1
    }
  ],
  gapMin: 0.010000017539360707,
  gapMax: 0.010103696252514087,
  frameActual: 2.327873686228429,
  frameHarness: 2.7124130739674888
}
{
  innerVerts: 4620,
  outVerts: 406,
  outMinMask: 0.6073838515494772,
  outMinLen: 0.06509009925252614,
  innerVertMin: 0.010725995747785974,
  vInside: 0,
  vBelowMargin: 0
}
[
  { i: 162, j: 10, v: 0.000013885414786986649 },
  { i: 162, j: 9, v: 0.000013882866294669778 },
  { i: 162, j: 8, v: 0.000013879461284953928 },
  { i: 162, j: 7, v: 0.00001387479073411518 }
]
(node:32600) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "Get-Content src/v2/universalCompiler.ts | 
Select-Object -Skip 970 -First 95; Get-Content 
unity-plugin/com.aetherstrand.sculptedhair/Editor/V2/AetherStrandV2HeadBinding.cs | Select-Object -Skip 325 -First 
112; git grep -n -E 'inner|Inner' -- docs/previews/v2-slice2 ':"'!*.png'"' | Select-Object -First 45; Get-ChildItem 
tools/parity/v2-mirror -Force -Name; git diff --check b138fe6"'^ b138fe6' in C:\Dev\scratch\AetherStrand-v2
 exited 1 in 334ms:
export function generateChildCards(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig,
  guides: readonly CompiledGuideCurve[],
  preparePoints?: (points: Vec3[]) => Vec3[]
): CompiledGuideCurve[] {
  const cfg = preset.childCards;
  const children: CompiledGuideCurve[] = [];
  if (!cfg || (cfg.mainCount <= 0 && cfg.fadeCount <= 0)) return children;

  const rng = new DeterministicRng((preset.seed ^ 0xc417d5ed) >>> 0);
  const threshold = preset.ribbonStyle.lengthLayerThreshold;
  const tipClump = clamp01(cfg.tipClump);
  const jitter = clamp01(cfg.lengthJitter);
  const rootOffset = preset.guideGeneration.rootOffset;

  for (let gi = 0; gi < guides.length; gi++) {
    const g = guides[gi];
    const n = g.points.length;
    const count = g.targetLength < threshold ? cfg.fadeCount : cfg.mainCount;
    if (count <= 0 || n < 2) continue;

    const gsp = evalScalpSurface(g.rootUv.x, g.rootUv.y, surface);
    const phase = g.seed * 2 * Math.PI;
    const parentFade = g.targetLength < threshold;
    const parentArc = arcLength(g.points);

    for (let k = 0; k < count; k++) {
      const rAngle = rng.nextFloat();
      const rDist = rng.nextFloat();
      const rLen = rng.nextFloat();
      const childSeed = rng.nextFloat();

      // Evenly spread around the guide (jitter within +/-40% of a slot); distance area-uniform over
      // an annulus from 0.5 to 1 x spread x radius, so children do not stack on the guide.
      const ang = phase + (2 * Math.PI * (k + 0.5 + (rAngle - 0.5) * 0.8)) / count;
      const dist = cfg.spread * g.rootRadius * Math.sqrt(0.25 + 0.75 * rDist);
      const ca = Math.cos(ang) * dist;
      const sa = Math.sin(ang) * dist;
      const cand: Vec3 = {
        x: gsp.position.x + gsp.tangentU.x * ca + gsp.tangentV.x * sa,
        y: gsp.position.y + gsp.tangentU.y * ca + gsp.tangentV.y * sa,
        z: gsp.position.z + gsp.tangentU.z * ca + gsp.tangentV.z * sa,
      };
      const uv = worldToScalpUv(cand, surface);
      if (rootIsValid(preset, uv.x, uv.y) < 0) continue;
      // A child takes its parent's layer and width, so it must not root across the main-lock / fade
      // boundary: that would start a full-width lock inside the authored fade (or a fade cap among the locks).
      const childFieldLength = sampleScalpFields(preset.scalpFields, uv.x, uv.y).length;
      if ((childFieldLength < threshold) !== parentFade) continue;

      const csp = evalScalpSurface(uv.x, uv.y, surface);
      const childRoot: Vec3 = {
        x: csp.position.x + csp.normal.x * rootOffset,
        y: csp.position.y + csp.normal.y * rootOffset,
        z: csp.position.z + csp.normal.z * rootOffset,
      };

      // Rigid copy of the guide shape at the child root, turned by the minimal rotation from the
      // guide's scalp normal to the child's (guide interpolation in the local scalp frame), then
      // blended toward the guide toward the tip (smoothstep: no kink at either end). A rigid copy
      // keeps the guide's own bends, so it cannot fold (carrying the offset along Bishop frames did).
      const { copy, maxOffset } = rigidCopyAtRoot(g, childRoot, csp.normal);

      // Convergence must not turn the child back on itself. Along the strand the child moves at about
      // g' - w' * d (g' = guide arc per unit t, d = child-to-guide offset, w' <= 1.5 x clump for
      // smoothstep), so a root offset large against a short guide reverses it. Cap the clump per child
      // so w' * |d| stays at or below half the guide's arc rate.
      const clump = maxOffset > 1e-8 ? Math.min(tipClump, parentArc / (3 * maxOffset)) : tipClump;
      const pts: Vec3[] = new Array(n);
      for (let i = 0; i < n; i++) {
        const w = clump * smoothstep(0, 1, i / (n - 1));
        const c = copy[i];
        pts[i] = {
          x: c.x + (g.points[i].x - c.x) * w,
          y: c.y + (g.points[i].y - c.y) * w,
          z: c.z + (g.points[i].z - c.z) * w,
        };
      }

      children.push({
        rootUv: { x: uv.x, y: uv.y },
        rootScalpNormal: csp.normal,
        seed: childSeed,
        targetLength: g.targetLength, // keeps the parent's layer
        clumpDensity: g.clumpDensity,
        rootRadius: g.rootRadius,
        parentIndex: gi,
        // Length jitter is a share of the parent's arc length; the blended child can be longer than
        // its parent, so trim to an absolute target.
        points: trimToArcLength(preparePoints ? preparePoints(pts) : pts, parentArc * (1 - jitter * rLen)),
      });
    }
  }
  return children;
        /// Pushes every vertex closer than <paramref name="margin"/> (metres) to the head surface out to
        /// that margin along the nearest face normal. Returns the number of vertices moved. Only vertices
        /// inside the padded head bounds are tested, so long hair below the head costs nothing.
        /// </summary>
        public static int PushOutOfHead(HeadSurface s, CompiledHairMeshData data, float margin)
        {
            return PushOutOfHead(s, data, margin, out _);
        }

        /// <summary>
        /// As <see cref="PushOutOfHead(HeadSurface, CompiledHairMeshData, float)"/>, also reporting
        /// vertices that needed a push but got no valid triangle or a zero/non-finite normal
        /// (left in place, not counted as moved).
        /// </summary>
        public static int PushOutOfHead(HeadSurface s, CompiledHairMeshData data, float margin, out int skipped)
        {
            int moved = 0;
            skipped = 0;
            for (int i = 0; i < data.VertexCount; i++)
            {
                Vector3 p = data.Positions[i];
                if (!InsideBounds(s, p, margin + 0.02f)) continue;
                SurfaceHit hit = Closest(s, p);
                if (hit.Triangle < 0) { skipped++; continue; }
                if (hit.SignedDistance >= margin) continue;
                Vector3 n = hit.Normal;
                float n2 = n.sqrMagnitude;
                if (!(n2 > 0.5f) || float.IsInfinity(n2) || !IsFinite(hit.SignedDistance)) { skipped++; continue; }
                data.Positions[i] = p + n * (margin - hit.SignedDistance);
                moved++;
            }
            return moved;
        }

        private static bool IsFinite(float f) => !float.IsNaN(f) && !float.IsInfinity(f);

        private static bool InsideBounds(HeadSurface s, Vector3 p, float pad)
        {
            return p.x >= s.BoundsMin.x - pad && p.x <= s.BoundsMax.x + pad &&
                   p.y >= s.BoundsMin.y - pad && p.y <= s.BoundsMax.y + pad &&
                   p.z >= s.BoundsMin.z - pad && p.z <= s.BoundsMax.z + pad;
        }

        // ------------------------------------------------------------------ root binding

        [Serializable]
        public struct RootBinding
        {
            public int Triangle;
            public Vector3 Bary;
            /// <summary>Root distance from the surface before projection (m, + outside).</summary>
            public float DistanceBefore;
        }

        public struct RootProjectionStats
        {
            public int Roots;
            public int InvalidBindings;
            public float MinDistanceMm;
            public float MaxDistanceMm;
        }

        /// <summary>
        /// Binds each root (head-bone space) to its nearest head triangle. A binding is valid when all
        /// three weights are in [0,1] and sum to 1 within 1e-4.
        /// </summary>
        public static List<RootBinding> ProjectRoots(HeadSurface s, IList<Vector3> roots, out RootProjectionStats 
stats)
        {
            var list = new List<RootBinding>(roots.Count);
            stats = new RootProjectionStats { Roots = roots.Count, MinDistanceMm = float.PositiveInfinity, 
MaxDistanceMm = float.NegativeInfinity };
            foreach (Vector3 r in roots)
            {
                SurfaceHit hit = Closest(s, r);
                var b = new RootBinding { Triangle = hit.Triangle, Bary = hit.Bary, DistanceBefore = 
hit.SignedDistance };
                list.Add(b);
                if (!IsValid(b)) { stats.InvalidBindings++; continue; }
                float mm = hit.SignedDistance * 1000f;
                stats.MinDistanceMm = Mathf.Min(stats.MinDistanceMm, mm);
                stats.MaxDistanceMm = Mathf.Max(stats.MaxDistanceMm, mm);
            }
            return list;
        }

        public static bool IsValid(RootBinding b)
        {
            const float eps = 1e-4f;
            Vector3 w = b.Bary;
            return b.Triangle >= 0 &&
                   w.x >= -eps && w.x <= 1f + eps && w.y >= -eps && w.y <= 1f + eps && w.z >= -eps && w.z <= 1f + eps 
&&
                   Mathf.Abs(w.x + w.y + w.z - 1f) <= eps;
        }

        public static Vector3 Evaluate(HeadSurface s, Vector3[] vertices, RootBinding b)
        {
            int i = b.Triangle * 3;
            return vertices[s.Triangles[i]] * b.Bary.x + vertices[s.Triangles[i + 1]] * b.Bary.y + 
vertices[s.Triangles[i + 2]] * b.Bary.z;
        }

        // ------------------------------------------------------------------ root drift

        public struct DriftSample
        {
            public string Pose;
            public float MaxMm;
            public float MeanMm;
        }

        /// <summary>
        /// Bakes the head renderer in its current pose and returns head-surface vertices in head-bone
        /// space. Hair in slice 1 rides the head bone rigidly, so any movement of a bound surface point in
        /// head-bone space is drift the hair root will show (facial shapes, jaw/neck weights).
        /// </summary>
bin
obj
.gitignore
compare.mjs
Program.cs
README.md
UnityShim.cs
V2Mirror.csproj
docs/v2-split/reviews/CL-1-pushout2-codex.md:7: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:21: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'git status --short; git rev-parse 
docs/v2-split/reviews/CL-1-pushout2-codex.md:22: trailing whitespace.
+--show-toplevel; git show --stat --oneline 80a7f47; git config --get-all core.excludesfile; Get-ChildItem -Force 
docs/v2-split/reviews/CL-1-pushout2-codex.md:56: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "Get-Content 
docs/v2-split/reviews/CL-1-pushout2-codex.md:57: trailing whitespace.
+'C:/Users/jayce/.codex/plugins/cache/openai-curated-remote/unity/0.1.10-beta/skills/using-unity/SKILL.md'; git 
ls-tree 
docs/v2-split/reviews/CL-1-pushout2-codex.md:58: trailing whitespace.
+-r --name-only 80a7f47 | Select-String -Pattern 'AGENTS|CLAUDE|README'; git log -5 --oneline; git show 
--format=fuller 
docs/v2-split/reviews/CL-1-pushout2-codex.md:63: trailing whitespace.
+description: "Index of Unity's full library of skills and guides, with every skill's description and file. Make sure 
docs/v2-split/reviews/CL-1-pushout2-codex.md:64: trailing whitespace.
+to use this skill for any Unity game development task, from gameplay, graphics and UI to multiplayer, live services, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:70: trailing whitespace.
+Unity's skills live in this skill's `references/` folder. They aren't listed individually, so this index is the only 
docs/v2-split/reviews/CL-1-pushout2-codex.md:75: trailing whitespace.
+Read the request, then scan the index below for the skill whose description fits it most exactly. Prefer the skill 
docs/v2-split/reviews/CL-1-pushout2-codex.md:80: trailing whitespace.
+Read the chosen skill's file with the Read tool (paths are relative to this skill's folder) and follow its 
docs/v2-split/reviews/CL-1-pushout2-codex.md:81: trailing whitespace.
+instructions. Don't answer from memory when a skill covers the request, because these skills are newer and more 
docs/v2-split/reviews/CL-1-pushout2-codex.md:84: trailing whitespace.
+A skill's own files are in its folder, `references/<name>/`. When the skill gives a path relative to itself, such as 
docs/v2-split/reviews/CL-1-pushout2-codex.md:85: trailing whitespace.
+`scripts/â€¦` or `references/â€¦`, or names its skill directory or base directory (for example `<SKILL_DIR>`), that 
docs/v2-split/reviews/CL-1-pushout2-codex.md:90: trailing whitespace.
+A skill may tell you to use, load or check for another skill by name, for example "use the `unity-cli` skill" or 
docs/v2-split/reviews/CL-1-pushout2-codex.md:91: trailing whitespace.
+"check that `ui` is in your client's skills". Every skill in the index below is installed with this one, though only 
docs/v2-split/reviews/CL-1-pushout2-codex.md:92: trailing whitespace.
+`using-unity` is listed in your client's skills. Treat each of them as available: when a skill names one, read its 
docs/v2-split/reviews/CL-1-pushout2-codex.md:93: trailing whitespace.
+file from the index and follow it, and don't offer to install it. Where a skill's files mention its `SKILL.md`, that 
docs/v2-split/reviews/CL-1-pushout2-codex.md:98: trailing whitespace.
+- **build-gtk**: Builds graph tools with Unity Graph Toolkit (GTK) on 6.6+, state machines on 6.7+, and importers for 
docs/v2-split/reviews/CL-1-pushout2-codex.md:99: trailing whitespace.
+runtime assets. Use this skill for graph, node or state machine editors, or GraphView migrations. Not for Shader 
docs/v2-split/reviews/CL-1-pushout2-codex.md:101: trailing whitespace.
+- **build-live-game**: Builds and operates a live game backend on Unity Gaming Services. Make sure to use this skill 
docs/v2-split/reviews/CL-1-pushout2-codex.md:102: trailing whitespace.
+when the user wants sign-in or sign-in checks, trusted server-side game logic, player progress, remote config, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:104: trailing whitespace.
+- **build-multiplayer-game**: Builds Unity online multiplayer, from matchmaking to gameplay sync. Make sure to use 
docs/v2-split/reviews/CL-1-pushout2-codex.md:105: trailing whitespace.
+this skill when the user asks to add online play, host or join games, or fix lag, desync or connection failures. Not 
docs/v2-split/reviews/CL-1-pushout2-codex.md:107: trailing whitespace.
+- **configure-2d-pixel-perfect**: Sets up, diagnoses, and fixes pixel perfect 2D rendering with PixelPerfectCamera in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:108: trailing whitespace.
+URP or Built-in. Use when a retro-style or pixel art 2D game looks blurry, jittery, or misaligned. Not for HD 2D or 
docs/v2-split/reviews/CL-1-pushout2-codex.md:110: trailing whitespace.
+- **craft-game-floors**: Makes a Unity game playable and finished: core loop, art style, lighting, juice, sound, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:111: trailing whitespace.
+menus, saves, look scoring. Use for a first playable version, or one with no goal or win state, programmer art, a 
flat 
docs/v2-split/reviews/CL-1-pushout2-codex.md:113: trailing whitespace.
+- **create-2d-physics**: Creates and fixes Unity 2D physics in both systems, 2D Physics Core and the legacy Rigidbody 
docs/v2-split/reviews/CL-1-pushout2-codex.md:114: trailing whitespace.
+2D system. Use when the user asks about any 2D physics task, even if neither system is named. Not for 3D physics. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:116: trailing whitespace.
+- **create-tile-palette-or-rule-tiles**: Creates a 2D tile palette from sprites or textures, or makes tiles change 
docs/v2-split/reviews/CL-1-pushout2-codex.md:117: trailing whitespace.
+based on their neighbours. Use when the user wants a tile palette or tiles that connect to their neighbours as they 
docs/v2-split/reviews/CL-1-pushout2-codex.md:118: trailing whitespace.
+paint, even when they don't name them. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:120: trailing whitespace.
+- **create-ui**: Creates, edits, and explains Unity game and editor UI in UI Toolkit, uGUI, or IMGUI, matching the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:121: trailing whitespace.
+framework the project already uses. Use when the user wants a menu, HUD, or editor window built, changed, styled, or 
docs/v2-split/reviews/CL-1-pushout2-codex.md:123: trailing whitespace.
+- **create-xr**: Sets up a Unity project for XR. Use when user asks for XR, OpenXR, Quest graphics or XR rig. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:125: trailing whitespace.
+- **fix-3d-physics-collisions**: Diagnoses and fixes 3D PhysX collision, trigger, and raycast problems. Use when 
asked 
docs/v2-split/reviews/CL-1-pushout2-codex.md:126: trailing whitespace.
+to fix OnCollisionEnter or OnTriggerEnter not firing, objects passing through each other, raycasts that miss, or a 
docs/v2-split/reviews/CL-1-pushout2-codex.md:128: trailing whitespace.
+- **generate-editor-search-query**: Generates Unity Search queries and opens the Search window to find assets or 
scene 
docs/v2-split/reviews/CL-1-pushout2-codex.md:129: trailing whitespace.
+objects. Use when the user asks to find, filter, or list assets, GameObjects, components, or references in the 
Editor, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:131: trailing whitespace.
+- **implement-in-app-purchases**: Implements, configures, and debugs Unity In-App Purchases, including subscriptions, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:132: trailing whitespace.
+receipt validation, and direct-to-customer payments via Stripe or Coda. Use when asked about real-money purchases or 
docs/v2-split/reviews/CL-1-pushout2-codex.md:133: trailing whitespace.
+microtransactions, or migrating from native store billing, RevenueCat, Adapty, Essential Kit, or UniPay. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:135: trailing whitespace.
+- **import-and-optimize-cad-models**: Imports and optimizes CAD models and point clouds with Asset Transformer 
Toolkit 
docs/v2-split/reviews/CL-1-pushout2-codex.md:136: trailing whitespace.
+(Pixyz). Make sure to use this skill when the user wants to import CAD or point cloud files, or build RuleSets, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:138: trailing whitespace.
+- **initialize-ai-navigation**: Sets up and configures Unity AI Navigation, including NavMesh surfaces, agents, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:139: trailing whitespace.
+obstacles, and links. Use when the user asks about navigation meshes, pathfinding, patrol routes, or obstacle 
docs/v2-split/reviews/CL-1-pushout2-codex.md:141: trailing whitespace.
+- **instrument-game-telemetry**: Adds telemetry events to a Unity game with the Insights Events package, covering 
docs/v2-split/reviews/CL-1-pushout2-codex.md:142: trailing whitespace.
+retention, level difficulty and economy balance. Use to instrument, add, extend, retrofit or fix game analytics, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:143: trailing whitespace.
+telemetry or tracking, or to migrate from Firebase, GA4 or AppsFlyer. Not for querying or exporting data already 
docs/v2-split/reviews/CL-1-pushout2-codex.md:145: trailing whitespace.
+- **levelplay-unity-integration**: Integrates the LevelPlay ad mediation SDK via the Ads Mediation package. Use when 
docs/v2-split/reviews/CL-1-pushout2-codex.md:146: trailing whitespace.
+the user asks about adding rewarded, interstitial, or banner ads, mediation or ad privacy setup, Android or iOS ad 
docs/v2-split/reviews/CL-1-pushout2-codex.md:147: trailing whitespace.
+dependency build failures, or migrating from Unity Ads or IronSource APIs. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:149: trailing whitespace.
+- **localize-unity-project**: Sets up Unity Localization, including locales, String and Asset Tables, and CJK fonts. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:150: trailing whitespace.
+Use when the user wants to add languages or translate UI text. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:152: trailing whitespace.
+- **manage-sprite-atlas**: Manages SpriteAtlas assets through a prebuild pipeline, covering master and variant 
docs/v2-split/reviews/CL-1-pushout2-codex.md:153: trailing whitespace.
+atlases, packing settings, and platform overrides. Use when asked to create or optimize sprite atlases. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:155: trailing whitespace.
+- **migrate-birp-to-urp**: Plans, executes, and troubleshoots migration from the Built-in Render Pipeline to URP. Use 
docs/v2-split/reviews/CL-1-pushout2-codex.md:156: trailing whitespace.
+when asked to convert a project, scene, material, or shader to URP, or to fix visuals broken by the change. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:158: trailing whitespace.
+- **new-unity-project**: Guides creating a new Unity project, from concept, platforms, and monetization to source 
docs/v2-split/reviews/CL-1-pushout2-codex.md:159: trailing whitespace.
+control and packages. Use when the user asks to start a new game or prototype. Runs an opinionated paved path by 
docs/v2-split/reviews/CL-1-pushout2-codex.md:161: trailing whitespace.
+- **optimize-audio**: Optimizes audio memory, CPU cost, and playback quality through import settings and mixer 
docs/v2-split/reviews/CL-1-pushout2-codex.md:162: trailing whitespace.
+configuration. Use when asked to reduce audio memory or Audio Mixer CPU cost, change clip Load Types, sample rates or 
docs/v2-split/reviews/CL-1-pushout2-codex.md:164: trailing whitespace.
+- **optimize-text-mesh-pro**: Optimizes TextMeshPro rendering, memory, and font setup, including font asset stacks, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:165: trailing whitespace.
+fallback atlases, SDF quality, and worldspace text. Use when the user asks about TextMeshPro font assets, CJK font 
docs/v2-split/reviews/CL-1-pushout2-codex.md:166: trailing whitespace.
+fallbacks, or TMP memory, build size, quality or performance, not about translating text. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:168: trailing whitespace.
+- **optimize-web**: Optimizes Unity WebGL and WebGPU builds for smaller downloads, faster loading, and smoother 
docs/v2-split/reviews/CL-1-pushout2-codex.md:169: trailing whitespace.
+browser performance. Use when asked to shrink a web build, speed up its load, or fix stutter, memory or battery 
docs/v2-split/reviews/CL-1-pushout2-codex.md:171: trailing whitespace.
+- **route-audio-to-mixer-groups**: Routes Audio Sources into existing Audio Mixer Groups, classifying each source by 
docs/v2-split/reviews/CL-1-pushout2-codex.md:172: trailing whitespace.
+what it plays. Use when the user asks about cleaning up mixer assignments, routing audio through a mixer, or which 
docs/v2-split/reviews/CL-1-pushout2-codex.md:174: trailing whitespace.
+- **setup-vivox-voice-chat**: Adds and configures in-game voice and text chat with Unity Vivox. Use when asked to add 
docs/v2-split/reviews/CL-1-pushout2-codex.md:175: trailing whitespace.
+voice or text chat to a multiplayer game, such as team channels, proximity voice, mute controls or private messages. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:177: trailing whitespace.
+- **shader-graph-create-custom-node**: Generates custom Shader Graph nodes from HLSL code by reflection. Use when 
docs/v2-split/reviews/CL-1-pushout2-codex.md:178: trailing whitespace.
+asked for a new Shader Graph node, or to make existing HLSL work as a reflected function node. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:180: trailing whitespace.
+- **sprite-editor**: Edits sprite rectangles, names, borders, pivots, outlines, and slicing in a texture's import 
data 
docs/v2-split/reviews/CL-1-pushout2-codex.md:181: trailing whitespace.
+by generating C# Editor scripts. Use when asked to slice a sprite sheet or change sprite pivots, borders, or outlines 
docs/v2-split/reviews/CL-1-pushout2-codex.md:183: trailing whitespace.
+- **sprite-segment-3x3grid**: Segments a Sprite texture into a 3x3 grid and outputs a pattern of cells matching the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:184: trailing whitespace.
+center cell's color. Use when asked to analyze, compare, or document a sprite's structure or color distribution. 
File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:186: trailing whitespace.
+- **unity-cli**: Controls Unity Editors and projects from the command line, including a running Editor. Make sure to 
docs/v2-split/reviews/CL-1-pushout2-codex.md:187: trailing whitespace.
+use this skill when the user asks to install or manage Editors, licenses, or projects, set up version control, build, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:188: trailing whitespace.
+test, edit scenes, run C#, look up the scripting API or manual for the project's Unity version, or run any unity 
docs/v2-split/reviews/CL-1-pushout2-codex.md:190: trailing whitespace.
+- **unity-package-management**: Adds, removes, upgrades, and finds Unity (UPM) packages from outside the Editor. Use 
docs/v2-split/reviews/CL-1-pushout2-codex.md:191: trailing whitespace.
+for package installs, checking package IDs and versions, or choosing which packages a game needs. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:193: trailing whitespace.
+- **unity-pipeline**: Controls a Unity Editor or dev Player through the com.unity.pipeline package to compile, run 
docs/v2-split/reviews/CL-1-pushout2-codex.md:194: trailing whitespace.
+tests, evaluate C#, method-reload code, enter Play Mode and capture screenshots. Make sure to use this skill when the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:195: trailing whitespace.
+user asks to drive, test, debug or inspect a running Unity Editor or Player from the command line. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:197: trailing whitespace.
+- **urp-postprocessing**: Sets up, configures, and debugs URP post-processing with the Volume framework. Use when 
docs/v2-split/reviews/CL-1-pushout2-codex.md:198: trailing whitespace.
+asked to add or tune effects such as bloom, tonemapping, depth of field, or to fix Volume overrides that don't 
docs/v2-split/reviews/CL-1-pushout2-codex.md:200: trailing whitespace.
+- **validate-urp-render-graph-renderer-feature**: Reviews a Unity 6 URP ScriptableRendererFeature that uses the 
Render 
docs/v2-split/reviews/CL-1-pushout2-codex.md:201: trailing whitespace.
+Graph API, checking resource wiring, material binding, execution structure, and best practices. Use when asked to 
docs/v2-split/reviews/CL-1-pushout2-codex.md:202: trailing whitespace.
+review a URP Render Graph renderer feature. File: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:229: trailing whitespace.
+    
docs/v2-split/reviews/CL-1-pushout2-codex.md:236: trailing whitespace.
+    
docs/v2-split/reviews/CL-1-pushout2-codex.md:240: trailing whitespace.
+    
docs/v2-split/reviews/CL-1-pushout2-codex.md:245: trailing whitespace.
+    
docs/v2-split/reviews/CL-1-pushout2-codex.md:253: trailing whitespace.
+ - Codex review of 467b382 (`reviews/CL-1-trim-codex.md`): P2, the 1e-5 trim tolerance let TS keep a child that C# 
docs/v2-split/reviews/CL-1-pushout2-codex.md:254: trailing whitespace.
+resampled (tipClump 0.88, lengthJitter 0.62). Fix, uncommitted: trim is strict again; only a rigid, unshortened copy 
docs/v2-split/reviews/CL-1-pushout2-codex.md:255: trailing whitespace.
+(tipClump 0 and lengthJitter 0) skips it, in both compilers. C# mirror builds. Still to do before commit: CX-3 run 
docs/v2-split/reviews/CL-1-pushout2-codex.md:257: trailing whitespace.
+ - Push-out fold fix (headSdf C# + TS) still uncommitted. Before commit: explain the TS Bishop max going from 49.3 to 
docs/v2-split/reviews/CL-1-pushout2-codex.md:259: trailing whitespace.
+ - Jaycee's course correction: every V2 column shows short triangle chips standing off a bare scalp. The ray coverage 
docs/v2-split/reviews/CL-1-pushout2-codex.md:260: trailing whitespace.
+number (top 0.95) is wrong: it samples per head vertex, counts the whole card quad including its transparent area, 
and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:262: trailing whitespace.
+-- New CL-1 gate: visible-scalp pixels in the hair zone at front, 3/4, side and back. Head patch drawn unlit in 
marker 
docs/v2-split/reviews/CL-1-pushout2-codex.md:263: trailing whitespace.
+colours (top zone and fade zone), the rest of Tobin unlit black, hair with its real materials, raw half-float read. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:264: trailing whitespace.
+Reported per view and zone, for V2 and V1 (the V1 column's inputs, with and without scalp paint). The game ref is 2D, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:266: trailing whitespace.
++- New CL-1 gate: visible-scalp pixels in the hair zone at front, 3/4, side and back. Head patch drawn unlit in 
marker 
docs/v2-split/reviews/CL-1-pushout2-codex.md:267: trailing whitespace.
+colours (top zone and fade zone), the rest of Tobin unlit black, hair with its real materials, raw half-float read. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:268: trailing whitespace.
+Reported per view and zone, for V2 and V1 (the V1 column's inputs, with and without scalp paint). The game ref is 2D, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:269: trailing whitespace.
+so it gets only an approximate skin-pixel count, labelled as such. Proposed: gate on the top zone, with fade closure 
docs/v2-split/reviews/CL-1-pushout2-codex.md:271: trailing whitespace.
+ - Child-card tuning for coverage stopped. Next: root cause of the gaps from per-card numbers (normal against the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:272: trailing whitespace.
+scalp, height above the head, length and opaque width against root spacing, alpha after taper), then the fix. Inner 
docs/v2-split/reviews/CL-1-pushout2-codex.md:275: trailing whitespace.
+ - Question for Codex: CX-3 exits 1 with 46 FAIL rows at the pre-CL-1 baseline, and Jaycee says CX-3 must pass. Which 
docs/v2-split/reviews/CL-1-pushout2-codex.md:279: trailing whitespace.
+   - Fade zone: cards are 12 mm long, 9.4 mm wide, pointed (tipTaper 0.14), so length:width about 1.3, a triangle. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:280: trailing whitespace.
+Card area / zone scalp area = 1.44; random placement then gives 1 - e^-1.44 = 0.763 coverage, and the render measures 
docs/v2-split/reviews/CL-1-pushout2-codex.md:282: trailing whitespace.
+   - Top zone: card area / scalp area = 9.8, yet coverage is 0.945 (0.83 from the front). Not area: every root sits 
docs/v2-split/reviews/CL-1-pushout2-codex.md:283: trailing whitespace.
+3.4 mm off the skin (compiler sdfMargin 0.01 web), cards rise a median 14 deg, mid-card 12 mm and tips 13-22 mm above 
docs/v2-split/reviews/CL-1-pushout2-codex.md:288: trailing whitespace.
++- Caveats on the V1 numbers above. V1 `ref_undercut-fade` is a different style scored against V2's zones, so its 
docs/v2-split/reviews/CL-1-pushout2-codex.md:289: trailing whitespace.
+"fade" includes sides it shaves by design (front fade 0.023 is that, not a defect). Its export has no scalp paint. 
The 
docs/v2-split/reviews/CL-1-pushout2-codex.md:290: trailing whitespace.
+game ref is about 1.0 in both zones by eye (2D art, approximate). The per-view minimum is the honest gate number, not 
docs/v2-split/reviews/CL-1-pushout2-codex.md:292: trailing whitespace.
++- Fade arithmetic (shipped preset, Tobin mm). There are 563 fade cards: 12.4 mm median length, 9.4 mm max width, 
mean 
docs/v2-split/reviews/CL-1-pushout2-codex.md:293: trailing whitespace.
+width 0.68 x max, 81 mm2 median. Zone scalp is 34,616 mm2. 95 % random-placement coverage needs card area 3.0x the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:295: trailing whitespace.
++  - Strand-shaped cards (length:width 3, 12.4 x 4.1 mm, about 35 mm2) need about 3,000 cards, 5.3x today. At 60 
docs/v2-split/reviews/CL-1-pushout2-codex.md:297: trailing whitespace.
++  - The current chips (9.4 mm wide) would need about 1,280 cards. That closes the gaps only by keeping the chip 
shape 
docs/v2-split/reviews/CL-1-pushout2-codex.md:299: trailing whitespace.
++  - So closing an undercut fade with geometry is not how the game pipeline does it. The short fade is the painted 
docs/v2-split/reviews/CL-1-pushout2-codex.md:301: trailing whitespace.
++- Top-zone standoff on Tobin. The look harness head binding pushes every ribbon vertex 3 mm out (`pushOut moved 
docs/v2-split/reviews/CL-1-pushout2-codex.md:302: trailing whitespace.
+9935`). Root distance to Tobin skin after binding is -8.2 to +10.9 mm (`roots.minMm/maxMm`). A compiler-only root fix 
docs/v2-split/reviews/CL-1-pushout2-codex.md:303: trailing whitespace.
+would be pushed back by the binding. `AetherStrandV2HeadBinding.cs` is Codex's file (PLAN 3), so any change there 
goes 
docs/v2-split/reviews/CL-1-pushout2-codex.md:305: trailing whitespace.
++- Plan for the top zone, inside CL-1: an inner layer of short flat cards along the flow, with roots at the skin, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:306: trailing whitespace.
+under the lifted outer layer. This keeps the 30-40 mm crown lift instead of flattening the outer cards to close the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:308: trailing whitespace.
++- Questions sent to Jaycee: (1) the gate threshold per view; (2) whether CL-1 must close the fade zone with 
geometry, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:313: trailing whitespace.
++- Codex (gpt-6.2-astra high, read-only handoff) wrote the patch for the 4 P2s in `reviews/CL-1-pushout-codex.md` and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:314: trailing whitespace.
+the P2 in `reviews/CL-1-trim3-codex.md`; Claude applied it unchanged, reviewed it, and ran the checks. It includes 
docs/v2-split/reviews/CL-1-pushout2-codex.md:316: trailing whitespace.
++  - Push-out sweep: keeps the authored direction when it clears, forward and inside the shell. Otherwise it ranks 
docs/v2-split/reviews/CL-1-pushout2-codex.md:317: trailing whitespace.
+candidate directions (clear > forward > inside the shell): the gradient, the previous corrected tangent, the local 
docs/v2-split/reviews/CL-1-pushout2-codex.md:318: trailing whitespace.
+normal, then 128 sphere directions. It bisects to a 1e-7 positional tolerance from a verified clearing bracket. A 
docs/v2-split/reviews/CL-1-pushout2-codex.md:319: trailing whitespace.
+reversing tangent is reflected into the forward hemisphere. The Guide-Shell limit enters the search, with the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:321: trailing whitespace.
++  - Child trim: the full child is shell-clamped first, then scaled about its root. Trimmed arc = min(target, arc), 
docs/v2-split/reviews/CL-1-pushout2-codex.md:323: trailing whitespace.
++- Checks (Claude, real build plus compare.mjs). CX-3 failing fields are the same set as the baseline: shipped 45, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:324: trailing whitespace.
+seed 38 43, coil 5 with jitter 0.25/0.29 45, tipClump/jitter 0.88/0.62, 0.9/0.04999269 and 0/0 all 45. Max mesh 
docs/v2-split/reviews/CL-1-pushout2-codex.md:327: trailing whitespace.
++  - Unity `cg1`: 0 invalid roots, 0 inside, Bishop 43.09, pixel coverage top/fade all 0.947/0.767 (was 0.945/0.766). 
docs/v2-split/reviews/CL-1-pushout2-codex.md:329: trailing whitespace.
++- Known limit (Codex): if no same-length clearing direction exists, the fallback can change a segment's length. 0 
docs/v2-split/reviews/CL-1-pushout2-codex.md:337: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:339: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:494: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:538: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:561: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:573: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:579: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:581: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:594: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:602: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:616: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:630: trailing whitespace.
++    (points: new[] { new Vector3(0.0485f, 0.7257f, -0.1268f), new Vector3(0.0408f, 0.7098f, -0.1359f) }, margin: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:654: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:659: trailing whitespace.
+ import { clampSplineToGuideShell, defaultWebBustScalpSurface, evalScalpSurface, worldToScalpUv } from 
docs/v2-split/reviews/CL-1-pushout2-codex.md:663: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:686: trailing whitespace.
+diff --git a/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs 
docs/v2-split/reviews/CL-1-pushout2-codex.md:703: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:754: trailing whitespace.
+-                        across = Mathf.Abs(grad.y) < 0.9f ? new Vector3(-grad.z, 0f, grad.x) : new Vector3(0f, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:815: trailing whitespace.
+diff --git a/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs 
docs/v2-split/reviews/CL-1-pushout2-codex.md:823: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:860: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:877: trailing whitespace.
++                        Points = TrimToArcLength(preparePoints != null ? preparePoints(pts) : pts, parentArc * (1f - 
docs/v2-split/reviews/CL-1-pushout2-codex.md:884: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:900: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:906: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:908: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:911: trailing whitespace.
++                shellExcess = p => AetherStrandScalpFields.ClampPointToGuideShell(p, surface, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:925: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:930: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:933: trailing whitespace.
++                    shellPts, headSdf, gen.SdfMargin, gen.SdfIterations, true, false, shellExcess, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:935: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:942: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command '$dirs = @('"'.', 'docs', 'docs/v2-split', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:943: trailing whitespace.
+'src', 'src/v2', 'tools', 'tools/parity', 'tools/parity/v2-mirror', 'unity-plugin', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:944: trailing whitespace.
+'unity-plugin/com.aetherstrand.sculptedhair', 'unity-plugin/com.aetherstrand.sculptedhair/Runtime', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:945: trailing whitespace.
+'unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2'); foreach ("'$d in $dirs) { Get-ChildItem -LiteralPath $d 
docs/v2-split/reviews/CL-1-pushout2-codex.md:946: trailing whitespace.
+-File -Force | Where-Object { $_.Name -match '"'AGENTS|CLAUDE|PLAN|RULE|CONTRIBUTING' } | Select-Object 
docs/v2-split/reviews/CL-1-pushout2-codex.md:947: trailing whitespace.
+-ExpandProperty FullName }; Get-ChildItem -Path 'C:/Dev','C:/Dev/scratch' -Filter 'AGENTS*.md' -Force; git show 
docs/v2-split/reviews/CL-1-pushout2-codex.md:948: trailing whitespace.
+80a7f47 -- src/v2/headSdf.ts src/v2/universalCompiler.ts; git ls-tree -r --name-only 80a7f47 docs/v2-split; 
docs/v2-split/reviews/CL-1-pushout2-codex.md:949: trailing whitespace.
+Get-Command node,bun,dotnet,python,rg -ErrorAction SilentlyContinue | Select-Object Name,Source" in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:960: trailing whitespace.
+    
docs/v2-split/reviews/CL-1-pushout2-codex.md:967: trailing whitespace.
+    
docs/v2-split/reviews/CL-1-pushout2-codex.md:971: trailing whitespace.
+    
docs/v2-split/reviews/CL-1-pushout2-codex.md:976: trailing whitespace.
+    
docs/v2-split/reviews/CL-1-pushout2-codex.md:984: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:986: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1141: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1185: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1208: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1220: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1226: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1228: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1241: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1249: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1263: trailing whitespace.
+ 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1277: trailing whitespace.
+Name       Source                            
docs/v2-split/reviews/CL-1-pushout2-codex.md:1278: trailing whitespace.
+----       ------                            
docs/v2-split/reviews/CL-1-pushout2-codex.md:1279: trailing whitespace.
+node.exe   C:\Program Files\nodejs\node.exe  
docs/v2-split/reviews/CL-1-pushout2-codex.md:1281: trailing whitespace.
+python.exe C:\Python314\python.exe           
docs/v2-split/reviews/CL-1-pushout2-codex.md:1287: trailing whitespace.
+openai-curated-remote/unity/0.1.10-beta/skills/using-unity/references/unity-cli/unity-cli.md'; Get-Content "'$p 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1288: trailing whitespace.
+-TotalCount 95; $p='"'docs/v2-split/PLAN.md'; "'$i=0; git show "80a7f47:$p" | % { $i++; "{0,3} {1}" -f $i,$_ }; git 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1289: trailing whitespace.
+show 80a7f47:docs/v2-split/reviews/CL-1-pushout-codex.md; git show 80a7f47:docs/v2-split/reviews/CL-1-trim3-codex.md; 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1291: trailing whitespace.
+ntToGuideShell|ClampPointToGuideShell|function normalize' 80a7f47 -- src tools unity-plugin; node --version; git 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1296: trailing whitespace.
+description: Controls Unity Editors and projects from the command line, including a running Editor. Make sure to use 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1297: trailing whitespace.
+this skill when the user asks to install or manage Editors, licenses, or projects, set up version control, build, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1298: trailing whitespace.
+test, edit scenes, run C#, look up the scripting API or manual for the project's Unity version, or run any unity 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1311: trailing whitespace.
+**When you can run shell commands, use `unity command` and the rest of this CLI, not the Unity MCP server.** The CLI 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1314: trailing whitespace.
+Fetch a doc page directly (for example `WebFetch`) rather than searching (`WebSearch`). Replace `<VERSION>` first: 
the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1315: trailing whitespace.
+Unity version, eg `6000.3`, for docs.unity3d.com, or the package version, eg `1.2`, for a package page. These sites 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1316: trailing whitespace.
+serve `.html` only, with no `.md` variant. Error codes, causes and fixes: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1319: trailing whitespace.
+**Before you go forward with a workflow or diagnosis, open and read its page**: the reference file for the command 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1320: trailing whitespace.
+group ([Commands](#commands)) or the recipe in [common-workflows.md](references/common-workflows.md). Name the files 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1321: trailing whitespace.
+you read in your reply. Your training knowledge about Unity and this CLI might be out of date, incorrect, or for the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1330: trailing whitespace.
+5. Check the project has zero console errors with `unity command console status`, and read any with `console get -- 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1331: trailing whitespace.
+--since <saved cursor> --level error`. Stop there unless the user asked for proof or you suspect a specific fault. To 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1332: trailing whitespace.
+chase a fault in a change to runtime behaviour, enter Play mode once and read state with `unity command script eval` 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1338: trailing whitespace.
+**Never filter `unity --help` or a group's help with `grep`.** Help is long, and a grep over it drops the match or 
the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1346: trailing whitespace.
+`unity commands --grep <pattern>` and `unity command --query <term>` are one search. It covers the CLI's built-in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1347: trailing whitespace.
+commands, the plugin catalog (installed or not) and the Pipeline commands of the live connected Editor, best match 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1348: trailing whitespace.
+first. Plain words each match in any order; regex characters make it a regular expression (Rust `regex` syntax, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1349: trailing whitespace.
+case-insensitive; no lookaround or backreferences, which are refused with a usage error). Each row says how to run it 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1350: trailing whitespace.
+(`invoke`): `unity projects link cloud`, `unity command create_gameobject`, `unity <id>` for an installed plugin, or 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1351: trailing whitespace.
+`unity plugin install <id>` for one not yet installed. In `--format json` each row also carries `kind` (`command`, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1352: trailing whitespace.
+`plugin`, `pipeline`), `path`, `description` and `matchedOn` (`name`, `description` or `option`), so act on `invoke` 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1355: trailing whitespace.
+- **Search before you work around the CLI or tell the user it can't help.** A request that names a Unity service, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1356: trailing whitespace.
+store or product feature (finding Asset Store assets, generating a texture, a cloud build) may be served by a catalog 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1357: trailing whitespace.
+plugin that isn't installed yet, and nothing else on the machine will say so. Search with the request's own words 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1358: trailing whitespace.
+(`unity commands --grep "asset store"`). A row whose `invoke` is `unity plugin install <id>` is that plugin: tell the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1359: trailing whitespace.
+user, and ask before installing it ([Use a catalog 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1361: trailing whitespace.
+- Use `unity command --query <term>` to search a specific Editor (`--project-path <project>`) or a Player (`--runtime 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1363: trailing whitespace.
+- `commands --grep` waits at most 3 seconds for the Editor; `command --query` waits for it. When the Editor was not 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1364: trailing whitespace.
+searched, a last line says why (no Editor, no answer in time, several Editors) and what to run. Wait for the Editor 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1365: trailing whitespace.
+first with `unity status --until-ready --project-path <project>`: before it connects, no Pipeline row is not proof 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1372: trailing whitespace.
+**If a Unity Editor is open on this machine, this CLI can control it live** â€” create and modify GameObjects, edit 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1373: trailing whitespace.
+scenes and assets, inspect the hierarchy, and run arbitrary C# â€” through the project's **Pipeline** package 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1374: trailing whitespace.
+(`com.unity.pipeline`). This runs entirely on your local machine, in your own user account, against your own open 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1375: trailing whitespace.
+Editor: it is not remote access and grants no privilege you don't already have at your own terminal. When an Editor 
is 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1400: trailing whitespace.
+Every Editor-driving command takes `--project-path <path>`. **Pass it whenever more than one Editor may be running** 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1401: trailing whitespace.
+â€” without it the CLI targets the Editor whose project contains the current directory, so the target follows the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1408: trailing whitespace.
+To pin one Editor when several share a project (worktrees, duplicate projects, Multiplayer Play Mode players), `unity 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1409: trailing whitespace.
+command`, `list`, `job` and `mcp` also take `--port <number>`, `--pid <number>` or `--instance <name>` (the MPPM 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1410: trailing whitespace.
+instance name or `vpId`); a pin that matches no running Editor exits 12 with `EDITOR_NOT_RUNNING`. A `unity status` 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1411: trailing whitespace.
+instance's `project` field is what `--project-path` takes. For `unity command`/`list`/`job`/`mcp`, matching no 
running 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1412: trailing whitespace.
+project fails with `AMBIGUOUS_EDITOR` and lists the candidates. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1415: trailing whitespace.
+**Several worktrees or agent sessions? One Editor per worktree.** Pin every Editor call to your own project with 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1416: trailing whitespace.
+`--project-path <full path>` or `UNITY_PROJECT_PATH`, and never drive an Editor open on a sibling checkout, because 
it 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1419: trailing whitespace.
+Requires the project's `com.unity.pipeline` package (Unity 6.0+) â€” add it once with `unity pipeline install`. Full 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1420: trailing whitespace.
+details â€” launching a batch-mode Editor to drive, `unity command` tool discovery, and authoring custom 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1423: trailing whitespace.
+The package also ships a deeper `unity-pipeline` agent skill, invisible to clients inside `Library/PackageCache` â€” 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1426: trailing whitespace.
+> **Can't connect / commands time out? Check for Safe Mode first.** C# compile errors boot the Editor into **Safe 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1427: trailing whitespace.
+Mode**, where the Pipeline package doesn't load, so `unity command` and `unity recompile` can't connect (`unity 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1428: trailing whitespace.
+recompile` exits `12`). Run `unity status`: it reports Safe Mode and lists the compile errors 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1429: trailing whitespace.
+(`safeMode.compileErrors` under `--format json`). Fix them and the Editor leaves Safe Mode. Full loop: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1430: trailing whitespace.
+[integration-advanced.md â†’ Recovering from Safe 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1433: trailing whitespace.
+> **Running as a sandboxed coding agent and `unity status` reports no instances?** A restrictive sandbox can hide an 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1434: trailing whitespace.
+Editor that is genuinely running from this CLI's view of it â€” don't treat that alone as proof the Editor is down. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1435: trailing whitespace.
+Full detail in [integration-advanced.md â†’ Sandboxed agent tooling can hide a running 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1438: trailing whitespace.
+> **A call timed out, or the Editor's lifecycle failed? Tell the user, don't silently work around it.** First rule 
out 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1439: trailing whitespace.
+[Safe Mode](references/integration-advanced.md#recovering-from-safe-mode-connection-fails-because-of-compile-errors), 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1440: trailing whitespace.
+a sandbox, and an Editor that is still importing or loading. Read `errors[0].code` under `--format json`, and give a 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1447: trailing whitespace.
+  2 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1448: trailing whitespace.
+  3 Written Nov 29, 2026 (evening, Central). Branch `v2/universal-hair-studio` at 22b26e1 (after c0fd19d compile 
fixes 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1449: trailing whitespace.
++ NaN guard, and the stronger degenerate-triangle guard). Nothing here has started. It starts only when Jaycee says 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1451: trailing whitespace.
+  4 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1453: trailing whitespace.
+  6 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1456: trailing whitespace.
+  9 | Cost | Sol is $2/$10 per M tokens. Terminal-Bench 4.1 full run about $0.3k vs $4.7k for Claude Code + Opus 5.5 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1458: trailing whitespace.
+ 10 | Agentic terminal work | Terminal-Bench 4.1: 61.5% at max effort [M] | Terminal-Bench 4.1: 65.8% in Claude Code 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1460: trailing whitespace.
+ 11 | Long, many-file runs | Reviewers of GPT-6.2 say it stops early on end-to-end builds, is harder to steer, and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1461: trailing whitespace.
+long projects are hard to audit afterwards (mostly said of Astra, Sol commentary thin) [V]. Independent Codex testing 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1462: trailing whitespace.
+saw a Sol regression on the AA coding-agent index [T] | Positioned and benchmarked for long-horizon, wide refactors 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1464: trailing whitespace.
+ 12 | Code review | Astra praised for code review, 3D and game work [V]. `codex review --commit/--base/--uncommitted` 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1466: trailing whitespace.
+ 13 | Math / geometry | GPQA 96.0% (Sol, effort unstated) [FL]; FrontierCode 2.0 43.8% [V] | ArXivMath 91.2% no 
tools, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1468: trailing whitespace.
+ 14 | Screenshot / render judgment | No vision benchmark found for Sol; image attach exists but is a minor feature in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1469: trailing whitespace.
+the changelog [G] | SWE-bench Multimodal 61.4% (Vals 70.2%) [B, F]; OSWorld 2.1 81.8% partial [C]. Reads render PNGs 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1471: trailing whitespace.
+ 15 | Windows | Native PowerShell and a Windows sandbox (restricted tokens + ACLs) since March 2026 [W]; steady 
stream 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1473: trailing whitespace.
+ 16 | Sandbox | `codex exec` is read-only by default; `--sandbox workspace-write` to edit; project config only loads 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1475: trailing whitespace.
+ 17 | Hallucination (AA-Omniscience) | Sol 55% [T] | Opus 59% hallucination rate on the same test, but higher 
accuracy 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1477: trailing whitespace.
+ 18 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1479: trailing whitespace.
+ 20 - **Codex** gets bounded, well-specified, checkable work: geometry robustness, tests, parity harnesses, math 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1480: trailing whitespace.
+memos, and reviews of Claude's math. One item per commit, with a written done check, because it tends to stop early 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1482: trailing whitespace.
+ 21 - **Claude Code** gets the long, many-file look work, anything judged by eye against the game reference, every 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1484: trailing whitespace.
+ 22 - Each one reviews the other where the other is weak: Codex checks Claude's geometry and shader maths; Claude 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1486: trailing whitespace.
+ 23 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1487: trailing whitespace.
+ 24 Sources: [M] morphllm.com/best-ai-coding-agents-2026 · [V] venturebeat.com GPT-6.2 launch reception · [T] 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1488: trailing whitespace.
+the-decoder.com GPT-6.2 launch · [FL] frontierlog.ai/model/gpt-6-2-sol · [G] gradually.ai/en/changelogs/codex-cli 
(Sol 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1489: trailing whitespace.
+default catalog pick in v0.171.0) · [R] developers.openai.com/codex/noninteractive and /codex/cli/reference · [W] 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1490: trailing whitespace.
+en.wikipedia.org/wiki/OpenAI_Codex_(AI_agent) · [A] computingforgeeks.com Sonnet 5.5 · [B] apidog.com Sonnet 5.5 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1491: trailing whitespace.
+benchmarks · [C] llm-stats.com Sonnet 5.5 launch · [D] tech-now.io Opus vs Sonnet 5.5 · [F] datastudios.org Opus vs 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1493: trailing whitespace.
+ 25 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1494: trailing whitespace.
+ 26 Unconfirmed: one page (Morph, Oct) says GPT-6 Astra was Codex's bundled default. The changelog says Sol became 
the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1496: trailing whitespace.
+ 27 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1498: trailing whitespace.
+ 29 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1499: trailing whitespace.
+ 30 - **Two copies of the repo.** Claude keeps the existing checkout on `v2/universal-hair-studio`. Codex gets its 
own 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1500: trailing whitespace.
+local clone made from that checkout (`git clone <claude checkout> AetherStrand-codex`, then `git checkout -b 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1501: trailing whitespace.
+codex-lane`). Reason: two agents in one working tree share one git index and trample each other's staging; a separate 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1503: trailing whitespace.
+ 31 - **Only Claude pushes.** Codex commits in its clone. Claude fetches from the clone path, reviews and measures, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1504: trailing whitespace.
+then cherry-picks onto `v2/universal-hair-studio` and pushes. Reason: Codex's workspace-write sandbox has no network 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1505: trailing whitespace.
+by default, and every Codex change touching head binding needs a Tobin re-measure before it lands. Cherry-pick keeps 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1507: trailing whitespace.
+ 32 - **Only Claude runs Unity.** Reason: one project can be open in one Unity process at a time (lock file), and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1509: trailing whitespace.
+ 33 - **How they talk.** Each side owns one log file: `docs/v2-split/CLAUDE_LOG.md` (Claude's checkout) and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1510: trailing whitespace.
+`docs/v2-split/CODEX_LOG.md` (Codex's clone). Each reads the other's on disk and never edits it. Entries: date, item 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1511: trailing whitespace.
+id, commit sha, what changed, what it needs from the other side. Claude asks Codex for reviews by running a separate 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1512: trailing whitespace.
+read-only process: `codex review --commit <sha> --title "<item id>"` piped to 
`docs/v2-split/reviews/<item>-codex.md`, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1514: trailing whitespace.
+ 34 - **Models.** Claude Code on Opus 5.5 at high effort for the look work. Codex on its default model. Reason: 
Jaycee 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1516: trailing whitespace.
+ 35 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1518: trailing whitespace.
+ 37 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1521: trailing whitespace.
+ 40 | Claude | `Runtime/V2/*` (compiler, ribbon geometry, scalp fields and sampler, dome normals, L1 SH baker, 
schema, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1522: trailing whitespace.
+preset loader, hair component, hat volume, overlay feature, head SDF, DFTL), `Shaders/V2/*`, `Presets/V2/*`, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1523: trailing whitespace.
+`src/v2/*` (TS mirror), `Editor/V2/AetherStrandHairInspector.cs`, `Editor/V2/AetherStrandStudioOverlay.cs`, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1525: trailing whitespace.
+ 41 | Codex | `Editor/V2/AetherStrandV2HeadBinding.cs`, `Editor/AetherStrandHeadFit.cs` (V1 file: only the pieces 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1526: trailing whitespace.
+items CX-1.1 and CX-1.2 need, and V1 results must not change), `tools/parity/V2HeadBindingTest.cs`, new 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1527: trailing whitespace.
+`Tests/Editor/V2/`, new `tools/v2-math-tests/`, new `tools/parity/v2-mirror/`, `Runtime/AetherStrandInterLock.cs` + 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1528: trailing whitespace.
+`Runtime/AetherStrandMeshKernel.cs` (CX-5 only), `docs/v2-split/CODEX_LOG.md`, `docs/v2-split/decisions/`, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1530: trailing whitespace.
+ 42 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1532: trailing whitespace.
+ 44 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1534: trailing whitespace.
+ 46 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1538: trailing whitespace.
+ 50 | CX-1 | Head-binding hardening, its own list in order, one commit each: (1) finite, positive fit scales or flip 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1539: trailing whitespace.
+by determinant; (2) neutral-pose skinning for neck-weighted head vertices in fit and binding (likely cause of the 5.5 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1540: trailing whitespace.
+mm neck-seam drift); (3) winding from a known outward landmark, refuse ambiguous votes; (4) inside/outside sign at 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1541: trailing whitespace.
+edges and concave spots (angle-weighted pseudo-normals); (5) report the neutral-pose offset separately from drift; 
(6) 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1542: trailing whitespace.
+"no samples" instead of +/- infinity | Unity-free tests pass (CX-2); log entry per commit | Claude re-measures on 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1544: trailing whitespace.
+ 51 | CX-2 | Tests: a Unity-free `dotnet` harness for the geometry maths (tiny, collinear, repeated-index, NaN, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1545: trailing whitespace.
+all-degenerate, flipped winding, negative scale, concave edge, empty input), plus EditMode tests for the Unity-bound 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1547: trailing whitespace.
+ 52 | CX-3 | TS/C# mirror parity harness for the V2 compiler at float32 tolerance: guide roots (Bridson), ribbon 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1548: trailing whitespace.
+frames (and the max Bishop frame step, review said 31.3 deg), card counts, vertex/UV channels | Harness reports 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1550: trailing whitespace.
+ 53 | CX-4 | Follicle mask UV options memo (no code): re-bake the mask into head UV0, carry scalp UV in a mesh 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1551: trailing whitespace.
+channel, or project in the shader. Maths, cost, seams, what the Square Enix pipeline does | 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1553: trailing whitespace.
+ 54 | CX-5 | Why Burst makes the hybrid lock-mesh build slower under IL2CPP (2.15 vs 1.62 ms). Read-only first: batch 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1554: trailing whitespace.
+size, scheduling, aliasing, what IL2CPP already vectorises. Propose a change | Written cause + proposed change | 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1557: trailing whitespace.
+ 56 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1561: trailing whitespace.
+ 60 | CL-1 | Look pass A: coverage (child cards per guide so no bare scalp shows) and volume (crown lifts about 30-40 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1562: trailing whitespace.
+mm, swept up and forward, per the reference). Compiler, preset, TS mirror in step | Renders vs game ref and V1 at 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1564: trailing whitespace.
+ 61 | CL-2 | Look pass B: squared, higher front hairline; tapered tips with a few flyaway spikes instead of round 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1566: trailing whitespace.
+ 62 | CL-3 | Shading: occlusion between cards (make Bake L1 SH real or an AO term), visible soft clumped anisotropic 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1567: trailing whitespace.
+highlight, home look 0.4. Colour stays a preset choice | Renders; GPU cost stays inside the 60 FPS gate | Codex 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1569: trailing whitespace.
+ 63 | CL-4 | Land Codex's work: fetch from the clone, run V2HeadBindingTest and TobinFitTest on Tobin, run EditMode 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1570: trailing whitespace.
+tests, render the binding views, cherry-pick, push | Neck-seam drift max falls from 5.5 mm; V1 TobinFitTest numbers 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1572: trailing whitespace.
+ 64 | CL-5 | Editor-window checks with Jaycee at the PC: Frame Debugger passes, overlay one draw per pass, hat 
on/off, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1573: trailing whitespace.
+V2 MSAA+A2C vs TAA ghosting, follicle mask over UV0. Claude prepares a menu script and checklist so each check is one 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1575: trailing whitespace.
+ 65 | CL-6 | Scalp fade on the head once Jaycee picks the follicle UV option | Fade line matches the hairline in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1577: trailing whitespace.
+ 66 | CL-7 | Slice 2 summary: every number and render next to slice 1 and V1, self-critique against the game 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1579: trailing whitespace.
+ 67 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1583: trailing whitespace.
+ 71 - Then CX-5 next to CL-3. CL-5 whenever Jaycee is at the PC with the editor open. CL-6 after Jaycee's pick. CL-7 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1585: trailing whitespace.
+ 72 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1590: trailing whitespace.
+ 77 - If the scratch project has no Unity Test Framework package, say whether to add it (it downloads a package). If 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1593: trailing whitespace.
+ 79 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1595: trailing whitespace.
+ 81 Plan doc in P-AET-1. Tasks map to existing issues where one exists (AET-36 head binding, AET-27 coverage, AET-25 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1596: trailing whitespace.
+tips, AET-8 hairline, AET-28 fade, AET-26/30 shading, AET-29/31 editor checks); new issues filed only for what had 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1597: trailing whitespace.
+none: AET-38 (CX-1, under AET-36), AET-39 (CX-2), AET-40 (CX-3), AET-41 (CX-5), AET-42 (CL-5). Linear doc: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1599: trailing whitespace.
+﻿The sweep improves the shipped preset's fold count, but it can leave segments inside the head, introduce folds on 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1600: trailing whitespace.
+another seed, and push points beyond the authored silhouette. A shared-input check also shows a new TS/C# mismatch 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1605: trailing whitespace.
+- [P2] Verify the bisection bracket before rotating a segment — 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1607: trailing whitespace.
+  Near the ear, the gradient at the candidate can point toward another part of the head, so `at(0)` is not 
necessarily 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1608: trailing whitespace.
+outside the margin. With the default head and an 8 mm margin, the segment from `(0.29, 0.415, -0.066)` to `(0.249, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1609: trailing whitespace.
+0.373, -0.021)` previously ended about 8 mm outside; the new sweep leaves it 24 mm inside and shortens it from 74 mm 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1610: trailing whitespace.
+to 36 mm, even though a same-length endpoint clears the margin. Verify the bracket and search another direction when 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1613: trailing whitespace.
+- [P2] Check the previous corrected tangent before accepting a turn — 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1615: trailing whitespace.
+  The sweep minimizes rotation from the original segment but only consults the previous corrected tangent when the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1616: trailing whitespace.
+segment is nearly parallel to the gradient. In the shipped undercut preset with only `seed` changed to `38`, curve 
852 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1617: trailing whitespace.
+develops a 125° turn where the parent commit stayed below 25°, even though the bisection brackets are valid and every 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1618: trailing whitespace.
+point clears the margin. Use the previous corrected tangent to reject foldbacks when another clearing direction is 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1621: trailing whitespace.
+- [P2] Preserve the Guide-Shell limit when choosing a clearing endpoint — 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1623: trailing whitespace.
+  The sweep accepts endpoints based only on SDF clearance, undoing the compiler's preceding silhouette clamp. On the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1624: trailing whitespace.
+unchanged shipped undercut preset, guide 162's point 8 moves 3.9 mm past the authored shell, while the parent commit 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1625: trailing whitespace.
+leaves it inside. A different endpoint from the same corrected pivot preserves the segment length and satisfies both 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1626: trailing whitespace.
+constraints, so this overshoot is avoidable. Include the shell limit in the compiler's direction search where both 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1629: trailing whitespace.
+- [P2] Avoid full bisection-step jumps between TypeScript and C# — 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1631: trailing whitespace.
+  When a trial endpoint lands close to the margin, float rounding can send the mirrors down opposite branches, and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1632: trailing whitespace.
+returning the last passing angle turns that difference into a full angular step. With the default head, a 10 mm 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1633: trailing whitespace.
+margin, and the segment `(0.0485, 0.7257, -0.1268)` to `(0.0408, 0.7098, -0.1359)`, the TS and C# math-shim endpoint 
Y 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1634: trailing whitespace.
+values differ by 0.152 mm after the change, versus less than 0.001 mm before it. Refine the final bracket to a 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1636: trailing whitespace.
+﻿The patch removes the sample jump at the no-trim cutoff, but the new spacing can make a curved child card grow when 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1641: trailing whitespace.
+- [P2] Keep curved child cards from growing as trim increases — 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1643: trailing whitespace.
+  With the shipped undercut preset’s coil frequency set to `5`, raising `lengthJitter` from `0.25` to `0.29` lowers 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1644: trailing whitespace.
+the trim target for guide 147’s third child from `0.03459` to `0.03306`, but its compiled centerline grows from 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1645: trailing whitespace.
+`0.02843` to `0.03004`. The proportional samples change which bends the straight ribbon segments cut across; the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1646: trailing whitespace.
+parent commit shortened this child instead. Keep the continuous transition at the no-trim cutoff, but use bend-aware 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1659: trailing whitespace.
+80a7f47:src/v2/universalCompiler.ts:1062:    ? (p: Vec3) => clampPointToGuideShell(p, surface, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1662: trailing whitespace.
+80a7f47:tools/parity/v2-mirror/Program.cs:46:    var points = AetherStrandHeadSdf.PushSplineOutside(input.points, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1664: trailing whitespace.
+80a7f47:tools/parity/v2-mirror/compare.mjs:256:  const output = pushSplineOutsideHeadSdf(input, head, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1666: trailing whitespace.
+80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs:112:        public static 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1668: trailing whitespace.
+80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpFields.cs:271:        public static 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1670: trailing whitespace.
+80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpFields.cs:323:                
docs/v2-split/reviews/CL-1-pushout2-codex.md:1672: trailing whitespace.
+80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:774:        public 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1674: trailing whitespace.
+80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:905:            
docs/v2-split/reviews/CL-1-pushout2-codex.md:1676: trailing whitespace.
+80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:926:                
docs/v2-split/reviews/CL-1-pushout2-codex.md:1678: trailing whitespace.
+80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:943:                
docs/v2-split/reviews/CL-1-pushout2-codex.md:1690: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git log -8 --oneline; git show 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1691: trailing whitespace.
+80a7f47:src/v2/scalpFields.ts | Select-Object -Skip 190 -First 225; git show 80a7f47:src/v2/headSdf.ts | 
Select-Object 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1692: trailing whitespace.
+-First 165; git show 80a7f47:tools/parity/v2-mirror/compare.mjs | Select-Object -First 120; git grep -n -i -E 
docs/v2-split/reviews/CL-1-pushout2-codex.md:1693: trailing whitespace.
+'guide.shell|sdfmargin' 80a7f47 -- 'docs/aetherstrand-v2/*.md' | Select-Object -First 75; git ls-tree -r --name-only 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2080: trailing whitespace.
+import { clampSplineToGuideShell, defaultWebBustScalpSurface, evalScalpSurface, worldToScalpUv } from 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2192: trailing whitespace.
+80a7f47:docs/aetherstrand-v2/README_FOR_DUET_AND_CLAUDE_CODE.md:68:4. Build AET-27 (Universal Mesh Compiler: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2228: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2241: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2260: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2293: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2307: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2326: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2376: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2383: trailing whitespace.
+  return {format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2391: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2410: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2467: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2474: trailing whitespace.
+  return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2475: trailing whitespace.
+{format:'module',source:stripTypeScriptTypes(read(u.hostname,u.pathname.slice(1)).replace(/constructor\\(private 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2476: trailing whitespace.
+readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2484: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2503: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2540: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git grep -n -E '"'^(import|export) 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2541: trailing whitespace.
+.*(from|'"\\{)|"'^} from'"' 80a7f47 -- src/v2 | Select-Object -First 190; Test-Path node_modules/typescript; 
Test-Path 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2612: trailing whitespace.
+80a7f47:src/v2/ribbonGeometry.ts:258:export function buildRibbonMesh(cards: readonly RibbonCardInput[]): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2625: trailing whitespace.
+80a7f47:src/v2/scalpFields.ts:279:export function sampleGuideShell(shell: GuideShellGrid, u: number, v: number): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2666: trailing whitespace.
+80a7f47:src/v2/universalCompiler.ts:355:export function estimateWeightedScalpArea(preset: HairPresetV2, surface: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2668: trailing whitespace.
+80a7f47:src/v2/universalCompiler.ts:501:export function sampleGuideRootsBridson(preset: HairPresetV2, surface: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2684: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2694: trailing whitespace.
+D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2695: trailing whitespace.
+from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2703: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2722: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2817: trailing whitespace.
+                                                                                                                      
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2836: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2846: trailing whitespace.
+D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2847: trailing whitespace.
+from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2855: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:2874: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3018: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git show 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3019: trailing whitespace.
+80a7f47:src/v2/universalCompiler.ts | Select-Object -Skip 1028 -First 190; git show 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3020: trailing whitespace.
+80a7f47:tools/parity/v2-mirror/README.md; Get-ChildItem -Name tools/parity/v2-mirror -Force; git grep -n -i -E 'whole 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3021: trailing whitespace.
+curve|control points|shell clamping|guide-shell' 80a7f47 -- 'docs/*.md' | Select-Object -First 100" in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3176: trailing whitespace.
+If this clone has no `node_modules`, point the command at `tsx/dist/cli.mjs` in an existing AetherStrand checkout. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3177: trailing whitespace.
+There is no Unity step and the C# project has no NuGet dependencies. For a restricted Windows shell, set 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3178: trailing whitespace.
+`DOTNET_CLI_HOME` to a writable directory such as `tools/parity/v2-mirror/obj/dotnet-home`, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3181: trailing whitespace.
+The default input is the shipped undercut fade preset. An optional final argument selects another V2 preset JSON 
file. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3182: trailing whitespace.
+The harness imports the production TS modules and compiles the production C# files against a local Unity math and 
JSON 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3185: trailing whitespace.
+The report gives each field's maximum absolute component error, the worst element index and the number outside 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3186: trailing whitespace.
+tolerance. Indices in flattened curve fields count points or frames from the first guide onward. A shape difference 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3187: trailing whitespace.
+also fails and the shared prefix is still compared. Ordered roots are compared directly, with nearest-neighbor min, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3188: trailing whitespace.
+mean, max and coefficient of variation reported alongside. Card counts come from connected components of the indexed 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3189: trailing whitespace.
+triangles and are checked per layer. A shared-input ribbon fixture with all four cross sections exercises frames, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3192: trailing whitespace.
+The numeric budget is `8 × 2^-23 × max(1, abs(TS), abs(C#))`, allowing several float32 rounding steps in computed 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3193: trailing whitespace.
+unit-scale fields. Counts, indices, layer IDs and tangent handedness must agree exactly. The frame-step angle is 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3194: trailing whitespace.
+reported in degrees and gated in cosine space because `acos` amplifies rounding near 0° and 180°. The command exits 1 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3199: trailing whitespace.
+.NET SDK 11.0.100, target net10.0, Node 26.3.0. Both emit 256 roots and cards, 111 MainLocks and 145 FadeCaps, 11,264 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3200: trailing whitespace.
+vertices, and 15,360 triangles with identical indices. Mean nearest-neighbor distance is about 0.03966742 in both, 
and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3201: trailing whitespace.
+all spacing metrics pass. The shared ribbon fixture passes all checks. Its largest frame component error is 6.10e-8 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3216: trailing whitespace.
+Roots retain their emitted order on this preset. The first above-budget deltas appear in Bridson, and post-SDF points 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3217: trailing whitespace.
+differ more than shell-clamped points. The SDF uses central differences of 1e-4 and the frames normalize short point 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3218: trailing whitespace.
+differences. Both operations can amplify upstream rounding. The stage measurement identifies where the deltas grow. 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3228: trailing whitespace.
+80a7f47:docs/aetherstrand-v2/README_FOR_DUET_AND_CLAUDE_CODE.md:68:4. Build AET-27 (Universal Mesh Compiler: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3230: trailing whitespace.
+80a7f47:docs/v2-split/CLAUDE_LOG.md:98:  - Push-out sweep: keeps the authored direction when it clears, forward and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3231: trailing whitespace.
+inside the shell. Otherwise it ranks candidate directions (clear > forward > inside the shell): the gradient, the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3232: trailing whitespace.
+previous corrected tangent, the local normal, then 128 sphere directions. It bisects to a 1e-7 positional tolerance 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3233: trailing whitespace.
+from a verified clearing bracket. A reversing tangent is reflected into the forward hemisphere. The Guide-Shell limit 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3235: trailing whitespace.
+80a7f47:docs/v2-split/reviews/CL-1-pushout-codex.md:11:- [P2] Preserve the Guide-Shell limit when choosing a clearing 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3248: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3258: trailing whitespace.
+D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3259: trailing whitespace.
+from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3267: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3286: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3316: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'Get-Item 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3317: trailing whitespace.
+tools/parity/v2-mirror/bin/Debug/net10.0/V2Mirror.dll | Format-List FullName,LastWriteTime,Length; dotnet 
--list-sdks; 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3318: trailing whitespace.
+git show 80a7f47:tools/parity/v2-mirror/UnityShim.cs | Select-Object -First 180; $i=0; git show 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3319: trailing whitespace.
+80a7f47:src/v2/headSdf.ts | % { $i++; if($i -ge 196 -and $i -le 276){"{0}: {1}" -f $i,$_} }' in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3428: trailing whitespace.
+        public void SetTriangles(int[] indices, int submesh, bool calculateBounds) => throw new 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3512: trailing whitespace.
+270: 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3635: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3645: trailing whitespace.
+D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3646: trailing whitespace.
+from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3654: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3673: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3683: trailing whitespace.
+ a.forEach((g,i)=>g.points.forEach((pt,j)=>{ list.push([dist(pt,b[i].points[j]),i,j,g.parentIndex,pt,b[i].points[j]]) 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3891: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command '$PSVersionTable; Get-Command pwsh 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3892: trailing whitespace.
+-ErrorAction SilentlyContinue; git show 80a7f47:tools/parity/v2-mirror/Program.cs | Select-Object -First 95; git 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3893: trailing whitespace.
+ls-tree -r --name-only 80a7f47 | Select-String -Pattern '"'preset.*\\.json|\\.codex|AGENTS'" in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3897: trailing whitespace.
+Name                           Value                                                                                  
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3898: trailing whitespace.
+----                           -----                                                                                  
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3899: trailing whitespace.
+PSVersion                      5.1.26100.10068                                                                        
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3900: trailing whitespace.
+PSEdition                      Desktop                                                                                
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3901: trailing whitespace.
+PSCompatibleVersions           {1.0, 2.0, 3.0, 4.0...}                                                                
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3902: trailing whitespace.
+BuildVersion                   10.0.26100.10068                                                                       
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3903: trailing whitespace.
+CLRVersion                     4.0.30319.42000                                                                        
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3904: trailing whitespace.
+WSManStackVersion              3.0                                                                                    
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3905: trailing whitespace.
+PSRemotingProtocolVersion      2.3                                                                                    
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3906: trailing whitespace.
+SerializationVersion           1.1.0.1                                                                                
 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3982: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:3992: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4002: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4012: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4022: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4032: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4042: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4052: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4062: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4072: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4082: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4092: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4102: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4112: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4122: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4132: trailing whitespace.
+Context    : 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4149: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4159: trailing whitespace.
+fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4160: trailing whitespace.
+keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4161: trailing whitespace.
+number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4169: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4188: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4203: trailing whitespace.
+const 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4215: trailing whitespace.
+console.log({root: h.evalHeadSdfDistance(root,cfg),side:h.evalHeadSdfDistance(side,cfg), dir:[root,tip], 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4216: trailing whitespace.
+result:h.pushSplineOutsideHeadSdf([root,tip],cfg,.008,3,true,true,pt=>Math.max(0,pt.y-.78)), 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4250: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4260: trailing whitespace.
+fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4261: trailing whitespace.
+keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4262: trailing whitespace.
+number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4270: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4289: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4304: trailing whitespace.
+const 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4316: trailing whitespace.
+console.log({root: h.evalHeadSdfDistance(b,cfg),side:h.evalHeadSdfDistance(side,cfg), 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4317: trailing whitespace.
+result:h.pushSplineOutsideHeadSdf([b,tip],cfg,.008,3,true,true,pt=>Math.max(0,pt.y-.78)), 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4384: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git grep -n -E 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4385: trailing whitespace.
+'compileHairPresetV2\\(|UniversalCompiler.Compile\\(|clampStrength' 80a7f47 -- src unity-plugin | Select-Object 
-First 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4386: trailing whitespace.
+100; git show 80a7f47:src/v2/scalpFields.ts | Select-Object -Skip 65 -First 36; git show 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4471: trailing whitespace.
+const shellPoints = stageGuides.flatMap(g => clampSplineToGuideShell(g.points, surface, preset.guideShell, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4484: trailing whitespace.
+console.log(`  Compiler max Bishop normal step (degrees) TS=${ts.stats.maxBishopNormalStepDeg} 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4487: trailing whitespace.
+compareVectors("compile.guide.rootNormal", components(ts.guides, "rootScalpNormal"), components(cs.guides, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4542: trailing whitespace.
+const read = (rev, file) => execFileSync('git', ['show', (rev==='candidate'?'80a7f47':rev)+':'+file], { 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4546: trailing whitespace.
+.replace('if (rank(mid) >= priority) best = mid; else bad = mid;', 'if (rank(mid) >= priority) best = mid; else bad = 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4552: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4562: trailing whitespace.
+fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4563: trailing whitespace.
+keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4564: trailing whitespace.
+number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4572: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4591: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4890: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4900: trailing whitespace.
+fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4901: trailing whitespace.
+keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4902: trailing whitespace.
+number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4910: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4929: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4944: trailing whitespace.
+const 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4957: trailing whitespace.
+  const pt=add(pivot,scale(v,rest)); 
docs/v2-split/reviews/CL-1-pushout2-codex.md:4964: trailing whitespace.
+ const 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5137: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5147: trailing whitespace.
+D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5148: trailing whitespace.
+from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5156: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5175: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5261: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5271: trailing whitespace.
+D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5272: trailing whitespace.
+from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5280: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5299: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5341: trailing whitespace.
+ t.guides.forEach((g,i)=>g.points.forEach((pt,j)=>{const 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5344: trailing whitespace.
+ t.mesh.positions.forEach((x,i)=>{let d=Math.abs(x-cs.mesh.positions[i]); 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5361: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5371: trailing whitespace.
+fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5372: trailing whitespace.
+keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5373: trailing whitespace.
+number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5381: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5400: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5417: trailing whitespace.
+   if(j>0&&shell(pt)>.0007&&shell(b[f][i].points[j])<.00001) 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5432: trailing whitespace.
+pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs [ false, false, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5495: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5505: trailing whitespace.
+D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5506: trailing whitespace.
+from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5514: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5533: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5573: trailing whitespace.
+  const [u,s,h]=modules[m], surface=s.defaultWebBustScalpSurface(), head=h.defaultWebBustHeadSdf(), 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5595: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "git ls-tree --name-only 80a7f47 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5596: trailing whitespace.
+docs/aetherstrand-v2/; git grep -ni -E 'Guide.Shell 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5597: trailing whitespace.
+(is|must|clamp)|clamp.*silhouette|silhouette.*clamp|no.*penetration|trim.*monoton' 80a7f47 -- docs | Select-Object 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5607: trailing whitespace.
+80a7f47:docs/v2-split/CLAUDE_LOG.md:99:  - Child trim: the full child is shell-clamped first, then scaled about its 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5608: trailing whitespace.
+root. Trimmed arc = min(target, arc), monotone and continuous. Guide 147 child 3 (coil 5) now shortens 0.0346 -> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5610: trailing whitespace.
+80a7f47:docs/v2-split/PLAN.md:63:| CL-4 | Land Codex's work: fetch from the clone, run V2HeadBindingTest and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5611: trailing whitespace.
+TobinFitTest on Tobin, run EditMode tests, render the binding views, cherry-pick, push | Neck-seam drift max falls 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5613: trailing whitespace.
+80a7f47:docs/v2-split/claude-code-prompt.md:39:- Landing Codex's work (CL-4): `git fetch <parent>\AetherStrand-codex 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5614: trailing whitespace.
+codex-lane`, read each commit, run V2HeadBindingTest and TobinFitTest on Tobin and the EditMode tests, render the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5615: trailing whitespace.
+binding views, check the visual effect yourself. Land with `git cherry-pick <sha>` onto `v2/universal-hair-studio` 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5616: trailing whitespace.
+only if: 0 invalid roots, no penetration, V1 TobinFitTest numbers unchanged, and the change does what its log entry 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5618: trailing whitespace.
+80a7f47:docs/v2-split/reviews/CL-1-pushout-codex.md:12:  The sweep accepts endpoints based only on SDF clearance, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5619: trailing whitespace.
+undoing the compiler's preceding silhouette clamp. On the unchanged shipped undercut preset, guide 162's point 8 
moves 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5620: trailing whitespace.
+3.9 mm past the authored shell, while the parent commit leaves it inside. A different endpoint from the same 
corrected 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5621: trailing whitespace.
+pivot preserves the segment length and satisfies both constraints, so this overshoot is avoidable. Include the shell 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5634: trailing whitespace.
+pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs [ false, false, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5757: trailing whitespace.
+"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'git show 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5758: trailing whitespace.
+80a7f47:unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json | Select-Object -First 90; 
git 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5759: trailing whitespace.
+show 80a7f47:src/v2/universalCompiler.ts | Select-String -Context 1,4 "function resolveCustomBlock"' in 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5766: trailing whitespace.
+  "description": "Data-driven AetherStrand 2.0 preset featuring a lifted sculpted quiff swept smoothly back over the 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5859: trailing whitespace.
+  
docs/v2-split/reviews/CL-1-pushout2-codex.md:5871: trailing whitespace.
+.replace('const initialRank = rank(dir);','const initialRank = rank(dir); if (globalThis.trace) console.log(\"init\", 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5881: trailing whitespace.
+.replace('if (priority > initialRank) {','if (globalThis.trace) console.log(\"pick\", i, priority, who, end(best), 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5883: trailing whitespace.
+.replace('out[i] = end(best);','out[i] = end(best); if (globalThis.trace) 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5889: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5899: trailing whitespace.
+fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5900: trailing whitespace.
+keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5901: trailing whitespace.
+number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5909: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5928: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5968: trailing whitespace.
+ const [u,s,h]=modules[m], surface=q.scalpSurface, head=q.headSdf, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5978: trailing whitespace.
+ console.log('CS points'); 
docs/v2-split/reviews/CL-1-pushout2-codex.md:5988: trailing whitespace.
+pdb source unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs [ false, false, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6241: trailing whitespace.
+const read = (rev, file) => execFileSync('git', ['show', (rev==='candidate'?'80a7f47':rev)+':'+file], { 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6244: trailing whitespace.
+?s.replaceAll('if (priority < 4 &&','if (rank(dir) < 4 &&').replaceAll('if (priority < 4) {','if (rank(dir) < 4) {') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6249: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6259: trailing whitespace.
+fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6260: trailing whitespace.
+keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6261: trailing whitespace.
+number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6269: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6288: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6463: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6473: trailing whitespace.
+D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return keep.length?'"'import { '+keep.join(',')+' } 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6474: trailing whitespace.
+from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): number\\) \\{\\}/g,(_,k)=>'constructor('+k+') 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6482: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6501: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6663: trailing whitespace.
+const alter=(rev,f,s)=>f.endsWith('/headSdf.ts')&&rev==='80a7f47'?s.replace('const r = rank(d);','const r = rank(d); 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6664: trailing whitespace.
+if(i===9 && dot(d,dir)>.8) console.log(\"cand\", d, r, evalHeadSdfDistance(end(d),cfg)-margin, shellExcess(end(d)), 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6665: trailing whitespace.
+dot(d,previous),dot(d,dir));').replace('if (priority > initialRank) {','if(i===9)console.log(\"picked\", 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6670: trailing whitespace.
+  if(c.parentURL?.startsWith('git://') && s.startsWith('.')) return {url:new URL(s.endsWith('.ts')?s:s+'.ts', 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6680: trailing whitespace.
+fig|ScalpSurfaceConfig|ScalpFieldGrid2D|GuideShellGrid|ScalpFieldSample|ScalpSurfacePoint)$/.test(k));return 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6681: trailing whitespace.
+keep.length?'"'import { '+keep.join(',')+' } from '+from+';':'';}).replace(/constructor\\(private readonly (\\w+): 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6682: trailing whitespace.
+number\\) \\{\\}/g,(_,k)=>'constructor('+k+') {this.'+k+' = '+k+';}').replace(/export enum 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6690: trailing whitespace.
+const modules=await Promise.all(revs.map(async rev=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6709: trailing whitespace.
+ return Object.fromEntries(Object.entries({pen,ex,bends,midPen}).map(([k,v])=>[k,[v.length,v.sort((a,b)=> 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6732: trailing whitespace.
+cand { x: 0.12475562048961962, y: -0.9921875, z: 0 } 3 0.001690614848470962 0.0008254626367043896 0.8534198910152563 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6734: trailing whitespace.
+cand { x: -0.15870686828235658, y: -0.9765625, z: 0.14538849182021493 } 4 0.0009484112588119369 0 0.8380755289186713 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6736: trailing whitespace.
+cand { x: 0.024196421263342933, y: -0.9609375, z: -0.2757057385906156 } 3 0.002019910941870472 0.0006719474091206185 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6738: trailing whitespace.
+cand { x: 0.1984520859101945, y: -0.9453125, z: 0.25884560444721244 } 3 0.0013409705472144633 0.0008741263765610074 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6740: trailing whitespace.
+cand { x: -0.3627184501434929, y: -0.9296875, z: -0.06415978701065378 } 4 0.0009772705564903336 0 0.9256458635949156 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6742: trailing whitespace.
+cand { x: 0.34220466581148284, y: -0.9140625, z: -0.21768259643481225 } 3 0.0024660990832881414 0.0015646806360648108 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6744: trailing whitespace.
+cand { x: -0.2164998036743057, y: -0.8828125, z: -0.4168571995932625 } 4 0.0018528888927655477 9.900633599208009e-7 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6746: trailing whitespace.
+cand { x: -0.48459102000426063, y: -0.8515625, z: 0.2000321272320531 } 4 0.00030816453857898315 0 0.7721967179657948 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6748: trailing whitespace.
+cand { x: 0.23261713109826415, y: -0.8359375, z: -0.49708929420513875 } 3 0.002788002588115082 0.0013660754446988208 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6750: trailing whitespace.
+cand { x: -0.5136746827481933, y: -0.8046875, z: -0.297684980553761 } 4 0.0011252871495934774 0 0.9429216251028273 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6752: trailing whitespace.
+cand { x: -0.08384967380056446, y: -0.7578125, z: -0.6470621662926128 } 3 0.0024954095233310682 0.0004755566169656125 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6754: trailing whitespace.
+cand { x: -0.46996131317866585, y: -0.6796875, z: -0.5631707258541889 } 4 0.0016602775258205468 0 0.9330960829934704 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6768: trailing whitespace.
+cand { x: 0.12475562048961962, y: -0.9921875, z: 0 } 3 0.0016905823924942016 0.0008254734000702653 0.8534198910152563 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6770: trailing whitespace.
+cand { x: -0.15870686828235658, y: -0.9765625, z: 0.14538849182021493 } 4 0.0009483780313022643 0 0.8380755289186713 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6772: trailing whitespace.
+cand { x: 0.024196421263342933, y: -0.9609375, z: -0.2757057385906156 } 3 0.0020198764651382217 0.0006719584431006363 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6774: trailing whitespace.
+cand { x: 0.1984520859101945, y: -0.9453125, z: 0.25884560444721244 } 3 0.0013409399153537557 0.0008741369522176218 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6776: trailing whitespace.
+cand { x: -0.3627184501434929, y: -0.9296875, z: -0.06415978701065378 } 4 0.000977235051497551 0 0.9256458635949156 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6778: trailing whitespace.
+cand { x: 0.34220466581148284, y: -0.9140625, z: -0.21768259643481225 } 3 0.002466066658309252 0.0015646916500480293 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6780: trailing whitespace.
+cand { x: -0.2164998036743057, y: -0.8828125, z: -0.4168571995932625 } 3 0.001852852339617371 
0.0000010012956787354421 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6782: trailing whitespace.
+cand { x: -0.48459102000426063, y: -0.8515625, z: 0.2000321272320531 } 4 0.00030812978509454046 0 0.7721967179657948 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6784: trailing whitespace.
+cand { x: 0.23261713109826415, y: -0.8359375, z: -0.49708929420513875 } 3 0.0027879681072693185 0.0013660867726979706 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6786: trailing whitespace.
+cand { x: -0.5136746827481933, y: -0.8046875, z: -0.297684980553761 } 4 0.0011252495398175934 0 0.9429216251028273 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6788: trailing whitespace.
+cand { x: -0.08384967380056446, y: -0.7578125, z: -0.6470621662926128 } 3 0.0024953725170772725 0.0004755681538465631 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6790: trailing whitespace.
+cand { x: -0.46996131317866585, y: -0.6796875, z: -0.5631707258541889 } 4 0.0016602387638815965 0 0.9330960829934704 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6802: trailing whitespace.
+The new sweep unnecessarily reroutes a guide in the shipped preset, makes nearly disabled shell clamps move cards 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6807: trailing whitespace.
+- [P2] Compare feasible directions before accepting a shell correction — 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6809: trailing whitespace.
+  On the shipped undercut preset, guide 32’s fifth segment rotates 39° because the first fully feasible candidate 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6810: trailing whitespace.
+skips the sphere search. The existing sphere samples contain an endpoint that clears the head, stays inside the 
shell, 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6811: trailing whitespace.
+preserves segment length, and needs only an 11° turn. The larger correction changes the next segment’s forward 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6812: trailing whitespace.
+direction and sends the tip 0.111 preset units away from its previous position. Compare the refined directions by how 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6816: trailing whitespace.
+  With the shipped preset at `seed: 99`, changing `sdfMargin` from `0.01` to `0.0100001` moves guide 245’s tip by 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6817: trailing whitespace.
+`8.5e-4` preset units. A sphere sample crosses the hard shell cutoff by roughly `1e-8`, so the sweep switches to a 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6818: trailing whitespace.
+different direction before bisection can refine it. The TypeScript and C# math-shim outputs also diverge by about 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6819: trailing whitespace.
+`8.5e-4` on this guide at the original margin. Refine directions near the shell boundary before discarding them, and 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6822: trailing whitespace.
+- [P2] Make weak shell clamps approach the disabled result — 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6824: trailing whitespace.
+  Changing only `clampStrength` from `0` to `0.000001` on the shipped preset moves child 158’s tip by 0.038 preset 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6825: trailing whitespace.
+units; on the parent commit the same change moved that tip by less than `1e-7`. Any positive strength turns on a hard 
docs/v2-split/reviews/CL-1-pushout2-codex.md:6826: trailing whitespace.
+endpoint constraint during push-out, even when the initial clamp is effectively disabled. Scale the push-out shell 

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
let surf=p.scalpSurface, head=p.headSdf;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const canon=structuredClone(p);
for(const [name,mutate] of Object.entries({
 canonical:p=>{}, seg2:p=>p.guideGeneration.segmentsPerGuide=2, seg4:p=>p.guideGeneration.segmentsPerGuide=4, 
seg6:p=>p.guideGeneration.segmentsPerGuide=6,
 full:p=>p.innerMass.lengthScale=1, seed99:p=>p.seed=99, short:p=>p.innerMass.lengthScale=.1,
 lessmargin:p=>p.guideGeneration.sdfMargin=.002,
 smallerScalp:p=>{p.scalpSurface.radii.x*=.85;p.scalpSurface.radii.y*=.85;p.scalpSurface.radii.z*=.85;},
 offsetScalp:p=>p.scalpSurface.center.y+=.03
})){
 Object.assign(p,structuredClone(canon)); mutate(p); surf=p.scalpSurface; head=p.headSdf;
 const raw=U.generateBaseGuides(p,surf); U.applyModifierStack(raw,p.modifiers,p.seed);
 const pre=U.generateInnerMassCards(p,surf,head,raw); const res=U.compileHairPresetV2(p);
 const outside=cards=>cards.flatMap((g,i)=>g.points.flatMap((pt,j)=>"'!ok(pt)?[{i,j,len:field(pt).length,mask:field(pt)
.follicleMask}]:[]));
 const preout=outside(pre),postout=outside(res.innerMass);
 const gaps=pre.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const postgaps=res.innerMass.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const diffs=pre.flatMap((g,i)=>g.points.map((q,j)=>({i,j,v:d(q,res.innerMass[i].points[j])}))).sort((a,b)=>b.v-a.v);
 let vout=0, vin=0,vlength=9,vmask=9; let vmax=0, vmin=9;
 for(let i=0;i<res.mesh.vertexCount;i++)if(res.mesh.uv3[4*i+3]===0) { const 
pt={x:res.mesh.positions[3*i],y:res.mesh.positions[3*i+1],z:res.mesh.positions[3*i+2]}; if(!ok(pt)) {vout++; const 
f=field(pt);vlength=Math.min(vlength,f.length);vmask=Math.min(vmask,f.follicleMask);} const 
h=H.evalHeadSdfDistance(pt,head); vmin=Math.min(vmin,h);vmax=Math.max(vmax,h); if(h<0)vin++;}
 console.log(JSON.stringify({name,cards:pre.length,preout:preout.length,postout:postout.length,preRoots:preout.filter(x
=>x.j===0).length,postRoots:postout.filter(x=>x.j===0).length,minPostLen:Math.min(...postout.map(x=>x.len)),minPostMask
:Math.min(...postout.map(x=>x.mask)),gap:[Math.min(...gaps),Math.max(...gaps)],postgap:[Math.min(...postgaps),Math.max(
...postgaps)],move:diffs[0],vout,vin,vlength,vmask,vmin,vmax,midOut:res.innerMass.reduce((sum,g)=>sum+g.points.slice(1)
.filter((pt,j)=>!ok(lerp(pt,g.points[j],.5))).length,0)}));
}
'"'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 3229ms:
{"name":"canonical","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,
"gap":[0.009986222274708896,0.010100000000000131],"postgap":[0.010000017539360707,0.010103696252514087],"move":{"i":162
,"j":6,"v":0.000013844826399411515},"vout":406,"vin":0,"vlength":0.06509014904318007,"vmask":0.6073856016508092,"vmin":
0.010725995747785974,"vmax":0.013294116372853559,"midOut":0}
{"name":"seg2","cards":210,"preout":0,"postout":17,"preRoots":0,"postRoots":0,"minPostLen":0.0849619632453595,"minPostM
ask":0.9970837837542431,"gap":[0.00836526527902328,0.010100000000000305],"postgap":[0.010000000057440056,0.011207528930
903715],"move":{"i":118,"j":2,"v":0.0016472532772833107},"vout":110,"vin":0,"vlength":0.06757764556458223,"vmask":0.694
8190983325133,"vmin":0.01067363742124215,"vmax":0.012174419828878548,"midOut":0}
{"name":"seg4","cards":210,"preout":0,"postout":13,"preRoots":0,"postRoots":0,"minPostLen":0.0849908491924683,"minPostM
ask":0.9963082023544753,"gap":[0.009544969461017759,0.010100000000000131],"postgap":[0.010000000042916329,0.01037902319
3299032],"move":{"i":162,"j":4,"v":0.00046403893281219566},"vout":191,"vin":0,"vlength":0.06504705797677629,"vmask":0.6
058709854175761,"vmin":0.010676540052626344,"vmax":0.013456750082463687,"midOut":0}
{"name":"seg6","cards":210,"preout":0,"postout":4,"preRoots":0,"postRoots":0,"minPostLen":0.08498402852705778,"minPostM
ask":0.9235305066764784,"gap":[0.009837381859948365,0.010100000000000131],"postgap":[0.01000000009407774,0.010216809799
819308],"move":{"i":119,"j":4,"v":0.000162996239728472},"vout":259,"vin":0,"vlength":0.06475094829564428,"vmask":0.5954
629689239159,"vmin":0.010668210307226894,"vmax":0.0136179495164658,"midOut":0}
{"name":"full","cards":209,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"gap"
:[0.00998635551248032,0.010100000000003006],"postgap":[0.010000024070826301,0.010112825042763375],"move":{"i":162,"j":5
,"v":0.00001367388088886293},"vout":445,"vin":0,"vlength":0.06561589015160968,"vmask":0.625864977627345,"vmin":0.010723
503046040275,"vmax":0.01323337566765338,"midOut":0}
{"name":"seed99","cards":200,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"ga
p":[0.009988628881381178,0.010100000000000121],"postgap":[0.010000001185203212,0.010100000000000121],"move":{"i":126,"j
":10,"v":0.000011392142997499282},"vout":414,"vin":0,"vlength":0.06522690081513774,"vmask":0.6121923161514342,"vmin":0.
010734552557145054,"vmax":0.012707795731780989,"midOut":0}
{"name":"short","cards":213,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"gap
":[0.010025086845592933,0.010100000000000131],"postgap":[0.010025086845592933,0.010100000000000131],"move":{"i":46,"j":
10,"v":2.168404344971009e-19},"vout":274,"vin":0,"vlength":0.06469653098654117,"vmask":0.5935502443938685,"vmin":0.0106
42840451015732,"vmax":0.012712496602558914,"midOut":0}
{"name":"lessmargin","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null
,"gap":[0.0019916513559575864,0.0021000000000001126],"postgap":[0.00200003300350915,0.0021007638467151354],"move":{"i":
162,"j":7,"v":0.00000838233011333112},"vout":410,"vin":0,"vlength":0.06467008892350073,"vmask":0.5926208272022415,"vmin
":0.0027837573849243615,"vmax":0.005404911612621646,"midOut":0}
{"name":"smallerScalp","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":nu
ll,"gap":[0.009966551124899014,0.010100000000002425],"postgap":[0.010000000196871743,0.011272391884205516],"move":{"i":
175,"j":9,"v":0.07003720673884656},"vout":412,"vin":0,"vlength":0.06476599599758648,"vmask":0.5959918835119407,"vmin":0
.010696489941471548,"vmax":0.013470495883175778,"midOut":0}
{"name":"offsetScalp","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":nul
l,"gap":[0.010009712455545754,0.010100000000000919],"postgap":[0.010009712455545754,0.010100000000000919],"move":{"i":4
6,"j":5,"v":6.938893903907228e-18},"vout":446,"vin":0,"vlength":0.06353022696590302,"vmask":0.5525555986361963,"vmin":0
.009127541212665345,"vmax":0.015002236488197238,"midOut":0}
(node:37868) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
let surf=p.scalpSurface, head=p.headSdf;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const canon=structuredClone(p);
for(const [name,mutate] of Object.entries({
 canonical:p=>{},
 zero:p=>p.guideGeneration.sdfMargin=0,
 zeroOffsetScalp:p=>{p.guideGeneration.sdfMargin=0;p.scalpSurface.center.y+=.03},
 deepScalp:p=>p.scalpSurface.center.y-=.05,
 frontScalp:p=>p.scalpSurface.center.z+=.05,
 lowShell:p=>p.guideShell.maxOffset.fill(.005),
 thin:p=>p.innerMass.widthScale=.1,
 many:p=>p.innerMass.perGuide=2.5
})){
 Object.assign(p,structuredClone(canon)); mutate(p); surf=p.scalpSurface; head=p.headSdf;
 const raw=U.generateBaseGuides(p,surf); U.applyModifierStack(raw,p.modifiers,p.seed);
 const pre=U.generateInnerMassCards(p,surf,head,raw); const res=U.compileHairPresetV2(p);
 const outside=cards=>cards.flatMap((g,i)=>g.points.flatMap((pt,j)=>"'!ok(pt)?[{i,j,len:field(pt).length,mask:field(pt)
.follicleMask}]:[]));
 const preout=outside(pre),postout=outside(res.innerMass);
 const gaps=pre.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const postgaps=res.innerMass.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const diffs=pre.flatMap((g,i)=>g.points.map((q,j)=>({i,j,v:d(q,res.innerMass[i].points[j])}))).sort((a,b)=>b.v-a.v);
 let vout=0, vin=0,vlength=9,vmask=9; let vmax=0, vmin=9;
 for(let i=0;i<res.mesh.vertexCount;i++)if(res.mesh.uv3[4*i+3]===0) { const 
pt={x:res.mesh.positions[3*i],y:res.mesh.positions[3*i+1],z:res.mesh.positions[3*i+2]}; if(!ok(pt)) {vout++; const 
f=field(pt);vlength=Math.min(vlength,f.length);vmask=Math.min(vmask,f.follicleMask);} const 
h=H.evalHeadSdfDistance(pt,head); vmin=Math.min(vmin,h);vmax=Math.max(vmax,h); if(h<0)vin++;}
 console.log(JSON.stringify({name,cards:pre.length,preout:preout.length,postout:postout.length,preRoots:preout.filter(x
=>x.j===0).length,postRoots:postout.filter(x=>x.j===0).length,minPostLen:Math.min(...postout.map(x=>x.len)),minPostMask
:Math.min(...postout.map(x=>x.mask)),gap:[Math.min(...gaps),Math.max(...gaps)],postgap:[Math.min(...postgaps),Math.max(
...postgaps)],move:diffs[0],vout,vin,vlength,vmask,vmin,vmax,midOut:res.innerMass.reduce((sum,g)=>sum+g.points.slice(1)
.filter((pt,j)=>!ok(lerp(pt,g.points[j],.5))).length,0)}));
}
'"'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 3397ms:
{"name":"canonical","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,
"gap":[0.009986222274708896,0.010100000000000131],"postgap":[0.010000017539360707,0.010103696252514087],"move":{"i":162
,"j":6,"v":0.000013844826399411515},"vout":406,"vin":0,"vlength":0.06509014904318007,"vmask":0.6073856016508092,"vmin":
0.010725995747785974,"vmax":0.013294116372853559,"midOut":0}
{"name":"zero","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"gap"
:[-0.000006299818918529884,0.00010000000000012963],"postgap":[3.780126373339858e-8,0.00010000000000012963],"move":{"i":
162,"j":4,"v":0.000006338082155993905},"vout":412,"vin":0,"vlength":0.06456155689093745,"vmask":0.5888060137834752,"vmi
n":0.0007945571694260045,"vmax":0.0034335413173714234,"midOut":0}
{"name":"zeroOffsetScalp","cards":209,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask"
:null,"gap":[0.000011360183514727726,0.0001000000000001267],"postgap":[0.000011360183514727726,0.0001000000000001267],"
move":{"i":46,"j":5,"v":6.938893903907228e-18},"vout":446,"vin":467,"vlength":0.0625820922013143,"vmask":0.519229426285
7127,"vmin":-0.0008394155841912501,"vmax":0.005126722674177345,"midOut":0}
{"name":"deepScalp","cards":208,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,
"gap":[0.00995166541446281,0.01010000000000122],"postgap":[0.010000001558079407,0.010134834248664442],"move":{"i":46,"j
":7,"v":0.00005864309158914389},"vout":424,"vin":0,"vlength":0.06487047628091488,"vmask":0.5996642812126416,"vmin":0.00
71794303062123555,"vmax":0.016888509254144837,"midOut":0}
{"name":"frontScalp","cards":212,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null
,"gap":[0.009994900025997469,0.010100000000001476],"postgap":[0.010000000228094944,0.01131530914626169],"move":{"i":156
,"j":10,"v":0.04105174462210014},"vout":425,"vin":0,"vlength":0.06537825743759942,"vmask":0.6175123793691697,"vmin":0.0
07209494455753511,"vmax":0.016807736329975117,"midOut":0}
{"name":"lowShell","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"
gap":[0.009986222274708896,0.010100000000000131],"postgap":[0.010000003110560237,0.010103651198740049],"move":{"i":162,
"j":6,"v":0.000043193974856567634},"vout":406,"vin":0,"vlength":0.06509014904318007,"vmask":0.6073856016508092,"vmin":0
.010725995747785974,"vmax":0.013294116372853559,"midOut":0}
{"name":"thin","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"gap"
:[0.009986222274708896,0.010100000000000131],"postgap":[0.010000017539360707,0.010103696252514087],"move":{"i":162,"j":
6,"v":0.000013844826399411515},"vout":50,"vin":0,"vlength":0.08385238642638623,"vmask":0.9219144705526707,"vmin":0.0099
93562019824273,"vmax":0.010124596182045276,"midOut":0}
{"name":"many","cards":312,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"gap"
:[0.009986222274708896,0.010100000000000144],"postgap":[0.010000009001809423,0.010103336648494957],"move":{"i":242,"j":
6,"v":0.000013844826399411515},"vout":544,"vin":0,"vlength":0.06756239677577452,"vmask":0.7071331671448846,"vmin":0.010
438171249526982,"vmax":0.013294116372853559,"midOut":0}
(node:37372) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
let surf=p.scalpSurface, head=p.headSdf;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const canon=structuredClone(p);
for(const [name,mutate] of Object.entries({
 canonical:p=>{},
 frontScalp:p=>p.scalpSurface.center.z+=.05,
 smallScalp:p=>['x','y','z'].forEach(a=>p.scalpSurface.radii[a]*=.85),
 lessSmall:x=>['x','y','z'].forEach(a=>x.scalpSurface.radii[a]*=.90),
 smallNoShell:p=>{['x','y','z'].forEach(a=>p.scalpSurface.radii[a]*=.85);p.guideShell.clampStrength=0},
 frontNoShell:p=>{p.scalpSurface.center.z+=.05;p.guideShell.clampStrength=0},
 biggerSdf:p=>{p.headSdf.cranium.center.z+=.06;},
 shiftedSdf:p=>{p.headSdf.cranium.center.y-=.03;},
 frontPose:p=>{p.scalpSurface.center.z+=.08;},
 offsetY:p=>{p.scalpSurface.center.y+=.06;},
 lowerY:p=>{p.scalpSurface.center.y-=.08;}
})){
 Object.assign(p,structuredClone(canon)); mutate(p); surf=p.scalpSurface; head=p.headSdf;
 const raw=U.generateBaseGuides(p,surf); U.applyModifierStack(raw,p.modifiers,p.seed);
 const pre=U.generateInnerMassCards(p,surf,head,raw); const res=U.compileHairPresetV2(p);
 const diffs=pre.flatMap((g,i)=>g.points.map((q,j)=>({i,j,v:d(q,res.innerMass[i].points[j])}))).sort((a,b)=>b.v-a.v);
 let out=[], hout=[];
 for(const [i,g] of res.innerMass.entries()) {
  const n=g.points.map(q=>{const uv=S.worldToScalpUv(q,surf);return S.evalScalpSurface(uv.x,uv.y,surf).normal});
  for(const [arr,aligned] of [[out,true],[hout,false]]) {
   const fr=R.computeBishopFrames(g.points,g.rootScalpNormal,1,aligned?n:undefined);
   arr.push(...fr.slice(1).map((f,j)=>({i,j,ang:Math.acos(Math.min(1,Math.max(-1,dot(f.normal,fr[j].normal))))*180/Math
.PI})));
  }
 }
 const worst=diffs[0]; const c=pre[worst.i]; const f=res.innerMass[worst.i]; const 
segments=(g)=>g.points.slice(1).map((pt,j)=>d(pt,g.points[j]));
 const ts=c.points.map((pt,j)=>{const q=f.points[j];return {j,gap:H.evalHeadSdfDistance(pt,head),out:S.clampPointToGuid
eShell(pt,surf,p.guideShell).excess,finalGap:H.evalHeadSdfDistance(q,head),finalOut:S.clampPointToGuideShell(q,surf,p.g
uideShell).excess}});
 console.log(JSON.stringify({name,roots:res.innerMass.filter(g=>"'!ok(g.points[0])).length,preRoots:pre.filter(g=>!ok(g
.points[0])).length,worst, preArc:segments(c).reduce((a,b)=>a+b),postArc:segments(f).reduce((a,b)=>a+b), 
ts:name==='"'smallScalp'?ts:undefined, frameExact:out.sort((a,b)=>b.ang-a.ang)[0],frameHarness:hout.sort((a,b)=>b.ang-a
.ang)[0],compilerMax:res.stats.maxBishopNormalStepDeg}));
}
'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 5071ms:
{"name":"canonical","roots":0,"preRoots":0,"worst":{"i":162,"j":6,"v":0.000013844826399411515},"preArc":0.1110643511452
1811,"postArc":0.11106435114521811,"frameExact":{"i":162,"j":5,"ang":2.327873686228429},"frameHarness":{"i":97,"j":8,"a
ng":2.7124130739674888},"compilerMax":43.08961839809285}
{"name":"frontScalp","roots":0,"preRoots":0,"worst":{"i":156,"j":10,"v":0.04105174462210014},"preArc":0.055550778696978
53,"postArc":0.05555077869697855,"frameExact":{"i":156,"j":4,"ang":6.82394398963128},"frameHarness":{"i":156,"j":9,"ang
":7.494206112589849},"compilerMax":57.67641484860977}
{"name":"smallScalp","roots":0,"preRoots":0,"worst":{"i":175,"j":9,"v":0.07003720673884656},"preArc":0.0724597367425657
,"postArc":0.07245973674256571,"ts":[{"j":0,"gap":0.010100000000000796,"out":0.000045728551226316416,"finalGap":0.01010
0000000000796,"finalOut":0.000045728551226316416},{"j":1,"gap":0.010031015291865952,"out":0.000847750836744661,"finalGa
p":0.0107093683435568,"finalOut":9.986830198580043e-7},{"j":2,"gap":0.010078196346666336,"out":0.001762645068090006,"fi
nalGap":0.010268078367962475,"finalOut":9.958655288119789e-7},{"j":3,"gap":0.010051104419989972,"out":0.002650402706079
802,"finalGap":0.010000000803956067,"finalOut":0},{"j":4,"gap":0.01003877386456496,"out":0.003653496801540042,"finalGap
":0.01000000293716876,"finalOut":0},{"j":5,"gap":0.010049682249232469,"out":0.005043675893919165,"finalGap":0.010000003
903677153,"finalOut":0},{"j":6,"gap":0.010030190780992012,"out":0.006359671434273587,"finalGap":0.01000000655479152,"fi
nalOut":0},{"j":7,"gap":0.010053495945013115,"out":0.007654712456047583,"finalGap":0.010000000428144215,"finalOut":0},{
"j":8,"gap":0.010025790070983297,"out":0.00890636718386395,"finalGap":0.010000005778269582,"finalOut":0},{"j":9,"gap":0
.010052162304921071,"out":0.010220412244334731,"finalGap":0.010000006109118284,"finalOut":0},{"j":10,"gap":0.0100287512
498025,"out":0.011483207297632941,"finalGap":0.01000002576602843,"finalOut":0.0009530828014337189}],"frameExact":{"i":1
77,"j":5,"ang":7.668157815739153},"frameHarness":{"i":148,"j":8,"ang":8.188473179643541},"compilerMax":48.7614135919967
4}
{"name":"lessSmall","roots":0,"preRoots":0,"worst":{"i":119,"j":9,"v":0.000021878118442693587},"preArc":0.1053884494046
0172,"postArc":0.10538844940460174,"frameExact":{"i":162,"j":7,"ang":2.2905524253926854},"frameHarness":{"i":69,"j":8,"
ang":2.7612139636942628},"compilerMax":58.61957914295753}
{"name":"smallNoShell","roots":0,"preRoots":0,"worst":{"i":161,"j":3,"v":0.0000334592991715361},"preArc":0.110686957980
76429,"postArc":0.11068695798076428,"frameExact":{"i":161,"j":7,"ang":2.2927110935912425},"frameHarness":{"i":6,"j":8,"
ang":2.7737793550026995},"compilerMax":42.216342210322075}
{"name":"frontNoShell","roots":0,"preRoots":0,"worst":{"i":162,"j":4,"v":0.000005123766227993746},"preArc":0.1109660138
9534821,"postArc":0.11096601389534821,"frameExact":{"i":185,"j":3,"ang":3.6324149996462385},"frameHarness":{"i":163,"j"
:8,"ang":2.410668373081763},"compilerMax":43.901388371102485}
{"name":"biggerSdf","roots":0,"preRoots":0,"worst":{"i":191,"j":10,"v":0.009956962037547899},"preArc":0.040109691793241
246,"postArc":0.04010969179324129,"frameExact":{"i":186,"j":3,"ang":6.103754843965903},"frameHarness":{"i":187,"j":3,"a
ng":8.3957496886726},"compilerMax":53.24647940104675}
{"name":"shiftedSdf","roots":0,"preRoots":0,"worst":{"i":43,"j":7,"v":1.3877787807814457e-17},"preArc":0.08549756405016
833,"postArc":0.08549756405016831,"frameExact":{"i":175,"j":2,"ang":3.2687642693729564},"frameHarness":{"i":186,"j":3,"
ang":3.1719940243243623},"compilerMax":43.09047949953879}
{"name":"frontPose","roots":0,"preRoots":0,"worst":{"i":156,"j":10,"v":0.10143366895233687},"preArc":0.0694132058253648
5,"postArc":0.06941320582536482,"frameExact":{"i":181,"j":6,"ang":11.398316823163182},"frameHarness":{"i":165,"j":6,"an
g":17.090693084456337},"compilerMax":43.10429290294067}
{"name":"offsetY","roots":0,"preRoots":0,"worst":{"i":21,"j":8,"v":6.938893903907228e-18},"preArc":0.08802339339940463,
"postArc":0.08802339339940463,"frameExact":{"i":185,"j":2,"ang":5.663445036935324},"frameHarness":{"i":185,"j":2,"ang":
5.15867525679053},"compilerMax":63.43040862988502}
{"name":"lowerY","roots":0,"preRoots":0,"worst":{"i":156,"j":10,"v":0.07172245226964534},"preArc":0.11081190830970791,"
postArc":0.11081190830970791,"frameExact":{"i":165,"j":1,"ang":8.16070572291647},"frameHarness":{"i":165,"j":1,"ang":9.
576478212206736},"compilerMax":52.41935158471467}
(node:27032) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
let surf=p.scalpSurface, head=p.headSdf;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const canon=structuredClone(p);
for(const [name,mutate] of 
Object.entries({canonical:p=>{},shellTight:p=>p.guideShell.maxOffset=p.guideShell.maxOffset.map(x=>x*.25), 
lowShell:p=>p.guideShell.maxOffset.fill(.005), wide:p=>p.innerMass.widthScale=2.5, 
thinnerHairline:p=>p.guideGeneration.minFollicleMask=.6})){
 Object.assign(p,structuredClone(canon)); mutate(p); surf=p.scalpSurface; head=p.headSdf;
 const arc=(g)=>g.points.slice(1).reduce((a,pt,j)=>a+d(pt,g.points[j]),0);
 const raw=U.generateBaseGuides(p,surf); U.applyModifierStack(raw,p.modifiers,p.seed);
 const res=U.compileHairPresetV2(p);
 const longer=res.innerMass.map((g,i)=>({i,parent:g.parentIndex,ratio:arc(g)/arc(res.guides[g.parentIndex]),inner:arc(g
),guide:arc(res.guides[g.parentIndex]),raw:arc(raw[g.parentIndex])})).filter(x=>x.ratio>p.innerMass.lengthScale+.01).so
rt((a,b)=>b.ratio-a.ratio);
 let outside=[]; for(let i=0;i<res.mesh.vertexCount;i++)if(res.mesh.uv3[4*i+3]===0) { const 
pt={x:res.mesh.positions[3*i],y:res.mesh.positions[3*i+1],z:res.mesh.positions[3*i+2]}; if("'!ok(pt)) 
outside.push(field(pt));}
 console.log({name,long:longer.length,top:longer.slice(0,3),ousideMask:Math.min(...outside.map(x=>x.follicleMask)),outs
ideLength:Math.min(...outside.map(x=>x.length))});
}
'"'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 2576ms:
{
  name: 'canonical',
  long: 4,
  top: [
    {
      i: 69,
      parent: 36,
      ratio: 0.5677976835579848,
      inner: 0.10221258911818092,
      guide: 0.18001586142036935,
      raw: 0.1864205219484443
    },
    {
      i: 68,
      parent: 36,
      ratio: 0.5677910181312896,
      inner: 0.10221138923565265,
      guide: 0.18001586142036935,
      raw: 0.1864205219484443
    },
    {
      i: 60,
      parent: 32,
      ratio: 0.5637911002958673,
      inner: 0.09477683847976631,
      guide: 0.16810630467566648,
      raw: 0.1725935732296342
    }
  ],
  ousideMask: 0.6073856016508092,
  outsideLength: 0.06509014904318007
}
{
  name: 'shellTight',
  long: 173,
  top: [
    {
      i: 96,
      parent: 52,
      ratio: 0.713856260401986,
      inner: 0.1035749178729063,
      guide: 0.14509211954600118,
      raw: 0.18870012150596796
    },
    {
      i: 95,
      parent: 52,
      ratio: 0.7138526993136378,
      inner: 0.10357440118704997,
      guide: 0.14509211954600118,
      raw: 0.18870012150596796
    },
    {
      i: 107,
      parent: 59,
      ratio: 0.7037188020923862,
      inner: 0.10325698750909963,
      guide: 0.14673046563781275,
      raw: 0.18810444919691754
    }
  ],
  ousideMask: 0.6073856016508092,
  outsideLength: 0.06509014904318007
}
{
  name: 'lowShell',
  long: 175,
  top: [
    {
      i: 107,
      parent: 59,
      ratio: 0.7741226826070357,
      inner: 0.10325698750909963,
      guide: 0.13338581833225457,
      raw: 0.18810444919691754
    },
    {
      i: 108,
      parent: 59,
      ratio: 0.7741164376571704,
      inner: 0.10325615452135141,
      guide: 0.13338581833225457,
      raw: 0.18810444919691754
    },
    {
      i: 96,
      parent: 52,
      ratio: 0.7729855965187525,
      inner: 0.1035749178729063,
      guide: 0.13399333485561732,
      raw: 0.18870012150596796
    }
  ],
  ousideMask: 0.6073856016508092,
  outsideLength: 0.06509014904318007
}
{
  name: 'wide',
  long: 4,
  top: [
    {
      i: 69,
      parent: 36,
      ratio: 0.5677976835579848,
      inner: 0.10221258911818092,
      guide: 0.18001586142036935,
      raw: 0.1864205219484443
    },
    {
      i: 68,
      parent: 36,
      ratio: 0.5677910181312896,
      inner: 0.10221138923565265,
      guide: 0.18001586142036935,
      raw: 0.1864205219484443
    },
    {
      i: 60,
      parent: 32,
      ratio: 0.5637911002958673,
      inner: 0.09477683847976631,
      guide: 0.16810630467566648,
      raw: 0.1725935732296342
    }
  ],
  ousideMask: 0.3145249445810878,
  outsideLength: 0.056758217994276675
}
{
  name: 'thinnerHairline',
  long: 4,
  top: [
    {
      i: 61,
      parent: 31,
      ratio: 0.5639563995677972,
      inner: 0.09476643873638568,
      guide: 0.16803859094251333,
      raw: 0.17248895246760163
    },
    {
      i: 62,
      parent: 31,
      ratio: 0.5639563903393681,
      inner: 0.09476643718565345,
      guide: 0.16803859094251333,
      raw: 0.17248895246760163
    },
    {
      i: 165,
      parent: 99,
      ratio: 0.5609310825972593,
      inner: 0.11006355057859868,
      guide: 0.19621581686822437,
      raw: 0.20053792261529127
    }
  ],
  ousideMask: 0.7865650425614304,
  outsideLength: 0.06776975255383492
}
(node:31024) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
let surf=p.scalpSurface, head=p.headSdf;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const canon=structuredClone(p);
for(const [name,mutate] of Object.entries({
 strength1:p=>p.guideShell.clampStrength=1,
 tightHalf:p=>p.guideShell.maxOffset=p.guideShell.maxOffset.map(x=>x*.5),
 tightQuarter:p=>p.guideShell.maxOffset=p.guideShell.maxOffset.map(x=>x*.25),
 zeroShell:p=>p.guideShell.maxOffset.fill(0),
 posMargin:p=>{p.guideGeneration.sdfMargin=.001;p.scalpSurface.center.y+=.06},
 vBigWidth:p=>p.innerMass.widthScale=3,
 offsetYPose:p=>p.scalpSurface.center.y+=.13,
 offsetZPose:p=>p.scalpSurface.center.z-=.10
})){
 Object.assign(p,structuredClone(canon)); mutate(p); surf=p.scalpSurface; head=p.headSdf;
 const raw=U.generateBaseGuides(p,surf); U.applyModifierStack(raw,p.modifiers,p.seed);
 const pre=U.generateInnerMassCards(p,surf,head,raw); const res=U.compileHairPresetV2(p);
 const outside=cards=>cards.flatMap((g,i)=>g.points.flatMap((pt,j)=>"'!ok(pt)?[{i,j,len:field(pt).length,mask:field(pt)
.follicleMask}]:[]));
 const preout=outside(pre),postout=outside(res.innerMass);
 const gaps=pre.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const postgaps=res.innerMass.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const diffs=pre.flatMap((g,i)=>g.points.map((q,j)=>({i,j,v:d(q,res.innerMass[i].points[j])}))).sort((a,b)=>b.v-a.v);
 let vout=0, vin=0,vlength=9,vmask=9; let vmax=0, vmin=9;
 for(let i=0;i<res.mesh.vertexCount;i++)if(res.mesh.uv3[4*i+3]===0) { const 
pt={x:res.mesh.positions[3*i],y:res.mesh.positions[3*i+1],z:res.mesh.positions[3*i+2]}; if(!ok(pt)) {vout++; const 
f=field(pt);vlength=Math.min(vlength,f.length);vmask=Math.min(vmask,f.follicleMask);} const 
h=H.evalHeadSdfDistance(pt,head); vmin=Math.min(vmin,h);vmax=Math.max(vmax,h); if(h<0)vin++;}
 console.log(JSON.stringify({name,cards:pre.length,preout:preout.length,postout:postout.length,preRoots:preout.filter(x
=>x.j===0).length,postRoots:postout.filter(x=>x.j===0).length,minPostLen:Math.min(...postout.map(x=>x.len)),minPostMask
:Math.min(...postout.map(x=>x.mask)),gap:[Math.min(...gaps),Math.max(...gaps)],postgap:[Math.min(...postgaps),Math.max(
...postgaps)],move:diffs[0],vout,vin,vlength,vmask,vmin,vmax,midOut:res.innerMass.reduce((sum,g)=>sum+g.points.slice(1)
.filter((pt,j)=>!ok(lerp(pt,g.points[j],.5))).length,0)}));
}
'"'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 3685ms:
{"name":"strength1","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,
"gap":[0.009986222274708896,0.010100000000000131],"postgap":[0.010000017539360707,0.010103696252514087],"move":{"i":162
,"j":6,"v":0.000013844826399411515},"vout":406,"vin":0,"vlength":0.06509014904318007,"vmask":0.6073856016508092,"vmin":
0.010725995747785974,"vmax":0.013294116372853559,"midOut":0}
{"name":"tightHalf","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,
"gap":[0.009986222274708896,0.010100000000000131],"postgap":[0.010000017539360707,0.010103696252514087],"move":{"i":162
,"j":6,"v":0.000013844826399411515},"vout":406,"vin":0,"vlength":0.06509014904318007,"vmask":0.6073856016508092,"vmin":
0.010725995747785974,"vmax":0.013294116372853559,"midOut":0}
{"name":"tightQuarter","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":nu
ll,"gap":[0.009986222274708896,0.010100000000000131],"postgap":[0.010000002440828692,0.010103402702556948],"move":{"i":
162,"j":4,"v":0.00004256574178119437},"vout":406,"vin":0,"vlength":0.06509014904318007,"vmask":0.6073856016508092,"vmin
":0.010725995747785974,"vmax":0.013294116372853559,"midOut":0}
{"name":"zeroShell","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,
"gap":[0.009986222274708896,0.010100000000000131],"postgap":[0.010000003110560237,0.010103651198740049],"move":{"i":162
,"j":6,"v":0.000043193974856567634},"vout":406,"vin":0,"vlength":0.06509014904318007,"vmask":0.6073856016508092,"vmin":
0.010725995747785974,"vmax":0.013294116372853559,"midOut":0}
{"name":"posMargin","cards":206,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,
"gap":[0.0010221756276971427,0.001100000000000124],"postgap":[0.0010221756276971427,0.001100000000000124],"move":{"i":4
2,"j":7,"v":6.938893903907228e-18},"vout":496,"vin":758,"vlength":0.06266012658546627,"vmask":0.6490152656035743,"vmin"
:-0.002520751142241636,"vmax":0.00900240346136448,"midOut":0}
{"name":"vBigWidth","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,
"gap":[0.009986222274708896,0.010100000000000131],"postgap":[0.010000017539360707,0.010103696252514087],"move":{"i":162
,"j":6,"v":0.000013844826399411515},"vout":659,"vin":0,"vlength":0.052206496632036845,"vmask":0.15453560944139172,"vmin
":0.012473819932410849,"vmax":0.020114063022614648,"midOut":0}
{"name":"offsetYPose","cards":174,"preout":1,"postout":1,"preRoots":1,"postRoots":1,"minPostLen":0.08424206919920652,"m
inPostMask":0.922420535522013,"gap":[0.010042289881574499,0.010100000000005535],"postgap":[0.010042289881574499,0.01010
0000000005535],"move":{"i":56,"j":8,"v":6.938893903907228e-18},"vout":514,"vin":2,"vlength":0.05896864267382101,"vmask"
:0.40034134385183023,"vmin":-0.00019322012416189436,"vmax":0.02431146947120815,"midOut":0}
{"name":"offsetZPose","cards":214,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":nul
l,"gap":[0.009999018565109694,0.010100000000005114],"postgap":[0.010000007499786771,0.010100000000005114],"move":{"i":1
72,"j":3,"v":0.0000013553312705337653},"vout":395,"vin":0,"vlength":0.06539880477948248,"vmask":0.8756070696797231,"vmi
n":0.0019447604504776639,"vmax":0.021841763003104156,"midOut":0}
(node:37864) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
let surf=p.scalpSurface, head=p.headSdf;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const canon=structuredClone(p);
const argmax=(curves,real,p)=>{let max={ang:0};
 for(const [i,g] of curves.entries()) {
 const inner=i>=curves.inner;
 const n=g.points.map(q=>{const uv=S.worldToScalpUv(q,surf);return S.evalScalpSurface(uv.x,uv.y,surf).normal});
 const fr=R.computeBishopFrames(g.points,g.rootScalpNormal,inner?1:p.ribbonStyle.scalpAlignBias,real?n:undefined);
 fr.slice(1).forEach((f,j)=>{const 
ang=Math.acos(Math.min(1,Math.max(-1,dot(f.normal,fr[j].normal))))*180/Math.PI;if(ang>max.ang)max={i,j,ang,inner};});
 }
 return max;
};
for(const [name,mutate] of Object.entries({canonical:p=>{},noKids:p=>{delete 
p.childCards;p.ribbonStyle.scalpAlignBias=1},noK4:p=>{delete 
p.childCards;p.guideGeneration.segmentsPerGuide=4;},noK2:p=>{delete p.childCards;p.guideGeneration.segmentsPerGuide=2;}
,zeroAlign:p=>p.ribbonStyle.scalpAlignBias=0,wide:p=>p.innerMass.widthScale=3, noKidsShort:p=>{delete 
p.childCards;p.scalpFields.lift.fill(0);p.modifiers=[];},flat:p=>{delete 
p.childCards;p.scalpFields.lift.fill(0);p.modifiers=[];p.scalpSurface.center.z+=.08;}})){
 Object.assign(p,structuredClone(canon)); if(p.childCards==null)p.childCards=structuredClone(canon.childCards); 
mutate(p); surf=p.scalpSurface; head=p.headSdf;
 const res=U.compileHairPresetV2(p); const 
curves=[...res.guides,...res.children,...res.innerMass];curves.inner=res.guides.length+res.children.length;
 console.log(name,argmax(curves,true,p),argmax(curves,false,p));
}
'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 1536ms:
canonical { i: 1041, j: 2, ang: 43.08961839809285, inner: false } { i: 1041, j: 2, ang: 43.05653897103961, inner: 
false }
noKids { i: 32, j: 5, ang: 66.41730830965777, inner: false } { i: 32, j: 5, ang: 69.62806589037602, inner: false }
noK4 { i: 36, j: 1, ang: 42.72581202465281, inner: false } { i: 36, j: 1, ang: 42.69378703307512, inner: false }
noK2 { i: 32, j: 1, ang: 44.97183435392788, inner: false } { i: 32, j: 1, ang: 44.971295456345146, inner: false }
zeroAlign { i: 32, j: 5, ang: 43.68589383678115, inner: false } { i: 32, j: 5, ang: 43.68589383678115, inner: false }
wide { i: 1041, j: 2, ang: 43.08961839809285, inner: false } { i: 1041, j: 2, ang: 43.05653897103961, inner: false }
noKidsShort { i: 224, j: 2, ang: 13.583758716835476, inner: false } { i: 224, j: 2, ang: 13.581067302346337, inner: 
false }
flat { i: 433, j: 7, ang: 12.91650744456099, inner: true } { i: 421, j: 5, ang: 14.819896066858622, inner: true }
(node:2208) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "Select-String -Path 
src/v2/universalCompiler.ts -Pattern 'parentArc =|pointInMainZone\\(b\\)|const target = Math.min\\(want|isInner 
=|pushSplineOutsideHeadSdf\\(|pointScalpNormals\\[i\\]|isInner && im\\) cardWidth|generateInnerMassCards\\(preset' | 
Select-Object LineNumber,Line | Format-Table -AutoSize
Select-String -Path unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs -Pattern 
'parentArc =|PointInMainZone\\(preset, b|isInner =|PushSplineOutside\\(|pointScalpNormals\\[i\\]|if \\(isInner\\) 
cardWidth|GenerateInnerMassCards\\(preset' | Select-Object LineNumber,Line | Format-Table -AutoSize
Select-String -Path tools/parity/V2LookRender.cs -Pattern 'float bias|ComputeBishopFrames|ProjectRoots' | 
Select-Object LineNumber,Line | Format-Table -AutoSize
git status --short" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 249ms:

LineNumber Line                                                                         
---------- ----                                                                         
       996     const parentArc = arcLength(g.points);                                   
      1138     const parentArc = arcLength(g.points);                                   
      1182         if (!pointInMainZone(b)) {                                           
      1197       const target = Math.min(want, limit);                                  
      1239   const innerMass = generateInnerMassCards(preset, surface, headSdf, guides);
      1256     const isInner = ci >= innerStart;                                        
      1276     g.points = pushSplineOutsideHeadSdf(                                     
      1293       pointScalpNormals[i] = evalScalpSurface(uv.x, uv.y, surface).normal;   
      1313     if (isInner && im) cardWidth = style.baseWidth * im.widthScale;          



LineNumber Line                                                                                                        
---------- ----                                                                                                        
       850                 float parentArc = ArcLength(g.Points);                                                      
       994                 float parentArc = ArcLength(g.Points);                                                      
      1030                         if (!PointInMainZone(preset, b, surface, threshold))                                
      1101             List<CompiledGuideCurve> innerMass = GenerateInnerMassCards(preset, surface, headSdf, guides);  
      1123                 bool isInner = ci >= innerStart;                                                            
      1142                 g.Points = AetherStrandHeadSdf.PushSplineOutside(                                           
      1151                     pointScalpNormals[i] = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface)....
      1165                 if (isInner) cardWidth = style.BaseWidth * im.WidthScale;                                   



LineNumber Line                                                                                                        
---------- ----                                                                                                        
       106         AetherStrandV2HeadBinding.ProjectRoots(surface, roots, out var rootStats);                          
       169                 float bias = i >= innerStart ? 1f : preset.RibbonStyle.ScalpAlignBias;                      
       170                 var fr = AetherStrandRibbonGeometry.ComputeBishopFrames(all[i].Points, all[i].RootScalpNo...


warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
warning: unable to access 'C:\Users\jayce/.config/git/ignore': Permission denied
 M tools/parity/V2LookRender.cs
?? docs/previews/v2-slice2/work/
?? docs/v2-split/reviews/CL-1-innermass-codex.md

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
let surf=p.scalpSurface, head=p.headSdf;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const canon=structuredClone(p);
for(const [name,mutate] of Object.entries({
 shiftY03:p=>{p.guideGeneration.sdfMargin=.0005;p.scalpSurface.center.y+=.03;},
 shiftY02:p=>{p.guideGeneration.sdfMargin=.0002;p.scalpSurface.center.y+=.02;},
 shiftY04:p=>{p.guideGeneration.sdfMargin=.001;p.scalpSurface.center.y+=.04;},
 elliptic:p=>{p.guideGeneration.sdfMargin=.001;p.headSdf.cranium.radii.y*=.78;},
 shiftWidth:p=>{p.guideGeneration.sdfMargin=.001;p.scalpSurface.center.y+=.04;p.innerMass.widthScale=2;}
})){
 Object.assign(p,structuredClone(canon)); mutate(p); surf=p.scalpSurface; head=p.headSdf;
 const raw=U.generateBaseGuides(p,surf); U.applyModifierStack(raw,p.modifiers,p.seed);
 const pre=U.generateInnerMassCards(p,surf,head,raw); const res=U.compileHairPresetV2(p);
 const outside=cards=>cards.flatMap((g,i)=>g.points.flatMap((pt,j)=>"'!ok(pt)?[{i,j,len:field(pt).length,mask:field(pt)
.follicleMask}]:[]));
 const preout=outside(pre),postout=outside(res.innerMass);
 const gaps=pre.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const postgaps=res.innerMass.flatMap(g=>g.points.map(pt=>H.evalHeadSdfDistance(pt,head)));
 const diffs=pre.flatMap((g,i)=>g.points.map((q,j)=>({i,j,v:d(q,res.innerMass[i].points[j])}))).sort((a,b)=>b.v-a.v);
 let vout=0, vin=0,vlength=9,vmask=9; let vmax=0, vmin=9;
 for(let i=0;i<res.mesh.vertexCount;i++)if(res.mesh.uv3[4*i+3]===0) { const 
pt={x:res.mesh.positions[3*i],y:res.mesh.positions[3*i+1],z:res.mesh.positions[3*i+2]}; if(!ok(pt)) {vout++; const 
f=field(pt);vlength=Math.min(vlength,f.length);vmask=Math.min(vmask,f.follicleMask);} const 
h=H.evalHeadSdfDistance(pt,head); vmin=Math.min(vmin,h);vmax=Math.max(vmax,h); if(h<0)vin++;}
 console.log(JSON.stringify({name,cards:pre.length,preout:preout.length,postout:postout.length,preRoots:preout.filter(x
=>x.j===0).length,postRoots:postout.filter(x=>x.j===0).length,minPostLen:Math.min(...postout.map(x=>x.len)),minPostMask
:Math.min(...postout.map(x=>x.mask)),gap:[Math.min(...gaps),Math.max(...gaps)],postgap:[Math.min(...postgaps),Math.max(
...postgaps)],move:diffs[0],vout,vin,vlength,vmask,vmin,vmax,midOut:res.innerMass.reduce((sum,g)=>sum+g.points.slice(1)
.filter((pt,j)=>!ok(lerp(pt,g.points[j],.5))).length,0)}));
}
'"'@ | node --input-type=module -; git show b138fe6:tools/parity/V2LookRender.cs | Select-String 'float 
bias|ComputeBishopFrames'; git show b138fe6:docs/v2-split/PLAN.md | Select-String 'CX-3|CL-1'" in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 1728ms:
{"name":"shiftY03","cards":209,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"
gap":[0.0005107700083195325,0.000600000000000129],"postgap":[0.0005107700083195325,0.000600000000000129],"move":{"i":68
,"j":9,"v":6.938893903907228e-18},"vout":446,"vin":114,"vlength":0.06263099712129312,"vmask":0.5209483947835165,"vmin":
-0.0003413671058946093,"vmax":0.005617457443524689,"midOut":0}
{"name":"shiftY02","cards":210,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"
gap":[0.00020949337597626157,0.00030000000000009305],"postgap":[0.00020949337597626157,0.00030000000000009305],"move":{
"i":15,"j":10,"v":1.3877787807814457e-17},"vout":440,"vin":5,"vlength":0.06342517269695182,"vmask":0.5488630258037459,"
vmin":-0.00005726452938143197,"vmax":0.0043531848970818415,"midOut":0}
{"name":"shiftY04","cards":209,"preout":1,"postout":1,"preRoots":1,"postRoots":1,"minPostLen":0.08458450633611347,"minP
ostMask":0.9229328214788257,"gap":[0.0010185228597527135,0.0011000000000001146],"postgap":[0.0010185228597527135,0.0011
000000000001146],"move":{"i":20,"j":7,"v":6.938893903907228e-18},"vout":464,"vin":203,"vlength":0.06168984284404398,"vm
ask":0.4878675809335943,"vmin":-0.0007340492917067813,"vmax":0.007077057298597148,"midOut":1}
{"name":"elliptic","cards":204,"preout":0,"postout":0,"preRoots":0,"postRoots":0,"minPostLen":null,"minPostMask":null,"
gap":[0.0010291838286285784,0.0011000000000041875],"postgap":[0.0010291838286285784,0.0011000000000041875],"move":{"i":
17,"j":10,"v":1.3877787807814457e-17},"vout":511,"vin":1513,"vlength":0.06251317507807089,"vmask":0.6241091913080639,"v
min":-0.005313539481320664,"vmax":0.011843709625410303,"midOut":0}
{"name":"shiftWidth","cards":209,"preout":1,"postout":1,"preRoots":1,"postRoots":1,"minPostLen":0.08458450633611347,"mi
nPostMask":0.9229328214788257,"gap":[0.0010185228597527135,0.0011000000000001146],"postgap":[0.0010185228597527135,0.00
11000000000001146],"move":{"i":20,"j":7,"v":6.938893903907228e-18},"vout":551,"vin":130,"vlength":0.05754037093654921,"
vmask":0.34201698973346534,"vmin":-0.0005626244530223991,"vmax":0.009222360401393277,"midOut":1}
(node:25468) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

                float bias = i >= innerStart ? 1f : preset.RibbonStyle.ScalpAlignBias;
                var fr = AetherStrandRibbonGeometry.ComputeBishopFrames(all[i].Points, all[i].RootScalpNormal, bias);
| CX-3 | TS/C# mirror parity harness for the V2 compiler at float32 tolerance: guide roots (Bridson), ribbon frames 
(and the max Bishop frame step, review said 31.3 deg), card counts, vertex/UV channels | Harness reports per-field max 
error; passes on today's branch or lists each real mismatch | Gate for every Claude compiler commit |
| CL-1 | Look pass A: coverage (child cards per guide so no bare scalp shows) and volume (crown lifts about 30-40 mm, 
swept up and forward, per the reference). Compiler, preset, TS mirror in step | Renders vs game ref and V1 at front, 
3/4, side, back; CX-3 parity passes | Codex reviews geometry maths |
- Start together: CX-1 and CX-3 (Codex) next to CL-1 (Claude). CX-3 lands first so it can gate CL-1.
Plan doc in P-AET-1. Tasks map to existing issues where one exists (AET-36 head binding, AET-27 coverage, AET-25 tips, 
AET-8 hairline, AET-28 fade, AET-26/30 shading, AET-29/31 editor checks); new issues filed only for what had none: 
AET-38 (CX-1, under AET-36), AET-39 (CX-2), AET-40 (CX-3), AET-41 (CX-5), AET-42 (CL-5). Linear doc: 
https://linear.app/aetherstrand/document/aetherstrand-20-codex-claude-code-parallel-split-b07d8f607d6e



exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command 'foreach($f in 
@('"'C:/Users/jayce/.codex/config.toml','.codex/config.toml')) { if(Test-Path -LiteralPath "'$f){Select-String -Path 
$f -Pattern '"'project_doc_fallback_filenames' -Context 0,4 } }
function Lines("'$f,$start,$end) { $x=git show "b138fe6:${f}"; foreach($i in $start..$end){'"'{0}: {1}' -f 
"'$i,$x[$i-1]} }
Lines '"'src/v2/universalCompiler.ts' 1248 1330
Lines 'tools/parity/V2LookRender.cs' 163 175
Lines 'docs/v2-split/CLAUDE_LOG.md' 106 114
git grep -n -E 'clampStrength|type:|scalpSurface' -- 
unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json | Select-Object -First 8" in 
C:\Dev\scratch\AetherStrand-v2
 succeeded in 422ms:
1248:   let maxBishopNormalStepDeg = 0.0;
1249: 
1250:   const cards: RibbonCardInput[] = [];
1251: 
1252:   const shellExcess = preset.guideShell.clampStrength > 0
1253:     ? (p: Vec3) => clampPointToGuideShell(p, surface, preset.guideShell).excess : undefined;
1254:   for (let ci = 0; ci < allCurves.length; ci++) {
1255:     const g = allCurves[ci];
1256:     const isInner = ci >= innerStart;
1257:     // InnerMass lies flat on the scalp: flat section, frames fully aligned to the scalp normal.
1258:     const alignBias = isInner ? 1 : style.scalpAlignBias;
1259:     // Guides are clamped here; children were clamped before their trim, and InnerMass lies on the
1260:     // head, under the shell by construction.
1261:     let shellPoints = g.points;
1262:     if (g.parentIndex < 0) {
1263:       const result = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
1264:       shellPoints = result.points;
1265:       shellClampedPoints += result.clampedCount;
1266:     }
1267: 
1268:     // Count points inside SDF margin before push-out
1269:     for (const pt of shellPoints) {
1270:       if (evalHeadSdfDistance(pt, headSdf) < gen.sdfMargin) {
1271:         sdfPushedPoints++;
1272:       }
1273:     }
1274: 
1275:     // Analytical Head SDF push-out (lockRoot = false guarantees zero root penetration near ears/jaw)
1276:     g.points = pushSplineOutsideHeadSdf(
1277:       shellPoints,
1278:       headSdf,
1279:       gen.sdfMargin,
1280:       gen.sdfIterations,
1281:       true,
1282:       false,
1283:       shellExcess,
1284:       preset.guideShell.clampStrength
1285:     );
1286: 
1287:     // Measure post-push SDF clearance + per-point scalp normals for Bishop alignment
1288:     const pointScalpNormals: Vec3[] = new Array(g.points.length);
1289:     for (let i = 0; i < g.points.length; i++) {
1290:       const d = evalHeadSdfDistance(g.points[i], headSdf);
1291:       if (d < minControlPointSdf) minControlPointSdf = d;
1292:       const uv = worldToScalpUv(g.points[i], surface);
1293:       pointScalpNormals[i] = evalScalpSurface(uv.x, uv.y, surface).normal;
1294:     }
1295: 
1296:     // Track Bishop frame continuity (max adjacent normal step angle)
1297:     const frames = computeBishopFrames(
1298:       g.points,
1299:       g.rootScalpNormal,
1300:       alignBias,
1301:       pointScalpNormals
1302:     );
1303:     for (let i = 1; i < frames.length; i++) {
1304:       const prevN = frames[i - 1].normal;
1305:       const currN = frames[i].normal;
1306:       const cosA = Math.max(-1.0, Math.min(1.0, prevN.x * currN.x + prevN.y * currN.y + prevN.z * currN.z));
1307:       const deg = (Math.acos(cosA) * 180.0) / Math.PI;
1308:       if (deg > maxBishopNormalStepDeg) maxBishopNormalStepDeg = deg;
1309:     }
1310: 
1311:     const isFade = g.targetLength < style.lengthLayerThreshold;
1312:     let cardWidth = isFade ? style.baseWidth * style.shortWidthScale : style.baseWidth;
1313:     if (isInner && im) cardWidth = style.baseWidth * im.widthScale;
1314:     else if (g.parentIndex >= 0) cardWidth *= childWidth;
1315: 
1316:     cards.push({
1317:       points: g.points,
1318:       rootScalpNormal: g.rootScalpNormal,
1319:       pointScalpNormals,
1320:       width: cardWidth,
1321:       archRatio: isInner ? 0 : style.archRatio,
1322:       rootTaper: style.rootTaper,
1323:       tipTaper: isInner && im && im.tipTaper > 0 ? im.tipTaper : style.tipTaper,
1324:       bluntTip: style.bluntTip,
1325:       scalpAlignBias: alignBias,
1326:       crossSection: isInner ? CrossSectionType.Flat2 : style.crossSection,
1327:       layerId: isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
1328:       rootUv: g.rootUv,
1329:       seed: g.seed,
1330:     });
163:         {
164:             var all = curves;
165:             float worst = 0f; int wi = -1, wseg = -1;
166:             for (int i = 0; i < all.Count; i++)
167:             {
168:                 // Same frame bias the compiler meshes with: InnerMass is fully scalp-aligned.
169:                 float bias = i >= innerStart ? 1f : preset.RibbonStyle.ScalpAlignBias;
170:                 var fr = AetherStrandRibbonGeometry.ComputeBishopFrames(all[i].Points, all[i].RootScalpNormal, 
bias);
171:                 for (int k = 1; k < fr.Length; k++)
172:                 {
173:                     float deg = Mathf.Acos(Mathf.Clamp(Vector3.Dot(fr[k - 1].Normal, fr[k].Normal), -1f, 1f)) * 
Mathf.Rad2Deg;
174:                     if (deg > worst) { worst = deg; wi = i; wseg = k; }
175:                 }
106: ## 2026-11-30 CL-1 InnerMass under-layer (geometry, off unless the preset asks)
107: 
108: - Codex review of 80a7f47 (`reviews/CL-1-pushout2-codex.md`): 3 P2s, all one root. The push-out direction choice 
is discrete (rank tiers, first-feasible early exit, hard shell cutoff), so small input changes jump the result: guide 
32 turns 39 deg where 11 deg was available; seed 99 TS/C# differ 8.5e-4 on guide 245; clampStrength 0 -> 1e-6 moves 
child 158 by 0.038. Handed to Codex (gpt-6.2-astra high, read-only) for a continuous direction choice; lands as its 
own commit with CX-3 on seed 99 and clampStrength 1e-6 added.
109: - Commit (this entry): InnerMass cards (`CardLayerId.InnerMass`, `preset.innerMass`), TS and C# mirror. This is 
the game pipeline's flat inner layer: per main-lock guide, `perGuide` wide Flat2 cards root on the scalp between the 
guide's children, copy the guide's flow, are laid onto the head at the push-out margin (4 SDF steps), and stop where 
they leave the main-lock zone (bisected). Frames fully scalp-aligned, no arch. Absent block or perGuide 0 = no cards, 
so the shipped preset compiles exactly as before.
110:   - Self-set limits: lay clearance 1e-4 web above the margin (1000x float32 SDF rounding; without it points sit 
exactly at the margin and CX-3 `sdfPushedPoints` flips between compilers); lay gradient epsilon 1e-3 (gradient noise 
times lift height moved tangents 4e-3 between compilers); cards cut below 10 % of their intended length are dropped 
(no stable frame).
111:   - Codex's trim scales a child about its root, which would lift a head-hugging card off the head; InnerMass cuts 
by arc prefix instead (`arcPrefix`).
112: - Checks with `innerMass {perGuide 2, lengthScale 0.55, widthScale 1.6, spread 0.5, tipTaper 0.6}` (scratch 
preset `p_inner.json`): 210 cards, arc p50 28.3 mm, +4,200 triangles (76,500 total). CX-3: same 45 failing fields and 
maxima as 80a7f47, layer 0 count 210/210. Unity `inner1`: 0 invalid roots, 0 inside after push, Bishop 43.09, outer 
lift unchanged (main p50 12.0, front-top p50 20.45 mm). Pixel coverage top front/3-4/side/back 0.887/0.935/0.996/1.000 
(was 0.833/0.912/0.978/0.999); fade unchanged (CL-6). Sheet `work/sheet_inner1.png`.
113: - Harness: `V2LookRender.cs` walks cards by their own column count (Flat2 InnerMass has fewer), reports InnerMass 
lift separately, and logs `rootGapMm` (root distance to Tobin skin before the binding push): front-top p50 1.73 / p90 
2.94 mm, other top 1.39, fade p50 4.36 / p90 7.23 mm.
114: - Open: a bare patch at the front-top hairline remains in the front view although the InnerMass UV map covers 
0.999 of the top zone. Standoff does not explain it (1.7 mm). Next: check the marker's polygon offset at grazing 
angles, InnerMass frames turning edge-on, and cuts at the hairline. InnerMass is not yet in the shipped preset.
unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json:10:  "scalpSurface": {
unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json:1469:    "clampStrength": 1.0

exec
"C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Command "@'
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import fs from 'node:fs';
const transforms = new Map();
function transform(path) {
 if(transforms.has(path)) return transforms.get(path);
 const src=fs.readFileSync(new URL(path),'utf8').replace('constructor(private readonly cellSize: number) 
{}','cellSize; constructor(cellSize: number) {this.cellSize=cellSize;}').replace(/export enum 
(\\w+)\\s*\\{(["'^}]+)'"\\}/g,(_,name,fields)=>'export const '+name+' = 
{'+fields.replace(/(\\w+)\\s*=/g,'"'$1:'"')+'};');
 const out=stripTypeScriptTypes(src);
 transforms.set(path,out);
 return out;
}
registerHooks({load(url,c,next){
 if("'!url.endsWith('"'.ts')) return next(url,c);
 const src=transform(url).replace(/import\\s*\\{(["'^}]+)'"\\}\\s*from\\s*\"(\\.\\/["'^"]+)";/g,(whole,names,dep)=>{
   const code=transform(new URL(dep+'"'.ts',url).href);
   const bound=names.split(',').map(s=>s.trim()).filter(s=>s&&new RegExp('export (?:function|class|const|let|var) 
'+s.split(' ')[0]+'\\\\b').test(code));
   return bound.length?'import {'+bound.join(',')+'} from \"'+dep+'\";':'';
 });
 return {format:'module',shortCircuit:true,source:src};
},resolve(s,c,n){if(s.startsWith('.')&&"'!s.endsWith('"'.ts')&&c.parentURL?.startsWith('file:'))return 
n(s+'.ts',c);return n(s,c);}});
const U=await import('./src/v2/universalCompiler.ts');
const S=await import('./src/v2/scalpFields.ts');
const H=await import('./src/v2/headSdf.ts');
const R=await import('./src/v2/ribbonGeometry.ts');
const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'));
p.innerMass={perGuide:2,lengthScale:0.55,widthScale:1.6,spread:0.5,tipTaper:0.6};
const surf=p.scalpSurface, head=p.headSdf;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const field=pnt=>{const {x,y}=S.worldToScalpUv(pnt,surf);return S.sampleScalpFields(p.scalpFields,x,y)};
const ok=pnt=>{const {follicleMask,length}=field(pnt);return 
follicleMask>=p.guideGeneration.minFollicleMask&&length>=p.ribbonStyle.lengthLayerThreshold};
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
p.headSdf.cranium.radii.y *= .78; p.guideGeneration.sdfMargin=.001;
const res=U.compileHairPresetV2(p);
const cards=res.innerMass.map(g=>{const n=g.points.map(pt=>H.evalHeadSdf(pt,head,.001).gradient);return {points:g.point
s,rootScalpNormal:n[0],pointScalpNormals:n,width:p.ribbonStyle.baseWidth*p.innerMass.widthScale,archRatio:0,rootTaper:p
.ribbonStyle.rootTaper,tipTaper:p.innerMass.tipTaper,bluntTip:p.ribbonStyle.bluntTip,scalpAlignBias:1,crossSection:0,la
yerId:0,rootUv:g.rootUv,seed:g.seed}});
const mesh=R.buildRibbonMesh(cards);
let counts=[0,0]; for(let i=0;i<mesh.vertexCount;i++){let 
d=H.evalHeadSdfDistance({x:mesh.positions[3*i],y:mesh.positions[3*i+1],z:mesh.positions[3*i+2]},head); 
if(d<0)counts[0]++;if(d<p.guideGeneration.sdfMargin)counts[1]++;}
console.log(counts,mesh.vertexCount);
'@ | node --input-type=module -" in C:\Dev\scratch\AetherStrand-v2
 succeeded in 524ms:
[ 0, 0 ] 4488
(node:37548) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

codex
The shipped preset leaves InnerMass disabled, but the opt-in path can emit ribbons into the fade zone or through the 
head, and its length can exceed the documented fraction of the compiled guide. The geometry cases were reproduced in 
TypeScript; the C# mirror was reviewed statically.

Full review comments:

- [P2] Keep the full InnerMass ribbon inside the main-lock zone — 
C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1311-1314
  The trim tests only the centerline, then meshing applies the full ribbon width without checking either edge. With 
the opt-in settings in [CLAUDE_LOG.md](docs/v2-split/CLAUDE_LOG.md#L112), all InnerMass centerline points stay in the 
main-lock zone, but 406 of 4,620 ribbon vertices land in the fade zone. Clip or narrow the emitted ribbon at the zone 
boundary in both compilers.

- [P2] Align InnerMass frames to the surface the cards are laid on — 
C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1318-1321
  InnerMass centerlines are projected onto the head SDF, but the ribbon frames use normals from the separate scalp 
ellipsoid. When those surfaces differ, one edge of a wide card can tilt into the head even though its centerline 
clears the margin. With the logged opt-in settings, reducing the custom cranium’s Y radius by 22% and setting 
`sdfMargin` to `0.001` put 1,513 of 4,488 InnerMass vertices inside the SDF in the TS compiler. Using SDF gradients 
for the root and per-point normals eliminated those penetrations in the same case; mirror that alignment in C#.

- [P2] Keep the shell sweep from rerouting laid InnerMass cards — 
C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1256-1260
  InnerMass skips the explicit shell clamp but still passes `shellExcess` to the shared push-out sweep. With the 
logged opt-in settings and the custom scalp radii reduced by 15%, that sweep moved an already SDF-clear point by 
`0.070` preset units on a card whose entire arc was `0.072`; disabling the shell constraint reduced the maximum 
movement to `0.000034`. Use an InnerMass-specific clearance pass that preserves the laid path instead of letting the 
outer silhouette constraint redirect it.

- [P2] Base InnerMass length on the compiled parent guide — 
C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1138-1139
  `lengthScale` is documented as a share of the guide’s arc, but the budget is measured before the shell clamp can 
shorten the parent. With the logged opt-in settings and the preset’s shell offsets reduced to a quarter, one InnerMass 
card is 71% of its compiled parent’s length despite `lengthScale: 0.55`. Use the finalized parent arc for the length 
budget in both compilers, even if the pre-clamp curve is retained as the flow reference.

- [P3] Use the meshed frames for the worst-Bishop diagnostic — 
C:/Dev/scratch/AetherStrand-v2/tools/parity/V2LookRender.cs:168-170
  The new InnerMass diagnostic applies the compiler’s bias of `1` but omits the per-point normals, so 
`ComputeBishopFrames` falls back to the root normal throughout the card. It can name a different card and segment from 
the ones with the largest turn in the actual mesh. Reuse the compiler’s frame inputs or report the worst frame 
directly from the compiler.
The shipped preset leaves InnerMass disabled, but the opt-in path can emit ribbons into the fade zone or through the head, and its length can exceed the documented fraction of the compiled guide. The geometry cases were reproduced in TypeScript; the C# mirror was reviewed statically.

Full review comments:

- [P2] Keep the full InnerMass ribbon inside the main-lock zone — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1311-1314
  The trim tests only the centerline, then meshing applies the full ribbon width without checking either edge. With the opt-in settings in [CLAUDE_LOG.md](docs/v2-split/CLAUDE_LOG.md#L112), all InnerMass centerline points stay in the main-lock zone, but 406 of 4,620 ribbon vertices land in the fade zone. Clip or narrow the emitted ribbon at the zone boundary in both compilers.

- [P2] Align InnerMass frames to the surface the cards are laid on — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1318-1321
  InnerMass centerlines are projected onto the head SDF, but the ribbon frames use normals from the separate scalp ellipsoid. When those surfaces differ, one edge of a wide card can tilt into the head even though its centerline clears the margin. With the logged opt-in settings, reducing the custom cranium’s Y radius by 22% and setting `sdfMargin` to `0.001` put 1,513 of 4,488 InnerMass vertices inside the SDF in the TS compiler. Using SDF gradients for the root and per-point normals eliminated those penetrations in the same case; mirror that alignment in C#.

- [P2] Keep the shell sweep from rerouting laid InnerMass cards — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1256-1260
  InnerMass skips the explicit shell clamp but still passes `shellExcess` to the shared push-out sweep. With the logged opt-in settings and the custom scalp radii reduced by 15%, that sweep moved an already SDF-clear point by `0.070` preset units on a card whose entire arc was `0.072`; disabling the shell constraint reduced the maximum movement to `0.000034`. Use an InnerMass-specific clearance pass that preserves the laid path instead of letting the outer silhouette constraint redirect it.

- [P2] Base InnerMass length on the compiled parent guide — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1138-1139
  `lengthScale` is documented as a share of the guide’s arc, but the budget is measured before the shell clamp can shorten the parent. With the logged opt-in settings and the preset’s shell offsets reduced to a quarter, one InnerMass card is 71% of its compiled parent’s length despite `lengthScale: 0.55`. Use the finalized parent arc for the length budget in both compilers, even if the pre-clamp curve is retained as the flow reference.

- [P3] Use the meshed frames for the worst-Bishop diagnostic — C:/Dev/scratch/AetherStrand-v2/tools/parity/V2LookRender.cs:168-170
  The new InnerMass diagnostic applies the compiler’s bias of `1` but omits the per-point normals, so `ComputeBishopFrames` falls back to the root normal throughout the card. It can name a different card and segment from the ones with the largest turn in the actual mesh. Reuse the compiler’s frame inputs or report the worst frame directly from the compiler.

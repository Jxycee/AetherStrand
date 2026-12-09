using System;
using System.Collections.Generic;
using UnityEngine;

namespace AetherStrand.V2
{
    // <summary>
    // AetherStrand 2.0 — Universal Hair Mesh Compiler &amp; Modifier Stack (AET-27 + AET-18).
    // Mirrors `universalCompiler.ts` within float32 tolerance. Compiles a portable `HairPresetV2` JSON into
    // canonical AET-24 `CompiledHairMeshData` via:
    //   Scalp-UV root spawn -> Flow/Length/Lift synthesis -> Modifier Stack ->
    //   Guide-Shell clamp -> Analytical Head SDF push-out -> Bishop ribbon mesh ->
    //   Smooth-Dome dual normal transfer.
    // Clean-room, IP-free, deterministic (seeded Mulberry32 PRNG).
    // </summary>
    /// <summary>
    /// Unified serializable modifier descriptor supporting "clump", "cut", "coil", "frizz", and "noise".
    /// Loaded from camelCase `HairPresetV2` JSON by AetherStrandPresetV2Json.
    /// </summary>
    [Serializable]
    public sealed class HairModifierConfig
    {
        public string Type;
        public bool Enabled = true;
        public int SeedOffset = -1;

        // Clump
        public int ClumpCount = 24;
        public double Strength = 0.4;
        public double TipTightness = 1.4;
        /// <summary>Clump only: opt-in direction factor power (0 = plain clump). Mirrors TS ClumpModifierConfig.directionPower.</summary>
        public double DirectionPower;
        /// <summary>Clump only (AET-64): opt-in arc-fraction pairing when a strand and its leader have different point counts
        /// (false = index pairing up to the shorter count). Mirrors TS ClumpModifierConfig.arcPairing.</summary>
        public bool ArcPairing;
        public double Radius = 0.14;

        // Cut
        public double MinLengthScale = 0.85;
        public double MaxLengthScale = 1.0;
        public bool HasTipTrimPlaneY;
        public double TipTrimPlaneY;
        /// <summary>Trim at TipTrimPlaneY after the head and body push-out instead of in the modifier stack (hair
        /// draped over the shoulders rises). Guides and children; InnerMass never. Mirrors planeAfterCollision.</summary>
        public bool PlaneAfterCollision;

        // Coil / Frizz / Noise
        public double Amplitude = 0.005;
        public double Frequency = 2.0;
        public double SpatialFrequency = 8.0;
        public double RootFade = 0.25;
        public double TipFade = 0.15;
        /// <summary>
        /// 0..1: share of the coil/frizz/noise displacement along the guide's root scalp normal that is removed
        /// (0 = full 3D wobble, as before; 1 = waves only sideways along the scalp). Out-of-scalp wobble makes
        /// neighbouring shingled cards swap depth order along their length, cutting each visible card into flakes.
        /// </summary>
        public double FlattenToScalp;
    }

    [Serializable]
    public struct GuideGenerationConfig
    {
        public int GuideCount;
        public int SegmentsPerGuide;
        public double RootOffset;
        public double Gravity;
        public double Stiffness;
        public double MinFollicleMask;
        public double SdfMargin;
        public int SdfIterations;
        /// <summary>Exponent of the root-lift falloff along the strand: liftWeight = lift * (1 - t)^LiftFalloff.
        /// 0 means 2 (the slice 1 curve). Lower keeps the lift further up the strand (crown volume); higher
        /// lays it down sooner.</summary>
        public double LiftFalloff;
        /// <summary>Crown whorl in the growth flow (AET-45). Null or Radius &lt;= 0 = none. Mirrors CrownWhorlConfig in universalCompiler.ts.</summary>
        public CrownWhorlConfig CrownWhorl;
        /// <summary>0..1: share of a downward comb direction's horizontal component toward the head's vertical axis that
        /// is removed, so long hair falls from the widest point of the head instead of wrapping under it. 0 = none.
        /// Mirrors GuideGenerationConfig.drape.</summary>
        public double Drape;
        /// <summary>0..1: how much less hair spreads sideways where it rests on the body; scales the sideways part of the
        /// collision push-out's turn at a body capsule. 0 = full spread, 1 = none. Mirrors GuideGenerationConfig.bodySpreadTaper.</summary>
        public double BodySpreadTaper;
        public HairlineRowConfig HairlineRow;
        /// <summary>Layer stacking: locks combed over other locks' roots lie on top of them. PerArc 0 (absent) = none.
        /// Mirrors GuideGenerationConfig.layerStack.</summary>
        public LayerStackConfig LayerStack;
    }

    /// <summary>
    /// Before the head push-out, each card point sinks toward the head along the head SDF gradient by
    /// Max - Min(Max, PerArc * arc), where arc is the length the card has run over hair-bearing scalp (RootMask at the
    /// point's scalp projection) since its root, so hair from a root further up the comb lies over the hair rooted below
    /// it and the top layer keeps its place. The root and the first point past it do not move. Mirrors LayerStackConfig
    /// in universalCompiler.ts.
    /// </summary>
    [Serializable]
    public struct LayerStackConfig
    {
        /// <summary>Rise per unit of arc over hair-bearing scalp, from Max below the top layer up to it.</summary>
        public double PerArc;
        /// <summary>Depth of the stack: how far the hair with the shortest scalp run sinks (preset units).</summary>
        public double Max;
    }

    /// <summary>Optional protected guide row along the frontal paint contour.</summary>
    [Serializable]
    public sealed class HairlineRowConfig
    {
        public bool Enabled;
        // Negative means the root gate's MinFollicleMask.
        public double Mask = -1.0;
        public double Spacing = 1.0;
        public double MinKeep = 0.5;
        // Azimuth half-width about U = 0.5 in turns (45 degrees by default).
        public const double DefaultHalfWidth = 0.125;
        public double HalfWidth = DefaultHalfWidth;
    }

    /// <summary>Crown whorl (AET-45): crown hair grows out from (U, V) with a slight spiral (TurnDeg), full inside InnerRadius,
    /// fading to the plain flow field at Radius (web units); the front side yields to the field; root lift scales toward
    /// LiftScale. The JSON loader writes LiftScale 1 when omitted.</summary>
    [Serializable]
    public sealed class CrownWhorlConfig
    {
        public double U;
        public double V;
        public double Radius;
        public double InnerRadius;
        public double TurnDeg;
        public double LiftScale = 1.0;
    }

    /// <summary>
    /// Child cards per guide (coverage, AET-27). Each child copies its guide's final shape (after the
    /// modifier stack), starts from its own root on the scalp near the guide root, and converges onto
    /// the guide toward the tip so children and guide read as one clumped lock. All zero = no children,
    /// so presets without this block compile exactly as before.
    /// </summary>
    [Serializable]
    public struct ChildCardConfig
    {
        /// <summary>Children per main-lock guide (guide length at or above LengthLayerThreshold).</summary>
        public int MainCount;
        /// <summary>Children per fade-zone guide (shorter than LengthLayerThreshold).</summary>
        public int FadeCount;
        /// <summary>Root offset from the guide root, as a fraction of the guide's blue-noise radius.</summary>
        public double Spread;
        /// <summary>0..1: share of the root offset removed at the tip (1 = tips meet the guide). Capped per
        /// child so a root offset large against a short guide cannot fold the child back on itself.</summary>
        public double TipClump;
        /// <summary>0..1: child length = guide length * (1 - LengthJitter * random).</summary>
        public double LengthJitter;
        /// <summary>Child card width relative to its guide's card. 0 means 1.</summary>
        public double WidthScale;
    }

    /// <summary>
    /// InnerMass cards (CardLayerId.InnerMass): the flat under-layer of game hair cards. Per main-lock
    /// guide, wide cards root on the scalp, follow the guide's flow laid onto the head at the push-out
    /// margin, and stop at the edge of the main-lock zone. They hide the scalp under lifted outer locks,
    /// so the outer layer keeps its lift. PerGuide 0 = none, so presets without this block compile
    /// exactly as before.
    /// </summary>
    [Serializable]
    public struct InnerMassConfig
    {
        /// <summary>
        /// InnerMass cards per main-lock guide. 0 = off. A short lock stands for the scalp of the guides it replaced,
        /// so it lays PerGuide x that share (rounded), spread evenly over its root disc instead of one ring.
        /// </summary>
        public int PerGuide;
        /// <summary>Card length as a share of its guide's arc length (cut shorter at the main-lock zone edge).</summary>
        public double LengthScale;
        /// <summary>Card width relative to RibbonStyle.BaseWidth.</summary>
        public double WidthScale;
        /// <summary>Root offset from the guide root, as a fraction of the guide's blue-noise radius.</summary>
        public double Spread;
        /// <summary>Width at the tip relative to full width. 0 means RibbonStyle.TipTaper.</summary>
        public double TipTaper;
    }

    [Serializable]
    public struct RibbonStyleConfig
    {
        public double BaseWidth;
        public double ShortWidthScale;
        public double ArchRatio;
        public double RootTaper;
        public double TipTaper;
        /// <summary>Exponent of the narrowing toward the tip (see RibbonCardInput.TipTaperPower). The JSON loader fills 1.35 when omitted.</summary>
        public double TipTaperPower;
        /// <summary>Tip taper for fade-cap cards. The JSON loader fills TipTaper when omitted.</summary>
        public double FadeTipTaper;
        /// <summary>Taper exponent for fade-cap cards. The JSON loader fills TipTaperPower when omitted.</summary>
        public double FadeTipTaperPower;
        /// <summary>Optional per-region tip taper for main-lock cards on the ScalpFields grid layout (Width x Height, row-major,
        /// bilinear), sampled at the lock's guide root so a guide and its children share one tip shape. Null, empty or the
        /// wrong size = TipTaper everywhere. Fade caps and InnerMass keep their own taper. Mirrors ribbonStyle.tipTaperGrid.</summary>
        public double[] TipTaperGrid;
        /// <summary>Fade-cap thinning where the scalp paint carries the fade (CL-6): a fade-cap card (not InnerMass) is
        /// kept with probability Smoothstep(FadeCardKeepStart, FadeCardKeepFull, target length), decided by its own seed.
        /// FadeCardKeepFull &lt;= 0 keeps every card (the JSON loader writes -1 when omitted); start &gt;= full is a hard cut.</summary>
        public double FadeCardKeepStart;
        public double FadeCardKeepFull;
        /// <summary>Fade-cap cards lie flat on the head like InnerMass (flat section, no arch, frames aligned to the
        /// head SDF normal), so short fade hair lies against the skin instead of standing off as a chip (AET-46).
        /// Omitted in JSON = false.</summary>
        public bool FadeLayFlat;
        public bool BluntTip;
        public double ScalpAlignBias;
        public CrossSectionType CrossSection;
        public double LengthLayerThreshold;
    }

    [Serializable]
    public sealed class HairPresetV2
    {
        public bool UseLockGuides;
        public LockGuidesConfig LockGuides;
        public int SchemaVersion = 2;
        public string PresetId;
        public string DisplayName;
        public string Description;
        public uint Seed = 20261127u;
        public bool UseCustomScalpSurface;
        public ScalpSurfaceConfig ScalpSurface;
        public bool UseCustomHeadSdf;
        public HeadSdfConfig HeadSdf;
        public bool UseCustomRealHead;
        public RealHeadGrid RealHead;
        public bool UseCustomDomeNormals;
        public DomeNormalConfig DomeNormals;
        public ScalpFieldGrid2D ScalpFields;
        public GuideShellGrid GuideShell;
        public GuideGenerationConfig GuideGeneration;
        public List<HairModifierConfig> Modifiers = new List<HairModifierConfig>();
        public RibbonStyleConfig RibbonStyle;
        public ChildCardConfig ChildCards;
        public LockStageConfig LockStage;
        /// <summary>Short-hair lock stage (AET-45). Absent (LockCount 0) = off.</summary>
        public ShortLockStageConfig ShortLocks;
        public InnerMassConfig InnerMass;
        public HairAppearanceConfig Appearance;
    }

    /// <summary>
    /// Lock stage (AET-45): how a main-lock guide and its children read at the silhouette. Absent or CleanTips 0 = stray
    /// tips (the guide and each child are thin cards with their own tips, as before). Mirrors LockStageConfig in
    /// universalCompiler.ts.
    /// </summary>
    [Serializable]
    public struct LockStageConfig
    {
        /// <summary>0..1 tip style. 0 = stray tips; 1 = clean locks: the children of each main-lock guide are merged
        /// into the guide's own card, which widens by the clump it replaces (2 x ChildCards.Spread x the guide's
        /// blue-noise radius). Between, that share of the children is merged and the card widens by the same share.
        /// Fade-zone guides and InnerMass are unchanged.</summary>
        public double CleanTips;
        /// <summary>Lock bodies: each main lock reads as one solid shape over its neighbours. Overlap 0 = off.</summary>
        public LockBodyConfig Body;
        /// <summary>Lock shading: each lock shades as one rounded body with its own highlight. RoundDeg 0 = off.</summary>
        public LockShadeConfig Shade;
    }

    /// <summary>
    /// Lock bodies (AET-45): one wide card per main lock, laid over its neighbours, with thin strand cards as detail
    /// under it. Mirrors LockBodyConfig in universalCompiler.ts.
    /// </summary>
    [Serializable]
    public struct LockBodyConfig
    {
        /// <summary>A main-lock card is at least Overlap x its blue-noise root radius wide (1 meets the neighbouring
        /// lock at the root, above 1 overlaps it). Wider authored widths are kept. 0 or below = off.</summary>
        public double Overlap;
        /// <summary>Children of main locks draw from the strand tiles (StrandCards layer) instead of the lock tiles.</summary>
        public bool StrandChildren;
        /// <summary>Solid core, fraction of the card's width (0..0.95, steps of 0.05): the hair shader fills that middle
        /// band of a main-lock card opaque under the tile's strands: along the card's edges to 60 % of its length, then
        /// narrowing to a point at 95 %. Carried in UV0.w (AetherStrandRibbonGeometry.EncodeLockStyle). 0 = the tile's
        /// alpha only.</summary>
        public double Core;
    }

    /// <summary>
    /// Lock shading (AET-26): the smooth shading normal (UV2.xy) of a main-lock card and its children turns across the
    /// card's width by +-RoundDeg about the card's centre normal before the dome blend, so each lock shades as a rounded
    /// body. Mirrors LockShadeConfig in universalCompiler.ts.
    /// </summary>
    [Serializable]
    public struct LockShadeConfig
    {
        /// <summary>Turn of the shading normal at the card's edges, degrees (0 = off).</summary>
        public double RoundDeg;
        /// <summary>Dome blend for these cards; 0 or below = the preset's DomeNormals.DomeBlend.</summary>
        public double DomeBlend;
        /// <summary>0..1 (absent = 0), written to UV0.w of these cards: the hair shader's highlights take the rounded
        /// smooth normal and fade toward the card's side edges, so each lock carries one highlight shaped to it.</summary>
        public double Highlight;
    }

    /// <summary>
    /// Short-hair lock stage (AET-45): the main-lock zone as a few wide locks, the way stylised game hair builds short
    /// cuts (one wide-root card per lock that tapers to a point, lifted off the scalp) instead of many thin ribbons combed
    /// flat onto the head. The main-lock guides (length at or above LengthLayerThreshold, after the modifier stack) are
    /// thinned to LockCount by blue-noise gap; each kept root grows a lock along a sweep field out of a whorl, pitched off
    /// the scalp by Lift. Fade-zone guides are unchanged. Child cards copy the locks as thin strands and lie ChildSink
    /// under them. Absent or LockCount below 1 = off. Mirrors ShortLockStageConfig in universalCompiler.ts.
    /// </summary>
    [Serializable]
    public struct ShortLockStageConfig
    {
        /// <summary>Main locks over the main-lock zone.</summary>
        public double LockCount;
        /// <summary>Lock card width at the root (preset units); the card keeps it through the root (no root swell).</summary>
        public double RootWidth;
        /// <summary>0..1 tip point: the card's width at the tip is (1 - TipPoint) x RootWidth (1 = a point).</summary>
        public double TipPoint;
        /// <summary>Lock length relative to the guide's arc length after modifiers. 0 means 1.</summary>
        public double LengthScale;
        public ShortLockLiftConfig Lift;
        public ShortLockSweepConfig Sweep;
        /// <summary>Random turn of each lock about the scalp normal (+/- JitterDeg) and of its pitch (+/- half that), degrees.</summary>
        public double JitterDeg;
        /// <summary>How far a lock's child strands lie under it (preset units, along the head SDF gradient).</summary>
        public double ChildSink;
        /// <summary>
        /// True: hairline-row guides keep the shape the guide stack gave them. False (the default): they follow the
        /// sweep field and region lift too (own length, own seed, every row guide kept), so the fringe row rises with
        /// the fringe locks instead of hanging over the forehead.
        /// </summary>
        public bool KeepRow;
        /// <summary>Whether the preset specifies a ledge allowance. Zero is an authored allowance.</summary>
        public bool HasLedge;
        /// <summary>Arc length (preset units) a lock may extend past its last point in the main-lock zone; fringe locks get Ledge / (1 - wFringe).</summary>
        public double Ledge;
        /// <summary>
        /// Shell height of the locks by region (preset units above the scalp). A lock's pitch eases to zero as it
        /// reaches this height, so it lies along the head there instead of climbing to a spike; above it the lock
        /// pitches back down (at most half its lift). All zero (absent) = off.
        /// </summary>
        public ShortLockHeightConfig Height;
    }

    /// <summary>Lock shell height by region (preset units), blended like lift.</summary>
    [Serializable]
    public struct ShortLockHeightConfig
    {
        public double Fringe;
        public double Crown;
        public double Nape;
    }

    /// <summary>
    /// Pitch of a lock off the scalp tangent toward the scalp normal at its root, degrees (above 90 turns it back over
    /// its own sweep). The region: the front of the head with a sweep not running back = fringe, the back of the head
    /// sweeping down = nape, the rest = crown; between, the pitch blends.
    /// </summary>
    [Serializable]
    public struct ShortLockLiftConfig
    {
        public double Fringe;
        public double Crown;
        public double Nape;
        /// <summary>0..1: share of the pitch the lock has lost by its tip (it bends back toward the head).</summary>
        public double Bend;
        /// <summary>
        /// Fringe width: the fringe weight fades out between this angle and 20 degrees past it, measured round the head
        /// from straight ahead, so the temples take crown lift and height. Zero or below (absent) = no limit.
        /// </summary>
        public double FringeHalfAngle;
    }

    /// <summary>Sweep field: locks run outward from the whorl at (U, V) in canonical scalp coordinates, turned TurnDeg about the scalp normal.</summary>
    [Serializable]
    public struct ShortLockSweepConfig
    {
        public double U;
        public double V;
        public double TurnDeg;
        /// <summary>Follow authored scalp flow along each lock. The whorl still defines the lift and height regions.</summary>
        public bool UseScalpFlow;
    }

    /// <summary>
    /// Optional look settings the compiler ignores: they go to the hair material, not the mesh.
    /// BaseColor is an sRGB hex string ("#RRGGBB"); empty = the material's own default.
    /// </summary>
    [Serializable]
    public sealed class HairAppearanceConfig
    {
        public string BaseColor;
        /// <summary>Primary (tip-shifted) highlight tint, sRGB hex. Dark hair needs a dim tint or highlights read silver.</summary>
        public string HighlightColor;
        /// <summary>Secondary (root-shifted) highlight tint, sRGB hex.</summary>
        public string SecondaryHighlightColor;
        /// <summary>Procedural angel-ring weight (shader default 0.55). Negative = shader default (set by the loader when omitted).</summary>
        public double AngelRingWeight = -1.0;
        /// <summary>CL-6 scalp fade paint colour, sRGB hex. Empty = BaseColor.</summary>
        public string ScalpColor;
        /// <summary>Hair length (preset units, like scalpFields.length) where the scalp paint starts. Negative = 0 (set by the loader when omitted).</summary>
        public double ScalpFadeStart = -1.0;
        /// <summary>Hair length at full scalp paint. Negative = ribbonStyle.lengthLayerThreshold (set by the loader when omitted).</summary>
        public double ScalpFadeFull = -1.0;
        /// <summary>Exponent on the paint ramp (below 1 keeps the fade darker for longer). Negative = 1 (set by the loader when omitted).</summary>
        public double ScalpFadeCurve = -1.0;
        /// <summary>Paint edge width at the follicle-mask boundary where the hair is short (follicle-mask units; blends to the
        /// shader hairline softness as the length reaches ScalpFadeFull). Negative = hairline softness everywhere (set by the loader when omitted).</summary>
        public double ScalpFadeEdgeSoftness = -1.0;
        /// <summary>Paint edge width where the hair is long (front hairline), follicle-mask units. Negative = shader default (set by the loader when omitted).</summary>
        public double ScalpHairlineSoftness = -1.0;
        /// <summary>Feathered paint edge: how far value noise moves the follicle-mask edge, mask units. -1 = omitted (0).</summary>
        public double ScalpEdgeBreakup = -1.0;
        /// <summary>Paint edge ramp against the root threshold: 1 outward (full at every root), 0 inward. -1 = omitted (1).</summary>
        public double ScalpEdgeOutward = -1.0;
    }

    public sealed class CompiledGuideCurve
    {
        [NonSerialized] public LockGuideDefinition AuthoredGuide;
        [NonSerialized] public bool UsesGuidePath;
        public Vector2d RootUv;
        public Vector3d RootScalpNormal;
        public double Seed;
        public double TargetLength;
        public double ClumpDensity;
        /// <summary>Blue-noise radius of the guide root (m, preset space); sizes child offsets.</summary>
        public double RootRadius;
        public bool IsHairlineRow;
        /// <summary>Index of the parent guide for a child card, -1 for a guide.</summary>
        public int ParentIndex = -1;
        /// <summary>A lock of the short-lock stage (ShortLocks).</summary>
        public bool IsShortLock;
        /// <summary>A hairline-row guide the short-lock stage regrew along its sweep field (ShortLocks.KeepRow off).</summary>
        public bool IsSweptRow;
        /// <summary>Main-lock guides whose scalp a short lock covers (main guides / locks kept); 0 = 1.</summary>
        public double AreaShare;
        /// <summary>Main guides dropped before this curve whose child RNG slots still need to be consumed.</summary>
        public int ChildRngSkip;
        public Vector3d[] Points;
        /// <summary>First ribbon vertex, or -1 if this curve did not emit a card.</summary>
        public int MeshVertexStart { get; internal set; } = -1;
        public int MeshVertexCount { get; internal set; }

        /// <summary>A curve whose height the short-lock stage set (a lock or a swept row guide).</summary>
        internal bool IsStageShaped => UsesGuidePath || AuthoredGuide != null || IsShortLock || IsSweptRow;

        internal CompiledGuideCurve WithSweptRow(Vector3d rootScalpNormal, Vector3d[] points)
        {
            var copy = (CompiledGuideCurve)MemberwiseClone();
            copy.RootScalpNormal = rootScalpNormal;
            copy.IsSweptRow = true;
            copy.Points = points;
            return copy;
        }

        internal CompiledGuideCurve WithAdditionalChildRngSkip(int count)
        {
            var copy = (CompiledGuideCurve)MemberwiseClone();
            copy.ChildRngSkip += count;
            return copy;
        }
    }

    public struct CardBoneInfluence
    {
        public int BoneIndex;
        public double Weight;

        public CardBoneInfluence(int boneIndex, double weight)
        {
            BoneIndex = boneIndex;
            Weight = weight;
        }
    }

    public struct CompilerStats
    {
        public int GuideCount;
        public int ChildCount;
        public int VertexCount;
        public int TriangleCount;
        public int ShellClampedPoints;
        public int SdfPushedPoints;
        public double MinControlPointSdf;
        public double MinVertexSdf;
        public double MaxBishopNormalStepDeg;
        public List<string> ValidationErrors;
    }

    public sealed class HairCompileResult
    {
        public CompiledHairMeshData Mesh;
        public List<CompiledGuideCurve> Guides;
        /// <summary>Child cards (empty when ChildCards is off). Meshed after the guides, in this order.</summary>
        public List<CompiledGuideCurve> Children;
        /// <summary>InnerMass cards (empty when InnerMass is off). Meshed after the children, in this order.</summary>
        public List<CompiledGuideCurve> InnerMass;
        public CompilerStats Stats;
        /// <summary>Card ranks in LOD0 mesh order. Populated by CompileLods.</summary>
        public double[] LodRanks;
        /// <summary>Per-level plans and meshes. Level 0 uses Mesh. Populated by CompileLods.</summary>
        public (CardLodLevel Plan, CompiledHairMeshData Mesh)[] Lods;
    }

    public static class AetherStrandUniversalCompiler
    {
        /// <summary>Head-rigid outside FadeCaps. For FadeCaps, use the strongest four positive
        /// barycentrically blended influences, with bone index as the tie-breaker.</summary>
        public static CardBoneInfluence[] BlendCardBoneWeights(CardLayerId layer, int headBoneIndex, Vector3d bary,
            ReadOnlySpan<CardBoneInfluence> a, ReadOnlySpan<CardBoneInfluence> b, ReadOnlySpan<CardBoneInfluence> c)
        {
            if (layer != CardLayerId.FadeCaps) return new[] { new CardBoneInfluence(headBoneIndex, 1.0) };

            var byBone = new Dictionary<int, double>();
            AddVertex(a, bary.x);
            AddVertex(b, bary.y);
            AddVertex(c, bary.z);
            if (byBone.Count == 0) return new[] { new CardBoneInfluence(headBoneIndex, 1.0) };

            var ordered = new List<CardBoneInfluence>(byBone.Count);
            foreach (var pair in byBone) ordered.Add(new CardBoneInfluence(pair.Key, pair.Value));
            ordered.Sort((left, right) =>
            {
                int byWeight = right.Weight.CompareTo(left.Weight);
                return byWeight != 0 ? byWeight : left.BoneIndex.CompareTo(right.BoneIndex);
            });

            int count = Math.Min(4, ordered.Count);
            double total = 0.0;
            for (int i = 0; i < count; i++) total += ordered[i].Weight;
            var result = new CardBoneInfluence[count];
            for (int i = 0; i < count; i++)
                result[i] = new CardBoneInfluence(ordered[i].BoneIndex, ordered[i].Weight / total);
            return result;

            void AddVertex(ReadOnlySpan<CardBoneInfluence> influences, double fraction)
            {
                if (!(fraction > 0.0)) return;
                foreach (var influence in influences)
                {
                    double weight = fraction * influence.Weight;
                    if (!(weight > 0.0) || double.IsInfinity(weight)) continue;
                    byBone.TryGetValue(influence.BoneIndex, out double existing);
                    byBone[influence.BoneIndex] = existing + weight;
                }
            }
        }

        private static double Smoothstep(double edge0, double edge1, double x)
        {
            double span = Math.Max(edge1 - edge0, 1e-6);
            double t = Mathd.Clamp01((x - edge0) / span);
            return t * t * (3.0 - 2.0 * t);
        }

        /// <summary>Keep probability of a fade-cap card of this target length (mirrors fadeCardKeep in universalCompiler.ts).</summary>
        public static double FadeCardKeep(RibbonStyleConfig style, double length)
        {
            double full = style.FadeCardKeepFull;
            if (!(full > 0.0)) return 1.0;
            if (length >= full) return 1.0;
            double start = style.FadeCardKeepStart;
            if (start >= full || length <= start) return 0.0;
            return Smoothstep(start, full, length);
        }

        /// <summary>Whether a compiled curve becomes a card (mirrors curveMeshesCard in universalCompiler.ts). Every
        /// curve does except fade-cap curves thinned by FadeCardKeepStart/Full. Cards are meshed in curve order (guides,
        /// children, InnerMass), so tools that walk the mesh per card skip the curves this rejects.</summary>
        public static bool CurveMeshesCard(RibbonStyleConfig style, CompiledGuideCurve g, bool isInner)
        {
            return isInner || g.IsHairlineRow || g.TargetLength >= style.LengthLayerThreshold || g.Seed < FadeCardKeep(style, g.TargetLength);
        }

        private static Vector3d[] ResamplePolyline(IReadOnlyList<Vector3d> points, int targetCount)
        {
            int n = points.Count;
            if (n == 0 || targetCount <= 0) return Array.Empty<Vector3d>();
            if (n == 1 || targetCount == 1) return new[] { points[0] };

            var cum = new double[n];
            double total = 0.0;
            for (int i = 1; i < n; i++)
            {
                total += Vector3d.Distance(points[i - 1], points[i]);
                cum[i] = total;
            }

            var output = new Vector3d[targetCount];
            if (total < 1e-8)
            {
                for (int k = 0; k < targetCount; k++) output[k] = points[0];
                return output;
            }

            int seg = 0;
            for (int k = 0; k < targetCount; k++)
            {
                double targetDist = ((double)k / (targetCount - 1)) * total;
                while (seg < n - 2 && cum[seg + 1] < targetDist) seg++;
                double segLen = Math.Max(cum[seg + 1] - cum[seg], 1e-8);
                double alpha = Mathd.Clamp01((targetDist - cum[seg]) / segLen);
                output[k] = Vector3d.Lerp(points[seg], points[seg + 1], alpha);
            }
            return output;
        }

        /// <summary>
        /// Steps 1 &amp; 2: Deterministic Scalp-UV root spawn + Flow/Length/Lift spline synthesis.
        /// </summary>
        // -----------------------------------------------------------------------------------
        // Blue-noise guide roots (Bridson variable-radius Poisson disk on the scalp surface).
        // Mirrors sampleGuideRootsBridson in src/v2/universalCompiler.ts. Distances are measured
        // in 3D on the scalp, so no cos(elevation) correction is needed. Local radius grows as
        // 1/sqrt(follicleMask). The exact guide count comes from tuning the base radius, then
        // thinning the closest roots. Use binary64 throughout to preserve the seeded accept/reject sequence.
        // -----------------------------------------------------------------------------------

        public struct GuideRootSample
        {
            public double U;
            public double V;
            public Vector3d Position;
            public double Radius;
            public bool IsHairlineRow;
        }

        private const int k_BridsonAttempts = 24;
        private const int k_BridsonSeedGrid = 16;
        private const int k_BridsonAreaGrid = 64;
        private const int k_BridsonMaxTuningRuns = 8;
        private const double k_BridsonMinMaskForRadius = 0.05;
        // Random close packing of Poisson disks: N ≈ 0.891 · A / r² (disk radius r/2, ~70% fill).
        private const double k_BridsonPacking = 0.891;
        private const double k_MinRootLength = 0.008;

        private static double RootMask(HairPresetV2 preset, double u, double v)
        {
            if (v < 0.0 || v > 1.0) return -1.0;
            ScalpFieldSample field = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, u, v);
            if (field.FollicleMask < preset.GuideGeneration.MinFollicleMask || field.Length < k_MinRootLength) return -1.0;
            return field.FollicleMask;
        }

        /// <summary>Guide placement (Bridson and its area estimate): RootMask, minus the fade zone that fade-cap thinning
        /// always drops (FadeCardKeep 0 at the field length; a guide's TargetLength is its field length and its children keep
        /// it), so the fixed guide count is spent where cards mesh. Children still root by RootMask. Mirrors guideRootIsValid.</summary>
        private static double GuideRootMask(HairPresetV2 preset, double u, double v)
        {
            double mask = RootMask(preset, u, v);
            if (mask < 0.0) return -1.0;
            RibbonStyleConfig style = preset.RibbonStyle;
            double length = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, u, v).Length;
            if (length < style.LengthLayerThreshold && !(FadeCardKeep(style, length) > 0.0)) return -1.0;
            return mask;
        }

        private static HairlineRowConfig ResolveHairlineRow(GuideGenerationConfig gen)
        {
            HairlineRowConfig row = gen.HairlineRow;
            if (row == null || !row.Enabled) return null;
            double mask = Math.Max(gen.MinFollicleMask, row.Mask);
            if (!(mask > 0.0 && mask <= 1.0) || !double.IsFinite(row.Spacing) || row.Spacing <= 0.0 || !double.IsFinite(row.MinKeep) ||
                !(row.HalfWidth > 0.0 && row.HalfWidth <= 0.5))
                return null;
            return new HairlineRowConfig { Enabled = true, Mask = mask, Spacing = row.Spacing, MinKeep = Mathd.Clamp01(row.MinKeep), HalfWidth = row.HalfWidth };
        }

        private static bool HairlineAllowsRoot(double u, double length, RibbonStyleConfig style, HairlineRowConfig row)
        {
            return u >= 0.5 - row.HalfWidth && u <= 0.5 + row.HalfWidth &&
                   (length >= style.LengthLayerThreshold || FadeCardKeep(style, length) >= row.MinKeep);
        }

        private static List<GuideRootSample> FrontHairlineRoots(HairPresetV2 preset, ScalpSurfaceConfig surface,
            HairlineRowConfig row, double baseRadius, int target)
        {
            ScalpFieldGrid2D grid = preset.ScalpFields;
            int rows = grid.Height - 1;
            var roots = new List<GuideRootSample>();
            double radius = baseRadius / Math.Sqrt(Math.Max(row.Mask, k_BridsonMinMaskForRadius));
            double minDistance = radius * row.Spacing;
            double MaskAt(double u, double v) => AetherStrandScalpFields.SampleGridBilinear(
                grid.FollicleMask, grid.Width, grid.Height, u, v);
            // Oversample the authored front columns so the 3D distance test can space
            // the row. Scale the sampling density with the guide budget as well.
            int steps = Math.Max(4 * grid.Width, target);
            void SampleColumn(double u)
            {
                double low = MaskAt(u, 0.0);
                if (low >= row.Mask) return; // Already inside paint at the bottom of the domain.
                for (int j = 1; j <= rows; j++)
                {
                    double high = MaskAt(u, (double)j / rows);
                    if (low < row.Mask && high >= row.Mask)
                    {
                        // A few binary64 ULPs toward the inside protect a threshold-equal root.
                        const double roundInward = 4.0 * 2.2204460492503131e-16;
                        double v = Math.Min((double)j / rows, (j - 1 + (row.Mask - low) / (high - low)) / rows + roundInward);
                        ScalpFieldSample field = AetherStrandScalpFields.SampleScalpFields(grid, u, v);
                        if (field.FollicleMask >= row.Mask && field.Length >= k_MinRootLength &&
                            HairlineAllowsRoot(u, field.Length, preset.RibbonStyle, row))
                        {
                            Vector3d position = AetherStrandScalpFields.EvalScalpSurface(u, v, surface).Position;
                            foreach (GuideRootSample root in roots)
                                if (Vector3d.Distance(position, root.Position) < minDistance) return;
                            roots.Add(new GuideRootSample { U = u, V = v, Position = position, Radius = radius, IsHairlineRow = true });
                        }
                        return; // Only the first entry into the paint.
                    }
                    low = high;
                }
            }
            SampleColumn(0.5);
            for (int i = 1; i <= steps; i++)
            {
                double offset = row.HalfWidth * ((double)i / steps);
                SampleColumn(0.5 - offset);
                SampleColumn(0.5 + offset);
            }
            return roots;
        }

        // Probe authored nodes first, then look for overlap of the mask and length thresholds inside cells.
        private static List<Vector2d> FindBridsonSeeds(HairPresetV2 preset)
        {
            ScalpFieldGrid2D grid = preset.ScalpFields;
            int width = grid.Width, height = grid.Height;
            int rows = Math.Max(1, height - 1);
            var seeds = new List<Vector2d>();
            if (width <= 0 || height <= 0 || grid.Length == null || grid.Length.Length < width * height) return seeds;
            for (int j = 0; j < height; j++)
            {
                for (int i = 0; i < width; i++)
                {
                    double u = (double)i / width, v = (double)j / rows;
                    if (GuideRootMask(preset, u, v) >= 0.0) seeds.Add(new Vector2d(u, v));
                }
            }
            if (seeds.Count > 0) return seeds;

            RibbonStyleConfig style = preset.RibbonStyle;
            double full = style.FadeCardKeepFull;
            double minLength = full > 0.0
                ? Math.Max(k_MinRootLength, Math.Min(style.LengthLayerThreshold, Math.Min(full, style.FadeCardKeepStart)))
                : k_MinRootLength;
            double minMask = preset.GuideGeneration.MinFollicleMask;
            if (minMask > 1.0 || (minMask > 0.0 && (grid.FollicleMask == null || grid.FollicleMask.Length < width * height)))
                return seeds;
            for (int j = 0; j < rows; j++)
            {
                int nextRow = Math.Min(j + 1, height - 1);
                for (int i = 0; i < width; i++)
                {
                    int nextCol = (i + 1) % width;
                    int a = j * width + i, b = j * width + nextCol;
                    int c = nextRow * width + i, d = nextRow * width + nextCol;
                    var mask = minMask <= 0.0 ? (1.0, 1.0, 1.0, 1.0) : (
                        grid.FollicleMask[a] - minMask, grid.FollicleMask[b] - minMask,
                        grid.FollicleMask[c] - minMask, grid.FollicleMask[d] - minMask);
                    var len = (grid.Length[a] - minLength, grid.Length[b] - minLength,
                        grid.Length[c] - minLength, grid.Length[d] - minLength);
                    if (CellBelowThreshold(mask) || CellBelowThreshold(len)) continue;

                    Vector2d? ValidAt(double x, double y)
                    {
                        double u = ((i + x) / width) % 1.0, v = (j + y) / rows;
                        // The actual gate also handles strict fade cutoffs on a contour.
                        return GuideRootMask(preset, u, v) >= 0.0 ? new Vector2d(u, v) : (Vector2d?)null;
                    }
                    Vector2d? seed = FindSeedInFieldCell(mask, len, ValidAt);
                    if (seed.HasValue) seeds.Add(seed.Value);
                }
            }
            return seeds;
        }

        private static bool CellBelowThreshold((double, double, double, double) cell) =>
            cell.Item1 < 0.0 && cell.Item2 < 0.0 && cell.Item3 < 0.0 && cell.Item4 < 0.0;

        private static Vector2d? FindSeedInFieldCell((double, double, double, double) mask,
            (double, double, double, double) len, Func<double, double, Vector2d?> validAt)
        {
            var rows = new List<double> { 0.0, 1.0 };
            void AddRatioRow(double numerator, double denominator)
            {
                // Avoid division by zero or a subnormal divisor. A small normal coefficient
                // can still give a valid interior row when the numerator is smaller.
                double magnitude = Math.Abs(denominator);
                if (!(magnitude >= 2.2250738585072014e-308 && Math.Abs(numerator) < magnitude)) return;
                if ((numerator > 0.0 && denominator > 0.0) || (numerator < 0.0 && denominator < 0.0))
                {
                    double y = numerator / denominator;
                    if (y > 0.0 && y < 1.0) rows.Add(y);
                }
            }
            var (ml, mr, ml1, mr1) = mask;
            var (ll, lr, ll1, lr1) = len;
            double dmL = ml1 - ml, dmR = mr1 - mr, dlL = ll1 - ll, dlR = lr1 - lr;
            // On each row both thresholds bound x linearly. Their overlap can change only when a
            // contour hits a side of the cell or the two contours cross (the determinant is zero).
            AddRatioRow(-ml, dmL); AddRatioRow(-mr, dmR);
            AddRatioRow(-ll, dlL); AddRatioRow(-lr, dlR);
            double a = dmL * dlR - dmR * dlL;
            double b = ml * dlR + dmL * lr - mr * dlL - dmR * ll;
            double c = ml * lr - mr * ll;
            if (a == 0.0) AddRatioRow(-c, b);
            else
            {
                double discriminant = b * b - 4.0 * a * c;
                if (discriminant >= 0.0)
                {
                    double root = Math.Sqrt(discriminant);
                    double q = -0.5 * (b + (b >= 0.0 ? root : -root));
                    AddRatioRow(q, a); AddRatioRow(c, q);
                }
            }
            rows.Sort();

            Vector2d? TryRow(double y)
            {
                double lo = 0.0, hi = 1.0;
                foreach (var (left, right) in new[] { (ml + dmL * y, mr + dmR * y), (ll + dlL * y, lr + dlR * y) })
                {
                    if (left < 0.0 && right < 0.0) return null;
                    if (left < 0.0) lo = Math.Max(lo, -left / (right - left));
                    else if (right < 0.0) hi = Math.Min(hi, left / (left - right));
                }
                if (lo > hi) return null;
                return validAt((lo + hi) * 0.5, y) ?? validAt(lo, y) ?? validAt(hi, y);
            }
            for (int i = 1; i < rows.Count; i++)
            {
                Vector2d? seed = TryRow((rows[i - 1] + rows[i]) * 0.5) ?? TryRow(rows[i - 1]);
                if (seed.HasValue) return seed;
            }
            return TryRow(1.0);
        }

        private static double WeightedScalpPatch(double u, double v, double du, double dv, double mask, in ScalpSurfaceConfig surface)
        {
            Vector3d p = AetherStrandScalpFields.EvalScalpSurface(u, v, surface).Position;
            Vector3d pu = AetherStrandScalpFields.EvalScalpSurface(u + du * 0.5, v, surface).Position;
            double nextV = v + dv * 0.5;
            Vector3d pv = AetherStrandScalpFields.EvalScalpSurface(u, nextV <= 1.0 ? nextV : v - dv * 0.5, surface).Position;
            Vector3d cross = Vector3d.Cross((pu - p) * 2.0, (pv - p) * 2.0);
            return cross.Length * Math.Max(mask, k_BridsonMinMaskForRadius);
        }

        private static void ForEachBridsonMidpoint(HairPresetV2 preset, Action<double, double, double> visit)
        {
            const int n = k_BridsonAreaGrid;
            double du = 1.0 / n;
            for (int j = 0; j < n; j++)
            {
                for (int i = 0; i < n; i++)
                {
                    double u = (i + 0.5) * du;
                    double v = (j + 0.5) * du;
                    double mask = GuideRootMask(preset, u, v);
                    if (mask >= 0.0) visit(u, v, mask);
                }
            }
        }

        private static (double Area, List<Vector2d> AuthoredSeeds) EstimateBridsonArea(
            HairPresetV2 preset, in ScalpSurfaceConfig surfaceIn)
        {
            ScalpSurfaceConfig surface = surfaceIn;
            const int n = k_BridsonAreaGrid;
            double du = 1.0 / n;
            double area = 0.0;
            ForEachBridsonMidpoint(preset, (u, v, mask) => area += WeightedScalpPatch(u, v, du, du, mask, surface));
            if (area > 0.0) return (area, null);

            // Use a local patch per valid seed as a starting estimate. Radius tuning uses the actual roots.
            List<Vector2d> seeds = FindBridsonSeeds(preset);
            double patchU = 1.0 / Math.Max(n, preset.ScalpFields.Width);
            double patchV = 1.0 / Math.Max(n, preset.ScalpFields.Height - 1);
            foreach (Vector2d seed in seeds)
                area += WeightedScalpPatch(seed.x, seed.y, patchU, patchV, GuideRootMask(preset, seed.x, seed.y), surface);
            if (seeds.Count > 0) area = Math.Max(area, 1e-12);
            return (area, seeds);
        }

        /// <summary>Follicle-mask-weighted scalp area (m²) over the canonical UV square.</summary>
        public static double EstimateWeightedScalpArea(HairPresetV2 preset, in ScalpSurfaceConfig surface) =>
            EstimateBridsonArea(preset, surface).Area;

        private sealed class RootHash
        {
            private readonly double _cell;
            private readonly Dictionary<Vector3Int, List<int>> _cells = new Dictionary<Vector3Int, List<int>>();

            public RootHash(double cell) { _cell = cell; }

            private Vector3Int Key(Vector3d p) => new Vector3Int(
                (int)Math.Floor(p.x / _cell), (int)Math.Floor(p.y / _cell), (int)Math.Floor(p.z / _cell));

            public void Insert(int idx, Vector3d p)
            {
                Vector3Int k = Key(p);
                if (!_cells.TryGetValue(k, out List<int> list))
                {
                    list = new List<int>(4);
                    _cells[k] = list;
                }
                list.Add(idx);
            }

            public bool AnyConflict(Vector3d p, double radius, List<GuideRootSample> roots)
            {
                Vector3Int c = Key(p);
                for (int dz = -1; dz <= 1; dz++)
                for (int dy = -1; dy <= 1; dy++)
                for (int dx = -1; dx <= 1; dx++)
                {
                    if (!_cells.TryGetValue(new Vector3Int(c.x + dx, c.y + dy, c.z + dz), out List<int> list)) continue;
                    foreach (int i in list)
                    {
                        GuideRootSample q = roots[i];
                        if (Vector3d.Distance(p, q.Position) < 0.5 * (radius + q.Radius)) return true;
                    }
                }
                return false;
            }
        }

        private static List<GuideRootSample> RunBridson(HairPresetV2 preset, in ScalpSurfaceConfig surfaceIn, double baseRadius,
            IReadOnlyList<Vector2d> seeds)
        {
            ScalpSurfaceConfig surface = surfaceIn; // local copy: no 'in' captures in helpers (CS1628)
            var rng = new DeterministicRng(preset.Seed ^ 0x5BD1E995u);
            var roots = new List<GuideRootSample>();
            var active = new List<int>();
            var hash = new RootHash(baseRadius / Math.Sqrt(k_BridsonMinMaskForRadius));
            int maxRoots = Math.Max(64, preset.GuideGeneration.GuideCount * 4);

            bool TryAccept(double uIn, double v)
            {
                if (roots.Count >= maxRoots) return false;
                double u = uIn - Math.Floor(uIn);
                double mask = GuideRootMask(preset, u, v);
                if (mask < 0.0) return false;
                Vector3d position = AetherStrandScalpFields.EvalScalpSurface(u, v, surface).Position;
                double radius = baseRadius / Math.Sqrt(Math.Max(mask, k_BridsonMinMaskForRadius));
                if (hash.AnyConflict(position, radius, roots)) return false;
                roots.Add(new GuideRootSample { U = u, V = v, Position = position, Radius = radius });
                hash.Insert(roots.Count - 1, position);
                active.Add(roots.Count - 1);
                return true;
            }

            void Expand()
            {
                while (active.Count > 0 && roots.Count < maxRoots)
                {
                    int ai = rng.NextIndex(active.Count);
                    GuideRootSample b = roots[active[ai]];
                    ScalpSurfacePoint sp = AetherStrandScalpFields.EvalScalpSurface(b.U, b.V, surface);
                    bool spawned = false;
                    for (int k = 0; k < k_BridsonAttempts; k++)
                    {
                        double d = rng.NextRangeDouble(b.Radius, 2.0 * b.Radius);
                        double ang = rng.NextRangeDouble(0.0, 2.0 * Math.PI);
                        Vector3d cand = sp.Position + sp.TangentU * (Math.Cos(ang) * d) + sp.TangentV * (Math.Sin(ang) * d);
                        Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(cand, surface);
                        if (TryAccept(uv.x, uv.y))
                        {
                            spawned = true;
                            break;
                        }
                    }
                    if (!spawned)
                    {
                        active[ai] = active[active.Count - 1];
                        active.RemoveAt(active.Count - 1);
                    }
                }
            }

            if (seeds != null)
                foreach (Vector2d seed in seeds)
                    if (TryAccept(seed.x, seed.y)) Expand();
            // Jittered seed grid so disconnected islands (sideburns, nape) each get a seed.
            const int g = k_BridsonSeedGrid;
            for (int j = g - 1; j >= 0; j--)
            {
                for (int i = 0; i < g; i++)
                {
                    double u = (i + rng.NextDouble()) / g;
                    double v = (j + rng.NextDouble()) / g;
                    if (TryAccept(u, v)) Expand();
                }
            }
            return roots;
        }

        /// <summary>Removes the root with the smallest normalised nearest-neighbour gap until target remain.</summary>
        private static List<GuideRootSample> ThinToCount(List<GuideRootSample> roots, int target)
        {
            var positions = new Vector3d[roots.Count];
            var radii = new double[roots.Count];
            for (int i = 0; i < roots.Count; i++) { positions[i] = roots[i].Position; radii[i] = roots[i].Radius; }
            bool[] alive = ThinAlive(positions, radii, target);
            var kept = new List<GuideRootSample>(Math.Min(roots.Count, Math.Max(0, target)));
            for (int i = 0; i < roots.Count; i++) if (alive[i]) kept.Add(roots[i]);
            return kept;
        }

        /// <summary>ThinToCount on bare positions and radii: the alive mask after thinning.</summary>
        private static bool[] ThinAlive(Vector3d[] positions, double[] radii, int target)
        {
            int n = positions.Length;
            var alive = new bool[n];
            for (int i = 0; i < alive.Length; i++) alive[i] = true;
            int count = n;
            while (count > target)
            {
                int worst = -1;
                double worstGap = double.PositiveInfinity;
                for (int i = 0; i < n; i++)
                {
                    if (!alive[i]) continue;
                    double gap = double.PositiveInfinity;
                    for (int j = 0; j < n; j++)
                    {
                        if (i == j || !alive[j]) continue;
                        double d = Vector3d.Distance(positions[i], positions[j]) /
                                  (0.5 * (radii[i] + radii[j]));
                        if (d < gap) gap = d;
                    }
                    if (gap < worstGap)
                    {
                        worstGap = gap;
                        worst = i;
                    }
                }
                if (worst < 0) break;
                alive[worst] = false;
                count--;
            }
            return alive;
        }

        public static List<GuideRootSample> SampleGuideRootsBridson(HairPresetV2 preset, in ScalpSurfaceConfig surface)
        {
            int target = Math.Max(1, preset.GuideGeneration.GuideCount);
            var (area, authoredSeeds) = EstimateBridsonArea(preset, surface);
            if (area <= 0.0) return new List<GuideRootSample>();

            double baseRadius = Math.Sqrt(k_BridsonPacking * area / target);
            double radius = baseRadius;
            List<GuideRootSample> best = null;
            List<GuideRootSample> largest = new List<GuideRootSample>();
            IReadOnlyList<Vector2d> seeds = authoredSeeds;

            for (int run = 0; run < k_BridsonMaxTuningRuns; run++)
            {
                List<GuideRootSample> roots = RunBridson(preset, surface, radius, seeds);
                if (roots.Count == 0 && seeds == null)
                {
                    // The area grid can hit a band that the jittered seed grid misses.
                    var midpointSeeds = new List<Vector2d>();
                    ForEachBridsonMidpoint(preset, (u, v, _) => midpointSeeds.Add(new Vector2d(u, v)));
                    seeds = midpointSeeds;
                    roots = RunBridson(preset, surface, radius, seeds);
                }
                if (roots.Count > largest.Count) largest = roots;
                if (roots.Count >= target && (best == null || roots.Count < best.Count)) best = roots;
                if (roots.Count >= target && roots.Count <= (int)Math.Ceiling(target * 1.05)) break;
                double ratio = roots.Count > 0 ? roots.Count / (target * 1.02) : 0.25;
                radius *= Math.Sqrt(Math.Max(ratio, 0.25));
            }

            // If tuning never reached the target the mask has too little valid area; return what fits.
            List<GuideRootSample> result = best != null ? ThinToCount(best, target) : largest;
            // Append the independent row after thinning to preserve the base roots and guide RNG order.
            HairlineRowConfig row = ResolveHairlineRow(preset.GuideGeneration);
            if (row != null) result.AddRange(FrontHairlineRoots(preset, surface, row, baseRadius, target));
            return result;
        }

        private struct ResolvedCrownWhorl
        {
            public Vector3d Center;
            public double Inner, Outer, CosT, SinT, LiftScale;
        }

        private static bool ResolveCrownWhorl(GuideGenerationConfig gen, in ScalpSurfaceConfig surface, out ResolvedCrownWhorl w)
        {
            w = default;
            CrownWhorlConfig cw = gen.CrownWhorl;
            if (cw == null || !(cw.Radius > 0.0)) return false;
            double turn = cw.TurnDeg * Math.PI / 180.0;
            w.Center = AetherStrandScalpFields.EvalScalpSurface(cw.U, cw.V, surface).Position;
            w.Inner = Math.Min(Math.Max(cw.InnerRadius, 0.0), cw.Radius * 0.999);
            w.Outer = cw.Radius;
            w.CosT = Math.Cos(turn);
            w.SinT = Math.Sin(turn);
            w.LiftScale = cw.LiftScale;
            return true;
        }

        private static double CrownWhorlWeight(in ResolvedCrownWhorl w, Vector3d p)
        {
            double dx = p.x - w.Center.x, dy = p.y - w.Center.y, dz = p.z - w.Center.z;
            double distance = Math.Sqrt(dx * dx + dy * dy + dz * dz);
            if (distance >= w.Outer) return 0.0;
            if (distance <= w.Inner) return 1.0;
            double t = (distance - w.Inner) / (w.Outer - w.Inner);
            return 1.0 - t * t * (3.0 - 2.0 * t);
        }

        /// <summary>Removes <paramref name="drape"/> of a downward comb direction's horizontal component toward the head's
        /// vertical axis through the scalp centre: below the skull's widest point the strand falls instead of wrapping
        /// inward (mirrors drapeFlow).</summary>
        public static Vector3d DrapeFlow(Vector3d dir, Vector3d p, in ScalpSurfaceConfig surface, double drape)
        {
            // Only a clearly downward comb drapes: a level comb (FlowX only, or a whorl) keeps its course.
            double k = drape * Smoothstep(DrapeDownStart, DrapeDownFull, -dir.y);
            if (k <= 0.0) return dir;
            double ox = p.x - surface.Center.x;
            double oz = p.z - surface.Center.z;
            double ol = Math.Sqrt(ox * ox + oz * oz);
            if (ol < 1e-6) return dir;
            double hx = ox / ol;
            double hz = oz / ol;
            double outward = dir.x * hx + dir.z * hz;
            if (outward >= 0.0) return dir;
            return new Vector3d(dir.x - k * outward * hx, dir.y, dir.z - k * outward * hz).Normalized;
        }

        /// <summary>Downward share of the comb direction (-dir.y) where drape starts and reaches full strength.</summary>
        public const double DrapeDownStart = 0.05;
        public const double DrapeDownFull = 0.25;

        /// <summary>Hem after collision: cuts a curve where it first crosses below planeY past 20% of its arc, then
        /// resamples to the same point count; a curve that never crosses is unchanged (mirrors trimAtPlane).</summary>
        public static Vector3d[] TrimAtPlane(Vector3d[] pts, double planeY)
        {
            int n = pts.Length;
            if (n < 2) return (Vector3d[])pts.Clone();
            double totalArc = 0.0;
            for (int i = 0; i < n - 1; i++) totalArc += Vector3d.Distance(pts[i], pts[i + 1]);
            double acc = 0.0;
            for (int i = 0; i < n - 1; i++)
            {
                Vector3d p0 = pts[i];
                Vector3d p1 = pts[i + 1];
                double sl = Vector3d.Distance(p0, p1);
                if (p0.y >= planeY && p1.y < planeY && acc > totalArc * 0.2)
                {
                    double f = Mathd.Clamp01((p0.y - planeY) / Math.Max(p0.y - p1.y, 1e-8));
                    var trimmed = new List<Vector3d>(i + 2);
                    for (int j = 0; j <= i; j++) trimmed.Add(pts[j]);
                    trimmed.Add(Vector3d.Lerp(p0, p1, f));
                    return ResamplePolyline(trimmed, n);
                }
                acc += sl;
            }
            return (Vector3d[])pts.Clone();
        }

        /// <summary>Field direction f (unit, tangent at normal n) turned toward the whorl's outward spiral at p (mirrors crownWhorlFlow).</summary>
        private static Vector3d CrownWhorlFlow(in ResolvedCrownWhorl w, Vector3d p, Vector3d n, Vector3d f)
        {
            double weight = CrownWhorlWeight(w, p);
            if (!(weight > 0.0)) return f;
            double dx = p.x - w.Center.x, dy = p.y - w.Center.y, dz = p.z - w.Center.z;
            double dn = dx * n.x + dy * n.y + dz * n.z;
            dx -= n.x * dn; dy -= n.y * dn; dz -= n.z * dn;
            double len = Math.Sqrt(dx * dx + dy * dy + dz * dz);
            if (len < 1e-9) return f;
            dx /= len; dy /= len; dz /= len;
            double rx = dx * w.CosT + (n.y * dz - n.z * dy) * w.SinT;
            double ry = dy * w.CosT + (n.z * dx - n.x * dz) * w.SinT;
            double rz = dz * w.CosT + (n.x * dy - n.y * dx) * w.SinT;
            double align = f.x * rx + f.y * ry + f.z * rz;
            double pull = weight * Smoothstep(-0.6, 0.0, align); // front side yields (see crownWhorlFlow)
            if (!(pull > 0.0)) return f;
            double nfx = n.y * f.z - n.z * f.y, nfy = n.z * f.x - n.x * f.z, nfz = n.x * f.y - n.y * f.x;
            double theta = Math.Atan2(nfx * rx + nfy * ry + nfz * rz, align) * pull;
            double c = Math.Cos(theta), s = Math.Sin(theta);
            return new Vector3d(f.x * c + nfx * s, f.y * c + nfy * s, f.z * c + nfz * s).Normalized;
        }

        public static List<CompiledGuideCurve> GenerateBaseGuides(
            HairPresetV2 preset,
            in ScalpSurfaceConfig surface)
        {
            GuideGenerationConfig gen = preset.GuideGeneration;
            int targetCount = Math.Max(1, gen.GuideCount);
            int segs = Math.Max(2, gen.SegmentsPerGuide);
            var rng = new DeterministicRng(preset.Seed);

            var guides = new List<CompiledGuideCurve>(targetCount);
            // Blue-noise roots replace the old uniform rejection sampler
            // (random clumps and gaps between neighbouring roots).
            List<GuideRootSample> roots = SampleGuideRootsBridson(preset, surface);
            bool hasWhorl = ResolveCrownWhorl(gen, surface, out ResolvedCrownWhorl whorl);

            foreach (GuideRootSample root in roots)
            {
                double u = root.U;
                double v = root.V;
                ScalpFieldSample field = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, u, v);
                ScalpSurfacePoint sp = AetherStrandScalpFields.EvalScalpSurface(u, v, surface);

                double strandSeed = rng.NextDouble();
                var points = new Vector3d[segs + 1];
                Vector3d curr = sp.Position + sp.Normal * gen.RootOffset;
                points[0] = curr;

                double ds = field.Length / segs;
                double drape = Mathd.Clamp01(gen.Drape);
                double gravityFactor = gen.Gravity * (1.0 - Mathd.Clamp01(gen.Stiffness));
                double rootLift = hasWhorl
                    ? field.Lift * (1.0 + (whorl.LiftScale - 1.0) * CrownWhorlWeight(whorl, sp.Position))
                    : field.Lift;

                for (int s = 1; s <= segs; s++)
                {
                    double t = (double)(s - 1) / segs;
                    Vector2d curUv = AetherStrandScalpFields.WorldToScalpUv(curr, surface);
                    ScalpSurfacePoint curSp = AetherStrandScalpFields.EvalScalpSurface(curUv.x, curUv.y, surface);
                    ScalpFieldSample curField = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, curUv.x, curUv.y);

                    double fx = curField.FlowX;
                    double fy = curField.FlowY;
                    double fLen = Math.Sqrt(fx * fx + fy * fy);
                    if (fLen > 1e-6)
                    {
                        fx /= fLen;
                        fy /= fLen;
                    }
                    else
                    {
                        fx = 0.0;
                        fy = -1.0;
                    }

                    Vector3d tanDir = curSp.TangentU * fx + curSp.TangentV * fy;
                    if (hasWhorl) tanDir = CrownWhorlFlow(whorl, curr, curSp.Normal, tanDir);
                    if (drape > 0.0) tanDir = DrapeFlow(tanDir, curr, surface, drape);
                    double oneMinusT = 1.0 - t;
                    double liftWeight = gen.LiftFalloff > 0.0
                        ? rootLift * Math.Pow(oneMinusT, gen.LiftFalloff)
                        : rootLift * oneMinusT * oneMinusT;
                    double gravPull = gravityFactor * t;

                    Vector3d stepDir = (
                        tanDir * (1.0 - liftWeight * 0.5) +
                        curSp.Normal * liftWeight +
                        new Vector3d(0.0, -gravPull, 0.0)
                    ).Normalized;

                    curr += stepDir * ds;
                    points[s] = curr;
                }

                guides.Add(new CompiledGuideCurve
                {
                    RootUv = new Vector2d(u, v),
                    RootScalpNormal = sp.Normal,
                    Seed = strandSeed,
                    TargetLength = field.Length,
                    ClumpDensity = field.ClumpDensity,
                    RootRadius = root.Radius,
                    IsHairlineRow = root.IsHairlineRow,
                    Points = points
                });
            }

            return guides;
        }

        /// <summary>1 when power is 0, else max(0, cos)^power between the two root-to-tip chords. Mirrors TS clumpDirectionFactor.</summary>
        public static double ClumpDirectionFactor(Vector3d[] a, Vector3d[] b, double power)
        {
            if (!(power > 0) || a.Length < 2 || b.Length < 2) return 1;
            Vector3d ca = a[a.Length - 1] - a[0], cb = b[b.Length - 1] - b[0];
            double la = ca.Length, lb = cb.Length;
            if (la < 1e-12 || lb < 1e-12) return 1;
            return Math.Pow(Math.Max(0, Vector3d.Dot(ca, cb) / (la * lb)), power);
        }
        private static void ApplyClumpModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            int nGuides = guides.Count;
            if (nGuides < 2 || mod.ClumpCount <= 0 || mod.Strength <= 0.0) return;

            int k = Math.Min(nGuides, Math.Max(1, mod.ClumpCount));
            var leaders = new List<int>(k) { (int)(rng.NextU32() % (uint)nGuides) };
            var minDistSq = new double[nGuides];
            for (int i = 0; i < nGuides; i++) minDistSq[i] = double.PositiveInfinity;

            for (int c = 1; c < k; c++)
            {
                Vector3d lastRoot = guides[leaders[leaders.Count - 1]].Points[0];
                int bestIdx = 0;
                double bestD = -1.0;
                for (int i = 0; i < nGuides; i++)
                {
                    Vector3d d = guides[i].Points[0] - lastRoot;
                    double dSq = d.LengthSquared;
                    if (dSq < minDistSq[i]) minDistSq[i] = dSq;
                    if (minDistSq[i] > bestD)
                    {
                        bestD = minDistSq[i];
                        bestIdx = i;
                    }
                }
                leaders.Add(bestIdx);
            }

            var leaderSet = new HashSet<int>(leaders);
            var leaderSnapshots = new Dictionary<int, Vector3d[]>(k);
            foreach (int li in leaders)
            {
                var snap = new Vector3d[guides[li].Points.Length];
                Array.Copy(guides[li].Points, snap, snap.Length);
                leaderSnapshots[li] = snap;
            }

            double radius = Math.Max(mod.Radius, 1e-5);
            double tightness = Math.Max(mod.TipTightness, 0.1);

            for (int i = 0; i < nGuides; i++)
            {
                if (leaderSet.Contains(i)) continue;
                CompiledGuideCurve g = guides[i];
                Vector3d gRoot = g.Points[0];

                int nearestLeader = leaders[0];
                double nearestDist = double.PositiveInfinity;
                foreach (int li in leaders)
                {
                    double d = Vector3d.Distance(gRoot, guides[li].Points[0]);
                    if (d < nearestDist)
                    {
                        nearestDist = d;
                        nearestLeader = li;
                    }
                }

                if (nearestDist >= radius) continue;
                Vector3d[] lPts = leaderSnapshots[nearestLeader];
                double falloff = (1.0 - nearestDist / radius) * ClumpDirectionFactor(g.Points, lPts, mod.DirectionPower);
                if (falloff <= 0) continue;
                if (mod.ArcPairing && g.Points.Length != lPts.Length)
                {
                    // AET-64: pair by normalized arc fraction (arc taken before any point moves). Mirrors TS.
                    double[] arc = AetherStrandLockGuides.Arc(g.Points);
                    double total = Math.Max(arc[arc.Length - 1], 1e-12);
                    for (int pIdx = 1; pIdx < g.Points.Length; pIdx++)
                    {
                        double t = arc[pIdx] / total;
                        double w = Mathd.Clamp01(mod.Strength * falloff * g.ClumpDensity * Math.Pow(t, tightness));
                        g.Points[pIdx] = Vector3d.Lerp(g.Points[pIdx], AetherStrandLockGuides.Point(lPts, t), w);
                    }
                    continue;
                }
                int nPts = Math.Min(g.Points.Length, lPts.Length);

                for (int pIdx = 1; pIdx < nPts; pIdx++)
                {
                    double t = (double)pIdx / (nPts - 1);
                    double w = Mathd.Clamp01(mod.Strength * falloff * g.ClumpDensity * Math.Pow(t, tightness));
                    g.Points[pIdx] = Vector3d.Lerp(g.Points[pIdx], lPts[pIdx], w);
                }
            }
        }

        private static void ApplyCutModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            double minS = Mathd.Clamp01(mod.MinLengthScale);
            double maxS = Math.Max(minS, Mathd.Clamp01(mod.MaxLengthScale));

            foreach (CompiledGuideCurve g in guides)
            {
                Vector3d[] pts = g.Points;
                int n = pts.Length;
                if (n < 2) continue;

                double scale = rng.NextRangeDouble(minS, maxS);
                double totalArc = 0.0;
                var segLens = new double[n - 1];
                for (int i = 0; i < n - 1; i++)
                {
                    segLens[i] = Vector3d.Distance(pts[i], pts[i + 1]);
                    totalArc += segLens[i];
                }
                double targetArc = Math.Max(totalArc * scale, totalArc * 0.2);

                var trimmed = new List<Vector3d>(n) { pts[0] };
                double acc = 0.0;
                for (int i = 0; i < n - 1; i++)
                {
                    Vector3d p0 = pts[i];
                    Vector3d p1 = pts[i + 1];
                    double sl = segLens[i];

                    double frac = 1.0;
                    if (acc + sl > targetArc && sl > 1e-8)
                        frac = Mathd.Clamp01((targetArc - acc) / sl);

                    if (mod.HasTipTrimPlaneY && !mod.PlaneAfterCollision && p0.y >= mod.TipTrimPlaneY && p1.y < mod.TipTrimPlaneY && acc > totalArc * 0.2)
                    {
                        double planeFrac = Mathd.Clamp01((p0.y - mod.TipTrimPlaneY) / Math.Max(p0.y - p1.y, 1e-8));
                        frac = Math.Min(frac, planeFrac);
                    }

                    trimmed.Add(Vector3d.Lerp(p0, p1, frac));
                    acc += sl * frac;
                    if (frac < 1.0) break;
                }

                g.Points = ResamplePolyline(trimmed, n);
            }
        }

        /// <summary>Removes <paramref name="k"/> of the part of <paramref name="d"/> along unit normal <paramref name="n"/>. k = 0 returns d.</summary>
        private static Vector3d FlattenAlong(Vector3d d, Vector3d n, double k)
        {
            if (!(k > 0.0)) return d;
            double s = Vector3d.Dot(d, n) * Math.Min(k, 1.0);
            return d - n * s;
        }

        private static void ApplyCoilModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            if (Math.Abs(mod.Amplitude) < 1e-7) return;
            foreach (CompiledGuideCurve g in guides)
            {
                int n = g.Points.Length;
                if (n < 2) continue;
                double phase = rng.NextDouble() * 2.0 * Math.PI;
                RibbonFrame[] frames = AetherStrandRibbonGeometry.ComputeBishopFrames(g.Points, g.RootScalpNormal, 0.0);
                for (int i = 1; i < n; i++)
                {
                    double t = (double)i / (n - 1);
                    double lenScale = Math.Min(1.0, g.TargetLength / 0.12);
                    double env = Smoothstep(0.0, Math.Max(mod.RootFade, 1e-4), t) * (1.0 - Mathd.Clamp01(mod.TipFade) * t) * lenScale;
                    double ang = 2.0 * Math.PI * mod.Frequency * t + phase;
                    double cn = Math.Cos(ang) * mod.Amplitude * env;
                    double sn = Math.Sin(ang) * mod.Amplitude * env;
                    g.Points[i] = g.Points[i] + FlattenAlong(frames[i].Normal * cn + frames[i].Binormal * sn, g.RootScalpNormal, mod.FlattenToScalp);
                }
            }
        }

        private static void ApplyFrizzModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            if (Math.Abs(mod.Amplitude) < 1e-7) return;
            foreach (CompiledGuideCurve g in guides)
            {
                int n = g.Points.Length;
                if (n < 2) continue;
                double phase = rng.NextDouble() * 2.0 * Math.PI;
                RibbonFrame[] frames = AetherStrandRibbonGeometry.ComputeBishopFrames(g.Points, g.RootScalpNormal, 0.0);
                for (int i = 1; i < n; i++)
                {
                    double t = (double)i / (n - 1);
                    double lenScale = Math.Min(1.0, g.TargetLength / 0.12);
                    double env = Smoothstep(0.0, Math.Max(mod.RootFade, 1e-4), t) * lenScale;
                    double jn = (rng.NextDouble() * 2.0 - 1.0) * Math.Sin(t * mod.Frequency * Math.PI + phase);
                    double jb = (rng.NextDouble() * 2.0 - 1.0) * Math.Cos(t * mod.Frequency * Math.PI + phase);
                    g.Points[i] += FlattenAlong((frames[i].Normal * jn + frames[i].Binormal * jb) * mod.Amplitude * env, g.RootScalpNormal, mod.FlattenToScalp);
                }
            }
        }

        private static void ApplyNoiseModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            if (Math.Abs(mod.Amplitude) < 1e-7) return;
            double phaseOffset = rng.NextDouble() * 2.0 * Math.PI;
            double freq = mod.SpatialFrequency;

            foreach (CompiledGuideCurve g in guides)
            {
                int n = g.Points.Length;
                for (int i = 1; i < n; i++)
                {
                    double t = (double)i / (n - 1);
                    double lenScale = Math.Min(1.0, g.TargetLength / 0.12);
                    double env = Smoothstep(0.0, Math.Max(mod.RootFade, 1e-4), t) * lenScale;
                    Vector3d p = g.Points[i];
                    double dx = Math.Sin(p.y * freq + p.z * freq * 0.73 + phaseOffset) * Math.Cos(p.x * freq * 0.61 + 1.1);
                    double dy = Math.Sin(p.z * freq * 0.89 + p.x * freq * 0.67 + phaseOffset + 2.3) * Math.Cos(p.y * freq * 0.53 + 0.7);
                    double dz = Math.Sin(p.x * freq * 0.97 + p.y * freq * 0.59 + phaseOffset + 4.1) * Math.Cos(p.z * freq * 0.71 + 1.9);
                    g.Points[i] = p + FlattenAlong(new Vector3d(dx, dy, dz) * (mod.Amplitude * env), g.RootScalpNormal, mod.FlattenToScalp);
                }
            }
        }

        /// <summary>
        /// Step 3: Executes the ordered composable Modifier Stack deterministically.
        /// </summary>
        public static void ApplyModifierStack(
            List<CompiledGuideCurve> guides,
            IReadOnlyList<HairModifierConfig> modifiers,
            uint baseSeed)
        {
            if (modifiers == null) return;
            int firstRow = guides.FindIndex(guide => guide.IsHairlineRow);
            if (firstRow >= 0)
            {
                // Clump leader selection depends on the whole input, and other modifiers consume RNG in guide order.
                ApplyGuideModifiers(guides.GetRange(0, firstRow), modifiers, baseSeed);
                ApplyGuideModifiers(guides.GetRange(firstRow, guides.Count - firstRow), modifiers, baseSeed);
            }
            else ApplyGuideModifiers(guides, modifiers, baseSeed);
        }

        private static void ApplyGuideModifiers(List<CompiledGuideCurve> guides, IReadOnlyList<HairModifierConfig> modifiers, uint baseSeed)
        {
            for (int idx = 0; idx < modifiers.Count; idx++)
            {
                HairModifierConfig mod = modifiers[idx];
                if (mod == null || !mod.Enabled) continue;

                uint offset = mod.SeedOffset >= 0 ? (uint)mod.SeedOffset : (uint)((idx + 1) * 1013);
                uint modSeed;
                unchecked { modSeed = baseSeed + offset; }
                var rng = new DeterministicRng(modSeed);

                switch (mod.Type)
                {
                    case "clump": ApplyClumpModifier(guides, mod, rng); break;
                    case "cut": ApplyCutModifier(guides, mod, rng); break;
                    case "coil": ApplyCoilModifier(guides, mod, rng); break;
                    case "frizz": ApplyFrizzModifier(guides, mod, rng); break;
                    case "noise": ApplyNoiseModifier(guides, mod, rng); break;
                }
            }
        }

        private static double ArcLength(Vector3d[] pts)
        {
            double total = 0.0;
            for (int i = 1; i < pts.Length; i++) total += Vector3d.Distance(pts[i - 1], pts[i]);
            return total;
        }

        /// <summary>Shorten about the root, preserving every segment tangent and length ratio.</summary>
        private static Vector3d[] TrimToArcLength(Vector3d[] pts, double target)
        {
            double total = ArcLength(pts);
            if (total == 0.0 || target >= total) return (Vector3d[])pts.Clone();
            double k = Math.Max(0.0, target) / total;
            var result = new Vector3d[pts.Length];
            for (int i = 0; i < pts.Length; i++) result[i] = Vector3d.Lerp(pts[0], pts[i], k);
            return result;
        }

        /// <summary>Rigid copy of a guide's shape at a new root, turned by the minimal rotation from the guide's
        /// scalp normal to the new root's (guide interpolation in the local scalp frame). maxOffset is the
        /// largest distance between a copied point and the guide point it came from.</summary>
        private static Vector3d[] RigidCopyAtRoot(CompiledGuideCurve g, Vector3d root, Vector3d nc, out double maxOffset)
        {
            int n = g.Points.Length;
            Vector3d ng = g.RootScalpNormal;
            Vector3d axis = Vector3d.Cross(ng, nc);
            double sinT = axis.Length;
            double cosT = Math.Clamp(Vector3d.Dot(ng, nc), -1.0, 1.0);
            Vector3d kAxis = sinT > 1e-6 ? axis / sinT : axis; // only read when sinT > 1e-6
            var copy = new Vector3d[n];
            maxOffset = 0.0;
            for (int i = 0; i < n; i++)
            {
                Vector3d rel = g.Points[i] - g.Points[0];
                if (sinT > 1e-6)
                    rel = AetherStrandRibbonGeometry.RotateAroundAxis(rel, kAxis, cosT, sinT);
                copy[i] = root + rel;
                maxOffset = Math.Max(maxOffset, Vector3d.Distance(copy[i], g.Points[i]));
            }
            return copy;
        }

        /// <summary>Main-lock tip taper from RibbonStyle.TipTaperGrid at a guide root (never below 0).</summary>
        static double LockTipTaper(double[] grid, ScalpFieldGrid2D sf, Vector2d rootUv) =>
            Math.Max(0.0, AetherStrandScalpFields.SampleGridBilinear(grid, sf.Width, sf.Height, rootUv.x, rootUv.y));

        /// <summary>Share of a main-lock guide's children merged into its card (LockStage.CleanTips, clamped).</summary>
        public static double LockCleanShare(HairPresetV2 preset) => Mathd.Clamp01(preset.LockStage.CleanTips);

        /// <summary>True when the short-lock stage is on (LockCount at least 1).</summary>
        public static bool ShortLocksOn(HairPresetV2 preset) => Math.Floor(preset.ShortLocks.LockCount) >= 1.0;

        private const uint k_ShortLockSeedSalt = 0x5EC7105Bu;

        /// <summary>
        /// Short-lock stage (ShortLockStageConfig): main-lock guides thinned to LockCount, each kept root regrown as a
        /// lock. Hairline-row guides are regrown along the same sweep field unless KeepRow is set. Fade-zone guides and
        /// the order of everything kept are unchanged. Mirrors generateShortLocks.
        /// </summary>
        public static List<CompiledGuideCurve> GenerateShortLocks(
            HairPresetV2 preset, in ScalpSurfaceConfig surfaceIn, List<CompiledGuideCurve> guides)
        {
            ScalpSurfaceConfig surface = surfaceIn;
            if (!ShortLocksOn(preset)) return new List<CompiledGuideCurve>(guides);
            ShortLockStageConfig sl = preset.ShortLocks;
            double threshold = preset.RibbonStyle.LengthLayerThreshold;
            bool IsMain(CompiledGuideCurve g) => !g.IsHairlineRow && g.TargetLength >= threshold && g.Points.Length >= 2;
            var mainIdx = new List<int>();
            for (int i = 0; i < guides.Count; i++) if (IsMain(guides[i])) mainIdx.Add(i);
            bool sweepRow = !sl.KeepRow;
            bool anyRow = false;
            if (sweepRow) foreach (CompiledGuideCurve g in guides) if (g.IsHairlineRow && g.Points.Length >= 2) { anyRow = true; break; }
            if (mainIdx.Count == 0 && !anyRow) return new List<CompiledGuideCurve>(guides);
            var keep = new HashSet<int>();
            if (mainIdx.Count > 0)
            {
                var positions = new Vector3d[mainIdx.Count];
                var radii = new double[mainIdx.Count];
                for (int k = 0; k < mainIdx.Count; k++) { positions[k] = guides[mainIdx[k]].Points[0]; radii[k] = guides[mainIdx[k]].RootRadius; }
                int lockCount = (int)Math.Min(Math.Floor(sl.LockCount), int.MaxValue);
                bool[] alive = ThinAlive(positions, radii, lockCount);
                for (int k = 0; k < mainIdx.Count; k++) if (alive[k]) keep.Add(mainIdx[k]);
            }
            // A lock covers the scalp of the guides it replaces: its blue-noise radius grows by sqrt(area share).
            double areaShare = keep.Count > 0 ? (double)mainIdx.Count / keep.Count : 1.0;
            double radiusScale = Math.Sqrt(areaShare);

            int segs = Math.Max(2, preset.GuideGeneration.SegmentsPerGuide);
            var rng = new DeterministicRng(preset.Seed ^ k_ShortLockSeedSalt);
            // Omitted lift and sweep fields use their zero-valued struct defaults.
            Vector3d whorl = AetherStrandScalpFields.EvalScalpSurface(sl.Sweep.U, sl.Sweep.V, surface).Position;
            double turn = sl.Sweep.TurnDeg * Math.PI / 180.0;
            double lengthScale = sl.LengthScale > 0.0 ? sl.LengthScale : 1.0;
            double bend = Mathd.Clamp01(sl.Lift.Bend);
            var output = new List<CompiledGuideCurve>(guides.Count);
            int dropped = 0;

            void Emit(CompiledGuideCurve curve)
            {
                output.Add(dropped > 0 ? curve.WithAdditionalChildRngSkip(dropped) : curve);
                dropped = 0;
            }

            for (int gi = 0; gi < guides.Count; gi++)
            {
                CompiledGuideCurve g = guides[gi];
                bool isRow = sweepRow && g.IsHairlineRow && g.Points.Length >= 2;
                if (!IsMain(g) && !isRow)
                {
                    Emit(g);
                    continue;
                }
                if (!isRow && !keep.Contains(gi))
                {
                    dropped++;
                    continue;
                }
                double rYaw = rng.NextDouble();
                double rPitch = rng.NextDouble();
                double seed = isRow ? g.Seed : rng.NextDouble();
                ScalpSurfacePoint sp = AetherStrandScalpFields.EvalScalpSurface(g.RootUv.x, g.RootUv.y, surface);
                Vector3d n0 = sp.Normal;
                // Outward from the whorl in the root's tangent plane (the guide's first segment at the whorl itself).
                Vector3d r = g.Points[0] - whorl;
                r = r - n0 * Vector3d.Dot(r, n0);
                if (r.Length < 1e-6)
                {
                    r = g.Points[1] - g.Points[0];
                    r = r - n0 * Vector3d.Dot(r, n0);
                }
                if (r.Length < 1e-6) r = sp.TangentV;
                r = ShortLockNormalize(r);
                double yaw = turn + (rYaw - 0.5) * 2.0 * sl.JitterDeg * Math.PI / 180.0;
                r = ShortLockNormalize(r * Math.Cos(yaw) + Vector3d.Cross(n0, r) * Math.Sin(yaw));
                // Region by root and sweep: the front of the head with a sweep not running back = fringe (the forehead
                // included, where the sweep runs down it); the back of the head sweeping down = nape; the rest = crown.
                double halfAngle = sl.Lift.FringeHalfAngle;
                double aroundDeg = Math.Atan2(Math.Abs(n0.x), n0.z) * 180.0 / Math.PI;
                double wFringe = Smoothstep(0.25, 0.6, n0.z) * Smoothstep(-0.2, 0.3, r.z)
                    * (halfAngle > 0.0 ? 1.0 - Smoothstep(halfAngle, halfAngle + 20.0, aroundDeg) : 1.0);
                double wNape = Smoothstep(0.2, 0.8, -r.y) * Smoothstep(0.1, 0.4, -n0.z) * (1.0 - wFringe);
                double pitchDeg = sl.Lift.Fringe * wFringe + sl.Lift.Nape * wNape + sl.Lift.Crown * (1.0 - wFringe - wNape)
                    + (rPitch - 0.5) * sl.JitterDeg;
                double pitch0 = pitchDeg * Math.PI / 180.0;
                // Shell height for this root (blended like lift); <= 0 = no shell.
                double shellH = sl.Height.Fringe * wFringe + sl.Height.Nape * wNape + sl.Height.Crown * (1.0 - wFringe - wNape);
                // A row guide keeps its own length (LengthScale sizes the locks).
                double ds = ArcLength(g.Points) * (isRow ? 1.0 : lengthScale) / segs;

                var points = new Vector3d[segs + 1];
                Vector3d curr = g.Points[0];
                points[0] = curr;
                for (int s = 1; s <= segs; s++)
                {
                    double t = (double)(s - 1) / (segs - 1);
                    Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(curr, surface);
                    ScalpSurfacePoint here = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface);
                    Vector3d n = here.Normal;
                    // The sweep carried along: the root direction laid into the local tangent plane.
                    Vector3d rl = r - n * Vector3d.Dot(r, n);
                    if (sl.Sweep.UseScalpFlow)
                    {
                        ScalpFieldSample field = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, uv.x, uv.y);
                        Vector3d flow = here.TangentU * field.FlowX + here.TangentV * field.FlowY;
                        if (flow.Length > 1e-6)
                            rl = flow * Math.Cos(yaw) + Vector3d.Cross(n, flow) * Math.Sin(yaw);
                    }
                    bool laid = rl.Length > 1e-6;
                    rl = laid ? ShortLockNormalize(rl) : r;
                    double pitch = pitch0 * (1.0 - bend * t);
                    if (shellH > 0.0)
                    {
                        // Height above the scalp along its normal: full pitch below half the shell height, zero at it,
                        // and back down (at most half the pitch) above it.
                        double h = Vector3d.Dot(curr - here.Position, n);
                        pitch *= Math.Max(-0.5, Math.Min(1.0, (shellH - h) / (0.5 * shellH)));
                    }
                    Vector3d dir = rl * Math.Cos(pitch) + n * Math.Sin(pitch);
                    // The sweep runs along the local normal here (rl is not in the tangent plane): keep the step at ds.
                    if (!laid) dir = ShortLockNormalize(dir);
                    curr = curr + dir * ds;
                    points[s] = curr;
                }
                if (isRow)
                {
                    Emit(g.WithSweptRow(n0, points));
                    continue;
                }
                // The ledge is the undercut's edge: a fringe lock runs on over the hairline (allowance / (1 - wFringe)).
                if (sl.HasLedge && sl.Ledge >= 0.0 && wFringe < 1.0)
                    points = EndLockAtLedge(preset, surface, points, sl.Ledge / (1.0 - wFringe), ds);
                Emit(new CompiledGuideCurve
                {
                    RootUv = g.RootUv,
                    RootScalpNormal = n0,
                    Seed = seed,
                    TargetLength = g.TargetLength,
                    ClumpDensity = g.ClumpDensity,
                    RootRadius = g.RootRadius * radiusScale,
                    ParentIndex = -1,
                    IsShortLock = true,
                    AreaShare = areaShare,
                    Points = points,
                });
            }
            return output;
        }

        /// <summary>Shortens a lock at the first outside sample, with a minimum cut of one nominal step.</summary>
        private static Vector3d[] EndLockAtLedge(
            HairPresetV2 preset, in ScalpSurfaceConfig surface, Vector3d[] points, double ledge, double minStep)
        {
            double arc = 0.0;
            double total = ArcLength(points);
            double threshold = preset.RibbonStyle.LengthLayerThreshold;
            for (int i = 1; i < points.Length; i++)
            {
                if (!PointInMainZone(preset, points[i], surface, threshold))
                {
                    double cut = Math.Max(arc + ledge, minStep);
                    return cut < total ? ResamplePolyline(ArcPrefix(points, cut), points.Length) : points;
                }
                arc += Vector3d.Distance(points[i - 1], points[i]);
            }
            return points;
        }

        /// <summary>normalize3 in universalCompiler.ts (+Y below 1e-8).</summary>
        private static Vector3d ShortLockNormalize(Vector3d v) => v.Normalized;

        /// <summary>Child strands of a lock lie under it: every point past the root sinks by sink along the head SDF
        /// gradient, ramped in over the first fifth. Mirrors sinkUnderLock.</summary>
        private static Vector3d[] SinkUnderLock(Vector3d[] points, in HeadSdfConfig headSdf, double sink)
        {
            int n = points.Length;
            var output = new Vector3d[n];
            for (int i = 0; i < n; i++)
            {
                if (i == 0) { output[i] = points[i]; continue; }
                double w = Math.Min(1.0, i / Math.Max(1.0, 0.2 * (n - 1)));
                Vector3d gr = AetherStrandHeadSdf.Eval(points[i], headSdf, k_LayerStackGradientEps).Gradient;
                output[i] = points[i] - gr * sink * w;
            }
            return output;
        }

        /// <summary>
        /// Step 3b: child cards per guide (AET-27 coverage). Runs after the modifier stack, so children
        /// inherit the final guide shape, and before the shell clamp and SDF push-out, so they get the
        /// same robustness. Uses its own RNG stream, so guides are identical with or without children.
        /// Every child draws 4 numbers whether or not its root is accepted, so one rejection never
        /// shifts the others.
        /// </summary>
        public static List<CompiledGuideCurve> GenerateChildCards(
            HairPresetV2 preset,
            in ScalpSurfaceConfig surfaceIn,
            List<CompiledGuideCurve> guides,
            Func<Vector3d[], Vector3d[]> preparePoints = null)
        {
            Func<Vector3d[], CompiledGuideCurve, Vector3d[]> prepareForParent = null;
            if (preparePoints != null)
                prepareForParent = (points, _) => preparePoints(points);
            return GenerateChildCards(preset, surfaceIn, guides, prepareForParent);
        }

        private static List<CompiledGuideCurve> GenerateChildCards(
            HairPresetV2 preset,
            in ScalpSurfaceConfig surfaceIn,
            List<CompiledGuideCurve> guides,
            Func<Vector3d[], CompiledGuideCurve, Vector3d[]> preparePoints)
        {
            ScalpSurfaceConfig surface = surfaceIn;
            ChildCardConfig cfg = preset.ChildCards;
            var children = new List<CompiledGuideCurve>();
            if (cfg.MainCount <= 0 && cfg.FadeCount <= 0) return children;

            var rng = new DeterministicRng(preset.Seed ^ 0xC417D5EDu);
            double threshold = preset.RibbonStyle.LengthLayerThreshold;
            double tipClump = Mathd.Clamp01(cfg.TipClump);
            double jitter = Mathd.Clamp01(cfg.LengthJitter);
            double rootOffset = preset.GuideGeneration.RootOffset;
            HairlineRowConfig row = ResolveHairlineRow(preset.GuideGeneration);
            double clean = LockCleanShare(preset);

            for (int gi = 0; gi < guides.Count; gi++)
            {
                CompiledGuideCurve g = guides[gi];
                int n = g.Points.Length;
                // Each dropped main guide would have consumed four draws per child slot.
                long skippedDraws = (long)g.ChildRngSkip * Math.Max(0, cfg.MainCount) * 4;
                for (long k = 0; k < skippedDraws; k++) rng.NextDouble();

                // Clean locks: a main-lock guide keeps only the unmerged share of its children (its card widens instead).
                // Every slot still draws its 4 numbers, so merging never shifts the roots of later children (fade ones included).
                // Floor(x + 0.5) matches JavaScript Math.round (Math.Round would round half to even).
                int slots = g.TargetLength < threshold ? cfg.FadeCount : g.AuthoredGuide != null ? (int)Math.Floor(cfg.MainCount * g.AuthoredGuide.Strands + 0.5) : cfg.MainCount;
                int count = g.TargetLength < threshold ? cfg.FadeCount : (int)Math.Floor(slots * (1.0 - clean) + 0.5);
                if (slots <= 0 || n < 2) continue;

                ScalpSurfacePoint gsp = AetherStrandScalpFields.EvalScalpSurface(g.RootUv.x, g.RootUv.y, surface);
                double phase = g.Seed * 2.0 * Math.PI;
                bool parentFade = g.TargetLength < threshold;
                double parentArc = ArcLength(g.Points);

                for (int k = 0; k < slots; k++)
                {
                    double rAngle = rng.NextDouble();
                    double rDist = rng.NextDouble();
                    double rLen = rng.NextDouble();
                    double childSeed = rng.NextDouble();
                    if (k >= count) continue; // merged into the guide's card

                    // Evenly spread around the guide (jitter within +/-40% of a slot); distance area-uniform
                    // over an annulus from 0.5 to 1 x Spread x radius, so children do not stack on the guide.
                    double ang = phase + 2.0 * Math.PI * (k + 0.5 + (rAngle - 0.5) * 0.8) / count;
                    double dist = cfg.Spread * g.RootRadius * Math.Sqrt(0.25 + 0.75 * rDist);
                    Vector3d cand = gsp.Position + gsp.TangentU * (Math.Cos(ang) * dist) + gsp.TangentV * (Math.Sin(ang) * dist);
                    Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(cand, surface);
                    double childMask = RootMask(preset, uv.x, uv.y);
                    if (childMask < 0.0) continue;
                    // A child takes its parent's layer and width, so it must not root across the main-lock / fade
                    // boundary: that would start a full-width lock inside the authored fade (or a fade cap among
                    // the locks).
                    double childFieldLength = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, uv.x, uv.y).Length;
                    if (g.IsHairlineRow && row != null && (childMask < row.Mask ||
                        !HairlineAllowsRoot(uv.x, childFieldLength, preset.RibbonStyle, row))) continue;
                    if ((childFieldLength < threshold) != parentFade) continue;

                    ScalpSurfacePoint csp = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface);
                    Vector3d childRoot = csp.Position + csp.Normal * rootOffset;

                    // Rigid copy of the guide shape at the child root, turned by the minimal rotation from the
                    // guide's scalp normal to the child's (guide interpolation in the local scalp frame), then
                    // blended toward the guide itself toward the tip (smoothstep: no kink at either end).
                    // A rigid copy keeps the guide's own bends, so it cannot fold; carrying the offset along the
                    // guide's Bishop frames did fold (133 deg) where a short kinked guide turned faster than
                    // its segment length allows for a root offset of several segments.
                    Vector3d[] copy = RigidCopyAtRoot(g, childRoot, csp.Normal, out double maxOffset);

                    // Convergence must not turn the child back on itself. Along the strand the child moves at
                    // about g' - w' * d (g' = guide arc per unit t, d = child-to-guide offset, w' <= 1.5 x clump
                    // for smoothstep), so a root offset large against a short guide reverses it. Cap the clump
                    // per child so w' * |d| stays at or below half the guide's arc rate.
                    double clump = maxOffset > 1e-8 ? Math.Min(tipClump, parentArc / (3.0 * maxOffset)) : tipClump;
                    var pts = new Vector3d[n];
                    for (int i = 0; i < n; i++)
                    {
                        double t = (double)i / (n - 1);
                        pts[i] = Vector3d.Lerp(copy[i], g.Points[i], clump * Smoothstep(0.0, 1.0, t));
                    }

                    children.Add(new CompiledGuideCurve
                    {
                        RootUv = uv,
                        RootScalpNormal = csp.Normal,
                        Seed = childSeed,
                        TargetLength = g.TargetLength, // keeps the parent's layer
                        ClumpDensity = g.ClumpDensity,
                        RootRadius = g.RootRadius,
                        ParentIndex = gi,
                    UsesGuidePath = g.UsesGuidePath,
                        // Length jitter is a share of the parent's arc length; the blended child can be
                        // longer than its parent, so trim to an absolute target.
                        Points = TrimToArcLength(preparePoints != null ? preparePoints(pts, g) : pts, parentArc * (1.0 - jitter * rLen))
                    });
                }
            }
            return children;
        }

        /// <summary>The first `target` of a polyline's arc length (all of it when shorter): its points up to that
        /// arc position plus the interpolated end point, so the cut follows the curve itself. Point count varies;
        /// callers resample. (TrimToArcLength scales about the root, which suits a lifted child but sinks a curve
        /// that hugs the head: the scaled chord dips under it.)</summary>
        private static List<Vector3d> ArcPrefix(Vector3d[] pts, double target)
        {
            var outPts = new List<Vector3d>(pts.Length) { pts[0] };
            double acc = 0.0;
            for (int i = 1; i < pts.Length; i++)
            {
                double sl = Vector3d.Distance(pts[i - 1], pts[i]);
                if (acc + sl >= target)
                {
                    double a = sl > 1e-12 ? Mathd.Clamp01((target - acc) / sl) : 0.0;
                    outPts.Add(Vector3d.Lerp(pts[i - 1], pts[i], a));
                    return outPts;
                }
                outPts.Add(pts[i]);
                acc += sl;
            }
            return outPts;
        }

        /// <summary>Iterations that lay an InnerMass point onto the head SDF (one linear step falls short where
        /// the SDF is not a true distance: smooth unions, ellipsoids).</summary>
        private const int InnerMassLayIterations = 4;
        /// <summary>Laid InnerMass points sit this far (preset units, 1e-4 = 0.034 mm on Tobin) outside the
        /// push-out margin, giving both compilers clearance when the laid points are pushed again.</summary>
        private const double InnerMassLayClearance = 1e-4;
        /// <summary>Central-difference step for the laying gradient. Laying moves a point up to the full lift
        /// height along the gradient, amplifying any error in the gradient direction.</summary>
        public const double InnerMassLayGradientEps = 1e-3;
        /// <summary>Bisection steps that find where an InnerMass card leaves the main-lock zone.</summary>
        private const int InnerMassEdgeSteps = 12;
        /// <summary>An InnerMass card cut shorter than this share of its intended length is dropped: a stub that
        /// short has near-zero segments and no stable frame.</summary>
        private const double InnerMassMinShare = 0.1;

        private static bool InMainZone(HairPresetV2 preset, double u, double v, double threshold)
        {
            return RootMask(preset, u, v) >= 0.0
                && AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, u, v).Length >= threshold;
        }

        private const double k_LayerStackGradientEps = 1e-3;

        /// <summary>Layer stacking (LayerStackConfig): the points moved out, or the input itself when it is off.
        /// Mirrors applyLayerStack in universalCompiler.ts.</summary>
        public static Vector3d[] ApplyLayerStack(
            HairPresetV2 preset, in ScalpSurfaceConfig surface, in HeadSdfConfig headSdf, Vector3d[] points)
        {
            LayerStackConfig cfg = preset.GuideGeneration.LayerStack;
            if (!(cfg.PerArc > 0.0) || points == null || points.Length < 2) return points;
            double cap = Math.Max(0.0, cfg.Max);
            var output = new Vector3d[points.Length];
            output[0] = points[0];
            double arc = 0.0;
            for (int i = 1; i < points.Length; i++)
            {
                Vector3d a = points[i - 1];
                Vector3d b = points[i];
                Vector2d uv = AetherStrandScalpFields.WorldToScalpUv((a + b) * 0.5, surface);
                if (RootMask(preset, uv.x, uv.y) >= 0.0) arc += Vector3d.Distance(a, b);
                double sink = i < 2 ? 0.0 : cap - Math.Min(cap, cfg.PerArc * arc);
                Vector3d n = AetherStrandHeadSdf.Eval(b, headSdf, k_LayerStackGradientEps).Gradient;
                output[i] = b - n * sink;
            }
            return output;
        }

        private static bool PointInMainZone(HairPresetV2 preset, Vector3d p, in ScalpSurfaceConfig surface, double threshold)
        {
            Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(p, surface);
            return InMainZone(preset, uv.x, uv.y, threshold);
        }

        /// <summary>Bisection steps that find how far an InnerMass ribbon edge may reach sideways before it
        /// leaves the main-lock zone. 20 steps put the edge within half width / 2^20 (about 3e-8 web),
        /// below the precision of the packed vertex position.</summary>
        private const int InnerMassSideSteps = 20;

        /// <summary>Outward probe spacing (preset units) when searching sideways for the first zone exit. 1e-3 is
        /// 0.34 mm on Tobin, under one pixel of the coverage gate's camera (about 0.45 mm), so a fade strip the
        /// march can step over is too narrow to show. Testing only the full-width endpoint skipped strips the
        /// edge re-enters past. Probes sit at fixed distances from the centre line (not a share of the width), so
        /// a small width change only adds or drops the last probe and the cap moves continuously.</summary>
        private const double InnerMassSideMarch = 1e-3;

        /// <summary>Fine probes per side: 256 x 1e-3 = 0.256 web (87 mm on Tobin), 7x the shipped InnerMass half
        /// width (0.036). Past that, probes grow geometrically so work stays logarithmic in width.</summary>
        private const int InnerMassSideFine = 256;

        /// <summary>Each coarse probe is 5 % further out (1.1 web in 30 more probes). A plain multiply, so TS and
        /// C# hit the same distances bit for bit.</summary>
        private const double InnerMassSideGrowth = 1.05;

        /// <summary>
        /// Largest full width an InnerMass ribbon may have at each point so both edges (point +- binormal *
        /// width / 2) stay in the main-lock zone. The binormals are the meshed frames', so the cap holds for
        /// the emitted vertices. Each side probes outward at fixed distances, then the full half width, to the
        /// first sample outside the zone, then bisects between it and the last sample inside.
        /// </summary>
        private static double[] InnerMassWidthCaps(
            HairPresetV2 preset, in ScalpSurfaceConfig surface, Vector3d[] points, RibbonFrame[] frames, double maxWidth)
        {
            double threshold = preset.RibbonStyle.LengthLayerThreshold;
            double half = 0.5 * maxWidth;
            var caps = new double[points.Length];
            for (int i = 0; i < points.Length; i++)
            {
                Vector3d p = points[i];
                double reach = half;
                for (int side = 0; side < 2; side++)
                {
                    Vector3d b = frames[i].Binormal * (side == 0 ? 1.0 : -1.0);
                    double lo = 0.0, hi = -1.0, t = 0.0;
                    for (int k = 1; ; k++)
                    {
                        t = k <= InnerMassSideFine ? k * InnerMassSideMarch : t * InnerMassSideGrowth;
                        if (t >= half) break;
                        if (!PointInMainZone(preset, p + b * t, surface, threshold))
                        {
                            hi = t;
                            break;
                        }
                        lo = t;
                    }
                    if (hi < 0.0)
                    {
                        if (PointInMainZone(preset, p + b * half, surface, threshold)) continue;
                        hi = half;
                    }
                    for (int it = 0; it < InnerMassSideSteps; it++)
                    {
                        double mid = 0.5 * (lo + hi);
                        if (PointInMainZone(preset, p + b * mid, surface, threshold)) lo = mid;
                        else hi = mid;
                    }
                    reach = Math.Min(reach, lo);
                }
                caps[i] = 2.0 * reach;
            }
            return caps;
        }

        /// <summary>Golden angle (radians): successive sunflower-spiral roots over a short lock's disc.</summary>
        private static readonly double k_InnerMassGoldenAngle = Math.PI * (3.0 - Math.Sqrt(5.0));
        /// <summary>Cap on one short lock's InnerMass cards (keeps the int count from overflowing).</summary>
        private const double k_InnerMassMaxPerLock = 65536.0;

        /// <summary>
        /// Step 3c: InnerMass under-layer (see InnerMassConfig). Deterministic without an RNG: roots sit
        /// evenly around each main-lock guide, starting opposite its phase so they fall between children.
        /// </summary>
        public static List<CompiledGuideCurve> GenerateInnerMassCards(
            HairPresetV2 preset,
            in ScalpSurfaceConfig surfaceIn,
            in HeadSdfConfig headSdfIn,
            List<CompiledGuideCurve> guides)
        {
            ScalpSurfaceConfig surface = surfaceIn;
            HeadSdfConfig headSdf = headSdfIn;
            InnerMassConfig cfg = preset.InnerMass;
            var outCards = new List<CompiledGuideCurve>();
            if (cfg.PerGuide <= 0) return outCards;

            double threshold = preset.RibbonStyle.LengthLayerThreshold;
            double rootOffset = preset.GuideGeneration.RootOffset;
            double height = preset.GuideGeneration.SdfMargin + InnerMassLayClearance;
            double lengthScale = Math.Max(cfg.LengthScale, 0.0);

            for (int gi = 0; gi < guides.Count; gi++)
            {
                CompiledGuideCurve g = guides[gi];
                int n = g.Points.Length;
                // Only the regular clumps own the InnerMass layer. Boundary guides add contour coverage.
                if (g.IsHairlineRow || g.TargetLength < threshold || n < 2) continue;

                ScalpSurfacePoint gsp = AetherStrandScalpFields.EvalScalpSurface(g.RootUv.x, g.RootUv.y, surface);
                // Budget from the meshed guide shape; short locks bypass the shell clamp.
                double parentArc = ArcLength(g.IsShortLock ? g.Points : AetherStrandScalpFields.ClampSplineToGuideShell(
                    g.Points, surface, preset.GuideShell, out int _, true));
                double want = lengthScale * parentArc;
                if (want <= 1e-9) continue;

                // A short lock lays the under-layer of every guide it replaced: PerGuide x its area share, over its root disc.
                double share = g.IsShortLock && g.AreaShare > 1.0 ? g.AreaShare : 1.0;
                int count = share > 1.0
                    ? Math.Max(cfg.PerGuide, (int)Math.Min(Math.Floor(cfg.PerGuide * share + 0.5), k_InnerMassMaxPerLock))
                    : cfg.PerGuide;
                for (int k = 0; k < count; k++)
                {
                    // Over a lock's disc: a sunflower spiral (even area per root, centre included).
                    double ang = share > 1.0
                        ? g.Seed * 2.0 * Math.PI + Math.PI + k * k_InnerMassGoldenAngle
                        : g.Seed * 2.0 * Math.PI + Math.PI + 2.0 * Math.PI * k / cfg.PerGuide;
                    double dist = share > 1.0 ? cfg.Spread * g.RootRadius * Math.Sqrt((k + 0.5) / count) : cfg.Spread * g.RootRadius;
                    Vector3d cand = gsp.Position + gsp.TangentU * (Math.Cos(ang) * dist) + gsp.TangentV * (Math.Sin(ang) * dist);
                    Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(cand, surface);
                    if (!InMainZone(preset, uv.x, uv.y, threshold)) continue;

                    ScalpSurfacePoint csp = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface);
                    Vector3d root = csp.Position + csp.Normal * rootOffset;
                    Vector3d[] laid = RigidCopyAtRoot(g, root, csp.Normal, out _);

                    // Lay the copy onto the head at the push-out margin: same flow, no lift.
                    for (int i = 0; i < n; i++)
                    {
                        Vector3d p = laid[i];
                        for (int it = 0; it < InnerMassLayIterations; it++)
                        {
                            SdfSample sm = AetherStrandHeadSdf.Eval(p, headSdf, InnerMassLayGradientEps);
                            p -= sm.Gradient * (sm.Distance - height);
                        }
                        laid[i] = p;
                    }

                    // Stop at the main-lock zone edge (hairline, fade boundary): bisect the first segment that
                    // leaves it.
                    double limit = ArcLength(laid);
                    double acc = 0.0;
                    for (int i = 1; i < n; i++)
                    {
                        Vector3d a = laid[i - 1], b = laid[i];
                        double segLen = Vector3d.Distance(a, b);
                        if (!PointInMainZone(preset, b, surface, threshold))
                        {
                            double lo = 0.0, hi = 1.0;
                            for (int it = 0; it < InnerMassEdgeSteps; it++)
                            {
                                double t = 0.5 * (lo + hi);
                                if (PointInMainZone(preset, a + (b - a) * t, surface, threshold)) lo = t;
                                else hi = t;
                            }
                            limit = acc + segLen * lo;
                            break;
                        }
                        acc += segLen;
                    }

                    double target = Math.Min(want, limit);
                    if (target < InnerMassMinShare * want) continue;

                    // Laying collapses the lifted part of the copy, so points bunch: cut to the target, then
                    // space the points evenly so every segment has a stable frame.
                    Vector3d[] points = ResamplePolyline(ArcPrefix(laid, target), n);
                    outCards.Add(new CompiledGuideCurve
                    {
                        RootUv = uv,
                        // Frames follow the surface the card lies on (the head SDF), not the scalp ellipsoid.
                        RootScalpNormal = AetherStrandHeadSdf.Eval(points[0], headSdf, InnerMassLayGradientEps).Gradient,
                        Seed = g.Seed,
                        TargetLength = g.TargetLength,
                        ClumpDensity = g.ClumpDensity,
                        RootRadius = g.RootRadius,
                        ParentIndex = gi,
                        Points = points
                    });
                }
            }
            return outCards;
        }

        /// <summary>
        /// End-to-end Universal Hair Compiler (AET-27 + AET-18).
        /// </summary>
        public static HairCompileResult Compile(HairPresetV2 preset) => Compile(preset, null);

        /// <summary>Compile and optionally observe the Bishop frames for each card in mesh order.</summary>
        public static HairCompileResult Compile(HairPresetV2 preset,
            Action<CompiledGuideCurve, IReadOnlyList<RibbonFrame>> onCardFrames)
            => Compile(preset, onCardFrames, false);

        /// <summary>Compile LOD0 once, then build four nested meshes from the same ribbon inputs.</summary>
        public static HairCompileResult CompileLods(HairPresetV2 preset,
            Action<CompiledGuideCurve, IReadOnlyList<RibbonFrame>> onCardFrames = null)
            => Compile(preset, onCardFrames, true);

        private static HairCompileResult Compile(HairPresetV2 preset,
            Action<CompiledGuideCurve, IReadOnlyList<RibbonFrame>> onCardFrames, bool buildLods)
        {
            ScalpSurfaceConfig surface = preset.UseCustomScalpSurface
                ? preset.ScalpSurface
                : ScalpSurfaceConfig.DefaultWebBust();
            HeadSdfConfig headSdf = preset.UseCustomHeadSdf
                ? preset.HeadSdf
                : HeadSdfConfig.DefaultWebBust();
            // Only the preset's explicit custom block can enable the runtime surface. JsonUtility
            // may construct omitted inline classes; runtime caches/flags never come from JSON.
            headSdf.RealHead = preset.UseCustomRealHead ? preset.RealHead : null;
            headSdf.ExactRealHead = false;
            headSdf.SolidRealHead = false;
            DomeNormalConfig domeNormals = preset.UseCustomDomeNormals
                ? preset.DomeNormals
                : DomeNormalConfig.Default();

            GuideGenerationConfig gen = preset.GuideGeneration;
            RibbonStyleConfig style = preset.RibbonStyle;

            // Steps 1 & 2: Root spawn + Flow/Length/Lift synthesis
            List<CompiledGuideCurve> guides = GenerateBaseGuides(preset, surface);

            // Step 3: Composable Modifier Stack
            ApplyModifierStack(guides, preset.Modifiers, preset.Seed);
            // Step 3a: short-lock stage (off = the same list). Locks are grown after the modifiers: a lock is a clump itself.
            LockGuidesConfig guideConfig = preset.UseLockGuides ? preset.LockGuides : null;
            if (preset.UseLockGuides && guideConfig == null) throw new ArgumentException("UseLockGuides requires LockGuides");
            bool shortLocksOn = guideConfig == null && ShortLocksOn(preset);
            if (guideConfig != null)
            {
                guides = guides.FindAll(g => g.IsHairlineRow || g.TargetLength < preset.RibbonStyle.LengthLayerThreshold);
                guides.AddRange(AetherStrandLockGuides.Create(preset, guideConfig, surface, headSdf));
            }
            if (shortLocksOn) guides = GenerateShortLocks(preset, surface, guides);
            if (guideConfig != null) AetherStrandLockGuides.InterpolateHairlineRows(guides, guideConfig, surface);

            // Step 3b: child cards per guide (coverage)
            // Clamp the full child before shortening so the shell cannot change the trim length.
            int shellClampedPoints = 0;
            List<CompiledGuideCurve> children = GenerateChildCards(preset, surface, guides, (points, parent) =>
            {
                // The lift sets a lock's height, not the guide shell, so its children skip the shell as the lock does.
                if (parent.IsStageShaped) return points;
                Vector3d[] clamped = AetherStrandScalpFields.ClampSplineToGuideShell(
                    points, surface, preset.GuideShell, out int count, true);
                shellClampedPoints += count;
                return clamped;
            });
            if (guideConfig != null)
            {
                AetherStrandLockGuides.InterpolateChildren(children, guides, guideConfig, preset.ChildCards.TipClump);
                ApplyModifierStack(children.FindAll(g => g.AuthoredGuide != null), preset.Modifiers, preset.Seed);
            }
            // Step 3c: InnerMass under-layer
            // InnerMass lies on the head: body capsules are collision only, never a lay surface.
            HeadSdfConfig layHeadSdf = headSdf;
            if (layHeadSdf.Body != null && layHeadSdf.Body.Length > 0) layHeadSdf.Body = null;
            List<CompiledGuideCurve> innerMass = GenerateInnerMassCards(preset, surface, layHeadSdf, guides);
            HairModifierConfig hemCut = null;
            if (preset.Modifiers != null)
                foreach (HairModifierConfig m in preset.Modifiers)
                    if (m != null && m.Type == "cut" && m.Enabled && m.PlaneAfterCollision && m.HasTipTrimPlaneY && hemCut == null) hemCut = m;
            var allCurves = new List<CompiledGuideCurve>(guides.Count + children.Count + innerMass.Count);
            allCurves.AddRange(guides);
            allCurves.AddRange(children);
            allCurves.AddRange(innerMass);
            int innerStart = guides.Count + children.Count;
            InnerMassConfig im = preset.InnerMass;
            double childWidth = preset.ChildCards.WidthScale > 0.0 ? preset.ChildCards.WidthScale : 1.0;
            double lockClean = LockCleanShare(preset);
            LockBodyConfig lockBody = preset.LockStage.Body;
            bool hasLockBody = lockBody.Overlap > 0.0;
            LockShadeConfig lockShade = preset.LockStage.Shade;
            bool hasLockShade = lockShade.RoundDeg > 0.0;
            ScalpFieldGrid2D sf = preset.ScalpFields;
            double[] tipGrid = style.TipTaperGrid != null && style.TipTaperGrid.Length == sf.Width * sf.Height ? style.TipTaperGrid : null;

            // Steps 4 & 5: Guide-Shell clamp + Analytical Head SDF push-out
            int sdfPushedPoints = 0;
            double minControlPointSdf = double.PositiveInfinity;
            double maxBishopNormalStepDeg = 0.0;

            var cards = new List<RibbonCardInput>(allCurves.Count);
            var meshedCurves = new List<CompiledGuideCurve>(allCurves.Count);

            Func<Vector3d, double> shellExcess = null;
            if (preset.GuideShell.ClampStrength > 0.0)
                shellExcess = p => AetherStrandScalpFields.ClampPointToGuideShell(p, surface, preset.GuideShell).Excess;
            for (int ci = 0; ci < allCurves.Count; ci++)
            {
                CompiledGuideCurve g = allCurves[ci];
                double curveMargin = gen.SdfMargin + (g.AuthoredGuide != null ? g.AuthoredGuide.Layer * guideConfig.LayerThickness : 0);
                bool isInner = ci >= innerStart;
                // Fade-cap thinning where the scalp paint carries the fade: dropped before the clamp and push-out.
                if (!CurveMeshesCard(style, g, isInner)) continue;
                // InnerMass lies flat on the scalp: flat section, frames fully aligned to the scalp normal. Fade caps
                // do the same when RibbonStyle.FadeLayFlat is set.
                bool layFlat = isInner || (style.FadeLayFlat && g.TargetLength < style.LengthLayerThreshold);
                double alignBias = layFlat ? 1.0 : style.ScalpAlignBias;
                // Guides are clamped here; children were clamped before their trim, and InnerMass lies on the
                // head, under the shell by construction.
                Vector3d[] shellPts = g.Points;
                bool isLock = g.IsShortLock;
                bool isLockChild = !isInner && g.ParentIndex >= 0 && guides[g.ParentIndex].IsShortLock;
                // Shaped by the short-lock stage (a lock, a swept row guide, or a child of either): the lift sets its height.
                bool stageShaped = !isInner && (g.IsStageShaped || (g.ParentIndex >= 0 && guides[g.ParentIndex].IsStageShaped));
                if (g.ParentIndex < 0 && !stageShaped)
                {
                    shellPts = AetherStrandScalpFields.ClampSplineToGuideShell(
                        g.Points, surface, preset.GuideShell, out int clampedCount, true);
                    shellClampedPoints += clampedCount;
                }

                for (int i = 0; i < shellPts.Length; i++)
                {
                    if (AetherStrandHeadSdf.EvalDistance(shellPts[i], headSdf) < curveMargin)
                        sdfPushedPoints++;
                }

                // InnerMass is the bottom layer: it lies on the head at its own clearance and does not stack.
                if (isLockChild && preset.ShortLocks.ChildSink > 0.0) shellPts = SinkUnderLock(shellPts, headSdf, preset.ShortLocks.ChildSink);
                if (!isInner && g.AuthoredGuide == null && !g.UsesGuidePath) shellPts = ApplyLayerStack(preset, surface, headSdf, shellPts);
                // InnerMass lies under the shell by construction, so the outer silhouette constraint must not
                // reroute it: the push only guards the margin.
                g.Points = AetherStrandHeadSdf.PushSplineOutside(
                    shellPts, headSdf, curveMargin, gen.SdfIterations, true, false,
                    isInner || stageShaped ? null : shellExcess, preset.GuideShell.ClampStrength, gen.BodySpreadTaper);
                if (hemCut != null && !isInner && g.AuthoredGuide == null) g.Points = TrimAtPlane(g.Points, hemCut.TipTrimPlaneY);
                if (headSdf.RealHead != null)
                    for (int i = 0; i < g.Points.Length; i++) g.Points[i] = AetherStrandHeadSdf.ProjectOutsideRealHead(g.Points[i], headSdf, curveMargin);

                var pointScalpNormals = new Vector3d[g.Points.Length];
                for (int i = 0; i < g.Points.Length; i++)
                {
                    double d = AetherStrandHeadSdf.EvalDistance(g.Points[i], headSdf);
                    if (d < minControlPointSdf) minControlPointSdf = d;
                    if (layFlat)
                    {
                        // Flat-laid frames (InnerMass, flat fade caps) follow the head SDF they are laid on, so a wide card does not tilt into
                        // the head where the SDF and the scalp ellipsoid differ.
                        pointScalpNormals[i] = AetherStrandHeadSdf.Eval(g.Points[i], layHeadSdf, InnerMassLayGradientEps).Gradient;
                    }
                    else
                    {
                        Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(g.Points[i], surface);
                        pointScalpNormals[i] = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface).Normal;
                    }
                }

                // Flat fade caps seed their frames from the head SDF at the root, like their other points (InnerMass
                // already carries an SDF root normal from generation); the ellipsoid normal would roll the first segment.
                Vector3d rootNormal = layFlat && !isInner ? pointScalpNormals[0] : g.RootScalpNormal;
                RibbonFrame[] frames = AetherStrandRibbonGeometry.ComputeBishopFrames(
                    g.Points, rootNormal, alignBias, pointScalpNormals);
                for (int i = 1; i < frames.Length; i++)
                {
                    double cosA = Math.Clamp(Vector3d.Dot(frames[i - 1].Normal, frames[i].Normal), -1.0, 1.0);
                    double deg = Math.Acos(cosA) * 180.0 / Math.PI;
                    if (deg > maxBishopNormalStepDeg) maxBishopNormalStepDeg = deg;
                }

                bool isFade = g.TargetLength < style.LengthLayerThreshold;
                double cardWidth = isFade ? style.BaseWidth * style.ShortWidthScale : style.BaseWidth;
                if (isInner) cardWidth = style.BaseWidth * im.WidthScale;
                else if (isLock) cardWidth = preset.ShortLocks.RootWidth;
                else if (isLockChild) cardWidth = preset.ShortLocks.RootWidth * childWidth;
                else if (g.ParentIndex >= 0) cardWidth *= childWidth;
                // Clean locks: a main-lock guide's card takes the width of the clump whose children were merged into it.
                else if (!isFade && lockClean > 0.0) cardWidth += lockClean * 2.0 * preset.ChildCards.Spread * g.RootRadius;
                // Lock bodies: a main lock is at least Overlap x its root spacing wide, so neighbouring locks overlap.
                // Hairline-row guides keep their own fine cards: they draw the soft hairline edge, not lock bodies.
                bool isMainLock = !isInner && !isFade && g.ParentIndex < 0 && !g.IsHairlineRow;
                if (isMainLock && hasLockBody) cardWidth = Math.Max(cardWidth, lockBody.Overlap * g.RootRadius);
                double[] pointWidthScale = null;
                if (g.AuthoredGuide != null)
                {
                    double maxWidth = Math.Max(g.AuthoredGuide.Width[0], Math.Max(g.AuthoredGuide.Width[1], g.AuthoredGuide.Width[2]));
                    cardWidth = maxWidth * (g.ParentIndex >= 0 ? childWidth : 1);
                    double[] arc = AetherStrandLockGuides.Arc(g.Points);pointWidthScale = new double[arc.Length];
                    for (int i = 0; i < arc.Length; i++) pointWidthScale[i] = AetherStrandLockGuides.Width(g.AuthoredGuide, arc[i] / Math.Max(arc[arc.Length - 1], 1e-12)) / maxWidth;
                }
                // Only children of lock-body guides draw from the strand tiles.
                bool strandChild = !isInner && !isFade && g.ParentIndex >= 0 && hasLockBody && lockBody.StrandChildren
                    && !guides[g.ParentIndex].IsHairlineRow;
                // InnerMass edges stay in the main-lock zone: the ribbon narrows where the zone edge is closer
                // than half its width (the centre line was already cut at the edge).
                double[] pointMaxWidth = isInner ? InnerMassWidthCaps(preset, surface, g.Points, frames, cardWidth) : null;

                meshedCurves.Add(g);
                cards.Add(new RibbonCardInput
                {
                    Points = g.Points,
                    RootScalpNormal = rootNormal,
                    PointScalpNormals = pointScalpNormals,
                    Width = cardWidth,
                    ArchRatio = layFlat ? 0.0 : g.AuthoredGuide != null ? g.AuthoredGuide.Thickness : style.ArchRatio,
                    RootTaper = g.AuthoredGuide != null || isLock ? 1.0 : style.RootTaper,
                    TipTaper = g.AuthoredGuide != null ? 1.0 : isLock ? Math.Max(0.0, 1.0 - Mathd.Clamp01(preset.ShortLocks.TipPoint))
                        : isInner && im.TipTaper > 0.0 ? im.TipTaper
                        : isFade && !isInner ? style.FadeTipTaper
                        : !isInner && tipGrid != null ? LockTipTaper(tipGrid, sf, g.ParentIndex >= 0 ? guides[g.ParentIndex].RootUv : g.RootUv)
                        : style.TipTaper,
                    TipTaperPower = isFade && !isInner ? style.FadeTipTaperPower : style.TipTaperPower,
                    BluntTip = g.AuthoredGuide != null ? g.AuthoredGuide.Tip.Shape == "blunt" : style.BluntTip,
                    ScalpAlignBias = alignBias,
                    CrossSection = layFlat ? CrossSectionType.Flat2 : style.CrossSection,
                    LayerId = isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : strandChild ? CardLayerId.StrandCards : CardLayerId.MainLocks,
                    RootUv = g.RootUv,
                    Seed = g.Seed,
                    // Lock shading: each main lock shades as one rounded body with its own highlight.
                    ShadeRoundDeg = isMainLock && hasLockShade ? lockShade.RoundDeg : 0.0,
                    ShadeDomeBlend = isMainLock && hasLockShade ? lockShade.DomeBlend : 0.0,
                    LockHighlight = isMainLock && hasLockShade ? Mathd.Clamp01(lockShade.Highlight) : 0.0,
                    LockCore = isMainLock && hasLockBody && lockBody.Core > 0.0 ? lockBody.Core : 0.0,
                    AtlasURange = new Vector2d(0.0, 1.0),
                    PointMaxWidth = pointMaxWidth,
                    PointWidthScale = pointWidthScale,
                    Frames = frames
                });
                onCardFrames?.Invoke(g, frames);
            }

            // Step 6: Bishop ribbon meshing (AET-25)
            CompiledHairMeshData mesh = AetherStrandRibbonGeometry.BuildRibbonMesh(cards, (card, first, count) =>
            {
                meshedCurves[card].MeshVertexStart = first;
                meshedCurves[card].MeshVertexCount = count;
            });

            // Step 7: Smooth-Dome dual normal transfer into UV2 (AET-26)
            AetherStrandHeadSdf.ConformMeshToRealHead(mesh, headSdf, gen.SdfMargin);
            if(headSdf.RealHead!=null)AetherStrandRibbonGeometry.OrientTriangles(mesh);
            AetherStrandDomeNormals.ApplySmoothDomeDualNormals(mesh, domeNormals);
            mesh.ShadeSource = null;
            mesh.ShadeBlend = null;

            // Step 8: Validation & metrics
            double minVertexSdf = double.PositiveInfinity;
            for (int i = 0; i < mesh.VertexCount; i++)
            {
                double d = AetherStrandHeadSdf.EvalDistance((Vector3d)mesh.Positions[i], headSdf);
                if (d < minVertexSdf) minVertexSdf = d;
            }

            AetherStrandMeshSchema.Validate(mesh, out List<string> errors);

            var result = new HairCompileResult
            {
                Mesh = mesh,
                Guides = guides,
                Children = children,
                InnerMass = innerMass,
                Stats = new CompilerStats
                {
                    GuideCount = guides.Count,
                    ChildCount = children.Count,
                    VertexCount = mesh.VertexCount,
                    TriangleCount = mesh.Indices.Length / 3,
                    ShellClampedPoints = shellClampedPoints,
                    SdfPushedPoints = sdfPushedPoints,
                    MinControlPointSdf = minControlPointSdf,
                    MinVertexSdf = minVertexSdf,
                    MaxBishopNormalStepDeg = maxBishopNormalStepDeg,
                    ValidationErrors = errors
                }
            };
            if (buildLods)
            {
                // The ribbon builder skips splines shorter than two points.
                cards.RemoveAll(card => card.Points == null || card.Points.Length < 2);
                BuildLods(result, cards, preset, surface, domeNormals, headSdf);
            }
            return result;
        }

        private static void BuildLods(HairCompileResult result, List<RibbonCardInput> cards,
            HairPresetV2 preset, in ScalpSurfaceConfig surface, in DomeNormalConfig domeNormals, in HeadSdfConfig headSdf)
        {
            var (ranks, levels) = AetherStrandCardLod.PlanCardLods(cards);
            result.LodRanks = ranks;
            result.Lods = new (CardLodLevel, CompiledHairMeshData)[levels.Length];
            result.Lods[0] = (levels[0], result.Mesh);
            for (int level = 1; level < levels.Length; level++)
            {
                CardLodLevel plan = levels[level];
                var survivors = new RibbonCardInput[plan.CardIndices.Length];
                for (int i = 0; i < survivors.Length; i++)
                {
                    RibbonCardInput card = cards[plan.CardIndices[i]];
                    double scale = plan.WidthScales[card.LayerId];
                    if (scale != 1)
                    {
                        // Keep the original arch depth and cap InnerMass width at the main-lock zone edge.
                        card.Width *= scale;
                        card.ArchRatio /= scale;
                        if (card.PointMaxWidth != null)
                            card.PointMaxWidth = InnerMassWidthCaps(preset, surface, card.Points, card.Frames, card.Width);
                    }
                    survivors[i] = card;
                }
                var mesh = AetherStrandRibbonGeometry.BuildRibbonMesh(survivors);
                AetherStrandHeadSdf.ConformMeshToRealHead(mesh, headSdf, preset.GuideGeneration.SdfMargin);
                if(headSdf.RealHead!=null)AetherStrandRibbonGeometry.OrientTriangles(mesh);
                AetherStrandDomeNormals.ApplySmoothDomeDualNormals(mesh, domeNormals);
                mesh.ShadeSource = null;
                mesh.ShadeBlend = null;
                result.Lods[level] = (plan, mesh);
            }
        }
    }
}

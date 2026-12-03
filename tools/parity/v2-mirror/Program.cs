using System.Text.Json;
using System.Text.Json.Serialization;
using AetherStrand.V2;

var jsonOptions = new JsonSerializerOptions
{
    IncludeFields = true,
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    PropertyNameCaseInsensitive = true,
    NumberHandling = JsonNumberHandling.AllowNamedFloatingPointLiterals
};

var preset = AetherStrandPresetV2Json.FromJson(File.ReadAllText(args[0]));
var fixtureInput = JsonSerializer.Deserialize<FixtureInput>(Console.In.ReadToEnd(), jsonOptions);
var cards = fixtureInput.Cards;
var surface = preset.UseCustomScalpSurface ? preset.ScalpSurface : ScalpSurfaceConfig.DefaultWebBust();
var roots = AetherStrandUniversalCompiler.SampleGuideRootsBridson(preset, surface);
var stageGuides = AetherStrandUniversalCompiler.GenerateBaseGuides(preset, surface);
var basePoints = stageGuides.SelectMany(guide => guide.Points).ToArray();
AetherStrandUniversalCompiler.ApplyModifierStack(stageGuides, preset.Modifiers, preset.Seed);
var modifiedPoints = stageGuides.SelectMany(guide => guide.Points).ToArray();
var shellPoints = stageGuides.SelectMany(guide => AetherStrandScalpFields.ClampSplineToGuideShell(
    guide.Points, surface, preset.GuideShell, out _, true));
var cardFrames = new List<IReadOnlyList<RibbonFrame>>();
var result = AetherStrandUniversalCompiler.CompileLods(preset, (_, frames) => cardFrames.Add(frames));
var ribbonStyle = preset.RibbonStyle;
ribbonStyle.FadeLayFlat = true;
preset.RibbonStyle = ribbonStyle;
var fadeLayFlat = AetherStrandUniversalCompiler.CompileLods(preset);

static object LodReport(HairCompileResult compile) => new
{
    ranks = compile.LodRanks,
    levels = compile.Lods.Select(lod =>
    {
        AetherStrandMeshSchema.Validate(lod.Mesh, out var validationErrors);
        return new { lod.Plan.KeepFraction, lod.Plan.CardIndices, lod.Plan.WidthScales, lod.Mesh, validationErrors };
    })
};

var fixtureMesh = AetherStrandRibbonGeometry.BuildRibbonMesh(cards);
AetherStrandDomeNormals.ApplySmoothDomeDualNormals(fixtureMesh, DomeNormalConfig.Default());
AetherStrandMeshSchema.Validate(fixtureMesh, out var fixtureErrors);
var head = HeadSdfConfig.DefaultWebBust();
var pushFixtures = new[]
{
    new PushFixture(new[] { new Vector3d(0.29, 0.415, -0.066), new Vector3d(0.249, 0.373, -0.021) }, 0.008, head),
    new PushFixture(new[] { new Vector3d(0.0485, 0.7257, -0.1268), new Vector3d(0.0408, 0.7098, -0.1359) }, 0.01, head),
    fixtureInput.NarrowCap
}.Select(input =>
{
    var points = AetherStrandHeadSdf.PushSplineOutside(input.Points, input.Head, input.Margin);
    return new { points, distance = AetherStrandHeadSdf.EvalDistance(points[1], input.Head) };
});
// Each runtime evaluates the same frozen input curves and head and shell configs.
var shellPush = fixtureInput.ShellPush.Select(input =>
{
    double Excess(Vector3d p) => AetherStrandScalpFields.ClampPointToGuideShell(p, input.Surface, input.Shell).Excess;
    return input.Margins.Select(margin =>
    {
        var points = AetherStrandHeadSdf.PushSplineOutside(input.Points, input.Head, margin, input.Iterations,
            true, false, Excess, input.Shell.ClampStrength);
        return new { points, distance = AetherStrandHeadSdf.EvalDistance(points[^1], input.Head), excess = Excess(points[^1]) };
    });
});
Console.WriteLine(JsonSerializer.Serialize(new
{
    roots,
    weightedArea = AetherStrandUniversalCompiler.EstimateWeightedScalpArea(preset, surface),
    basePoints,
    modifiedPoints,
    shellPoints,
    result.Guides,
    cardFrames,
    result.Stats,
    lods = LodReport(result),
    fadeLayFlatLods = LodReport(fadeLayFlat),
    fixture = new
    {
        frames = cards.Select(c => AetherStrandRibbonGeometry.ComputeBishopFrames(
            c.Points, c.RootScalpNormal, c.ScalpAlignBias ?? 0.18, c.PointScalpNormals)),
        mesh = fixtureMesh,
        push = pushFixtures,
        shellPush,
        realHeads = fixtureInput.RealHeads.Select(f => new { samples = f.Queries.Select(p => AetherStrandHeadSdf.Eval(p,f.Head)),
            projected = f.Queries.Select(p => AetherStrandHeadSdf.ProjectOutsideRealHead(p,f.Head,f.Margin)) }),
        cardWeights = fixtureInput.CardWeights.Select(input => AetherStrandUniversalCompiler.BlendCardBoneWeights(
            input.Layer, input.HeadBoneIndex, input.Bary, input.Triangle[0], input.Triangle[1], input.Triangle[2])),
        validationErrors = fixtureErrors
    }
}, jsonOptions));

sealed record FixtureInput(RibbonCardInput[] Cards, ShellPushFixture[] ShellPush, PushFixture NarrowCap,
    CardWeightFixture[] CardWeights, RealHeadFixture[] RealHeads);
sealed record RealHeadFixture(HeadSdfConfig Head, double Margin, Vector3d[] Queries);
sealed record CardWeightFixture(CardLayerId Layer, int HeadBoneIndex, Vector3d Bary, CardBoneInfluence[][] Triangle);
sealed record PushFixture(Vector3d[] Points, double Margin, HeadSdfConfig Head);
sealed record ShellPushFixture(Vector3d[] Points, HeadSdfConfig Head, ScalpSurfaceConfig Surface,
    GuideShellGrid Shell, int Iterations, double[] Margins);

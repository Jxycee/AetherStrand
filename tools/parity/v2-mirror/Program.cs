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
// Use one shared curve so upstream sampling drift cannot mask a shell branch change.
object ShellPushFixture(string shippedPath)
{
    var test = AetherStrandPresetV2Json.FromJson(File.ReadAllText(shippedPath));
    test.Seed = 99;
    var guides = AetherStrandUniversalCompiler.GenerateBaseGuides(test, test.ScalpSurface);
    AetherStrandUniversalCompiler.ApplyModifierStack(guides, test.Modifiers, test.Seed);
    var input = AetherStrandScalpFields.ClampSplineToGuideShell(guides[245].Points,
        test.ScalpSurface, test.GuideShell, out _, true);
    float Excess(Vector3 p) => AetherStrandScalpFields.ClampPointToGuideShell(p, test.ScalpSurface, test.GuideShell).Excess;
    var tips = new[] { 0.01f, 0.0100001f }.Select(m =>
        AetherStrandHeadSdf.PushSplineOutside(input, test.HeadSdf, m, 4, true, false, Excess)[^1]);
    return new { input, tips };
}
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
        shellPush = args.Length > 1 ? ShellPushFixture(args[1]) : null,
        validationErrors = fixtureErrors
    }
}, jsonOptions));

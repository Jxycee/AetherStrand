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
        validationErrors = fixtureErrors
    }
}, jsonOptions));

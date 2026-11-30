using System;
using System.Linq;
using AetherStrand.V2;
using UnityEngine;
using Binding = AetherStrand.V2.Editor.AetherStrandV2HeadBinding;
using HeadFit = AetherStrand.Editor.AetherStrandHeadFit;

static void Check(bool pass, string message)
{
    if (!pass) throw new InvalidOperationException(message);
}

static bool Near(float a, float b) => Math.Abs(a - b) < 1e-4f; // Tests use analytic values at unit scale.

static Binding.HeadSurface Surface(Vector3[] vertices, params int[] triangles) => new()
{
    RestVertices = vertices, Triangles = triangles, BoundsMin = -Vector3.one, BoundsMax = Vector3.one
};

static void RequireInvalidFit(Action action)
{
    try { action(); }
    catch (ArgumentException ex) when (ex.ParamName == "fit") { return; }
    throw new InvalidOperationException("Expected invalid fit rejection");
}

var aboveFace = new Vector3(0, 0.1f, 0);
var valid = new[] { new Vector3(-1, 0, -1), new Vector3(0, 0, 1), new Vector3(1, 0, -1) };
var degenerates = new (string name, Vector3[] vertices, int[] indices)[]
{
    ("tiny", new[] { aboveFace, aboveFace + Vector3.right * 1e-6f, aboveFace + Vector3.forward * 1e-6f }, new[] { 3, 4, 5 }),
    ("collinear", new[] { aboveFace - Vector3.right, aboveFace, aboveFace + Vector3.right }, new[] { 3, 4, 5 }),
    ("repeated index", new[] { aboveFace, aboveFace + Vector3.right }, new[] { 3, 4, 3 }),
    ("NaN", new[] { new Vector3(float.NaN, 0, 0), aboveFace, aboveFace + Vector3.right }, new[] { 3, 4, 5 })
};
foreach (var (name, vertices, indices) in degenerates)
{
    Vector3[] combined = valid.Concat(vertices).ToArray();
    var hit = Binding.Closest(Surface(combined, new[] { 0, 1, 2 }.Concat(indices).ToArray()), aboveFace);
    Check(hit.Triangle == 0 && Near(hit.SignedDistance, 0.1f), $"Invalid triangle won the {name} query");
    Check(Binding.Closest(Surface(combined, indices), aboveFace).Triangle == -1, $"All-{name} surface should have no hit");
}
Check(Binding.Closest(Surface(Array.Empty<Vector3>()), aboveFace).Triangle == -1, "Empty mesh should have no hit");
Console.WriteLine("PASS: tiny, collinear, repeated index, NaN, all-degenerate and empty mesh");

var crown = Surface(new[] { new Vector3(-1, 1, -1), new Vector3(-1, 1, 1),
    new Vector3(1, 1, -1), new Vector3(1, 1, 1) }, 0, 1, 2, 2, 1, 3);
Check(Binding.TryGetCrownWinding(crown, out float sign) && sign == 1, "Outward crown rejected");
crown.Triangles = new[] { 0, 2, 1, 2, 3, 1 };
Check(Binding.TryGetCrownWinding(crown, out sign) && sign == -1, "Flipped crown misoriented");
crown.WindingSign = sign;
Check(Near(Binding.Closest(crown, new Vector3(0, 1.1f, 0)).SignedDistance, 0.1f),
    "Flipped crown signed distance");
crown.Triangles = new[] { 0, 2, 1, 2, 1, 3 };
Check(!Binding.TryGetCrownWinding(crown, out _), "Accepted mixed winding");
crown.Triangles = new[] { 0, 0, 0 };
Check(!Binding.TryGetCrownWinding(crown, out _), "Accepted missing crown");
Console.WriteLine("PASS: outward, flipped, conflicting and missing crown winding");

var mesh = new CompiledHairMeshData(1, 3);
mesh.Positions[0] = Vector3.one;
mesh.Normals[0] = Vector3.up;
mesh.Tangents[0] = new Vector4(1, 0, 0, 1);
mesh.Indices = new[] { 0, 1, 2 };
foreach (float value in new[] { -1f, 0f, float.NaN, float.PositiveInfinity, float.NegativeInfinity, float.Epsilon })
{
    foreach (Vector3 scale in new[] { new Vector3(value, 1, 1), new Vector3(1, value, 1), new Vector3(1, 1, value) })
    {
        var fit = new HeadFit.Fit { scale = scale };
        RequireInvalidFit(() => Binding.WebToHead(fit, Vector3.one));
        RequireInvalidFit(() => Binding.FitMeshToHead(mesh, fit));
        RequireInvalidFit(() => Binding.LandmarkResiduals(fit));
    }
}
var badOffset = new HeadFit.Fit { scale = Vector3.one, offset = new Vector3(float.NaN, 0, 0) };
RequireInvalidFit(() => Binding.FitMeshToHead(mesh, badOffset));
Check(mesh.Positions[0].Equals(Vector3.one) && mesh.Indices.SequenceEqual(new[] { 0, 1, 2 }), "Invalid fit changed mesh");
var positive = new HeadFit.Fit { scale = new Vector3(2, 3, 4), offset = Vector3.one };
Binding.FitMeshToHead(mesh, positive);
Check(mesh.Positions[0].Equals(new Vector3(-1, 4, 5)) && mesh.Normals[0].Equals(Vector3.up) &&
    mesh.Tangents[0].Equals(new Vector4(-1, 0, 0, -1)) && mesh.Indices.SequenceEqual(new[] { 0, 2, 1 }),
    "Positive fit or X-mirror handedness failed");
var fitPoints = Enumerable.Range(0, 200).Select(i =>
    new Vector3(i % 2 == 0 ? -0.1f : 0.1f, i / 100 * 0.3f, i % 4 < 2 ? -0.1f : 0.1f)).ToArray();
Check(Binding.TryComputeFit(Surface(fitPoints), out var measured) && Near(measured.height, 0.3f) &&
    Near(measured.depth, 0.2f), "Neutral landmark fit");
Console.WriteLine("PASS: fit scales, handedness, rejection before mutation and neutral fit");

var concave = Surface(new[] { new Vector3(0, 0, -1), new Vector3(0, 0, 1), Vector3.right,
    new Vector3(0, 0, -1), Vector3.up, new Vector3(0, 0, 1) }, 0, 1, 2, 3, 4, 5);
var inside = new Vector3(-0.1f, 0, 0);
var edge = Binding.Closest(concave, inside);
Check(Near(edge.SignedDistance, -0.1f) && edge.Normal.x > 0.7f && edge.Normal.y > 0.7f, "Concave seam edge sign");
var corner = Binding.Closest(concave, new Vector3(-0.1f, 0, -1.1f));
Check(corner.SignedDistance < 0 && corner.Normal.x > 0.7f && corner.Normal.y > 0.7f, "Concave seam vertex sign");
Check(Near(Binding.Closest(concave, new Vector3(0.1f, 0.1f, 0)).SignedDistance, 0.1f), "Exterior face sign");
mesh.Positions[0] = inside;
Check(Binding.PushOutOfHead(concave, mesh, 0.01f) == 1 &&
    Binding.Closest(concave, mesh.Positions[0]).SignedDistance > 0, "Concave push-out stayed inside");
Console.WriteLine("PASS: concave edge and corner signs at a split seam, and local push-out");

var bindings = Binding.ProjectRoots(concave, new[] { inside }, out var stats);
Check(stats.Samples == 1 && Near(stats.MinDistanceMm, -100f) && Near(stats.MaxDistanceMm, -100f),
    "Negative-only range includes a phantom zero");
Binding.ProjectRoots(concave, Array.Empty<Vector3>(), out var emptyStats);
Check(emptyStats.Samples == 0 && float.IsFinite(emptyStats.MinDistanceMm) && float.IsFinite(emptyStats.MaxDistanceMm),
    "Empty root projections report a measurement or an infinite extremum");
Binding.ProjectRoots(Surface(Array.Empty<Vector3>()), new[] { inside }, out var invalidStats);
Check(invalidStats.Samples == 0 && invalidStats.InvalidBindings == 1, "Invalid projections counted as samples");
var captured = concave.RestVertices;
var neutral = captured.Select(p => p + Vector3.up * 0.005f).ToArray();
var posed = neutral.Select(p => p + Vector3.up * 0.002f).ToArray();
var offset = Binding.MeasurePoseOffset(concave, bindings, captured, neutral, "neutral offset");
var rootDrift = new System.Collections.Generic.List<(int Index, float Mm)>();
var drift = Binding.MeasurePoseOffset(concave, new[] { new Binding.RootBinding { Triangle = -1 }, bindings[0] },
    neutral, posed, "posed", rootDrift);
Check(offset.Samples == 1 && Near(offset.MaxMm, 5f) && drift.Samples == 1 && Near(drift.MeanMm, 2f),
    "Neutral offset and pose drift were not isolated");
Check(rootDrift.Count == 1 && rootDrift[0].Index == 1 && Near(rootDrift[0].Mm, 2f),
    "Root drift should retain source indices after skipped bindings");
Check(Binding.MeasurePoseOffset(concave, Array.Empty<Binding.RootBinding>(), captured, neutral, "empty").Samples == 0,
    "Empty drift reported a sample");
Console.WriteLine("PASS: empty and invalid reports, signed range, separated neutral offset and pose drift");

static BoneWeight1 Weight(int bone, float weight) => new() { boneIndex = bone, weight = weight };
var rigid = new[] { Weight(4, 1f) };
var mixed = Binding.MeasureTriangleBoneWeights(
    new[] { Weight(4, 0.75f), Weight(2, 0.25f) },
    new[] { Weight(4, 0.6f), Weight(7, 0.2f), Weight(2, 0.1f), Weight(3, 0.05f), Weight(5, 0.03f), Weight(6, 0.02f) },
    new[] { Weight(4, 0.95f), Weight(4, 0.05f), Weight(0, 0f) });
Check(mixed.Select(weight => weight.BoneIndex).SequenceEqual(new[] { 2, 3, 4, 5, 6, 7 }),
    "Triangle lost a positive influence or retained a zero-weight influence");
Check(Near(mixed[2].Min, 0.6f) && Near(mixed[2].Mean, (0.75f + 0.6f + 1f) / 3f),
    "Wrong head weight statistics on the mixed triangle");
Check(mixed[0].Min == 0f && Near(mixed[0].Mean, 0.35f / 3f) &&
    mixed[4].Min == 0f && Near(mixed[4].Mean, 0.02f / 3f) && Near(mixed.Sum(weight => weight.Mean), 1f),
    "Other bones must include zero weight at vertices they do not affect");
Check(Binding.MeasureTriangleBoneWeights(rigid, rigid, rigid).SequenceEqual(new[] { (4, 1f, 1f) }),
    "A fully head-weighted triangle should report one bone at full weight");
Console.WriteLine("PASS: triangle bone weights, sparse and overlapping influences, rigid head weights");

using System.Collections.Generic;
using NUnit.Framework;
using UnityEngine;
using Binding = AetherStrand.V2.Editor.AetherStrandV2HeadBinding;

namespace AetherStrand.V2.Editor.Tests
{
    public sealed class NeutralHeadBindingTests
    {
        [Test]
        public void NeutralSkinningFeedsBindingAndFit()
        {
            var character = new GameObject("Character");
            var mesh = new Mesh();
            try
            {
                Transform neck = Child(character.transform, "Neck");
                Transform head = Child(neck, "Head");
                Transform rendererObject = Child(character.transform, "Head mesh");
                var renderer = rendererObject.gameObject.AddComponent<SkinnedMeshRenderer>();
                renderer.bones = new[] { head, neck };
                renderer.rootBone = head;
                renderer.quality = SkinQuality.Bone2;
                BuildHeadMesh(mesh, rendererObject, head, neck);
                renderer.sharedMesh = mesh;

                // Once bind poses are captured, shift the neck but hold the head in place.
                neck.localPosition = new Vector3(0, -0.04f, 0);
                head.localPosition = new Vector3(0, 0.04f, 0);

                Binding.HeadSurface surface = Binding.BuildHeadSurface(character, head);
                Assert.That(surface, Is.Not.Null);
                Assert.That(surface.WindingSign, Is.EqualTo(1f));
                // Lower slab uses 25% neck weight. Its neutral Y is -0.1 + 0.25 * -0.04.
                Assert.That(surface.BoundsMin.y, Is.EqualTo(-0.11f).Within(1e-5f));
                Assert.That(Binding.TryComputeFit(surface, out var fit), Is.True);
                Assert.That(fit.height, Is.EqualTo(0.31f).Within(1e-5f));

                var bindings = Binding.ProjectRoots(surface, new[] { new Vector3(0, -0.11f, 0) }, out var projection);
                Assert.That(projection.Samples, Is.EqualTo(1));
                Assert.That(projection.MaxDistanceMm, Is.EqualTo(0f).Within(0.01f));
                var rotation = head.localRotation;
                var drift = Binding.MeasureRootDrift(surface, head, bindings, out var offset);
                Assert.That(offset.Samples, Is.EqualTo(1));
                Assert.That(offset.MaxMm, Is.EqualTo(0f).Within(0.01f));
                Assert.That(drift[drift.Count - 1].MaxMm, Is.GreaterThan(1f));
                Assert.That(head.localRotation, Is.EqualTo(rotation));
            }
            finally
            {
                Object.DestroyImmediate(character);
                Object.DestroyImmediate(mesh);
            }
        }

        [Test]
        public void FadeCardsInheritRootWeightsAcrossEveryVertex()
        {
            var character = new GameObject("Character");
            var skin = new Mesh();
            Mesh hairMesh = null;
            try
            {
                Transform neck = Child(character.transform, "Neck2");
                Transform head = Child(neck, "Head");
                var renderer = Child(character.transform, "Head mesh").gameObject.AddComponent<SkinnedMeshRenderer>();
                renderer.bones = new[] { head, neck };
                renderer.rootBone = head;
                renderer.quality = SkinQuality.Bone2;
                renderer.sharedMesh = skin;
                var vertices = new[]
                {
                    new Vector3(0, 0.05f, -0.07f), new Vector3(0.02f, 0.05f, -0.07f), new Vector3(0, 0.05f, -0.05f),
                    new Vector3(0, 0.12f, -0.03f), new Vector3(0.02f, 0.12f, -0.03f), new Vector3(0, 0.12f, -0.01f)
                };
                int[] triangles = { 0, 1, 2, 3, 4, 5 };
                skin.vertices = vertices;
                skin.triangles = triangles;
                skin.bindposes = new[] { Matrix4x4.identity, Matrix4x4.identity };
                skin.boneWeights = System.Array.ConvertAll(new[] { 0.80f, 0.88f, 0.92f, 1f, 1f, 1f }, weight =>
                    new BoneWeight { boneIndex0 = 0, weight0 = weight, boneIndex1 = 1, weight1 = 1f - weight });
                var surface = new Binding.HeadSurface
                {
                    Renderer = renderer, RestVertices = vertices, Triangles = triangles, SourceVertex = triangles
                };
                // The nonuniform first triangle blends to 0.88 Head / 0.12 Neck2 at these barycentrics.
                var bary = new Vector3(0.25f, 0.25f, 0.5f);
                var roots = new[]
                {
                    new Binding.RootBinding { Triangle = 0, Bary = bary },
                    new Binding.RootBinding { Triangle = 1, Bary = bary }
                };
                var ribbons = System.Array.ConvertAll(roots, root =>
                {
                    Vector3 p = Binding.Evaluate(surface, vertices, root);
                    return new RibbonCardInput
                    {
                        Points = new[] { (Vector3d)p, (Vector3d)(p + Vector3.up * 0.01f) },
                        RootScalpNormal = (Vector3d)Vector3.back,
                        CrossSection = CrossSectionType.Flat2,
                        LayerId = CardLayerId.FadeCaps,
                        Width = 0.002
                    };
                });
                var data = AetherStrandRibbonGeometry.BuildRibbonMesh(ribbons);
                hairMesh = data.ToUnityMesh();
                var hair = Binding.AttachSkinnedHair(Child(head, "Hair").gameObject, head, surface, data, hairMesh,
                    new[] { (0, 4, roots[0]), (4, 4, roots[1]) }, System.Array.Empty<Material>());

                BoneWeight[] actual = hairMesh.boneWeights;
                Assert.That(actual.Length, Is.EqualTo(8));
                for (int i = 0; i < actual.Length; i++)
                {
                    BoneWeight weight = actual[i];
                    Assert.That(weight.boneIndex0, Is.EqualTo(0));
                    Assert.That(weight.weight0, Is.EqualTo(i < 4 ? 0.88f : 1f).Within(5e-5f));
                    if (i < 4) Assert.That(weight.boneIndex1, Is.EqualTo(1));
                    Assert.That(weight.weight1, Is.EqualTo(i < 4 ? 0.12f : 0f).Within(5e-5f));
                    Assert.That(weight.weight0 + weight.weight1 + weight.weight2 + weight.weight3, Is.EqualTo(1f).Within(1e-6f));
                }

                var rigidDrift = Binding.MeasureRootDrift(surface, head, roots);
                Assert.That(rigidDrift[0].MaxMm, Is.GreaterThan(1f));
                var drift = Binding.MeasureRootDrift(surface, head, roots, out var neutral, null, hair, new[] { (0, 2), (4, 2) });
                Assert.That(neutral.MaxMm, Is.LessThan(0.01f));
                Assert.That(drift.Count, Is.EqualTo(5)); // Four bone poses and the summary.
                foreach (var sample in drift)
                    Assert.That(sample.MaxMm, Is.LessThan(1f), sample.Pose);
                Assert.That(drift[0].Samples, Is.EqualTo(2));
            }
            finally
            {
                Object.DestroyImmediate(character);
                Object.DestroyImmediate(hairMesh);
                Object.DestroyImmediate(skin);
            }
        }

        private static Transform Child(Transform parent, string name)
        {
            var child = new GameObject(name).transform;
            child.SetParent(parent, false);
            return child;
        }

        // Two open slabs give known landmark heights and enough distinct samples
        // for the production fit, while the crown slab supplies outward winding.
        private static void BuildHeadMesh(Mesh mesh, Transform renderer, Transform head, Transform neck)
        {
            const int side = 11;
            var vertices = new List<Vector3>();
            var weights = new List<BoneWeight>();
            var triangles = new List<int>();
            for (int cap = 0; cap < 2; cap++)
            {
                int start = vertices.Count;
                for (int z = 0; z < side; z++)
                for (int x = 0; x < side; x++)
                {
                    vertices.Add(new Vector3((x - 5) * 0.02f, cap == 0 ? 0.2f : -0.1f, (z - 5) * 0.02f));
                    weights.Add(new BoneWeight
                    {
                        boneIndex0 = 0, boneIndex1 = 1,
                        weight0 = cap == 0 ? 1f : 0.75f, weight1 = cap == 0 ? 0f : 0.25f
                    });
                }
                for (int z = 0; z < side - 1; z++)
                for (int x = 0; x < side - 1; x++)
                {
                    int a = start + z * side + x, b = a + side, c = a + 1, d = b + 1;
                    triangles.AddRange(cap == 0 ? new[] { a, b, c, c, b, d } : new[] { a, c, b, c, d, b });
                }
            }

            mesh.SetVertices(vertices);
            mesh.SetTriangles(triangles, 0);
            mesh.boneWeights = weights.ToArray();
            mesh.bindposes = new[]
            {
                head.worldToLocalMatrix * renderer.localToWorldMatrix,
                neck.worldToLocalMatrix * renderer.localToWorldMatrix
            };
        }
    }
}

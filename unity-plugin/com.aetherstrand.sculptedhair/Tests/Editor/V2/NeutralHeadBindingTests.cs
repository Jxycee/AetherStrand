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

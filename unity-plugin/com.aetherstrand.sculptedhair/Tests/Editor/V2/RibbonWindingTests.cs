using System.Collections.Generic;
using NUnit.Framework;
using UnityEditor;
using UnityEngine;
using HeadFit = AetherStrand.Editor.AetherStrandHeadFit;

namespace AetherStrand.V2.Editor.Tests
{
    public sealed class RibbonWindingTests
    {
        [TestCase(CardLayerId.InnerMass, CrossSectionType.Curved4)]
        [TestCase(CardLayerId.MainLocks, CrossSectionType.TaperedPrism3)]
        [TestCase(CardLayerId.FadeCaps, CrossSectionType.VShape3)]
        [TestCase(CardLayerId.EdgeCards, CrossSectionType.Flat2)]
        [TestCase(CardLayerId.StrandCards, CrossSectionType.Flat2)]
        public void RibbonFacesAuthoredNormalsBeforeAndAfterHeadFit(CardLayerId layer, CrossSectionType profile)
        {
            var mesh = AetherStrandRibbonGeometry.BuildRibbonMesh(new[]
            {
                new RibbonCardInput
                {
                    Points = new[] { new Vector3d(0, 0, 0), new Vector3d(0, 0.125, 0), new Vector3d(0.03125, 0.25, 0) },
                    RootScalpNormal = new Vector3d(0, 0, 1),
                    Width = 0.0625,
                    ArchRatio = 0.25,
                    TipTaper = layer == CardLayerId.StrandCards ? 0.0 : 0.125,
                    CrossSection = profile,
                    LayerId = layer
                }
            });
            Assert.That(CheckTriangles(mesh), Does.Contain(layer));

            AetherStrandV2HeadBinding.FitMeshToHead(mesh, new HeadFit.Fit
            {
                scale = new Vector3(0.5f, 0.75f, 0.625f),
                offset = new Vector3(0, 0.0625f, 0)
            });
            Assert.That(CheckTriangles(mesh), Does.Contain(layer));
        }

        [TestCase(false)]
        [TestCase(true)]
        public void ShippedCompilerFacesAuthoredNormals(bool fadeLayFlat)
        {
            const string presetPath = "Packages/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json";
            var source = AssetDatabase.LoadAssetAtPath<TextAsset>(presetPath);
            Assert.That(source, Is.Not.Null, presetPath);
            var preset = AetherStrandPresetV2Json.FromJson(source.text);
            preset.RibbonStyle.FadeLayFlat = fadeLayFlat;
            var layers = CheckTriangles(AetherStrandUniversalCompiler.Compile(preset).Mesh);
            Assert.That(layers, Does.Contain(CardLayerId.InnerMass));
            Assert.That(layers, Does.Contain(CardLayerId.MainLocks));
            Assert.That(layers, Does.Contain(CardLayerId.FadeCaps));
        }

        private static HashSet<CardLayerId> CheckTriangles(CompiledHairMeshData mesh)
        {
            var layers = new HashSet<CardLayerId>();
            for (int i = 0; i < mesh.Indices.Length; i += 3)
            {
                int a = mesh.Indices[i], b = mesh.Indices[i + 1], c = mesh.Indices[i + 2];
                Vector3d p = mesh.Positions[a], q = mesh.Positions[b], r = mesh.Positions[c];
                Vector3d u = q - p, v = r - p;
                var face = new Vector3d(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x);
                if (face.x == 0.0 && face.y == 0.0 && face.z == 0.0) continue;
                var layer = (CardLayerId)mesh.Uv3[a].w;
                Vector3d normal = (Vector3d)mesh.Normals[a] + mesh.Normals[b] + mesh.Normals[c];
                double dot = Vector3d.Dot(face, normal);
                if (!(dot > 0.0) || double.IsInfinity(dot))
                    Assert.Fail($"{layer} triangle {i / 3}: face dot authored normals = {dot:R}");
                layers.Add(layer);
            }
            return layers;
        }
    }
}

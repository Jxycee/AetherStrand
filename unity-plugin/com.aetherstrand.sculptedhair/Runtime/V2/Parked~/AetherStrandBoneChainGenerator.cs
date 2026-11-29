// AetherStrand 2.0 — M5 Bone Chain Generator & 4-Bone Skinning Binder
// Issue: AET-34 | Clean-room, deterministic, zero third-party IP dependencies.

using System;
using System.Collections.Generic;
using UnityEngine;

namespace AetherStrand.V2.Physics
{
    /// <summary>
    /// Compiled AetherStrand V2 guide curve used as input for hierarchical bone chain generation.
    /// </summary>
    [Serializable]
    public struct BoneChainGuideCurve
    {
        public int CurveId;
        public int LayerId;
        public Vector3[] Points;
        public Vector3[] Normals;
        public float TotalLength;
        public bool IsPinnedRoot;

        public bool IsValid => Points != null && Points.Length >= 2;

        public static BoneChainGuideCurve FromPoints(int curveId, Vector3[] points, int layerId = 0, bool isPinnedRoot = true)
        {
            float length = 0f;
            if (points != null && points.Length >= 2)
            {
                for (int i = 1; i < points.Length; i++)
                {
                    length += Vector3.Distance(points[i - 1], points[i]);
                }
            }

            return new BoneChainGuideCurve
            {
                CurveId = curveId,
                LayerId = layerId,
                Points = points ?? Array.Empty<Vector3>(),
                Normals = null,
                TotalLength = length,
                IsPinnedRoot = isPinnedRoot
            };
        }
    }

    /// <summary>
    /// Deterministic configuration for bone chain generation and 4-bone-per-vertex skinning.
    /// </summary>
    [Serializable]
    public struct BoneChainConfig
    {
        [Range(2, 16)]
        public int MaxBonesPerChain;

        /// <summary>
        /// How many guides drive bone chains. One chain per guide (up to 256) means ~1,500 bones on one
        /// SkinnedMeshRenderer plus one Dynamic Bone/Magica component per chain, which costs far more than
        /// the motion it adds. Chains are picked by farthest-point sampling over root positions so they
        /// cover the scalp evenly; every card still skins to its nearest chains. 16-32 per Jaycee (Nov 29).
        /// </summary>
        [Range(16, 32)]
        public int MaxChains;

        [Min(0.005f)]
        public float MinSegmentLength;

        /// <summary>
        /// Deterministic per-card weight variance (~0.75 default) so adjacent hair cards
        /// exhibit natural phase/stiffness variation instead of moving in rigid lockstep.
        /// </summary>
        [Range(0f, 1f)]
        public float WeightVariance;

        [Min(0.005f)]
        public float SpatialInfluenceRadius;

        [Range(0f, 0.5f)]
        public float RootPinFraction;

        public int Seed;
        public bool CreateEndEffectorNub;
        public string BoneNamePrefix;

        public static BoneChainConfig Default => new BoneChainConfig
        {
            MaxBonesPerChain = 6,
            MaxChains = 24,
            MinSegmentLength = 0.02f,
            WeightVariance = 0.75f,
            SpatialInfluenceRadius = 0.085f,
            RootPinFraction = 0.12f,
            Seed = 1337,
            CreateEndEffectorNub = true,
            BoneNamePrefix = "AS_HairBone"
        };
    }

    /// <summary>
    /// Represents a single generated hierarchical bone chain derived from one guide curve.
    /// </summary>
    [Serializable]
    public sealed class GeneratedBoneChain
    {
        public int CurveIndex;
        public int CurveId;
        public int LayerId;
        public Transform RootBone;
        public Transform[] Bones;
        public Vector3[] BindPositionsWorld;
        public float[] ArcFractions;
        public float TotalLength;
        public int GlobalBoneStartIndex;
    }

    /// <summary>
    /// Output bundle from AetherStrandBoneChainGenerator containing hierarchy, bindposes, and 4-bone weights.
    /// </summary>
    [Serializable]
    public sealed class BoneChainGenerationResult
    {
        public Transform HeadBone;
        public GeneratedBoneChain[] Chains;
        public Transform[] AllBones;
        public Matrix4x4[] BindPoses;
        public BoneWeight[] BoneWeights;
        public float[] PerCardVarianceFactors;
        public int TotalBoneCount => AllBones != null ? AllBones.Length : 0;
    }

    /// <summary>
    /// Generates clean hierarchical bone chains from AetherStrand V2 guide curves and binds
    /// SkinnedMeshRenderer 4-bone-per-vertex weights with deterministic per-card variance.
    /// </summary>
    public static class AetherStrandBoneChainGenerator
    {
        private const float Epsilon = 1e-6f;

        /// <summary>
        /// Generates hierarchical bone chains from raw Vector3[][] guide curves and binds the target SkinnedMeshRenderer.
        /// </summary>
        public static BoneChainGenerationResult GenerateAndBind(
            Vector3[][] rawGuideCurves,
            Transform headBone,
            SkinnedMeshRenderer targetRenderer,
            BoneChainConfig config,
            int[] vertexCardIds = null,
            float[] vertexStrandUs = null)
        {
            if (rawGuideCurves == null)
            {
                throw new ArgumentNullException(nameof(rawGuideCurves));
            }

            BoneChainGuideCurve[] compiled = new BoneChainGuideCurve[rawGuideCurves.Length];
            for (int i = 0; i < rawGuideCurves.Length; i++)
            {
                compiled[i] = BoneChainGuideCurve.FromPoints(i, rawGuideCurves[i]);
            }

            return GenerateAndBind(compiled, headBone, targetRenderer, config, vertexCardIds, vertexStrandUs);
        }

        /// <summary>
        /// Generates hierarchical bone chains from BoneChainGuideCurve[] and binds the target SkinnedMeshRenderer.
        /// </summary>
        public static BoneChainGenerationResult GenerateAndBind(
            BoneChainGuideCurve[] guideCurves,
            Transform headBone,
            SkinnedMeshRenderer targetRenderer,
            BoneChainConfig config,
            int[] vertexCardIds = null,
            float[] vertexStrandUs = null)
        {
            if (guideCurves == null)
            {
                throw new ArgumentNullException(nameof(guideCurves));
            }

            if (headBone == null)
            {
                throw new ArgumentNullException(nameof(headBone));
            }

            BoneChainConfig safeConfig = SanitizeConfig(config);
            Transform rigContainer = CreateOrClearRigContainer(headBone, safeConfig.BoneNamePrefix + "_Rig");

            List<Transform> allBones = new List<Transform>(64) { headBone };
            List<GeneratedBoneChain> chains = new List<GeneratedBoneChain>(guideCurves.Length);

            int[] driverIndices = SelectDriverGuides(guideCurves, safeConfig.MaxChains);
            foreach (int c in driverIndices)
            {
                BoneChainGuideCurve curve = guideCurves[c];
                if (!curve.IsValid)
                {
                    continue;
                }

                GeneratedBoneChain chain = BuildSingleChain(
                    curve,
                    c,
                    rigContainer,
                    safeConfig,
                    allBones.Count);

                if (chain != null && chain.Bones.Length > 0)
                {
                    chains.Add(chain);
                    allBones.AddRange(chain.Bones);
                }
            }

            Transform[] boneArray = allBones.ToArray();
            GeneratedBoneChain[] chainArray = chains.ToArray();

            BoneChainGenerationResult result = new BoneChainGenerationResult
            {
                HeadBone = headBone,
                Chains = chainArray,
                AllBones = boneArray,
                BindPoses = Array.Empty<Matrix4x4>(),
                BoneWeights = Array.Empty<BoneWeight>(),
                PerCardVarianceFactors = Array.Empty<float>()
            };

            if (targetRenderer != null && targetRenderer.sharedMesh != null)
            {
                BindSkinnedMesh(targetRenderer, result, safeConfig, vertexCardIds, vertexStrandUs);
            }

            return result;
        }

        /// <summary>
        /// Binds 4-bone-per-vertex skinning weights with deterministic per-card variance to a SkinnedMeshRenderer.
        /// </summary>
        public static void BindSkinnedMesh(
            SkinnedMeshRenderer targetRenderer,
            BoneChainGenerationResult result,
            BoneChainConfig config,
            int[] vertexCardIds = null,
            float[] vertexStrandUs = null)
        {
            if (targetRenderer == null)
            {
                throw new ArgumentNullException(nameof(targetRenderer));
            }

            if (result == null || result.AllBones == null || result.AllBones.Length == 0)
            {
                throw new ArgumentException("BoneChainGenerationResult must contain at least the head bone.", nameof(result));
            }

            Mesh sourceMesh = targetRenderer.sharedMesh;
            if (sourceMesh == null)
            {
                throw new InvalidOperationException("SkinnedMeshRenderer has no sharedMesh assigned.");
            }

            BoneChainConfig safeConfig = SanitizeConfig(config);
            Transform meshTransform = targetRenderer.transform;

            Matrix4x4[] bindPoses = new Matrix4x4[result.AllBones.Length];
            Matrix4x4 meshLocalToWorld = meshTransform.localToWorldMatrix;
            for (int i = 0; i < result.AllBones.Length; i++)
            {
                bindPoses[i] = result.AllBones[i].worldToLocalMatrix * meshLocalToWorld;
            }

            Vector3[] localVertices = sourceMesh.vertices;
            Vector2[] uvs = sourceMesh.uv;
            int vertexCount = localVertices.Length;

            int[] resolvedCardIds = (vertexCardIds != null && vertexCardIds.Length == vertexCount)
                ? vertexCardIds
                : InferCardIdsFromMesh(sourceMesh);

            float[] resolvedUs = (vertexStrandUs != null && vertexStrandUs.Length == vertexCount)
                ? vertexStrandUs
                : InferStrandUsFromUVs(uvs, vertexCount);

            int maxCardId = 0;
            for (int i = 0; i < resolvedCardIds.Length; i++)
            {
                if (resolvedCardIds[i] > maxCardId)
                {
                    maxCardId = resolvedCardIds[i];
                }
            }

            float[] perCardVariance = new float[maxCardId + 1];
            for (int card = 0; card <= maxCardId; card++)
            {
                float h = HashToSignedUnit(card, safeConfig.Seed);
                perCardVariance[card] = 1f + h * safeConfig.WeightVariance * 0.5f;
            }

            BoneWeight[] weights = new BoneWeight[vertexCount];
            for (int v = 0; v < vertexCount; v++)
            {
                Vector3 worldPos = meshTransform.TransformPoint(localVertices[v]);
                int cardId = resolvedCardIds[v];
                float strandU = Mathf.Clamp01(resolvedUs[v]);
                weights[v] = ComputeVertexBoneWeight(worldPos, cardId, strandU, result.Chains, safeConfig);
            }

            result.BindPoses = bindPoses;
            result.BoneWeights = weights;
            result.PerCardVarianceFactors = perCardVariance;

            Mesh boundMesh = UnityEngine.Object.Instantiate(sourceMesh);
            boundMesh.name = sourceMesh.name + "_AetherStrandSkinned";
            boundMesh.boneWeights = weights;
            boundMesh.bindposes = bindPoses;
            boundMesh.RecalculateBounds();

            targetRenderer.sharedMesh = boundMesh;
            targetRenderer.bones = result.AllBones;
            targetRenderer.rootBone = result.HeadBone;
            targetRenderer.quality = SkinQuality.Bone4;
            targetRenderer.updateWhenOffscreen = false;
        }

        /// <summary>
        /// Computes a normalized 4-bone-per-vertex BoneWeight with deterministic per-card weight variance.
        /// </summary>
        public static BoneWeight ComputeVertexBoneWeight(
            Vector3 worldPos,
            int cardId,
            float strandU,
            GeneratedBoneChain[] chains,
            BoneChainConfig config)
        {
            if (chains == null || chains.Length == 0)
            {
                return new BoneWeight
                {
                    boneIndex0 = 0,
                    weight0 = 1f
                };
            }

            // Find the 2 closest bone chains to this vertex in world space.
            int bestChainIdx = -1;
            int secondChainIdx = -1;
            float bestDistSq = float.MaxValue;
            float secondDistSq = float.MaxValue;

            for (int c = 0; c < chains.Length; c++)
            {
                GeneratedBoneChain chain = chains[c];
                float distSq = DistanceSquaredToChain(worldPos, chain.BindPositionsWorld);
                if (distSq < bestDistSq)
                {
                    secondDistSq = bestDistSq;
                    secondChainIdx = bestChainIdx;
                    bestDistSq = distSq;
                    bestChainIdx = c;
                }
                else if (distSq < secondDistSq)
                {
                    secondDistSq = distSq;
                    secondChainIdx = c;
                }
            }

            // Deterministic per-card variance (two uncorrelated channels per cardId).
            float cardVarPrimary = HashToSignedUnit(cardId, config.Seed);
            float cardVarCross = HashToSignedUnit(cardId, config.Seed ^ 0x5F3759DF);

            // Root pinning to HeadBone (index 0) modulated deterministically per card.
            float baseHeadPin = 1f - Smoothstep(0f, Mathf.Max(config.RootPinFraction, 0.01f), strandU);
            float midFade = 1f - Smoothstep(0f, 0.45f, strandU);
            float variancePinDelta = Mathf.Max(0f, -cardVarPrimary) * config.WeightVariance * 0.35f * midFade;
            float headWeight = Mathf.Clamp01(baseHeadPin + variancePinDelta);

            // Dynamic budget remaining for strand chain bones.
            float dynamicBudget = Mathf.Max(0f, 1f - headWeight);

            // Primary chain bone pair interpolation along strandU (with slight deterministic phase shift).
            GeneratedBoneChain primary = chains[bestChainIdx];
            float phaseShift = cardVarPrimary * config.WeightVariance * 0.08f * Smoothstep(0.05f, 0.25f, strandU);
            float effectiveU = Mathf.Clamp01(strandU + phaseShift);
            SampleChainBracket(primary, effectiveU, out int pIdx0, out int pIdx1, out float pFrac);

            // Cross-chain spatial blending for smooth silhouette continuity without lockstep motion.
            float secondaryWeight = 0f;
            int sIdx = 0;
            if (secondChainIdx >= 0 && config.SpatialInfluenceRadius > Epsilon)
            {
                float d0 = Mathf.Sqrt(bestDistSq);
                float d1 = Mathf.Sqrt(secondDistSq);
                float radius = config.SpatialInfluenceRadius;

                if (d1 < radius * 2f)
                {
                    float proxRatio = d0 / Mathf.Max(d0 + d1, Epsilon);
                    float radiusFalloff = 1f - Smoothstep(0f, radius * 2f, d1);
                    float cardCrossMod = Mathf.Clamp01(1f + cardVarCross * config.WeightVariance * 0.6f);
                    secondaryWeight = dynamicBudget * proxRatio * radiusFalloff * 0.45f * cardCrossMod;

                    GeneratedBoneChain secondary = chains[secondChainIdx];
                    SampleChainBracket(secondary, strandU, out int s0, out int s1, out float sFrac);
                    sIdx = (sFrac >= 0.5f) ? s1 : s0;
                }
            }

            float primaryBudget = Mathf.Max(0f, dynamicBudget - secondaryWeight);
            float wPrimary0 = primaryBudget * (1f - pFrac);
            float wPrimary1 = primaryBudget * pFrac;

            return PackAndNormalize4Bones(
                0, headWeight,
                pIdx0, wPrimary0,
                pIdx1, wPrimary1,
                sIdx, secondaryWeight);
        }

        private static GeneratedBoneChain BuildSingleChain(
            BoneChainGuideCurve curve,
            int curveIndex,
            Transform rigParent,
            BoneChainConfig config,
            int globalBoneStartIndex)
        {
            float totalLength = curve.TotalLength;
            if (totalLength <= Epsilon)
            {
                for (int i = 1; i < curve.Points.Length; i++)
                {
                    totalLength += Vector3.Distance(curve.Points[i - 1], curve.Points[i]);
                }
            }

            if (totalLength <= Epsilon)
            {
                return null;
            }

            int desiredSegments = Mathf.Clamp(
                Mathf.RoundToInt(totalLength / config.MinSegmentLength),
                1,
                Mathf.Max(1, config.MaxBonesPerChain - 1));

            int boneCount = desiredSegments + (config.CreateEndEffectorNub ? 1 : 0);
            boneCount = Mathf.Clamp(boneCount, 2, config.MaxBonesPerChain);

            Vector3[] sampledPositions = new Vector3[boneCount];
            float[] arcFractions = new float[boneCount];

            for (int i = 0; i < boneCount; i++)
            {
                float frac = (boneCount > 1) ? (float)i / (boneCount - 1) : 0f;
                arcFractions[i] = frac;
                sampledPositions[i] = SamplePolylineByFraction(curve.Points, frac);
            }

            Transform[] bones = new Transform[boneCount];
            Transform currentParent = rigParent;
            Vector3 prevUp = Vector3.up;

            for (int i = 0; i < boneCount; i++)
            {
                GameObject go = new GameObject($"{config.BoneNamePrefix}_C{curve.CurveId:D3}_J{i:D2}");
                Transform tf = go.transform;
                tf.SetParent(currentParent, false);
                tf.position = sampledPositions[i];

                Vector3 tangent;
                if (i < boneCount - 1)
                {
                    tangent = sampledPositions[i + 1] - sampledPositions[i];
                }
                else
                {
                    tangent = sampledPositions[i] - sampledPositions[i - 1];
                }

                if (tangent.sqrMagnitude < Epsilon)
                {
                    tangent = Vector3.down;
                }
                else
                {
                    tangent.Normalize();
                }

                // Parallel-transported orthonormal frame to eliminate twist flips along the chain.
                Vector3 up = prevUp - tangent * Vector3.Dot(prevUp, tangent);
                if (up.sqrMagnitude < 1e-4f)
                {
                    Vector3 fallback = Mathf.Abs(Vector3.Dot(tangent, Vector3.right)) < 0.9f
                        ? Vector3.right
                        : Vector3.forward;
                    up = Vector3.Cross(tangent, fallback);
                }

                up.Normalize();
                prevUp = up;

                tf.rotation = Quaternion.LookRotation(tangent, up);
                bones[i] = tf;
                currentParent = tf;
            }

            return new GeneratedBoneChain
            {
                CurveIndex = curveIndex,
                CurveId = curve.CurveId,
                LayerId = curve.LayerId,
                RootBone = bones[0],
                Bones = bones,
                BindPositionsWorld = sampledPositions,
                ArcFractions = arcFractions,
                TotalLength = totalLength,
                GlobalBoneStartIndex = globalBoneStartIndex
            };
        }

        private static void SampleChainBracket(
            GeneratedBoneChain chain,
            float u,
            out int boneIndex0,
            out int boneIndex1,
            out float localFraction)
        {
            int count = chain.Bones.Length;
            if (count <= 1)
            {
                boneIndex0 = chain.GlobalBoneStartIndex;
                boneIndex1 = chain.GlobalBoneStartIndex;
                localFraction = 0f;
                return;
            }

            float scaled = Mathf.Clamp01(u) * (count - 1);
            int idx0 = Mathf.Clamp(Mathf.FloorToInt(scaled), 0, count - 2);
            int idx1 = idx0 + 1;
            localFraction = Mathf.Clamp01(scaled - idx0);
            boneIndex0 = chain.GlobalBoneStartIndex + idx0;
            boneIndex1 = chain.GlobalBoneStartIndex + idx1;
        }

        private static BoneWeight PackAndNormalize4Bones(
            int i0, float w0,
            int i1, float w1,
            int i2, float w2,
            int i3, float w3)
        {
            // Merge duplicate bone indices before sorting.
            int[] idx = { i0, i1, i2, i3 };
            float[] w = { Mathf.Max(0f, w0), Mathf.Max(0f, w1), Mathf.Max(0f, w2), Mathf.Max(0f, w3) };

            for (int a = 0; a < 4; a++)
            {
                if (w[a] <= 1e-5f)
                {
                    w[a] = 0f;
                    continue;
                }

                for (int b = a + 1; b < 4; b++)
                {
                    if (w[b] > 0f && idx[b] == idx[a])
                    {
                        w[a] += w[b];
                        w[b] = 0f;
                    }
                }
            }

            // Sort 4 elements descending by weight (unrolled insertion sort).
            for (int a = 1; a < 4; a++)
            {
                int keyIdx = idx[a];
                float keyW = w[a];
                int b = a - 1;
                while (b >= 0 && w[b] < keyW)
                {
                    idx[b + 1] = idx[b];
                    w[b + 1] = w[b];
                    b--;
                }
                idx[b + 1] = keyIdx;
                w[b + 1] = keyW;
            }

            float sum = w[0] + w[1] + w[2] + w[3];
            if (sum <= Epsilon || float.IsNaN(sum) || float.IsInfinity(sum))
            {
                return new BoneWeight
                {
                    boneIndex0 = 0,
                    weight0 = 1f
                };
            }

            float invSum = 1f / sum;
            return new BoneWeight
            {
                boneIndex0 = idx[0],
                weight0 = w[0] * invSum,
                boneIndex1 = w[1] > 0f ? idx[1] : 0,
                weight1 = w[1] * invSum,
                boneIndex2 = w[2] > 0f ? idx[2] : 0,
                weight2 = w[2] * invSum,
                boneIndex3 = w[3] > 0f ? idx[3] : 0,
                weight3 = w[3] * invSum
            };
        }

        private static float DistanceSquaredToChain(Vector3 worldPos, Vector3[] points)
        {
            if (points == null || points.Length == 0)
            {
                return float.MaxValue;
            }

            if (points.Length == 1)
            {
                return (worldPos - points[0]).sqrMagnitude;
            }

            float minDistSq = float.MaxValue;
            for (int i = 0; i < points.Length - 1; i++)
            {
                Vector3 a = points[i];
                Vector3 b = points[i + 1];
                Vector3 ab = b - a;
                float abLenSq = ab.sqrMagnitude;
                float t = abLenSq > Epsilon ? Mathf.Clamp01(Vector3.Dot(worldPos - a, ab) / abLenSq) : 0f;
                Vector3 closest = a + ab * t;
                float dSq = (worldPos - closest).sqrMagnitude;
                if (dSq < minDistSq)
                {
                    minDistSq = dSq;
                }
            }

            return minDistSq;
        }

        private static Vector3 SamplePolylineByFraction(Vector3[] points, float fraction)
        {
            if (points.Length == 1)
            {
                return points[0];
            }

            float clamped = Mathf.Clamp01(fraction);
            if (clamped <= 0f)
            {
                return points[0];
            }

            if (clamped >= 1f)
            {
                return points[points.Length - 1];
            }

            float totalLen = 0f;
            float[] cumulative = new float[points.Length];
            cumulative[0] = 0f;
            for (int i = 1; i < points.Length; i++)
            {
                totalLen += Vector3.Distance(points[i - 1], points[i]);
                cumulative[i] = totalLen;
            }

            if (totalLen <= Epsilon)
            {
                return points[0];
            }

            float target = clamped * totalLen;
            for (int i = 1; i < points.Length; i++)
            {
                if (cumulative[i] >= target)
                {
                    float segLen = cumulative[i] - cumulative[i - 1];
                    float localT = segLen > Epsilon ? (target - cumulative[i - 1]) / segLen : 0f;
                    return Vector3.Lerp(points[i - 1], points[i], localT);
                }
            }

            return points[points.Length - 1];
        }

        /// <summary>
        /// Infers deterministic per-card IDs via Union-Find connected components on mesh triangles.
        /// </summary>
        private static int[] InferCardIdsFromMesh(Mesh mesh)
        {
            int vertCount = mesh.vertexCount;
            int[] parent = new int[vertCount];
            for (int i = 0; i < vertCount; i++)
            {
                parent[i] = i;
            }

            int[] tris = mesh.triangles;
            for (int i = 0; i + 2 < tris.Length; i += 3)
            {
                Union(parent, tris[i], tris[i + 1]);
                Union(parent, tris[i + 1], tris[i + 2]);
            }

            Dictionary<int, int> rootToCard = new Dictionary<int, int>();
            int[] cardIds = new int[vertCount];
            int nextCardId = 0;

            for (int i = 0; i < vertCount; i++)
            {
                int root = Find(parent, i);
                if (!rootToCard.TryGetValue(root, out int cid))
                {
                    cid = nextCardId++;
                    rootToCard[root] = cid;
                }
                cardIds[i] = cid;
            }

            return cardIds;
        }

        private static int Find(int[] parent, int x)
        {
            while (parent[x] != x)
            {
                parent[x] = parent[parent[x]];
                x = parent[x];
            }
            return x;
        }

        private static void Union(int[] parent, int a, int b)
        {
            int ra = Find(parent, a);
            int rb = Find(parent, b);
            if (ra != rb)
            {
                if (ra < rb)
                {
                    parent[rb] = ra;
                }
                else
                {
                    parent[ra] = rb;
                }
            }
        }

        private static float[] InferStrandUsFromUVs(Vector2[] uvs, int vertexCount)
        {
            float[] result = new float[vertexCount];
            if (uvs != null && uvs.Length == vertexCount)
            {
                for (int i = 0; i < vertexCount; i++)
                {
                    result[i] = Mathf.Clamp01(uvs[i].y);
                }
            }
            return result;
        }

        private static Transform CreateOrClearRigContainer(Transform headBone, string containerName)
        {
            Transform existing = headBone.Find(containerName);
            if (existing != null)
            {
                for (int i = existing.childCount - 1; i >= 0; i--)
                {
                    GameObject child = existing.GetChild(i).gameObject;
                    if (Application.isPlaying)
                    {
                        UnityEngine.Object.Destroy(child);
                    }
                    else
                    {
                        UnityEngine.Object.DestroyImmediate(child);
                    }
                }
                return existing;
            }

            GameObject containerGo = new GameObject(containerName);
            Transform tf = containerGo.transform;
            tf.SetParent(headBone, false);
            tf.localPosition = Vector3.zero;
            tf.localRotation = Quaternion.identity;
            tf.localScale = Vector3.one;
            return tf;
        }

        /// <summary>
        /// Deterministic farthest-point sampling over guide root positions. Starts from the first valid
        /// guide and repeatedly adds the guide whose root is farthest from every chosen root.
        /// </summary>
        public static int[] SelectDriverGuides(BoneChainGuideCurve[] guides, int maxChains)
        {
            var valid = new List<int>(guides.Length);
            for (int i = 0; i < guides.Length; i++)
            {
                if (guides[i].IsValid) valid.Add(i);
            }
            if (valid.Count <= maxChains) return valid.ToArray();

            var chosen = new List<int>(maxChains) { valid[0] };
            var minDist = new float[valid.Count];
            for (int k = 0; k < valid.Count; k++) minDist[k] = float.MaxValue;
            while (chosen.Count < maxChains)
            {
                Vector3 last = guides[chosen[chosen.Count - 1]].Points[0];
                int best = -1;
                float bestDist = -1f;
                for (int k = 0; k < valid.Count; k++)
                {
                    float d = (guides[valid[k]].Points[0] - last).sqrMagnitude;
                    if (d < minDist[k]) minDist[k] = d;
                    if (minDist[k] > bestDist) { bestDist = minDist[k]; best = k; }
                }
                if (best < 0 || bestDist <= 0f) break;
                chosen.Add(valid[best]);
            }
            chosen.Sort();
            return chosen.ToArray();
        }

        private static BoneChainConfig SanitizeConfig(BoneChainConfig config)
        {
            config.MaxBonesPerChain = Mathf.Clamp(config.MaxBonesPerChain <= 0 ? 6 : config.MaxBonesPerChain, 2, 16);
            config.MaxChains = Mathf.Clamp(config.MaxChains <= 0 ? 24 : config.MaxChains, 16, 32);
            config.MinSegmentLength = Mathf.Max(0.005f, config.MinSegmentLength <= 0f ? 0.02f : config.MinSegmentLength);
            config.WeightVariance = Mathf.Clamp01(config.WeightVariance);
            config.SpatialInfluenceRadius = Mathf.Max(0.005f, config.SpatialInfluenceRadius <= 0f ? 0.085f : config.SpatialInfluenceRadius);
            config.RootPinFraction = Mathf.Clamp(config.RootPinFraction, 0f, 0.5f);
            if (string.IsNullOrEmpty(config.BoneNamePrefix))
            {
                config.BoneNamePrefix = "AS_HairBone";
            }
            return config;
        }

        /// <summary>
        /// Deterministic SplitMix32 hash returning a value in [-1, 1].
        /// </summary>
        public static float HashToSignedUnit(int id, int seed)
        {
            uint z = (uint)id * 0x9E3779B9u ^ (uint)seed * 0x85EBCA6Bu;
            z = (z ^ (z >> 16)) * 0x7FEB352Du;
            z = (z ^ (z >> 15)) * 0x846CA68Bu;
            z ^= z >> 16;
            float unit = (z & 0x00FFFFFFu) / 16777215f;
            return unit * 2f - 1f;
        }

        private static float Smoothstep(float edge0, float edge1, float x)
        {
            float denom = edge1 - edge0;
            if (Mathf.Abs(denom) < Epsilon)
            {
                return x >= edge1 ? 1f : 0f;
            }
            float t = Mathf.Clamp01((x - edge0) / denom);
            return t * t * (3f - 2f * t);
        }
    }
}

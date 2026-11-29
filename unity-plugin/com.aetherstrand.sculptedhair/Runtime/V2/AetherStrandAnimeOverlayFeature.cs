using System;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.RendererUtils;
using UnityEngine.Rendering.RenderGraphModule;
using UnityEngine.Rendering.Universal;

namespace AetherStrand.V2.Rendering
{
    /// <summary>
    /// URP 17.6 RenderGraph ScriptableRendererFeature for stylized anime hair-on-face
    /// fringe shadows and brows-through-bangs stencil overlays.
    /// </summary>
    [DisallowMultipleRendererFeature("AetherStrand Anime Overlay")]
    public sealed class AetherStrandAnimeOverlayFeature : ScriptableRendererFeature
    {
        private const string k_DefaultShaderName = "AetherStrand/URP/FringeShadowAndBrows";

        private const int k_PassFaceStencilWrite = 0;
        private const int k_PassFringeShadowOffset = 1;
        private const int k_PassHairStencilWrite = 2;
        private const int k_PassBrowsThroughBangs = 3;

        [Serializable]
        public sealed class Settings
        {
            [Header("General")]
            public RenderPassEvent renderPassEvent = RenderPassEvent.AfterRenderingOpaques;
            public Shader overlayShader;
            public bool renderInSceneView = true;

            [Header("Pass 1: Screen-Space Hair-on-Face Fringe Shadow")]
            public bool enableFringeShadow = true;
            public LayerMask faceLayerMask = 0;
            public RenderingLayerMask faceRenderingLayerMask = RenderingLayerMask.defaultRenderingLayerMask;
            public LayerMask hairLayerMask = 0;
            public RenderingLayerMask hairRenderingLayerMask = RenderingLayerMask.defaultRenderingLayerMask;

            [Tooltip("When enabled, renders lightweight proxy meshes instead of full hair geometry for fringe shadows.")]
            public bool useShadowProxyFallback = false;
            public LayerMask shadowProxyLayerMask = 0;
            public RenderingLayerMask shadowProxyRenderingLayerMask = RenderingLayerMask.defaultRenderingLayerMask;

            [Range(1, 255)]
            public int faceStencilRef = 1;
            public Color fringeShadowTint = new Color(0.18f, 0.14f, 0.24f, 0.55f);
            [Range(0.0f, 0.1f)]
            public float fringeOffsetScale = 0.015f;
            [Range(-0.02f, 0.02f)]
            public float fringeDepthBias = 0.0005f;
            [Range(0.0f, 1.0f)]
            public float fringeEdgeSoftness = 0.15f;
            public Vector3 fallbackLightDirectionWS = new Vector3(0.35f, -0.75f, 0.55f);

            [Header("Pass 2: Brows-Through-Bangs Stencil Overlay")]
            public bool enableBrowsThroughBangs = true;
            public LayerMask browLayerMask = 0;
            public RenderingLayerMask browRenderingLayerMask = RenderingLayerMask.defaultRenderingLayerMask;

            [Range(1, 255)]
            public int hairStencilRef = 2;
            [Range(0.0f, 1.0f)]
            public float browOverlayAlpha = 0.65f;
            [Range(-1.0f, 1.0f)]
            public float cosineFadeStart = 0.4f;
            [Range(-1.0f, 1.0f)]
            public float cosineFadeEnd = 0.0f;
            [Range(-1.0f, 1.0f)]
            public float farSideFadeStart = -0.15f;
            [Range(-1.0f, 1.0f)]
            public float farSideFadeEnd = 0.10f;
            [Range(-1.0f, 1.0f)]
            public float farSideNormalThreshold = 0.05f;

            [Tooltip("When true, renders brow materials using their own AetherStrandBrowsThroughBangs pass to preserve per-character brow textures.")]
            public bool useMaterialBrowsPass = true;
        }

        [SerializeField]
        private Settings m_Settings = new Settings();

        private Material m_OverlayMaterial;
        private AetherStrandAnimeOverlayPass m_RenderPass;

        public Settings FeatureSettings => m_Settings;

        public override void Create()
        {
            Shader shader = m_Settings.overlayShader != null
                ? m_Settings.overlayShader
                : Shader.Find(k_DefaultShaderName);

            if (m_OverlayMaterial != null && m_OverlayMaterial.shader != shader)
            {
                CoreUtils.Destroy(m_OverlayMaterial);
                m_OverlayMaterial = null;
            }

            if (shader != null && m_OverlayMaterial == null)
            {
                m_OverlayMaterial = CoreUtils.CreateEngineMaterial(shader);
            }

            if (m_RenderPass == null)
            {
                m_RenderPass = new AetherStrandAnimeOverlayPass();
            }

            m_RenderPass.renderPassEvent = m_Settings.renderPassEvent;
        }

        public override void AddRenderPasses(ScriptableRenderer renderer, ref RenderingData renderingData)
        {
            if (m_RenderPass == null || m_OverlayMaterial == null)
            {
                return;
            }

            if (!m_Settings.enableFringeShadow && !m_Settings.enableBrowsThroughBangs)
            {
                return;
            }

            CameraType cameraType = renderingData.cameraData.cameraType;
            if (cameraType != CameraType.Game && (!m_Settings.renderInSceneView || cameraType != CameraType.SceneView))
            {
                return;
            }

            m_RenderPass.renderPassEvent = m_Settings.renderPassEvent;
            m_RenderPass.Setup(m_Settings, m_OverlayMaterial);
            renderer.EnqueuePass(m_RenderPass);
        }

        protected override void Dispose(bool disposing)
        {
            if (m_OverlayMaterial != null)
            {
                CoreUtils.Destroy(m_OverlayMaterial);
                m_OverlayMaterial = null;
            }

            m_RenderPass = null;
        }

        private sealed class AetherStrandAnimeOverlayPass : ScriptableRenderPass
        {
            // Red-team fix 5: one tag only. With three tags, a hair material that has both a
            // UniversalForward pass and an SRPDefaultUnlit pass (HairV2 depth/A2C + core) matched
            // twice and every override pass drew the same renderer two or three times.
            private static readonly ShaderTagId[] s_DefaultShaderTagIds =
            {
                new ShaderTagId("UniversalForward")
            };

            private static readonly ShaderTagId[] s_BrowsPassShaderTagIds =
            {
                new ShaderTagId("AetherStrandBrowsThroughBangs")
            };

            private static readonly int s_FaceStencilRefId = Shader.PropertyToID("_FaceStencilRef");
            private static readonly int s_HairStencilRefId = Shader.PropertyToID("_HairStencilRef");
            private static readonly int s_FringeLightDirVSId = Shader.PropertyToID("_AetherFringeLightDirVS");
            private static readonly int s_FringeShadowTintId = Shader.PropertyToID("_AetherFringeShadowTint");
            private static readonly int s_FringeShadowParamsId = Shader.PropertyToID("_AetherFringeShadowParams");
            private static readonly int s_CameraForwardWSId = Shader.PropertyToID("_AetherCameraForwardWS");
            private static readonly int s_BrowsParamsId = Shader.PropertyToID("_AetherBrowsParams");
            private static readonly int s_BrowsExtraParamsId = Shader.PropertyToID("_AetherBrowsExtraParams");

            private readonly ProfilingSampler m_FaceStencilSampler = new ProfilingSampler("AetherStrand.FaceStencilWrite");
            private readonly ProfilingSampler m_FringeShadowSampler = new ProfilingSampler("AetherStrand.FringeShadowOffset");
            private readonly ProfilingSampler m_HairStencilSampler = new ProfilingSampler("AetherStrand.HairStencilWrite");
            private readonly ProfilingSampler m_BrowsOverlaySampler = new ProfilingSampler("AetherStrand.BrowsThroughBangs");

            private Settings m_Settings;
            private Material m_OverlayMaterial;
            private int m_CachedFaceStencilRef = -1;
            private int m_CachedHairStencilRef = -1;

            private sealed class StencilWritePassData
            {
                public RendererListHandle rendererList;
            }

            private sealed class FringeShadowPassData
            {
                public RendererListHandle rendererList;
                public Vector4 lightDirVS;
                public Vector4 shadowTint;
                public Vector4 shadowParams;
            }

            private sealed class BrowsOverlayPassData
            {
                public RendererListHandle rendererList;
                public Vector4 cameraFacingWS;
                public Vector4 browsParams;
                public Vector4 browsExtraParams;
            }

            public void Setup(Settings settings, Material overlayMaterial)
            {
                m_Settings = settings;
                m_OverlayMaterial = overlayMaterial;

                if (m_OverlayMaterial != null && m_Settings != null)
                {
                    int clampedFaceRef = Mathf.Clamp(m_Settings.faceStencilRef, 1, 255);
                    if (m_CachedFaceStencilRef != clampedFaceRef)
                    {
                        m_OverlayMaterial.SetFloat(s_FaceStencilRefId, clampedFaceRef);
                        m_CachedFaceStencilRef = clampedFaceRef;
                    }

                    int clampedHairRef = Mathf.Clamp(m_Settings.hairStencilRef, 1, 255);
                    if (m_CachedHairStencilRef != clampedHairRef)
                    {
                        m_OverlayMaterial.SetFloat(s_HairStencilRefId, clampedHairRef);
                        m_CachedHairStencilRef = clampedHairRef;
                    }
                }
            }

            public override void RecordRenderGraph(RenderGraph renderGraph, ContextContainer frameData)
            {
                if (m_Settings == null || m_OverlayMaterial == null)
                {
                    return;
                }

                UniversalResourceData resourceData = frameData.Get<UniversalResourceData>();
                UniversalCameraData cameraData = frameData.Get<UniversalCameraData>();
                UniversalRenderingData renderingData = frameData.Get<UniversalRenderingData>();
                UniversalLightData lightData = frameData.Get<UniversalLightData>();

                if (resourceData.isActiveTargetBackBuffer ||
                    !resourceData.activeColorTexture.IsValid() ||
                    !resourceData.activeDepthTexture.IsValid())
                {
                    return;
                }

                if (m_Settings.enableFringeShadow)
                {
                    RecordFringeShadowPasses(renderGraph, resourceData, cameraData, renderingData, lightData);
                }

                if (m_Settings.enableBrowsThroughBangs)
                {
                    RecordBrowsThroughBangsPasses(renderGraph, resourceData, cameraData, renderingData);
                }
            }

            private static RenderStateBlock BuildStencilState(int stencilRef, CompareFunction compare, StencilOp passOp)
            {
                StencilState stencil = new StencilState(
                    enabled: true,
                    readMask: 255,
                    writeMask: 255,
                    compareFunction: compare,
                    passOperation: passOp,
                    failOperation: StencilOp.Keep,
                    zFailOperation: StencilOp.Keep);

                return new RenderStateBlock(RenderStateMask.Stencil)
                {
                    stencilReference = Mathf.Clamp(stencilRef, 1, 255),
                    stencilState = stencil
                };
            }

            private void RecordFringeShadowPasses(
                RenderGraph renderGraph,
                UniversalResourceData resourceData,
                UniversalCameraData cameraData,
                UniversalRenderingData renderingData,
                UniversalLightData lightData)
            {
                LayerMask casterLayerMask = m_Settings.useShadowProxyFallback
                    ? m_Settings.shadowProxyLayerMask
                    : m_Settings.hairLayerMask;

                RenderingLayerMask casterRenderingLayerMask = m_Settings.useShadowProxyFallback
                    ? m_Settings.shadowProxyRenderingLayerMask
                    : m_Settings.hairRenderingLayerMask;

                if (m_Settings.faceLayerMask.value == 0 || casterLayerMask.value == 0)
                {
                    return;
                }

                // Pass 1A: Write face stencil mask
                RendererListDesc faceListDesc = new RendererListDesc(
                    s_DefaultShaderTagIds,
                    renderingData.cullResults,
                    cameraData.camera)
                {
                    layerMask = m_Settings.faceLayerMask.value,
                    renderingLayerMask = casterMaskOrDefault(m_Settings.faceRenderingLayerMask),
                    renderQueueRange = RenderQueueRange.opaque,
                    sortingCriteria = SortingCriteria.CommonOpaque,
                    overrideMaterial = m_OverlayMaterial,
                    overrideMaterialPassIndex = k_PassFaceStencilWrite
                };

                RendererListHandle faceRendererList = renderGraph.CreateRendererList(in faceListDesc);

                using (IRasterRenderGraphBuilder builder = renderGraph.AddRasterRenderPass<StencilWritePassData>(
                    "AetherStrand_FaceStencilWrite",
                    out StencilWritePassData passData,
                    m_FaceStencilSampler))
                {
                    passData.rendererList = faceRendererList;
                    builder.UseRendererList(passData.rendererList);
                    builder.SetRenderAttachmentDepth(resourceData.activeDepthTexture, AccessFlags.ReadWrite);

                    builder.SetRenderFunc(static (StencilWritePassData data, RasterGraphContext context) =>
                    {
                        context.cmd.DrawRendererList(data.rendererList);
                    });
                }

                // Pass 1B: Draw offset hair fringe shadow strictly onto face stencil pixels
                Vector3 lightDirVS = ComputeMainLightDirectionViewSpace(cameraData, lightData);
                Color tint = m_Settings.fringeShadowTint;

                RendererListDesc fringeListDesc = new RendererListDesc(
                    s_DefaultShaderTagIds,
                    renderingData.cullResults,
                    cameraData.camera)
                {
                    layerMask = casterLayerMask.value,
                    renderingLayerMask = casterMaskOrDefault(casterRenderingLayerMask),
                    renderQueueRange = RenderQueueRange.all,
                    sortingCriteria = SortingCriteria.CommonOpaque,
                    // overrideShader (not overrideMaterial): the overlay pass runs with each hair
                    // material's own properties, so _AlphaMap and _A2CCutoff cut the card to its
                    // strands. An override material only has its own white _BaseMap, which turned
                    // every card into a solid rectangle. Materials without _AlphaMap (shadow
                    // proxies) fall back to the shader default (white = solid), which is correct.
                    overrideShader = m_OverlayMaterial.shader,
                    overrideShaderPassIndex = k_PassFringeShadowOffset,
                    // The hair material carries no _FaceStencilRef, so the stencil ref from the
                    // feature settings is applied through the state block instead.
                    stateBlock = BuildStencilState(m_Settings.faceStencilRef, CompareFunction.Equal, StencilOp.Zero)
                };

                RendererListHandle fringeRendererList = renderGraph.CreateRendererList(in fringeListDesc);

                using (IRasterRenderGraphBuilder builder = renderGraph.AddRasterRenderPass<FringeShadowPassData>(
                    "AetherStrand_FringeShadowOffset",
                    out FringeShadowPassData passData,
                    m_FringeShadowSampler))
                {
                    passData.rendererList = fringeRendererList;
                    passData.lightDirVS = new Vector4(lightDirVS.x, lightDirVS.y, lightDirVS.z, 1.0f);
                    passData.shadowTint = new Vector4(tint.r, tint.g, tint.b, tint.a);
                    passData.shadowParams = new Vector4(
                        m_Settings.fringeOffsetScale,
                        m_Settings.fringeDepthBias,
                        m_Settings.fringeEdgeSoftness,
                        m_Settings.useShadowProxyFallback ? 1.0f : 0.0f);

                    builder.UseRendererList(passData.rendererList);
                    builder.SetRenderAttachment(resourceData.activeColorTexture, 0, AccessFlags.Write);
                    builder.SetRenderAttachmentDepth(resourceData.activeDepthTexture, AccessFlags.ReadWrite);
                    builder.AllowGlobalStateModification(true);

                    builder.SetRenderFunc(static (FringeShadowPassData data, RasterGraphContext context) =>
                    {
                        context.cmd.SetGlobalVector(s_FringeLightDirVSId, data.lightDirVS);
                        context.cmd.SetGlobalVector(s_FringeShadowTintId, data.shadowTint);
                        context.cmd.SetGlobalVector(s_FringeShadowParamsId, data.shadowParams);
                        context.cmd.DrawRendererList(data.rendererList);
                    });
                }
            }

            private void RecordBrowsThroughBangsPasses(
                RenderGraph renderGraph,
                UniversalResourceData resourceData,
                UniversalCameraData cameraData,
                UniversalRenderingData renderingData)
            {
                if (m_Settings.hairLayerMask.value == 0 || m_Settings.browLayerMask.value == 0)
                {
                    return;
                }

                // Pass 2A: Write hair stencil mask (default ref = 2)
                RendererListDesc hairListDesc = new RendererListDesc(
                    s_DefaultShaderTagIds,
                    renderingData.cullResults,
                    cameraData.camera)
                {
                    layerMask = m_Settings.hairLayerMask.value,
                    renderingLayerMask = casterMaskOrDefault(m_Settings.hairRenderingLayerMask),
                    renderQueueRange = RenderQueueRange.all,
                    sortingCriteria = SortingCriteria.CommonOpaque,
                    // Same per-card alpha reason as the fringe pass above.
                    overrideShader = m_OverlayMaterial.shader,
                    overrideShaderPassIndex = k_PassHairStencilWrite,
                    stateBlock = BuildStencilState(m_Settings.hairStencilRef, CompareFunction.Always, StencilOp.Replace)
                };

                RendererListHandle hairRendererList = renderGraph.CreateRendererList(in hairListDesc);

                using (IRasterRenderGraphBuilder builder = renderGraph.AddRasterRenderPass<StencilWritePassData>(
                    "AetherStrand_HairStencilWrite",
                    out StencilWritePassData passData,
                    m_HairStencilSampler))
                {
                    passData.rendererList = hairRendererList;
                    builder.UseRendererList(passData.rendererList);
                    builder.SetRenderAttachmentDepth(resourceData.activeDepthTexture, AccessFlags.ReadWrite);

                    builder.SetRenderFunc(static (StencilWritePassData data, RasterGraphContext context) =>
                    {
                        context.cmd.DrawRendererList(data.rendererList);
                    });
                }

                // Pass 2B: Draw brows through bangs where hair stencil matches, ZTest Always, cosine fade
                ShaderTagId[] browTags = m_Settings.useMaterialBrowsPass
                    ? s_BrowsPassShaderTagIds
                    : s_DefaultShaderTagIds;

                RendererListDesc browListDesc = new RendererListDesc(
                    browTags,
                    renderingData.cullResults,
                    cameraData.camera)
                {
                    layerMask = m_Settings.browLayerMask.value,
                    renderingLayerMask = casterMaskOrDefault(m_Settings.browRenderingLayerMask),
                    renderQueueRange = RenderQueueRange.all,
                    sortingCriteria = SortingCriteria.CommonTransparent
                };

                if (!m_Settings.useMaterialBrowsPass)
                {
                    browListDesc.overrideMaterial = m_OverlayMaterial;
                    browListDesc.overrideMaterialPassIndex = k_PassBrowsThroughBangs;
                }

                RendererListHandle browRendererList = renderGraph.CreateRendererList(in browListDesc);

                // Camera-facing vector aligned with a character looking straight at the camera
                Vector3 camForward = cameraData.camera != null
                    ? -cameraData.camera.transform.forward
                    : Vector3.back;
                camForward.Normalize();

                using (IRasterRenderGraphBuilder builder = renderGraph.AddRasterRenderPass<BrowsOverlayPassData>(
                    "AetherStrand_BrowsThroughBangs",
                    out BrowsOverlayPassData passData,
                    m_BrowsOverlaySampler))
                {
                    passData.rendererList = browRendererList;
                    passData.cameraFacingWS = new Vector4(camForward.x, camForward.y, camForward.z, 1.0f);
                    passData.browsParams = new Vector4(
                        m_Settings.browOverlayAlpha,
                        m_Settings.cosineFadeEnd,
                        m_Settings.cosineFadeStart,
                        m_Settings.farSideFadeStart);
                    passData.browsExtraParams = new Vector4(
                        m_Settings.farSideFadeEnd,
                        m_Settings.farSideNormalThreshold,
                        0.0f,
                        0.0f);

                    builder.UseRendererList(passData.rendererList);
                    builder.SetRenderAttachment(resourceData.activeColorTexture, 0, AccessFlags.Write);
                    builder.SetRenderAttachmentDepth(resourceData.activeDepthTexture, AccessFlags.Read);
                    builder.AllowGlobalStateModification(true);

                    builder.SetRenderFunc(static (BrowsOverlayPassData data, RasterGraphContext context) =>
                    {
                        context.cmd.SetGlobalVector(s_CameraForwardWSId, data.cameraFacingWS);
                        context.cmd.SetGlobalVector(s_BrowsParamsId, data.browsParams);
                        context.cmd.SetGlobalVector(s_BrowsExtraParamsId, data.browsExtraParams);
                        context.cmd.DrawRendererList(data.rendererList);
                    });
                }
            }

            private Vector3 ComputeMainLightDirectionViewSpace(UniversalCameraData cameraData, UniversalLightData lightData)
            {
                Vector3 lightTravelDirWS;
                int mainLightIndex = lightData.mainLightIndex;

                if (mainLightIndex >= 0 && mainLightIndex < lightData.visibleLights.Length)
                {
                    VisibleLight mainLight = lightData.visibleLights[mainLightIndex];
                    // Column 2 of localToWorldMatrix is the directional light's forward (ray travel) direction
                    Vector4 forwardCol = mainLight.localToWorldMatrix.GetColumn(2);
                    lightTravelDirWS = new Vector3(forwardCol.x, forwardCol.y, forwardCol.z);
                }
                else
                {
                    lightTravelDirWS = m_Settings.fallbackLightDirectionWS;
                }

                if (lightTravelDirWS.sqrMagnitude < 1e-6f)
                {
                    lightTravelDirWS = new Vector3(0.35f, -0.75f, 0.55f);
                }

                lightTravelDirWS.Normalize();

                Matrix4x4 viewMatrix = cameraData.GetViewMatrix();
                Vector3 lightDirVS = viewMatrix.MultiplyVector(lightTravelDirWS);

                // Project onto view XY plane with deterministic downward fallback when light is head-on
                Vector2 xy = new Vector2(lightDirVS.x, lightDirVS.y);
                float xyLenSq = xy.sqrMagnitude;
                if (xyLenSq < 1e-5f)
                {
                    return new Vector3(0.0f, -1.0f, 0.0f);
                }

                float invLen = 1.0f / Mathf.Sqrt(xyLenSq);
                return new Vector3(xy.x * invLen, xy.y * invLen, 0.0f);
            }

            private static uint casterMaskOrDefault(RenderingLayerMask mask)
            {
                uint value = mask.value;
                return value == 0u ? uint.MaxValue : value;
            }
        }
    }
}

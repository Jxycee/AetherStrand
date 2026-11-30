// AetherStrand 2.0 — Milestone M2 (AET-28 & AET-7)
// Dual-Tiling Scalp Fade Shader v2 for Unity 6 URP (17.x / Forward+)
// 100% SRP-Batcher safe: single shared UnityPerMaterial CBUFFER across all passes.
// Clean-room, deterministic, zero third-party references.

Shader "AetherStrand/ScalpFadeV2_URP"
{
    Properties
    {
        [Header(Base Scalp and Hair Colors)]
        _SkinBaseMap ("Skin Base Albedo (RGB)", 2D) = "white" {}
        _SkinTint ("Skin Base Tint", Color) = (0.84, 0.68, 0.58, 1.0)
        _HairBaseColor ("Hair Color Tint", Color) = (0.16, 0.12, 0.09, 1.0)
        _HairTipColor ("Hair Tip / Sheen Tint", Color) = (0.28, 0.22, 0.17, 1.0)

        [Header(Shared Follicle Distance Field and Length Mask)]
        // R = SDF encoded (0.5 = hairline edge), G = LengthNorm, B = Density, A = SideburnWeight
        _FollicleMaskTex ("Shared Follicle Mask (RGBA)", 2D) = "gray" {}
        // CL-6 option B: the head mesh carries scalp UV in its own channel (x = u unwrapped across the back seam, y = v,
        // z = on-scalp weight); the mask is sampled from it, never from the skin UV. AetherStrandScalpUvChannel bakes it.
        [KeywordEnum(UV1, UV2, UV3, UV4, UV5, UV6, UV7)] _ScalpUv ("Scalp UV Channel", Float) = 0
        _MaxLengthMm ("Max Hair Length (mm)", Range(2.0, 120.0)) = 48.0
        _HairlineSoftness ("Hairline SDF Softness", Range(0.005, 0.25)) = 0.065
        // Mask value where hair roots begin (the compiler's minFollicleMask) and which way the edge ramp runs from it:
        // 0 = inward (paint starts at the edge, full _HairlineSoftness inside it), 1 = outward (paint is full at every root
        // and fades out over the softness beyond them, never below mask 0).
        _FollicleEdge ("Follicle Mask Edge (roots at or above)", Range(0.0, 1.0)) = 0.5
        _EdgeOutward ("Edge Ramp Outward", Range(0.0, 1.0)) = 0.0
        // Feathered hairline: two octaves of value noise in scalp UV move the mask edge by up to this much (mask units). Only
        // the edge moves (weight mask*(1-mask)), so full scalp stays full and bare skin stays bare. Cells: x around the head
        // (an integer, so the noise wraps at the back seam), y from nape to crown.
        _EdgeBreakup ("Edge Breakup (mask units)", Range(0.0, 0.5)) = 0.0
        _EdgeBreakupCells ("Edge Breakup Cells (X around, Y nape to crown)", Vector) = (64.0, 24.0, 0.0, 0.0)
        _HairlinePorosity ("Hairline Porosity (Prevents Dark Band)", Range(0.0, 1.0)) = 0.58
        _MaxHairTintCoverage ("Max Scalp Hair Tint Coverage", Range(0.1, 1.0)) = 0.86
        _SideburnDensityBoost ("Sideburn Stubble Density Scale", Range(0.2, 1.5)) = 0.92
        _FadeStartMm ("Fade: Length Where Paint Starts (mm)", Range(0.0, 60.0)) = 0.0
        _FadeFullMm ("Fade: Length At Full Paint (mm)", Range(0.5, 120.0)) = 48.0
        _FadeCurve ("Fade: Ramp Exponent", Range(0.2, 4.0)) = 1.0
        // Edge width at the follicle-mask boundary for short hair (mask units); 0 = _HairlineSoftness everywhere.
        _FadeEdgeSoftness ("Fade: Short-Hair Edge Softness", Range(0.0, 0.5)) = 0.0

        [Header(Dual Tiling Follicle and Stubble Patterns)]
        _FollicleDetailTexA ("Follicle Stubble Pattern A (R=Density G=MicroAO)", 2D) = "gray" {}
        _FollicleDetailTexB ("Follicle Stubble Pattern B (R=Density G=MicroAO)", 2D) = "gray" {}
        _NoiseBlendTex ("Low-Freq Organic Blend Noise (RG=Offset B=Blend)", 2D) = "gray" {}
        _TilingA ("Pattern A Tiling (XY) & Angle Rad (Z)", Vector) = (26.0, 26.0, 0.37, 0.0)
        _TilingB ("Pattern B Tiling (XY) & Angle Rad (Z)", Vector) = (41.0, 41.0, 1.19, 0.0)
        _NoiseTiling ("Noise Blend Tiling & Warp Strength (Z)", Vector) = (3.7, 3.7, 0.11, 0.0)
        _StubbleContrast ("Stubble Contrast", Range(0.2, 2.5)) = 1.25
        _FadeTextureStrength ("Fade Gradient Texture Strength", Range(0.0, 1.5)) = 1.0

        [Header(Root Darkening and Anisotropic Sheen)]
        _RootDarkening ("Length-Weighted Root Darkening", Range(0.0, 0.75)) = 0.28
        _Smoothness ("Base Scalp Smoothness", Range(0.0, 1.0)) = 0.32
        _AnisoStrength ("Anisotropic Sheen Strength", Range(0.0, 1.0)) = 0.24
        _AnisoShift ("Anisotropic Tangent Shift", Range(-0.5, 0.5)) = 0.08
        _AnisoRoughness ("Anisotropic Specular Roughness", Range(0.08, 0.85)) = 0.36
        _AnisoTint ("Anisotropic Sheen Tint", Color) = (0.95, 0.90, 0.85, 1.0)

        [Header(Lowest LOD Baked Scalp Fallback)]
        _BakedScalpFallbackTex ("Baked Scalp Fallback (RGB)", 2D) = "gray" {}
        _LodFallbackBlend ("Manual LOD Fallback Blend", Range(0.0, 1.0)) = 0.0
        // 0 = no baked fallback texture is bound: keep the painted albedo at every distance (the default gray would
        // otherwise replace the paint and the face from _LodFallbackStartDist on).
        [MaterialToggle] _UseBakedFallback ("Use Baked Fallback Texture", Float) = 1.0
        _LodFallbackStartDist ("Auto LOD Fallback Start Dist (m)", Range(1.0, 30.0)) = 6.0
        _LodFallbackEndDist ("Auto LOD Fallback End Dist (m)", Range(2.0, 60.0)) = 14.0

        [Header(Optional Buzz and Fade Shell Layer 1 to 10 mm)]
        [Toggle(_AETHER_SHELL_LAYER)] _EnableShellLayer ("Enable Buzz/Fade Shell Layer", Float) = 0.0
        _ShellIndexNorm ("Shell Index Normalized (0=Base, 1=Tip)", Range(0.0, 1.0)) = 0.0
        _ShellMaxHeightMm ("Max Shell Stack Height (mm)", Range(1.0, 12.0)) = 10.0
        _ShellExtrusionMeters ("Shell Normal Extrusion (m)", Range(0.0, 0.015)) = 0.0
        _ShellOpacityFalloff ("Shell Opacity Falloff", Range(0.2, 3.0)) = 1.15
        _ShellInvertedAO ("Shell Inverted-AO Strength (Base Darker)", Range(0.0, 0.85)) = 0.45
        _ShellAlphaCutoff ("Shell Alpha Clip Cutoff", Range(0.01, 0.95)) = 0.18
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "Opaque"
            "RenderPipeline" = "UniversalPipeline"
            "Queue" = "Geometry"
        }
        LOD 300

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

        // Vertex input semantic of the scalp UV channel (material keyword from _ScalpUv; UV1 when none is set).
        #if defined(_SCALPUV_UV2)
            #define AETHER_SCALPUV_SEMANTIC TEXCOORD2
        #elif defined(_SCALPUV_UV3)
            #define AETHER_SCALPUV_SEMANTIC TEXCOORD3
        #elif defined(_SCALPUV_UV4)
            #define AETHER_SCALPUV_SEMANTIC TEXCOORD4
        #elif defined(_SCALPUV_UV5)
            #define AETHER_SCALPUV_SEMANTIC TEXCOORD5
        #elif defined(_SCALPUV_UV6)
            #define AETHER_SCALPUV_SEMANTIC TEXCOORD6
        #elif defined(_SCALPUV_UV7)
            #define AETHER_SCALPUV_SEMANTIC TEXCOORD7
        #else
            #define AETHER_SCALPUV_SEMANTIC TEXCOORD1
        #endif

        TEXTURE2D(_SkinBaseMap);            SAMPLER(sampler_SkinBaseMap);
        TEXTURE2D(_FollicleMaskTex);        SAMPLER(sampler_FollicleMaskTex);
        TEXTURE2D(_FollicleDetailTexA);     SAMPLER(sampler_FollicleDetailTexA);
        TEXTURE2D(_FollicleDetailTexB);     SAMPLER(sampler_FollicleDetailTexB);
        TEXTURE2D(_NoiseBlendTex);          SAMPLER(sampler_NoiseBlendTex);
        TEXTURE2D(_BakedScalpFallbackTex);  SAMPLER(sampler_BakedScalpFallbackTex);

        // 100% SRP-Batcher compatible UnityPerMaterial CBUFFER — identical across every pass.
        CBUFFER_START(UnityPerMaterial)
            float4 _SkinBaseMap_ST;
            float4 _FollicleMaskTex_ST;
            half4  _SkinTint;
            half4  _HairBaseColor;
            half4  _HairTipColor;
            half4  _AnisoTint;
            float4 _TilingA;
            float4 _TilingB;
            float4 _NoiseTiling;

            float _MaxLengthMm;
            float _HairlineSoftness;
            float _FollicleEdge;
            float _EdgeOutward;
            float _EdgeBreakup;
            float4 _EdgeBreakupCells;
            float _HairlinePorosity;
            float _MaxHairTintCoverage;
            float _SideburnDensityBoost;
            float _ScalpUv;
            float _FadeStartMm;
            float _FadeFullMm;
            float _FadeCurve;
            float _FadeEdgeSoftness;

            float _StubbleContrast;
            float _FadeTextureStrength;

            float _RootDarkening;
            float _Smoothness;
            float _AnisoStrength;
            float _AnisoShift;
            float _AnisoRoughness;

            float _LodFallbackBlend;
            float _UseBakedFallback;
            float _LodFallbackStartDist;
            float _LodFallbackEndDist;

            float _EnableShellLayer;
            float _ShellIndexNorm;
            float _ShellMaxHeightMm;
            float _ShellExtrusionMeters;
            float _ShellOpacityFalloff;
            float _ShellInvertedAO;
            float _ShellAlphaCutoff;
        CBUFFER_END

        // Rotates 2D UV coordinates around origin by angleRad
        float2 RotateUV(float2 uv, float angleRad)
        {
            float s, c;
            sincos(angleRad, s, c);
            return float2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
        }

        // Fast deterministic 2D value hash for micro-de-tiling fallback
        float Hash21(float2 p)
        {
            p = frac(p * float2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return frac(p.x * p.y);
        }

        // Evaluates dual-tiling + rotated micro-tap follicle pattern with zero tile repetition
        half2 SampleDualTilingFollicle(float2 uv)
        {
            float2 noiseUV = uv * _NoiseTiling.xy;
            half3 noiseSample = SAMPLE_TEXTURE2D(_NoiseBlendTex, sampler_NoiseBlendTex, noiseUV).rgb;
            float2 warp = (noiseSample.rg * 2.0 - 1.0) * _NoiseTiling.z;

            // Tap A: primary follicle/stubble pattern
            float2 uvA = RotateUV(uv + warp, _TilingA.z) * _TilingA.xy;
            half2 tapA = SAMPLE_TEXTURE2D(_FollicleDetailTexA, sampler_FollicleDetailTexA, uvA).rg;

            // Tap B: incommensurate scale & rotated secondary stubble pattern
            float2 uvB = RotateUV(uv - warp * 0.73 + float2(0.317, 0.619), _TilingB.z) * _TilingB.xy;
            half2 tapB = SAMPLE_TEXTURE2D(_FollicleDetailTexB, sampler_FollicleDetailTexB, uvB).rg;

            // Tap C: subtle 3rd rotated micro-pore tap to eliminate any residual harmonic grid
            float2 uvC = RotateUV(uv + warp * 0.41 + float2(0.713, 0.193), _TilingA.z + 2.094395) * (_TilingA.xy * 1.37);
            half2 tapC = SAMPLE_TEXTURE2D(_FollicleDetailTexA, sampler_FollicleDetailTexA, uvC).rg;

            half wB = saturate(noiseSample.b);
            half2 blendedAB = lerp(tapA, tapB, wB);
            half2 combined = lerp(blendedAB, tapC, half(0.22));

            // Shape stubble contrast around midpoint
            combined.r = saturate((combined.r - half(0.5)) * half(_StubbleContrast) + half(0.5));
            return combined;
        }

        // Value noise on a lattice that repeats every periodX cells in x (scalp u wraps at 1; seam-shifted u past 1 stays
        // continuous because the lattice index is wrapped, not the coordinate).
        float WrappedValueNoise(float2 p, float periodX)
        {
            float2 i = floor(p);
            float2 f = frac(p);
            f = f * f * (3.0 - 2.0 * f);
            float x0 = i.x - periodX * floor(i.x / periodX);
            float x1 = (x0 + 1.0) - periodX * floor((x0 + 1.0) / periodX);
            float a = Hash21(float2(x0, i.y));
            float b = Hash21(float2(x1, i.y));
            float c = Hash21(float2(x0, i.y + 1.0));
            float d = Hash21(float2(x1, i.y + 1.0));
            return lerp(lerp(a, b, f.x), lerp(c, d, f.x), f.y);
        }

        // Follicle mask from the scalp UV channel (repeat in U across the unwrapped seam, clamp in V), with its own transform.
        // R carries the feathered edge (_EdgeBreakup) so every pass sees the same hairline.
        half4 SampleFollicleMask(float3 scalpUv)
        {
            float2 maskUV = TRANSFORM_TEX(scalpUv.xy, _FollicleMaskTex);
            half4 m = SAMPLE_TEXTURE2D(_FollicleMaskTex, sampler_FollicleMaskTex, maskUV);
            if (_EdgeBreakup > 0.0)
            {
                float cellsX = max(round(_EdgeBreakupCells.x), 1.0);
                float2 p = scalpUv.xy * float2(cellsX, max(_EdgeBreakupCells.y, 1.0));
                float n = WrappedValueNoise(p, cellsX) * 0.65 + WrappedValueNoise(p * 2.0 + 17.0, cellsX * 2.0) * 0.35;
                float edge = saturate(m.r * (1.0 - m.r) * 4.0);
                m.r = half(saturate(m.r + (n - 0.5) * 2.0 * _EdgeBreakup * edge));
            }
            return m;
        }

        // Hairline edge weight from the stored follicle mask: a ramp of width softness (mask units) placed at _FollicleEdge,
        // inward or outward by _EdgeOutward and clipped to the mask range.
        half HairlineEdgeWeight(half mask, float softness)
        {
            if (mask <= 0.0) return half(0.0);
            float lo = saturate(_FollicleEdge - softness * _EdgeOutward);
            float hi = saturate(_FollicleEdge + softness * (1.0 - _EdgeOutward));
            if (hi <= lo) return half(step(_FollicleEdge, mask));
            return half(smoothstep(lo, hi, mask));
        }

        // Evaluates shell clip alpha when _AETHER_SHELL_LAYER is active (1-10 mm buzz/fade shells)
        half EvaluateShellAlpha(half4 maskSample, half stubbleDensity, half scalpWeight)
        {
            float hairLengthMm = maskSample.g * _MaxLengthMm;
            float currentShellMm = _ShellIndexNorm * _ShellMaxHeightMm;

            // Only render shell where local length reaches this shell's height
            float heightMask = smoothstep(currentShellMm - 0.85, currentShellMm + 0.65, hairLengthMm);
            float hairlineMask = HairlineEdgeWeight(maskSample.r, _HairlineSoftness);

            // Taper follicle strands as shell index approaches tip (0 -> 1)
            float radialTaper = pow(saturate(1.0 - _ShellIndexNorm * 0.82), _ShellOpacityFalloff);
            float shellCoverage = stubbleDensity * maskSample.b * heightMask * hairlineMask * radialTaper * scalpWeight;
            return half(saturate(shellCoverage));
        }
        ENDHLSL

        // =====================================================================
        // Pass 1: ForwardLit (Unity 6 URP Forward+ with Anisotropic Sheen)
        // =====================================================================
        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForward" }

            Cull Back
            ZWrite On

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex VertForward
            #pragma fragment FragForward

            #pragma shader_feature_local _AETHER_SHELL_LAYER
            // shader_feature: the paint material is made at editor fit time and saved as an asset, so a build keeps the
            // channel variant it uses. A material made at runtime in a player needs its variant in a ShaderVariantCollection.
            #pragma shader_feature_local _SCALPUV_UV1 _SCALPUV_UV2 _SCALPUV_UV3 _SCALPUV_UV4 _SCALPUV_UV5 _SCALPUV_UV6 _SCALPUV_UV7

            // Unity 6 URP Forward+ & Shadow keywords
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fragment _ _LIGHT_COOKIES
            #pragma multi_compile_fog
            #pragma multi_compile_instancing

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
                float4 tangentOS  : TANGENT;
                float2 uv         : TEXCOORD0;
                float3 scalpUv    : AETHER_SCALPUV_SEMANTIC;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS  : SV_POSITION;
                float2 uv          : TEXCOORD0;
                float3 positionWS  : TEXCOORD1;
                float3 normalWS    : TEXCOORD2;
                float3 tangentWS   : TEXCOORD3;
                float3 bitangentWS : TEXCOORD4;
                float  fogFactor   : TEXCOORD5;
                float3 scalpUv     : TEXCOORD6;
                UNITY_VERTEX_INPUT_INSTANCE_ID
                UNITY_VERTEX_OUTPUT_STEREO
            };

            Varyings VertForward(Attributes IN)
            {
                Varyings OUT;
                UNITY_SETUP_INSTANCE_ID(IN);
                UNITY_TRANSFER_INSTANCE_ID(IN, OUT);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(OUT);

                float3 posOS = IN.positionOS.xyz;
                #if defined(_AETHER_SHELL_LAYER)
                    posOS += normalize(IN.normalOS) * (_ShellIndexNorm * _ShellExtrusionMeters);
                #endif

                VertexPositionInputs posInputs = GetVertexPositionInputs(posOS);
                VertexNormalInputs normInputs = GetVertexNormalInputs(IN.normalOS, IN.tangentOS);

                OUT.positionCS = posInputs.positionCS;
                OUT.positionWS = posInputs.positionWS;
                OUT.normalWS = normInputs.normalWS;
                OUT.tangentWS = normInputs.tangentWS;
                OUT.bitangentWS = normInputs.bitangentWS;
                OUT.uv = TRANSFORM_TEX(IN.uv, _SkinBaseMap);
                OUT.scalpUv = IN.scalpUv;
                OUT.fogFactor = ComputeFogFactor(posInputs.positionCS.z);
                return OUT;
            }

            // Kajiya-Kay / Marschner-inspired subtle anisotropic sheen for lock-lighting parity
            half3 ComputeAnisotropicSheen(
                half3 lightColor,
                half3 lightDir,
                half3 viewDir,
                half3 normalWS,
                half3 strandTangent,
                half  hairPresence,
                half  roughness)
            {
                half3 shiftedT = normalize(strandTangent + normalWS * half(_AnisoShift));
                half3 H = normalize(lightDir + viewDir);
                half dotTH = dot(shiftedT, H);
                half sinTH = sqrt(max(half(0.0001), half(1.0) - dotTH * dotTH));
                half dirAtten = smoothstep(half(-1.0), half(0.0), dotTH);
                half exponent = lerp(half(64.0), half(8.0), saturate(roughness));
                half spec = dirAtten * pow(sinTH, exponent);
                half ndotl = saturate(dot(normalWS, lightDir));
                return lightColor * _AnisoTint.rgb * _HairTipColor.rgb * (spec * ndotl * hairPresence * half(_AnisoStrength));
            }

            half4 FragForward(Varyings IN) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(IN);
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(IN);

                half4 maskSample = SampleFollicleMask(IN.scalpUv);
                half  scalpWeight = half(saturate(IN.scalpUv.z));

                // Unpack shared Follicle Distance-Field + Length Mask
                half  lengthNorm = maskSample.g;
                half  densityMask = maskSample.b;
                half  sideburnWeight = maskSample.a;

                // Dual-tiling noise-blended follicle / stubble pattern
                half2 dualStubble = SampleDualTilingFollicle(IN.uv);
                half  stubblePattern = dualStubble.r;
                half  microAO = dualStubble.g;

                #if defined(_AETHER_SHELL_LAYER)
                    half shellAlpha = EvaluateShellAlpha(maskSample, stubblePattern, scalpWeight);
                    clip(shellAlpha - half(_ShellAlphaCutoff));
                #endif

                // Hair length here (mm) and how far it is through the fade ramp.
                float hairLengthMm = lengthNorm * _MaxLengthMm;
                float fadeLen = smoothstep(_FadeStartMm, max(_FadeFullMm, _FadeStartMm + 0.01), hairLengthMm);

                // Porous hairline blending: crisp where the hair is long (front hairline), tapered into the skin over
                // _FadeEdgeSoftness where it is short (around the ears and nape), as a barber blends a fade.
                float edgeSoftness = _FadeEdgeSoftness > 0.0 ? lerp(_FadeEdgeSoftness, _HairlineSoftness, fadeLen) : _HairlineSoftness;
                half hairlineEdge = HairlineEdgeWeight(maskSample.r, max(edgeSoftness, 0.005));
                half effectiveDensity = saturate(densityMask * lerp(half(1.0), half(_SideburnDensityBoost), sideburnWeight));

                // Fade gradient combines length-driven density with crisp dual-tiling stubble texture
                half stubbleWeight = lerp(half(0.45), half(1.0), saturate(stubblePattern * half(_FadeTextureStrength)));
                half porousMask = saturate(hairlineEdge * effectiveDensity * lerp(half(1.0), stubbleWeight, half(_HairlinePorosity)));

                // Fade ramp by hair length: skin below _FadeStartMm, full paint from _FadeFullMm up (constant under the top-zone
                // locks, so the paint there never depends on u near the crown pole). Off the scalp (ears, face, neck) z is 0.
                half fadeRamp = half(pow(fadeLen, max(_FadeCurve, 0.01)));
                half coverage = saturate(porousMask * half(_MaxHairTintCoverage) * fadeRamp * scalpWeight);

                // Skin base albedo + hair color tint (porous blend lets skin breathe at hairlines)
                half3 skinAlbedo = SAMPLE_TEXTURE2D(_SkinBaseMap, sampler_SkinBaseMap, IN.uv).rgb * _SkinTint.rgb;
                half3 hairAlbedo = lerp(_HairBaseColor.rgb, _HairTipColor.rgb, saturate(lengthNorm * half(0.35)));

                // Length-weighted root darkening (avoids dark hairline band on 0.5 mm skin-fade)
                half rootAO = half(1.0) - half(_RootDarkening) * lengthNorm * effectiveDensity * lerp(half(0.6), half(1.0), microAO);
                half3 shadedHair = hairAlbedo * rootAO;

                #if defined(_AETHER_SHELL_LAYER)
                    // Inverted-AO gradient across 1-10 mm buzz shells: darker at base (0), brighter at tips (1)
                    half invertedAO = lerp(half(1.0) - half(_ShellInvertedAO), half(1.0), half(_ShellIndexNorm));
                    shadedHair *= invertedAO;
                #endif

                half3 detailedAlbedo = lerp(skinAlbedo, shadedHair, coverage);

                // Lowest-LOD baked scalp fallback blend (auto distance + manual override)
                float camDist = distance(_WorldSpaceCameraPos.xyz, IN.positionWS);
                float autoLodT = saturate((camDist - _LodFallbackStartDist) / max(_LodFallbackEndDist - _LodFallbackStartDist, 0.01));
                half  lodBlend = half(saturate(max(_LodFallbackBlend, autoLodT) * _UseBakedFallback));
                half3 bakedFallback = SAMPLE_TEXTURE2D(_BakedScalpFallbackTex, sampler_BakedScalpFallbackTex, IN.uv).rgb;
                half3 finalAlbedo = lerp(detailedAlbedo, bakedFallback, lodBlend);

                // Setup URP InputData for Forward+ lighting
                InputData inputData = (InputData)0;
                inputData.positionWS = IN.positionWS;
                inputData.normalWS = normalize(IN.normalWS);
                inputData.viewDirectionWS = GetWorldSpaceNormalizeViewDir(IN.positionWS);
                inputData.shadowCoord = TransformWorldToShadowCoord(IN.positionWS);
                inputData.fogCoord = InitializeInputDataFog(float4(IN.positionWS, 1.0), IN.fogFactor);
                inputData.bakedGI = SampleSH(inputData.normalWS);
                inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(IN.positionCS);
                inputData.shadowMask = half4(1.0, 1.0, 1.0, 1.0);

                // Hair strand flow: down the scalp, i.e. against the world direction of increasing scalp v, from the scalp UV
                // channel's screen-space derivatives (cotangent frame); the skin UV0 tangent says nothing about hair flow.
                float3 dp1 = ddx(IN.positionWS), dp2 = ddy(IN.positionWS);
                float2 duv1 = ddx(IN.scalpUv.xy), duv2 = ddy(IN.scalpUv.xy);
                float3 dp2perp = cross(dp2, inputData.normalWS), dp1perp = cross(inputData.normalWS, dp1);
                // This is det * grad(v) with det = dot(N, dp1 x dp2); its sign flips with the screen-space handedness
                // (platform y direction, mirrored views), so multiply by sign(det) before normalising.
                float frameDet = dot(inputData.normalWS, cross(dp1, dp2));
                float3 upScalp = (dp2perp * duv1.y + dp1perp * duv2.y) * (frameDet < 0.0 ? -1.0 : 1.0);
                half3 strandFlowWS = dot(upScalp, upScalp) > 1e-20 ? half3(normalize(-upScalp)) : normalize(-IN.bitangentWS);
                half  roughness = half(1.0) - half(_Smoothness);
                half  anisoPresence = coverage * (half(1.0) - lodBlend * half(0.75));

                // Main directional light + diffuse + subtle anisotropic sheen
                Light mainLight = GetMainLight(inputData.shadowCoord, inputData.positionWS, inputData.shadowMask);
                half mainAtten = mainLight.distanceAttenuation * mainLight.shadowAttenuation;
                half mainNdotL = saturate(dot(inputData.normalWS, mainLight.direction));

                half3 lighting = inputData.bakedGI * finalAlbedo;
                lighting += finalAlbedo * mainLight.color * (mainNdotL * mainAtten);
                lighting += ComputeAnisotropicSheen(
                    mainLight.color * mainAtten,
                    mainLight.direction,
                    inputData.viewDirectionWS,
                    inputData.normalWS,
                    strandFlowWS,
                    anisoPresence,
                    half(_AnisoRoughness)
                );

                // Forward+ / Additional lights loop (Unity 6 URP 17+ compatible)
                #if defined(_ADDITIONAL_LIGHTS)
                    uint pixelLightCount = GetAdditionalLightsCount();
                    LIGHT_LOOP_BEGIN(pixelLightCount)
                        Light addLight = GetAdditionalLight(lightIndex, inputData.positionWS, inputData.shadowMask);
                        half addAtten = addLight.distanceAttenuation * addLight.shadowAttenuation;
                        half addNdotL = saturate(dot(inputData.normalWS, addLight.direction));
                        lighting += finalAlbedo * addLight.color * (addNdotL * addAtten);
                        lighting += ComputeAnisotropicSheen(
                            addLight.color * addAtten,
                            addLight.direction,
                            inputData.viewDirectionWS,
                            inputData.normalWS,
                            strandFlowWS,
                            anisoPresence,
                            half(_AnisoRoughness)
                        );
                    LIGHT_LOOP_END
                #endif

                lighting = MixFog(lighting, inputData.fogCoord);
                return half4(lighting, half(1.0));
            }
            ENDHLSL
        }

        // =====================================================================
        // Pass 2: ShadowCaster (SRP-Batcher safe)
        // =====================================================================
        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode" = "ShadowCaster" }

            ZWrite On
            ZTest LEqual
            ColorMask 0
            Cull Back

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex VertShadow
            #pragma fragment FragShadow
            #pragma shader_feature_local _AETHER_SHELL_LAYER
            // shader_feature: the paint material is made at editor fit time and saved as an asset, so a build keeps the
            // channel variant it uses. A material made at runtime in a player needs its variant in a ShaderVariantCollection.
            #pragma shader_feature_local _SCALPUV_UV1 _SCALPUV_UV2 _SCALPUV_UV3 _SCALPUV_UV4 _SCALPUV_UV5 _SCALPUV_UV6 _SCALPUV_UV7
            #pragma multi_compile_instancing
            #pragma multi_compile_vertex _ _CASTING_PUNCTUAL_LIGHT_SHADOW

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"

            float3 _LightDirection;
            float3 _LightPosition;

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
                float2 uv         : TEXCOORD0;
                float3 scalpUv    : AETHER_SCALPUV_SEMANTIC;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv         : TEXCOORD0;
                float3 scalpUv    : TEXCOORD1;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            Varyings VertShadow(Attributes IN)
            {
                Varyings OUT;
                UNITY_SETUP_INSTANCE_ID(IN);
                UNITY_TRANSFER_INSTANCE_ID(IN, OUT);

                float3 posOS = IN.positionOS.xyz;
                #if defined(_AETHER_SHELL_LAYER)
                    posOS += normalize(IN.normalOS) * (_ShellIndexNorm * _ShellExtrusionMeters);
                #endif

                float3 posWS = TransformObjectToWorld(posOS);
                float3 normWS = TransformObjectToWorldNormal(IN.normalOS);

                #if _CASTING_PUNCTUAL_LIGHT_SHADOW
                    float3 lightDirWS = normalize(_LightPosition - posWS);
                #else
                    float3 lightDirWS = _LightDirection;
                #endif

                OUT.positionCS = TransformWorldToHClip(ApplyShadowBias(posWS, normWS, lightDirWS));
                #if UNITY_REVERSED_Z
                    OUT.positionCS.z = min(OUT.positionCS.z, UNITY_NEAR_CLIP_VALUE);
                #else
                    OUT.positionCS.z = max(OUT.positionCS.z, UNITY_NEAR_CLIP_VALUE);
                #endif
                OUT.uv = TRANSFORM_TEX(IN.uv, _SkinBaseMap);
                OUT.scalpUv = IN.scalpUv;
                return OUT;
            }

            half4 FragShadow(Varyings IN) : SV_Target
            {
                #if defined(_AETHER_SHELL_LAYER)
                    half4 maskSample = SampleFollicleMask(IN.scalpUv);
                    half2 dualStubble = SampleDualTilingFollicle(IN.uv);
                    half shellAlpha = EvaluateShellAlpha(maskSample, dualStubble.r, half(saturate(IN.scalpUv.z)));
                    clip(shellAlpha - half(_ShellAlphaCutoff));
                #endif
                return 0;
            }
            ENDHLSL
        }

        // =====================================================================
        // Pass 3: DepthOnly (SRP-Batcher safe)
        // =====================================================================
        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode" = "DepthOnly" }

            ZWrite On
            ColorMask R
            Cull Back

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex VertDepth
            #pragma fragment FragDepth
            #pragma shader_feature_local _AETHER_SHELL_LAYER
            // shader_feature: the paint material is made at editor fit time and saved as an asset, so a build keeps the
            // channel variant it uses. A material made at runtime in a player needs its variant in a ShaderVariantCollection.
            #pragma shader_feature_local _SCALPUV_UV1 _SCALPUV_UV2 _SCALPUV_UV3 _SCALPUV_UV4 _SCALPUV_UV5 _SCALPUV_UV6 _SCALPUV_UV7
            #pragma multi_compile_instancing

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
                float2 uv         : TEXCOORD0;
                float3 scalpUv    : AETHER_SCALPUV_SEMANTIC;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv         : TEXCOORD0;
                float3 scalpUv    : TEXCOORD1;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            Varyings VertDepth(Attributes IN)
            {
                Varyings OUT;
                UNITY_SETUP_INSTANCE_ID(IN);
                UNITY_TRANSFER_INSTANCE_ID(IN, OUT);
                float3 posOS = IN.positionOS.xyz;
                #if defined(_AETHER_SHELL_LAYER)
                    posOS += normalize(IN.normalOS) * (_ShellIndexNorm * _ShellExtrusionMeters);
                #endif
                OUT.positionCS = TransformObjectToHClip(posOS);
                OUT.uv = TRANSFORM_TEX(IN.uv, _SkinBaseMap);
                OUT.scalpUv = IN.scalpUv;
                return OUT;
            }

            half FragDepth(Varyings IN) : SV_Target
            {
                #if defined(_AETHER_SHELL_LAYER)
                    half4 maskSample = SampleFollicleMask(IN.scalpUv);
                    half2 dualStubble = SampleDualTilingFollicle(IN.uv);
                    half shellAlpha = EvaluateShellAlpha(maskSample, dualStubble.r, half(saturate(IN.scalpUv.z)));
                    clip(shellAlpha - half(_ShellAlphaCutoff));
                #endif
                return IN.positionCS.z;
            }
            ENDHLSL
        }

        // =====================================================================
        // Pass 4: DepthNormals (Forward+ SSAO & Decals, SRP-Batcher safe)
        // =====================================================================
        Pass
        {
            Name "DepthNormals"
            Tags { "LightMode" = "DepthNormals" }

            ZWrite On
            Cull Back

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex VertDepthNormals
            #pragma fragment FragDepthNormals
            #pragma shader_feature_local _AETHER_SHELL_LAYER
            // shader_feature: the paint material is made at editor fit time and saved as an asset, so a build keeps the
            // channel variant it uses. A material made at runtime in a player needs its variant in a ShaderVariantCollection.
            #pragma shader_feature_local _SCALPUV_UV1 _SCALPUV_UV2 _SCALPUV_UV3 _SCALPUV_UV4 _SCALPUV_UV5 _SCALPUV_UV6 _SCALPUV_UV7
            #pragma multi_compile_instancing

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
                float2 uv         : TEXCOORD0;
                float3 scalpUv    : AETHER_SCALPUV_SEMANTIC;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 normalWS   : TEXCOORD0;
                float2 uv         : TEXCOORD1;
                float3 scalpUv    : TEXCOORD2;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            Varyings VertDepthNormals(Attributes IN)
            {
                Varyings OUT;
                UNITY_SETUP_INSTANCE_ID(IN);
                UNITY_TRANSFER_INSTANCE_ID(IN, OUT);
                float3 posOS = IN.positionOS.xyz;
                #if defined(_AETHER_SHELL_LAYER)
                    posOS += normalize(IN.normalOS) * (_ShellIndexNorm * _ShellExtrusionMeters);
                #endif
                OUT.positionCS = TransformObjectToHClip(posOS);
                OUT.normalWS = TransformObjectToWorldNormal(IN.normalOS);
                OUT.uv = TRANSFORM_TEX(IN.uv, _SkinBaseMap);
                OUT.scalpUv = IN.scalpUv;
                return OUT;
            }

            half4 FragDepthNormals(Varyings IN) : SV_Target
            {
                #if defined(_AETHER_SHELL_LAYER)
                    half4 maskSample = SampleFollicleMask(IN.scalpUv);
                    half2 dualStubble = SampleDualTilingFollicle(IN.uv);
                    half shellAlpha = EvaluateShellAlpha(maskSample, dualStubble.r, half(saturate(IN.scalpUv.z)));
                    clip(shellAlpha - half(_ShellAlphaCutoff));
                #endif
                return half4(NormalizeNormalPerPixel(IN.normalWS), 0.0);
            }
            ENDHLSL
        }
    }

    FallBack "Universal Render Pipeline/Lit"
}

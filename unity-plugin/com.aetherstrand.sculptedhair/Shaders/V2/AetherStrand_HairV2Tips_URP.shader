Shader "AetherStrand/HairV2Tips_URP"
{
    // Soft-tip companion to AetherStrand/HairV2_URP. Add it as a second material on the hair renderer (Unity draws
    // extra materials on the last submesh again) with the same property values as the main material.
    // Shades only alpha in [_TipCutoff, _A2CCutoff): the part the A2C depth pass does not cover. Transparent
    // queue, so it blends over the skybox and opaques instead of being painted over by the skybox.
    // Not needed with _USE_HASHED_TAA on the main material (hashed alpha already covers the tips).
    Properties
    {
        [Header(Base Albedo and Alpha)]
        _BaseColor ("Base Color", Color) = (0.28, 0.20, 0.16, 1.0)
        _BaseMap ("Base Map (RGBA)", 2D) = "white" {}
        _AlphaMap ("Alpha Map (R)", 2D) = "white" {}
        [Toggle] _AtlasMode ("Alpha Map Is A Card Atlas (one tile per card)", Float) = 0.0
        _AtlasGrid ("Atlas Grid (cols, rows, margin px, inset px)", Vector) = (8, 4, 16, 0.5)
        _AtlasLayerStart ("Atlas First Tile, Layers 0-3", Vector) = (0, 4, 16, 20)
        _AtlasLayerCount ("Atlas Tile Count, Layers 0-3", Vector) = (4, 12, 4, 4)
        _AtlasFadeTiles ("Atlas Fade-Cap Tiles (first, count)", Vector) = (24, 8, 0, 0)
        _A2CCutoff ("A2C / Depth Alpha Cutoff (mid)", Range(0.2, 0.8)) = 0.5
        _TipCutoff ("Tips Shader Lower Alpha Cutoff", Range(0.01, 0.5)) = 0.05
        _ShadowCutoff ("Shadow Caster Cutoff", Range(0.05, 0.95)) = 0.50
        _MipCoverageScale ("Mip Coverage Boost", Range(0.0, 0.5)) = 0.15
        _HashScale ("Hashed Alpha Scale", Range(0.25, 4.0)) = 1.0

        [Header(Anti Aliasing Modes)]
        [Toggle(_USE_WYMAN_HASHED_A2C)] _UseWymanHashedA2C ("Wyman Hashed A2C (MSAA)", Float) = 0.0
        [Toggle(_USE_HASHED_TAA)] _UseHashedTAA ("Hashed Alpha, no MSAA (degraded fallback for TAA/DLSS/FSR)", Float) = 0.0

        [Header(Dual Normals and L1 SH)]
        [Toggle] _OctNormalRemap01 ("Unpack UV2.xy from [0,1] to [-1,1]", Float) = 0.0
        _NormalSmoothBlend ("Smooth Normal Blend", Range(0.0, 1.0)) = 1.0
        [Toggle(_USE_SH_SELF_SHADOW)] _UseSHSelfShadow ("Enable UV3 L1 SH Self-Shadow", Float) = 1.0
        _SHShadowStrength ("L1 SH Self-Shadow Strength", Range(0.0, 1.0)) = 0.65
        _BakedAOStrength ("Ambient AO Strength (UV0.z)", Range(0.0, 1.0)) = 0.75

        [Header(Style Dial and 7 to 3 Toon Ramp)]
        _StyleDial ("Style Dial (0=Realistic, 1=Anime)", Range(0.0, 1.0)) = 0.45
        _ToonThreshold ("7:3 Toon Split Threshold", Range(0.1, 0.6)) = 0.30
        _ToonFeather ("Toon Ramp Feather", Range(0.005, 0.25)) = 0.04
        _ShadowHueShift ("Auto Shadow Cool/Hue Shift", Range(0.0, 1.0)) = 0.35
        _ShadowDarkness ("Auto Shadow Darkness", Range(0.2, 0.9)) = 0.55
        _ShadowOverrideColor ("Shadow Color Override", Color) = (0.14, 0.10, 0.16, 1.0)
        _ShadowOverrideWeight ("Shadow Override Weight", Range(0.0, 1.0)) = 0.0

        [Header(Shading Mode Approximate vs Physical)]
        [Toggle(_HAIR_PHYSICAL_MODE)] _HairPhysicalMode ("Physical Mode (melanin albedo + KK R/TRT, approx.)", Float) = 0.0
        _Melanin ("Melanin Concentration", Range(0.0, 1.0)) = 0.45
        _MelaninRedness ("Melanin Redness (Pheomelanin)", Range(0.0, 1.0)) = 0.25
        _DyeTint ("Post-Melanin Dye Tint", Color) = (1.0, 1.0, 1.0, 1.0)
        _CuticleAngleDeg ("Cuticle Tilt Angle (Deg)", Range(1.0, 5.0)) = 2.5
        _HairIOR ("Hair Index of Refraction", Range(1.3, 1.7)) = 1.55
        _MultiScatterWrap ("Wrapped-Lambert Multi-Scatter", Range(0.0, 1.0)) = 0.45
        _Roughness ("Longitudinal Roughness", Range(0.08, 0.8)) = 0.32

        [Header(Highlights Dual KK Angel Ring Painted Mask)]
        _HighlightKKWeight ("Kajiya-Kay Dual Lobe Weight", Range(0.0, 2.0)) = 1.0
        _SpecColor1 ("Primary Specular Tint (Tip)", Color) = (1.0, 1.0, 1.0, 1.0)
        _SpecColor2 ("Secondary Specular Tint (Root)", Color) = (0.85, 0.72, 0.64, 1.0)
        _PrimaryShift ("Primary Tangent Shift (Toward Tip)", Range(-1.0, 1.0)) = 0.12
        _SecondaryShift ("Secondary Tangent Shift (Toward Root)", Range(-1.0, 1.0)) = -0.18
        _PrimaryExp ("Primary Specular Exponent", Range(8.0, 512.0)) = 96.0
        _SecondaryExp ("Secondary Specular Exponent", Range(4.0, 256.0)) = 32.0
        _StrandJitterAmp ("Per-Strand Shift Jitter (UV1.w)", Range(0.0, 0.35)) = 0.12
        _ShiftMap ("Tangent Shift Map (R)", 2D) = "gray" {}
        _LockStrandShift ("Per-Strand Shift On Lock Highlights (ShiftMap R)", Range(0.0, 0.5)) = 0.0
        _StrandSpecVar ("Per-Strand Highlight Strength Variation (ShiftMap G)", Range(0.0, 1.0)) = 0.0
        _LockEdgeSpecFade ("Lock Highlight Edge Fade (share of card width per side)", Range(0.0, 0.5)) = 0.4

        _HighlightRingWeight ("Procedural Angel Ring Weight", Range(0.0, 2.0)) = 0.55
        _AngelRingColor ("Angel Ring Color", Color) = (1.0, 0.96, 0.92, 1.0)
        _AngelRingPower ("Angel Ring Sharpness", Range(2.0, 128.0)) = 24.0
        _AngelRingOffset ("Angel Ring Vertical Offset", Range(-0.5, 0.5)) = 0.0

        _HighlightMaskWeight ("Painted Ring Mask Weight (UV2.zw)", Range(0.0, 2.0)) = 0.35
        // Debug terms (main light): 0 off, 11 albedo, 12 diffuse, 13 highlights, 14 SH ambient, 15 SH visibility,
        // 16 smooth normal, 17 card normal, 18 flow tangent.
        _HairDebugView ("Debug View", Float) = 0
        _AngelRingMaskTex ("Painted Angel Ring Mask (R)", 2D) = "black" {}
        _RingMaskScale ("Painted Ring Centroid Scale", Range(0.25, 4.0)) = 1.0

        [Header(Track 1b V3 Glossy 3 Map Card Atlas)]
        [Toggle(_AS_HAIR_V3)] _UseHairV3 ("Enable V3 3-Map PBR Card Shading", Float) = 0.0
        [Toggle(_AS_HAIR_V3_PACKED)] _UseV3PackedControls ("Use V3 Packed Highlight Controls (packed-v1 atlas)", Float) = 0.0
        _V3ColorMap ("V3 Atlas Color (RGB Shade, A Coverage)", 2D) = "white" {}
        [NoScaleOffset] _V3NormalMap ("V3 Atlas Normal (Linear OpenGL Y+)", 2D) = "bump" {}
        [NoScaleOffset] _V3DataMap ("V3 Atlas Data (R=ID G=Tip B=Depth A=AO)", 2D) = "white" {}
        _V3NormalBlend ("V3 Dome Normal Blend", Range(0.0, 1.0)) = 0.65
        _V3CuticleAngleDeg ("V3 Cuticle Shift Angle (Deg)", Range(0.5, 8.0)) = 3.5
        _V3PrimaryExp ("V3 R Lobe Exponent", Range(8.0, 256.0)) = 90.0
        _V3SecondaryExp ("V3 TRT Lobe Exponent", Range(4.0, 128.0)) = 18.0
        _V3TTStrength ("V3 TT Back-Light Transmission", Range(0.0, 2.0)) = 0.8
        _V3RootDarken ("V3 Root Darkening (data.G)", Range(0.0, 0.8)) = 0.28
        _V3DepthOcclusion ("V3 Depth Occlusion (data.B)", Range(0.0, 1.0)) = 0.35
        _V3ShadeStrength ("V3 Strand Shade Strength (color.R)", Range(0.0, 1.0)) = 1.0
        _V3SparkleStrength ("V3 TRT Sparkle Strength (data.R)", Range(0.0, 1.0)) = 1.0
    }

    SubShader
    {
        Tags
        {
            "RenderPipeline" = "UniversalPipeline"
            "RenderType" = "Transparent"
            "Queue" = "Transparent"
            "IgnoreProjector" = "True"
        }

        Pass
        {
            Name "HairTips"
            Tags { "LightMode" = "UniversalForward" }

            Cull Off
            ZWrite Off
            ZTest LEqual
            Blend SrcAlpha OneMinusSrcAlpha

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex HairVertForward
            #pragma fragment HairFragTips
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma shader_feature_local _HAIR_PHYSICAL_MODE
            #pragma shader_feature_local _USE_SH_SELF_SHADOW
            #pragma shader_feature_local _AS_HAIR_V3
            #pragma shader_feature_local _AS_HAIR_V3_PACKED

            #include "AetherStrandHairV2Common.hlsl"

            float4 HairFragTips(VaryingsV2 IN, bool isFrontFace : SV_IsFrontFace) : SV_Target
            {
                ClipHatCulled(IN.hatMask);
                float alpha = SampleHairAlphaCard(IN.uv0, float2(IN.uv1.w, IN.uv3.w));
                clip(alpha - _TipCutoff);
                clip(_A2CCutoff - alpha);
                return float4(ShadeHairForwardPlus(IN, isFrontFace), alpha);
            }
            ENDHLSL
        }
    }

    FallBack Off
}

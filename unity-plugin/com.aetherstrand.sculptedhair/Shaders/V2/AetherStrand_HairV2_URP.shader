Shader "AetherStrand/HairV2_URP"
{
    Properties
    {
        [Header(Base Albedo and Alpha)]
        _BaseColor ("Base Color", Color) = (0.28, 0.20, 0.16, 1.0)
        _BaseMap ("Base Map (RGBA)", 2D) = "white" {}
        _AlphaMap ("Alpha Map (R)", 2D) = "white" {}
        _CoreCutoff ("Pass 1-2 Core Alpha Cutoff", Range(0.5, 0.99)) = 0.95
        _TipCutoff ("Pass 3 Tip Alpha Cutoff", Range(0.01, 0.5)) = 0.05
        _ShadowCutoff ("Shadow Caster Cutoff", Range(0.05, 0.95)) = 0.50
        _MipCoverageScale ("Mip Coverage Boost", Range(0.0, 0.5)) = 0.15
        _HashScale ("Hashed Alpha Scale", Range(0.25, 4.0)) = 1.0

        [Header(Anti Aliasing Modes)]
        [Toggle(_USE_WYMAN_HASHED_A2C)] _UseWymanHashedA2C ("Wyman Hashed A2C (Pass 2)", Float) = 0.0
        [Toggle(_USE_HASHED_TAA)] _UseHashedTAA ("Object-Space Hashed TAA Fallback (Pass 3)", Float) = 0.0

        [Header(Dual Normals and L1 SH)]
        [Toggle] _OctNormalRemap01 ("Unpack UV2.xy from [0,1] to [-1,1]", Float) = 0.0
        _NormalSmoothBlend ("Smooth Normal Blend", Range(0.0, 1.0)) = 1.0
        [Toggle(_USE_SH_SELF_SHADOW)] _UseSHSelfShadow ("Enable UV3 L1 SH Self-Shadow", Float) = 1.0
        _SHShadowStrength ("L1 SH Self-Shadow Strength", Range(0.0, 1.0)) = 0.65
        _BakedAOStrength ("Baked AO Strength (UV1.z)", Range(0.0, 1.0)) = 0.75

        [Header(Style Dial and 7 to 3 Toon Ramp)]
        _StyleDial ("Style Dial (0=Realistic, 1=Anime)", Range(0.0, 1.0)) = 0.45
        _ToonThreshold ("7:3 Toon Split Threshold", Range(0.1, 0.6)) = 0.30
        _ToonFeather ("Toon Ramp Feather", Range(0.005, 0.25)) = 0.04
        _ShadowHueShift ("Auto Shadow Cool/Hue Shift", Range(0.0, 1.0)) = 0.35
        _ShadowDarkness ("Auto Shadow Darkness", Range(0.2, 0.9)) = 0.55
        _ShadowOverrideColor ("Shadow Color Override", Color) = (0.14, 0.10, 0.16, 1.0)
        _ShadowOverrideWeight ("Shadow Override Weight", Range(0.0, 1.0)) = 0.0

        [Header(Shading Mode Approximate vs Physical)]
        [Toggle(_HAIR_PHYSICAL_MODE)] _HairPhysicalMode ("Physical Mode (Chiang Melanin)", Float) = 0.0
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

        _HighlightRingWeight ("Procedural Angel Ring Weight", Range(0.0, 2.0)) = 0.55
        _AngelRingColor ("Angel Ring Color", Color) = (1.0, 0.96, 0.92, 1.0)
        _AngelRingPower ("Angel Ring Sharpness", Range(2.0, 128.0)) = 24.0
        _AngelRingOffset ("Angel Ring Vertical Offset", Range(-0.5, 0.5)) = 0.0

        _HighlightMaskWeight ("Painted Ring Mask Weight (UV2.zw)", Range(0.0, 2.0)) = 0.35
        _AngelRingMaskTex ("Painted Angel Ring Mask (R)", 2D) = "black" {}
        _RingMaskScale ("Painted Ring Centroid Scale", Range(0.25, 4.0)) = 1.0
    }

    SubShader
    {
        Tags
        {
            "RenderPipeline" = "UniversalPipeline"
            "RenderType" = "TransparentCutout"
            "Queue" = "AlphaTest"
            "IgnoreProjector" = "True"
        }

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

        // Single shared UnityPerMaterial CBUFFER across all 5 passes (100% SRP-Batcher safe)
        CBUFFER_START(UnityPerMaterial)
            float4 _BaseColor;
            float4 _BaseMap_ST;
            float4 _AlphaMap_ST;
            float4 _AlphaMap_TexelSize;
            float4 _ShiftMap_ST;
            float4 _AngelRingMaskTex_ST;

            float _CoreCutoff;
            float _TipCutoff;
            float _ShadowCutoff;
            float _MipCoverageScale;
            float _HashScale;

            float _OctNormalRemap01;
            float _NormalSmoothBlend;
            float _SHShadowStrength;
            float _BakedAOStrength;

            float _StyleDial;
            float _ToonThreshold;
            float _ToonFeather;
            float _ShadowHueShift;
            float _ShadowDarkness;
            float4 _ShadowOverrideColor;
            float _ShadowOverrideWeight;

            float _Melanin;
            float _MelaninRedness;
            float4 _DyeTint;
            float _CuticleAngleDeg;
            float _HairIOR;
            float _MultiScatterWrap;
            float _Roughness;

            float _HighlightKKWeight;
            float4 _SpecColor1;
            float4 _SpecColor2;
            float _PrimaryShift;
            float _SecondaryShift;
            float _PrimaryExp;
            float _SecondaryExp;
            float _StrandJitterAmp;

            float _HighlightRingWeight;
            float4 _AngelRingColor;
            float _AngelRingPower;
            float _AngelRingOffset;

            float _HighlightMaskWeight;
            float _RingMaskScale;
        CBUFFER_END

        TEXTURE2D(_BaseMap);          SAMPLER(sampler_BaseMap);
        TEXTURE2D(_AlphaMap);         SAMPLER(sampler_AlphaMap);
        TEXTURE2D(_ShiftMap);         SAMPLER(sampler_ShiftMap);
        TEXTURE2D(_AngelRingMaskTex); SAMPLER(sampler_AngelRingMaskTex);

        // Canonical AetherStrand V2 Vertex Schema (AET-24)
        struct AttributesV2
        {
            float4 positionOS : POSITION;
            float3 normalOS   : NORMAL;     // Real geometric normal N_geo
            float4 tangentOS  : TANGENT;    // Root-to-tip flow tangent T
            float2 uv0        : TEXCOORD0;  // [cardU, coordU (0=root..1=tip)]
            float4 uv1        : TEXCOORD1;  // [rootU, rootV, bakedAO, perStrandSeed]
            float4 uv2        : TEXCOORD2;  // [octSmoothNx, octSmoothNy, ringU, ringV]
            float4 uv3        : TEXCOORD3;  // [shL1x, shL1y, shL1z, CardLayerId]
            float4 color      : COLOR;      // [windOrOutlineRGB, stiffnessOrWidthA]
        };

        struct VaryingsV2
        {
            float4 positionCS  : SV_POSITION;
            float3 positionWS  : TEXCOORD0;
            float3 positionOS  : TEXCOORD1;
            float3 normalGeoWS : TEXCOORD2;
            float3 tangentWS   : TEXCOORD3;
            float3 normalSmoWS : TEXCOORD4;
            float2 uv0         : TEXCOORD5;
            float4 uv1         : TEXCOORD6;
            float2 ringUV      : TEXCOORD7;
            float4 uv3         : TEXCOORD8;
            float4 vertColor   : COLOR;
        };

        // ---------------------------------------------------------------------
        // Octahedral Normal Decoding (uncompressed oct-encoded UV2.xy)
        // ---------------------------------------------------------------------
        float3 DecodeOctNormal(float2 e)
        {
            float2 oct = lerp(e, e * 2.0 - 1.0, step(0.5, _OctNormalRemap01));
            float3 n = float3(oct.x, oct.y, 1.0 - abs(oct.x) - abs(oct.y));
            float t = saturate(-n.z);
            n.x += (n.x >= 0.0) ? -t : t;
            n.y += (n.y >= 0.0) ? -t : t;
            return normalize(n);
        }

        // ---------------------------------------------------------------------
        // Deterministic Object-Space Hashed Alpha (Wyman & McGuire 2017)
        // ---------------------------------------------------------------------
        float Hash2D(float2 p)
        {
            return frac(1.0e4 * sin(17.0 * p.x + p.y * 0.1) * (0.1 + abs(sin(p.y * 13.0 + p.x))));
        }

        float Hash3D(float3 p)
        {
            return Hash2D(float2(Hash2D(p.xy), p.z));
        }

        float ComputeHashedAlphaThreshold(float3 posOS, float hashScale)
        {
            float maxDeriv = max(length(ddx(posOS)), length(ddy(posOS)));
            float pixScale = 1.0 / max(hashScale * maxDeriv, 1e-5);
            float logScale = log2(max(pixScale, 1.0));
            float2 pixScales = float2(exp2(floor(logScale)), exp2(ceil(logScale)));

            float2 alphaSample = float2(
                Hash3D(floor(pixScales.x * posOS)),
                Hash3D(floor(pixScales.y * posOS))
            );
            float lerpFactor = frac(logScale);
            float x = (1.0 - lerpFactor) * alphaSample.x + lerpFactor * alphaSample.y;

            float minLerp = min(lerpFactor, 1.0 - lerpFactor);
            float3 cases = float3(
                x * x / max(2.0 * minLerp * (1.0 - minLerp), 1e-4),
                (x - 0.5 * minLerp) / max(1.0 - minLerp, 1e-4),
                1.0 - ((1.0 - x) * (1.0 - x) / max(2.0 * minLerp * (1.0 - minLerp), 1e-4))
            );
            float threshold = (x < (1.0 - minLerp)) ? ((x < minLerp) ? cases.x : cases.y) : cases.z;
            return clamp(threshold, 1.0e-5, 0.99999);
        }

        // ---------------------------------------------------------------------
        // Alpha Sampling with Mip Coverage Boost & Golus fwidth Sharpening
        // ---------------------------------------------------------------------
        float SampleHairAlphaWithMipBoost(float2 uv0)
        {
            float2 alphaUV = TRANSFORM_TEX(uv0, _AlphaMap);
            float rawAlpha = SAMPLE_TEXTURE2D(_AlphaMap, sampler_AlphaMap, alphaUV).r;

            // Approximate mip level from UV screen-space derivatives
            float2 texelCoord = alphaUV * _AlphaMap_TexelSize.zw;
            float2 dx = ddx(texelCoord);
            float2 dy = ddy(texelCoord);
            float deltaMaxSq = max(dot(dx, dx), dot(dy, dy));
            float mipLevel = max(0.0, 0.5 * log2(max(deltaMaxSq, 1.0)));

            return saturate(rawAlpha * (1.0 + mipLevel * _MipCoverageScale));
        }

        float GolusSharpenAlpha(float alpha, float cutoff)
        {
            return saturate((alpha - cutoff) / max(fwidth(alpha), 1.0e-4) + 0.5);
        }

        // ---------------------------------------------------------------------
        // Shared Vertex Shader for Forward Passes
        // ---------------------------------------------------------------------
        VaryingsV2 HairVertForward(AttributesV2 IN)
        {
            VaryingsV2 OUT;
            VertexPositionInputs posInputs = GetVertexPositionInputs(IN.positionOS.xyz);
            OUT.positionCS = posInputs.positionCS;
            OUT.positionWS = posInputs.positionWS;
            OUT.positionOS = IN.positionOS.xyz;

            float3 nGeoWS = TransformObjectToWorldNormal(IN.normalOS);
            float3 tFlowWS = TransformObjectToWorldDir(IN.tangentOS.xyz);
            float3 nSmoothOS = DecodeOctNormal(IN.uv2.xy);
            float3 nSmoothWS = TransformObjectToWorldNormal(nSmoothOS);

            OUT.normalGeoWS = normalize(nGeoWS);
            OUT.tangentWS = normalize(tFlowWS);
            OUT.normalSmoWS = normalize(lerp(OUT.normalGeoWS, nSmoothWS, _NormalSmoothBlend));

            OUT.uv0 = IN.uv0;
            OUT.uv1 = IN.uv1;
            OUT.ringUV = IN.uv2.zw;
            OUT.uv3 = IN.uv3;
            OUT.vertColor = IN.color;
            return OUT;
        }

        // ---------------------------------------------------------------------
        // Hair Shading Helpers (AET-30)
        // ---------------------------------------------------------------------
        float3 ShiftTangent(float3 T, float3 N, float shift)
        {
            return normalize(T + N * shift);
        }

        float StrandSpecularKK(float3 T, float3 V, float3 L, float exponent)
        {
            float3 H = normalize(L + V);
            float dotTH = dot(T, H);
            float sinTH = sqrt(max(0.0, 1.0 - dotTH * dotTH));
            float dirAtten = smoothstep(-1.0, 0.0, dotTH);
            return dirAtten * pow(sinTH, exponent);
        }

        // Chiang (2016) Melanin/Redness Absorption -> Albedo with Post-Melanin Dye Tint
        float3 ComputeChiangAlbedo(float melanin, float redness, float3 dyeTint)
        {
            float3 eumelaninSigma = float3(0.419, 0.697, 1.370);
            float3 pheomelaninSigma = float3(0.187, 0.400, 1.050);
            float3 sigmaA = max(0.0, melanin) * lerp(eumelaninSigma, pheomelaninSigma, saturate(redness));
            return exp(-sigmaA * 3.0) * dyeTint;
        }

        float SchlickFresnelIOR(float cosTheta, float ior)
        {
            float r0 = (ior - 1.0) / (ior + 1.0);
            r0 = r0 * r0;
            return r0 + (1.0 - r0) * pow(saturate(1.0 - cosTheta), 5.0);
        }

        // Auto-derived anime shadow hue (cooler, slightly richer shadow color)
        float3 DeriveAutoShadowColor(float3 baseAlbedo)
        {
            float3 coolTint = float3(0.78, 0.80, 1.05);
            float3 autoShadow = baseAlbedo * _ShadowDarkness * lerp(float3(1.0, 1.0, 1.0), coolTint, _ShadowHueShift);
            return lerp(autoShadow, _ShadowOverrideColor.rgb, _ShadowOverrideWeight);
        }

        // Evaluate single light contribution (Direct + Physical/KK + 7:3 Toon + 3 Highlight Modes)
        float3 EvaluateHairLight(
            Light light,
            float3 N_geo,
            float3 N_smooth,
            float3 T_flow,
            float3 V,
            float3 albedo,
            float strandJitter,
            float2 ringUV,
            float shOcclusion,
            float bakedAO)
        {
            float3 L = normalize(light.direction);
            float3 H = normalize(L + V);
            float atten = light.distanceAttenuation * light.shadowAttenuation * shOcclusion;

            // --- Diffuse: Realistic (Physical or Approximate) vs 7:3 Anime Toon Ramp ---
            float ndlSmooth = dot(N_smooth, L);
            float ndlGeo = dot(N_geo, L);

            float3 realisticDiffuse;
            #if defined(_HAIR_PHYSICAL_MODE)
                // Wrapped-Lambert multiple scattering boosted for lighter (low-melanin) hair
                float lightness = saturate(dot(albedo, float3(0.299, 0.587, 0.114)));
                float wrap = lerp(_MultiScatterWrap * 0.5, _MultiScatterWrap, lightness);
                float wrapped = saturate((ndlSmooth + wrap) / ((1.0 + wrap) * (1.0 + wrap)));
                // Subtle TT backlit transmission lobe using geometric normal & flow tangent
                float cosPhi = saturate(dot(-V, L));
                float ttTrans = pow(cosPhi, 4.0) * (0.25 + 0.5 * lightness) * saturate(1.0 - abs(dot(T_flow, H)));
                realisticDiffuse = albedo * (wrapped + ttTrans * albedo);
            #else
                // Approximate Kajiya-Kay diffuse: sin(T, L) blended with smooth normal wrap
                float dotTL = dot(T_flow, L);
                float sinTL = sqrt(max(0.0, 1.0 - dotTL * dotTL));
                float approxDiff = lerp(saturate(ndlSmooth * 0.5 + 0.5), sinTL, 0.45);
                realisticDiffuse = albedo * approxDiff;
            #endif

            // 7:3 Light-to-Shadow Toon Ramp on N_smooth
            float halfLambert = ndlSmooth * 0.5 + 0.5;
            float toonMask = smoothstep(_ToonThreshold - _ToonFeather, _ToonThreshold + _ToonFeather, halfLambert);
            float3 shadowCol = DeriveAutoShadowColor(albedo);
            float3 animeDiffuse = lerp(shadowCol, albedo, toonMask);

            // Continuous _StyleDial blend (0.0 realistic <-> 1.0 anime, default 0.45)
            float3 finalDiffuse = lerp(realisticDiffuse, animeDiffuse, _StyleDial);

            // --- Highlights (3 Blendable Modes) ---
            float3 specularSum = float3(0.0, 0.0, 0.0);

            // Mode 1: Dual Shifted-Tangent Kajiya-Kay (or Cuticle-Shifted Physical R/TRT)
            if (_HighlightKKWeight > 1e-4)
            {
                #if defined(_HAIR_PHYSICAL_MODE)
                    float cuticleRad = radians(_CuticleAngleDeg);
                    float fresnel = SchlickFresnelIOR(saturate(dot(V, H)), _HairIOR);
                    float3 T_R = ShiftTangent(T_flow, N_geo, -cuticleRad + strandJitter);
                    float3 T_TRT = ShiftTangent(T_flow, N_geo, 1.5 * cuticleRad + strandJitter);
                    float expR = max(8.0, 2.0 / max(_Roughness * _Roughness, 1e-3));
                    float expTRT = max(4.0, expR * 0.35);
                    float lobeR = StrandSpecularKK(T_R, V, L, expR) * fresnel;
                    float lobeTRT = StrandSpecularKK(T_TRT, V, L, expTRT) * (1.0 - fresnel * 0.5);
                    specularSum += (lobeR * _SpecColor1.rgb + lobeTRT * albedo * _SpecColor2.rgb) * _HighlightKKWeight;
                #else
                    float3 T1 = ShiftTangent(T_flow, N_geo, _PrimaryShift + strandJitter);
                    float3 T2 = ShiftTangent(T_flow, N_geo, _SecondaryShift + strandJitter * 1.15);
                    float spec1 = StrandSpecularKK(T1, V, L, _PrimaryExp);
                    float spec2 = StrandSpecularKK(T2, V, L, _SecondaryExp);
                    specularSum += (spec1 * _SpecColor1.rgb + spec2 * albedo * _SpecColor2.rgb) * _HighlightKKWeight;
                #endif
            }

            // Mode 2: Procedural Angel Ring on N_smooth: 1 - abs(dot(H, B))
            if (_HighlightRingWeight > 1e-4)
            {
                float3 T_ortho = normalize(T_flow - N_smooth * dot(T_flow, N_smooth) + float3(0.0, 1e-5, 0.0));
                float3 B_smooth = normalize(cross(N_smooth, T_ortho));
                float3 H_ring = normalize(H + N_smooth * _AngelRingOffset);
                float ringTerm = pow(saturate(1.0 - abs(dot(H_ring, B_smooth))), _AngelRingPower);
                float facing = smoothstep(-0.1, 0.35, ndlSmooth);
                specularSum += _AngelRingColor.rgb * ringTerm * facing * _HighlightRingWeight;
            }

            // Mode 3: Painted Angel Ring Mask (UV2.zw) with centroid scaling
            if (_HighlightMaskWeight > 1e-4)
            {
                float2 centeredUV = (ringUV - 0.5) / max(_RingMaskScale, 1.0e-3) + 0.5;
                float2 maskUV = TRANSFORM_TEX(centeredUV, _AngelRingMaskTex);
                float maskVal = SAMPLE_TEXTURE2D(_AngelRingMaskTex, sampler_AngelRingMaskTex, maskUV).r;
                float facing = smoothstep(-0.1, 0.35, ndlSmooth);
                specularSum += _AngelRingColor.rgb * maskVal * facing * _HighlightMaskWeight;
            }

            float3 litColor = (finalDiffuse + specularSum * saturate(ndlGeo * 0.5 + 0.5)) * light.color * atten;
            return litColor * lerp(1.0, bakedAO, _BakedAOStrength * 0.5);
        }

        // ---------------------------------------------------------------------
        // Full Forward+ Shading Core (Shared by Pass 2 & Pass 3)
        // ---------------------------------------------------------------------
        float3 ShadeHairForwardPlus(VaryingsV2 IN)
        {
            float3 N_geo = normalize(IN.normalGeoWS);
            float3 N_smooth = normalize(IN.normalSmoWS);
            float3 T_flow = normalize(IN.tangentWS);
            float3 V = GetWorldSpaceNormalizeViewDir(IN.positionWS);

            float4 baseSample = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, TRANSFORM_TEX(IN.uv0, _BaseMap));
            #if defined(_HAIR_PHYSICAL_MODE)
                float3 albedo = ComputeChiangAlbedo(_Melanin, _MelaninRedness, _DyeTint.rgb) * baseSample.rgb;
            #else
                float3 albedo = _BaseColor.rgb * baseSample.rgb;
            #endif

            float bakedAO = saturate(IN.uv1.z);
            float perStrandSeed = IN.uv1.w;
            float shiftTex = SAMPLE_TEXTURE2D(_ShiftMap, sampler_ShiftMap, TRANSFORM_TEX(IN.uv0, _ShiftMap)).r - 0.5;
            float strandJitter = ((perStrandSeed - 0.5) * 2.0 + shiftTex) * _StrandJitterAmp;

            // Main directional light
            float4 shadowCoord = TransformWorldToShadowCoord(IN.positionWS);
            Light mainLight = GetMainLight(shadowCoord, IN.positionWS, half4(1, 1, 1, 1));

            // L1 SH Self-Shadow from UV3.xyz
            float shOcclusion = 1.0;
            #if defined(_USE_SH_SELF_SHADOW)
                float3 shL1 = IN.uv3.xyz;
                float shDir = saturate(0.5 + 0.5 * dot(shL1, normalize(mainLight.direction)));
                shOcclusion = lerp(1.0, shDir, _SHShadowStrength);
            #endif

            float3 color = EvaluateHairLight(
                mainLight, N_geo, N_smooth, T_flow, V,
                albedo, strandJitter, IN.ringUV, shOcclusion, bakedAO);

            // Indirect SH ambient
            float3 ambientSH = SampleSH(N_smooth) * albedo * lerp(1.0, bakedAO, _BakedAOStrength);
            color += ambientSH;

            // Forward+ / Additional Lights Loop
            #if defined(_ADDITIONAL_LIGHTS)
                InputData inputData = (InputData)0;
                inputData.positionWS = IN.positionWS;
                inputData.normalWS = N_smooth;
                inputData.viewDirectionWS = V;
                inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(IN.positionCS);

                uint pixelLightCount = GetAdditionalLightsCount();
                LIGHT_LOOP_BEGIN(pixelLightCount)
                    Light addLight = GetAdditionalLight(lightIndex, IN.positionWS, half4(1, 1, 1, 1));
                    float addSH = 1.0;
                    #if defined(_USE_SH_SELF_SHADOW)
                        addSH = lerp(1.0, saturate(0.5 + 0.5 * dot(IN.uv3.xyz, normalize(addLight.direction))), _SHShadowStrength);
                    #endif
                    color += EvaluateHairLight(
                        addLight, N_geo, N_smooth, T_flow, V,
                        albedo, strandJitter, IN.ringUV, addSH, bakedAO);
                LIGHT_LOOP_END
            #endif

            return color;
        }
        ENDHLSL

        // =====================================================================
        // PASS 1: Depth Prime (ColorMask 0, ZWrite On, High Cutoff _CoreCutoff)
        // =====================================================================
        Pass
        {
            Name "HairDepthPrime"
            Tags { "LightMode" = "SRPDefaultUnlit" }

            Cull Off
            ZWrite On
            ZTest LEqual
            ColorMask 0

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex HairVertForward
            #pragma fragment HairFragDepthPrime

            float4 HairFragDepthPrime(VaryingsV2 IN) : SV_Target
            {
                float alpha = SampleHairAlphaWithMipBoost(IN.uv0);
                clip(alpha - _CoreCutoff);
                return float4(0.0, 0.0, 0.0, 0.0);
            }
            ENDHLSL
        }

        // =====================================================================
        // PASS 2: Opaque Core (ZTest Equal, ZWrite Off, AlphaToMask On)
        // =====================================================================
        Pass
        {
            Name "HairOpaqueCore"
            Tags { "LightMode" = "UniversalForward" }

            Cull Off
            ZWrite Off
            ZTest Equal
            AlphaToMask On

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex HairVertForward
            #pragma fragment HairFragOpaqueCore

            #pragma multi_compile _ _FORWARD_PLUS
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #pragma multi_compile_local _ _HAIR_PHYSICAL_MODE
            #pragma multi_compile_local _ _USE_WYMAN_HASHED_A2C
            #pragma multi_compile_local _ _USE_SH_SELF_SHADOW

            float4 HairFragOpaqueCore(VaryingsV2 IN) : SV_Target
            {
                float alpha = SampleHairAlphaWithMipBoost(IN.uv0);

                #if defined(_USE_WYMAN_HASHED_A2C)
                    float hashThresh = ComputeHashedAlphaThreshold(IN.positionOS, _HashScale);
                    float a2cAlpha = saturate((alpha - lerp(_CoreCutoff, hashThresh, 0.5)) / max(fwidth(alpha), 1.0e-4) + 0.5);
                #else
                    float a2cAlpha = GolusSharpenAlpha(alpha, _CoreCutoff);
                #endif

                clip(a2cAlpha - 0.001);
                float3 color = ShadeHairForwardPlus(IN);
                return float4(color, a2cAlpha);
            }
            ENDHLSL
        }

        // =====================================================================
        // PASS 3: Transparent Tips (ZTest LEqual, ZWrite Off, Alpha Blend / Hashed TAA)
        // =====================================================================
        Pass
        {
            Name "HairTransparentTips"
            Tags { "LightMode" = "UniversalForwardOnly" }

            Cull Off
            ZWrite Off
            ZTest LEqual
            Blend SrcAlpha OneMinusSrcAlpha

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex HairVertForward
            #pragma fragment HairFragTransparentTips

            #pragma multi_compile _ _FORWARD_PLUS
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #pragma multi_compile_local _ _HAIR_PHYSICAL_MODE
            #pragma multi_compile_local _ _USE_HASHED_TAA
            #pragma multi_compile_local _ _USE_SH_SELF_SHADOW

            float4 HairFragTransparentTips(VaryingsV2 IN) : SV_Target
            {
                float alpha = SampleHairAlphaWithMipBoost(IN.uv0);

                #if defined(_USE_HASHED_TAA)
                    // Object-space hashed alpha fallback for non-MSAA / TAA / upscalers
                    float hashThreshold = ComputeHashedAlphaThreshold(IN.positionOS, _HashScale);
                    clip(alpha - hashThreshold);
                    float outAlpha = 1.0;
                #else
                    clip(alpha - _TipCutoff);
                    float outAlpha = alpha;
                #endif

                float3 color = ShadeHairForwardPlus(IN);
                return float4(color, outAlpha);
            }
            ENDHLSL
        }

        // =====================================================================
        // PASS 4: ShadowCaster (Plain/Hashed Alpha Test — NEVER AlphaToMask)
        // =====================================================================
        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode" = "ShadowCaster" }

            Cull Off
            ZWrite On
            ZTest LEqual
            ColorMask 0

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex ShadowVert
            #pragma fragment ShadowFrag
            #pragma multi_compile_local _ _USE_HASHED_TAA
            #pragma multi_compile_vertex _ _CASTING_PUNCTUAL_LIGHT_SHADOW

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"

            float3 _LightDirection;
            float3 _LightPosition;

            struct ShadowVaryings
            {
                float4 positionCS : SV_POSITION;
                float3 positionOS : TEXCOORD0;
                float2 uv0        : TEXCOORD1;
            };

            ShadowVaryings ShadowVert(AttributesV2 IN)
            {
                ShadowVaryings OUT;
                float3 posWS = TransformObjectToWorld(IN.positionOS.xyz);
                float3 normWS = TransformObjectToWorldNormal(IN.normalOS);

                #if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
                    float3 lightDirWS = normalize(_LightPosition - posWS);
                #else
                    float3 lightDirWS = _LightDirection;
                #endif

                float4 posCS = TransformWorldToHClip(ApplyShadowBias(posWS, normWS, lightDirWS));
                #if UNITY_REVERSED_Z
                    posCS.z = min(posCS.z, UNITY_NEAR_CLIP_VALUE);
                #else
                    posCS.z = max(posCS.z, UNITY_NEAR_CLIP_VALUE);
                #endif

                OUT.positionCS = posCS;
                OUT.positionOS = IN.positionOS.xyz;
                OUT.uv0 = IN.uv0;
                return OUT;
            }

            float4 ShadowFrag(ShadowVaryings IN) : SV_Target
            {
                float alpha = SampleHairAlphaWithMipBoost(IN.uv0);
                #if defined(_USE_HASHED_TAA)
                    float hashThresh = ComputeHashedAlphaThreshold(IN.positionOS, _HashScale);
                    clip(alpha - hashThresh);
                #else
                    clip(alpha - _ShadowCutoff);
                #endif
                return float4(0.0, 0.0, 0.0, 0.0);
            }
            ENDHLSL
        }

        // =====================================================================
        // PASS 5: DepthNormals
        // =====================================================================
        Pass
        {
            Name "DepthNormals"
            Tags { "LightMode" = "DepthNormals" }

            Cull Off
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex DepthNormalsVert
            #pragma fragment DepthNormalsFrag

            struct DepthNormalsVaryings
            {
                float4 positionCS  : SV_POSITION;
                float3 normalSmoWS : TEXCOORD0;
                float2 uv0         : TEXCOORD1;
            };

            DepthNormalsVaryings DepthNormalsVert(AttributesV2 IN)
            {
                DepthNormalsVaryings OUT;
                OUT.positionCS = TransformObjectToHClip(IN.positionOS.xyz);
                float3 nGeoWS = TransformObjectToWorldNormal(IN.normalOS);
                float3 nSmoothWS = TransformObjectToWorldNormal(DecodeOctNormal(IN.uv2.xy));
                OUT.normalSmoWS = normalize(lerp(nGeoWS, nSmoothWS, _NormalSmoothBlend));
                OUT.uv0 = IN.uv0;
                return OUT;
            }

            float4 DepthNormalsFrag(DepthNormalsVaryings IN) : SV_Target
            {
                float alpha = SampleHairAlphaWithMipBoost(IN.uv0);
                clip(alpha - _CoreCutoff);
                return float4(NormalizeNormalPerPixel(IN.normalSmoWS), 0.0);
            }
            ENDHLSL
        }
    }

    FallBack Off
}

#ifndef AETHERSTRAND_HAIRV2_COMMON_INCLUDED
#define AETHERSTRAND_HAIRV2_COMMON_INCLUDED

// Shared by AetherStrand_HairV2_URP.shader and AetherStrand_HairV2Tips_URP.shader.
// Vertex schema: see AetherStrandMeshSchema.cs (AET-24).

#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
#include "AetherStrandHatVolume.hlsl"

// One UnityPerMaterial CBUFFER shared by every pass and by HairV2Tips_URP (SRP Batcher compatible).
CBUFFER_START(UnityPerMaterial)
    float4 _BaseColor;
    float4 _BaseMap_ST;
    float4 _AlphaMap_ST;
    float4 _AlphaMap_TexelSize;
    float4 _ShiftMap_ST;
    float4 _AngelRingMaskTex_ST;

    float _A2CCutoff;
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
    float4 uv0        : TEXCOORD0;  // [cardU, coordU (0=root..1=tip), bakedAO (ambient only), reserved]
    float4 uv1        : TEXCOORD1;  // [rootU, rootV, shL0 (direct only), perStrandSeed]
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
    float4 uv0         : TEXCOORD5;
    float4 uv1         : TEXCOORD6;
    float2 ringUV      : TEXCOORD7;
    float4 uv3         : TEXCOORD8;
    float4 vertColor   : COLOR;
    float  hatMask     : TEXCOORD9;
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

void ClipHatCulled(float hatMask)
{
    clip(hatMask - _HatCull.x - 1e-4);
}

// ---------------------------------------------------------------------
// Coverage for the depth-writing passes (AET-29).
// Default: MSAA + alpha-to-coverage at the mid cutoff _A2CCutoff. The A2C depth pass writes depth only to the
// covered MSAA samples, and the ZTest Equal core pass then shades exactly those samples, so soft card edges
// resolve without sorting.
// _USE_HASHED_TAA: object-space hashed alpha for TAA / DLSS / FSR when MSAA is off. This is a DEGRADED
// fallback: hashed noise shimmers and ghosts under temporal upscalers, it is not "stable under DLSS/FSR".
// Prefer MSAA + A2C wherever the platform allows it.
// ---------------------------------------------------------------------
float HairDepthCoverage(float alpha, float3 positionOS)
{
    #if defined(_USE_HASHED_TAA)
        clip(alpha - ComputeHashedAlphaThreshold(positionOS, _HashScale));
        return 1.0;
    #elif defined(_USE_WYMAN_HASHED_A2C)
        float hashThresh = ComputeHashedAlphaThreshold(positionOS, _HashScale);
        float a2c = saturate((alpha - lerp(_A2CCutoff, hashThresh, 0.5)) / max(fwidth(alpha), 1.0e-4) + 0.5);
        clip(a2c - 0.001);
        return a2c;
    #else
        float a2c = GolusSharpenAlpha(alpha, _A2CCutoff);
        clip(a2c - 0.001);
        return a2c;
    #endif
}

// ---------------------------------------------------------------------
// Shared Vertex Shader (A2C depth, core, tips, DepthOnly)
// ---------------------------------------------------------------------
VaryingsV2 HairVertForward(AttributesV2 IN)
{
    VaryingsV2 OUT;
    // Every colour and depth pass uses this vertex function, so the depth written by the A2C depth pass
    // and the depth tested by the ZTest Equal core pass come from identical maths.
    float3 positionWS = TransformObjectToWorld(IN.positionOS.xyz);
    OUT.hatMask = AS_ApplyHatVolume(positionWS);
    OUT.positionCS = TransformWorldToHClip(positionWS);
    OUT.positionWS = positionWS;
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
float3 AS_ShiftTangent(float3 T, float3 N, float shift)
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

// Evaluate single light contribution (Direct + Approximate/"Physical" + 7:3 Toon + 3 Highlight Modes).
// Note: _HAIR_PHYSICAL_MODE is Chiang-style melanin albedo + Kajiya-Kay R/TRT lobes with wrapped diffuse,
// not a full Chiang 2016 / Marschner BCSDF.
float3 EvaluateHairLight(
    Light light,
    float3 N_geo,
    float3 N_smooth,
    float3 T_flow,
    float3 V,
    float3 albedo,
    float strandJitter,
    float2 ringUV,
    float shOcclusion)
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
            float3 T_R = AS_ShiftTangent(T_flow, N_geo, -cuticleRad + strandJitter);
            float3 T_TRT = AS_ShiftTangent(T_flow, N_geo, 1.5 * cuticleRad + strandJitter);
            float expR = max(8.0, 2.0 / max(_Roughness * _Roughness, 1e-3));
            float expTRT = max(4.0, expR * 0.35);
            float lobeR = StrandSpecularKK(T_R, V, L, expR) * fresnel;
            float lobeTRT = StrandSpecularKK(T_TRT, V, L, expTRT) * (1.0 - fresnel * 0.5);
            specularSum += (lobeR * _SpecColor1.rgb + lobeTRT * albedo * _SpecColor2.rgb) * _HighlightKKWeight;
        #else
            float3 T1 = AS_ShiftTangent(T_flow, N_geo, _PrimaryShift + strandJitter);
            float3 T2 = AS_ShiftTangent(T_flow, N_geo, _SecondaryShift + strandJitter * 1.15);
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

    // Direct light is occluded only by shadows and the L1 SH term (shOcclusion inside atten).
    // bakedAO is ambient-only (see ShadeHairForwardPlus), so nothing is occluded twice.
    return (finalDiffuse + specularSum * saturate(ndlGeo * 0.5 + 0.5)) * light.color * atten;
}

// ---------------------------------------------------------------------
// L1 SH self-shadow: 4 floats, L0 in UV1.z and L1 in UV3.xyz (red-team fix 2).
// Unbaked meshes carry L0 = 1, L1 = 0, so this returns 1 (no darkening).
// ---------------------------------------------------------------------
float HairShVisibility(VaryingsV2 IN, float3 lightDir)
{
    #if defined(_USE_SH_SELF_SHADOW)
        float vis = saturate(IN.uv1.z + dot(IN.uv3.xyz, normalize(lightDir)));
        return lerp(1.0, vis, _SHShadowStrength);
    #else
        return 1.0;
    #endif
}

// ---------------------------------------------------------------------
// Full Forward+ Shading Core (shared by the core pass and HairV2Tips_URP)
// ---------------------------------------------------------------------
float3 ShadeHairForwardPlus(VaryingsV2 IN, bool isFrontFace)
{
    // Cards are two-sided (Cull Off): flip the geometric normal on back faces so specular and transmission
    // see the side the camera sees. The smooth dome normal is a volume normal and is not flipped.
    float3 N_geo = normalize(IN.normalGeoWS) * (isFrontFace ? 1.0 : -1.0);
    float3 N_smooth = normalize(IN.normalSmoWS);
    float3 T_flow = normalize(IN.tangentWS);
    float3 V = GetWorldSpaceNormalizeViewDir(IN.positionWS);

    float4 baseSample = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, TRANSFORM_TEX(IN.uv0.xy, _BaseMap));
    #if defined(_HAIR_PHYSICAL_MODE)
        float3 albedo = ComputeChiangAlbedo(_Melanin, _MelaninRedness, _DyeTint.rgb) * baseSample.rgb;
    #else
        float3 albedo = _BaseColor.rgb * baseSample.rgb;
    #endif

    float bakedAO = saturate(IN.uv0.z);   // ambient-only AO (UV0.z)
    float perStrandSeed = IN.uv1.w;
    float shiftTex = SAMPLE_TEXTURE2D(_ShiftMap, sampler_ShiftMap, TRANSFORM_TEX(IN.uv0.xy, _ShiftMap)).r - 0.5;
    float strandJitter = ((perStrandSeed - 0.5) * 2.0 + shiftTex) * _StrandJitterAmp;

    // Main directional light
    float4 shadowCoord = TransformWorldToShadowCoord(IN.positionWS);
    Light mainLight = GetMainLight(shadowCoord, IN.positionWS, half4(1, 1, 1, 1));

    float3 color = EvaluateHairLight(
        mainLight, N_geo, N_smooth, T_flow, V,
        albedo, strandJitter, IN.ringUV, HairShVisibility(IN, mainLight.direction));

    // Indirect SH ambient
    float3 ambientSH = SampleSH(N_smooth) * albedo * lerp(1.0, bakedAO, _BakedAOStrength);
    color += ambientSH;

    // Additional lights: per-object list, or the Forward+ cluster loop (_CLUSTER_LIGHT_LOOP, Unity 6.1+).
    #if defined(_ADDITIONAL_LIGHTS) || defined(_CLUSTER_LIGHT_LOOP)
        InputData inputData = (InputData)0;
        inputData.positionWS = IN.positionWS;
        inputData.normalWS = N_smooth;
        inputData.viewDirectionWS = V;
        inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(IN.positionCS);

        #if USE_CLUSTER_LIGHT_LOOP
            // The cluster loop below only walks local lights; extra directional lights come first.
            UNITY_LOOP for (uint dirIndex = 0; dirIndex < min(URP_FP_DIRECTIONAL_LIGHTS_COUNT, MAX_VISIBLE_LIGHTS); dirIndex++)
            {
                Light dirLight = GetAdditionalLight(dirIndex, IN.positionWS, half4(1, 1, 1, 1));
                color += EvaluateHairLight(
                    dirLight, N_geo, N_smooth, T_flow, V,
                    albedo, strandJitter, IN.ringUV, HairShVisibility(IN, dirLight.direction));
            }
        #endif

        uint pixelLightCount = GetAdditionalLightsCount();
        LIGHT_LOOP_BEGIN(pixelLightCount)
            Light addLight = GetAdditionalLight(lightIndex, IN.positionWS, half4(1, 1, 1, 1));
            color += EvaluateHairLight(
                addLight, N_geo, N_smooth, T_flow, V,
                albedo, strandJitter, IN.ringUV, HairShVisibility(IN, addLight.direction));
        LIGHT_LOOP_END
    #endif

    return color;
}

#endif

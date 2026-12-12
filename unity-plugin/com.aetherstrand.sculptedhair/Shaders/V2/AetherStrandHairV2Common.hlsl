#ifndef AETHERSTRAND_HAIRV2_COMMON_INCLUDED
#define AETHERSTRAND_HAIRV2_COMMON_INCLUDED

// Shared by AetherStrand_HairV2_URP.shader and AetherStrand_HairV2Tips_URP.shader.
// Vertex schema: see AetherStrandMeshSchema.cs (AET-24).

#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
#include "AetherStrandHatVolume.hlsl"
#include "AetherStrandHairDiffuse.hlsl"

// One UnityPerMaterial CBUFFER shared by every pass and by HairV2Tips_URP (SRP Batcher compatible).
CBUFFER_START(UnityPerMaterial)
    float4 _BaseColor;
    float4 _BaseMap_ST;
    float4 _AlphaMap_ST;
    float4 _AlphaMap_TexelSize;
    float4 _ShiftMap_ST;
    float4 _AngelRingMaskTex_ST;

    // Card atlas (AET-32): _AtlasMode 0 = one alpha strip stretched across every card (TRANSFORM_TEX), 1 = each card
    // samples one tile of an atlas, picked from its seed (UV1.w) and layer (UV3.w); see HairAlphaUV.
    float _AtlasMode;
    float4 _AtlasGrid;          // cols, rows, tile margin px, inset px
    float4 _AtlasLayerStart;    // first tile for layers 0..3 (InnerMass, MainLocks, EdgeCards, StrandCards)
    float4 _AtlasLayerCount;    // tile count for layers 0..3
    float4 _AtlasFadeTiles;     // first tile, tile count for layer 4 (FadeCaps)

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
    float _LockStrandShift;
    float _StrandSpecVar;
    float _LockEdgeSpecFade;

    float _HighlightRingWeight;
    float4 _AngelRingColor;
    float _AngelRingPower;
    float _AngelRingOffset;

    float _HighlightMaskWeight;
    float _HairDebugView;
    float _RingMaskScale;

    // Track 1b: V3 3-map PBR card atlas & Marschner-style shading (_AS_HAIR_V3, opt-in)
    float4 _V3ColorMap_TexelSize;
    float  _V3NormalBlend;
    float  _V3CuticleAngleDeg;
    float  _V3PrimaryExp;
    float  _V3SecondaryExp;
    float  _V3TTStrength;
    float  _V3RootDarken;
    float  _V3DepthOcclusion;
    float  _V3ShadeStrength;
    float  _V3SparkleStrength;
CBUFFER_END

TEXTURE2D(_BaseMap);          SAMPLER(sampler_BaseMap);
TEXTURE2D(_AlphaMap);         SAMPLER(sampler_AlphaMap);
TEXTURE2D(_ShiftMap);         SAMPLER(sampler_ShiftMap);
TEXTURE2D(_AngelRingMaskTex); SAMPLER(sampler_AngelRingMaskTex);
TEXTURE2D(_V3ColorMap);       SAMPLER(sampler_V3ColorMap);
TEXTURE2D(_V3NormalMap);      SAMPLER(sampler_V3NormalMap);
TEXTURE2D(_V3DataMap);        SAMPLER(sampler_V3DataMap);

// Canonical AetherStrand V2 Vertex Schema (AET-24)
struct AttributesV2
{
    float4 positionOS : POSITION;
    float3 normalOS   : NORMAL;     // Real geometric normal N_geo
    float4 tangentOS  : TANGENT;    // Root-to-tip flow tangent T
    float4 uv0        : TEXCOORD0;  // [cardU, coordU (0=root..1=tip), bakedAO (ambient only), lockStyle (0 unless lockStage)]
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
// Tile pick for a card (mirrored in src/v2/cardAtlas.ts atlasTileForCard). The card seed alone is biased for fade
// caps (only seeds under the keep fraction emit a card), so it is re-hashed with the layer.
float AS_AtlasHash(float seed, float layer)
{
    return frac((seed + layer * 0.1373) * 97.31);
}

// Alpha UV for a card. cardKey = (seed UV1.w, layer UV3.w): both constant per card, so the UV stays continuous across
// the card and the mip estimate and fwidth sharpening below are unaffected. A tile's content (inside its margin, inset
// by _AtlasGrid.w texels so bilinear filtering never reads the margin at the top mip) holds the card's u 0..1 across
// and v root 0 .. tip 1.
float2 HairAlphaUV(float2 uv0, float2 cardKey)
{
    if (_AtlasMode < 0.5) return TRANSFORM_TEX(uv0, _AlphaMap);
    float layer = clamp(round(cardKey.y), 0.0, 4.0);
    int li = (int)min(layer, 3.0);
    float first = layer < 3.5 ? _AtlasLayerStart[li] : _AtlasFadeTiles.x;
    float count = max(1.0, layer < 3.5 ? _AtlasLayerCount[li] : _AtlasFadeTiles.y);
    float tile = first + min(count - 1.0, floor(AS_AtlasHash(cardKey.x, layer) * count));
    float2 grid = max(_AtlasGrid.xy, 1.0);
    float2 tileSize = 1.0 / grid;
    float2 origin = float2(tile - grid.x * floor(tile / grid.x), floor(tile / grid.x)) * tileSize;
    #if defined(_AS_HAIR_V3)
        float2 texelSize = _V3ColorMap_TexelSize.xy;
    #else
        float2 texelSize = _AlphaMap_TexelSize.xy;
    #endif
    float2 margin = texelSize * (_AtlasGrid.z + _AtlasGrid.w);
    return origin + margin + saturate(uv0) * (tileSize - 2.0 * margin);
}

float SampleHairAlphaWithMipBoost(float2 uv0, float2 cardKey)
{
    float2 alphaUV = HairAlphaUV(uv0, cardKey);
    #if defined(_AS_HAIR_V3)
        float rawAlpha = SAMPLE_TEXTURE2D(_V3ColorMap, sampler_V3ColorMap, alphaUV).a;
        float2 texelCoord = alphaUV * _V3ColorMap_TexelSize.zw;
    #else
        float rawAlpha = SAMPLE_TEXTURE2D(_AlphaMap, sampler_AlphaMap, alphaUV).r;
        float2 texelCoord = alphaUV * _AlphaMap_TexelSize.zw;
    #endif

    // Approximate mip level from UV screen-space derivatives
    float2 dx = ddx(texelCoord);
    float2 dy = ddy(texelCoord);
    float deltaMaxSq = max(dot(dx, dx), dot(dy, dy));
    float mipLevel = max(0.0, 0.5 * log2(max(deltaMaxSq, 1.0)));

    return saturate(rawAlpha * (1.0 + mipLevel * _MipCoverageScale));
}

// Lock style in UV0.w (lockStage; ribbonGeometry.ts encodeLockStyle): 2 * K + h, K = solid core width in steps of 0.05
// of the card's width (0 = none), h = lock highlight weight 0..1. Cards without a lock stage carry 0.
float AS_LockCoreSteps(float lockStyle) { return floor(lockStyle * 0.5); }
float AS_LockHighlight(float lockStyle) { return saturate(lockStyle - 2.0 * floor(lockStyle * 0.5)); }

// Solid lock core (lockStage.body.core): a middle band of the card, K * 0.05 of its width. Its edges follow the card's
// edges from the root to 60 % of its length (the mesh's taper makes the lock's outline there), then it narrows to a
// point at 95 %, so each lock ends in one point and the tile's strands break up its edges and the tip.
float AS_LockCoreAlpha(float4 uv0)
{
    float k = AS_LockCoreSteps(uv0.w);
    if (k < 0.5) return 0.0;
    float halfW = k * 0.025 * saturate((0.95 - uv0.y) / 0.35);
    float d = abs(saturate(uv0.x) - 0.5);
    return 1.0 - smoothstep(halfW - 0.03, halfW + 0.01, d);
}

// Card alpha: the atlas tile (with the mip coverage boost) and, on lock-stage cards, the solid lock core under it.
float SampleHairAlphaCard(float4 uv0, float2 cardKey)
{
    return max(SampleHairAlphaWithMipBoost(uv0.xy, cardKey), AS_LockCoreAlpha(uv0));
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

// This material's diffuse style, for the shared hair diffuse (AetherStrandHairDiffuse.hlsl).
AS_HairDiffuseStyle HairDiffuseStyle()
{
    AS_HairDiffuseStyle s;
    s.styleDial = _StyleDial;
    s.toonThreshold = _ToonThreshold;
    s.toonFeather = _ToonFeather;
    s.shadowDarkness = _ShadowDarkness;
    s.shadowHueShift = _ShadowHueShift;
    s.shadowOverrideColor = _ShadowOverrideColor.rgb;
    s.shadowOverrideWeight = _ShadowOverrideWeight;
    return s;
}

// This material's highlight style, for the shared highlights (AetherStrandHairDiffuse.hlsl).
AS_HairHighlightStyle HairHighlightStyle()
{
    AS_HairHighlightStyle s;
    s.kkWeight = _HighlightKKWeight;
    s.primaryShift = _PrimaryShift;
    s.secondaryShift = _SecondaryShift;
    s.primaryExp = _PrimaryExp;
    s.secondaryExp = _SecondaryExp;
    s.specColor1 = _SpecColor1.rgb;
    s.specColor2 = _SpecColor2.rgb;
    s.ringWeight = _HighlightRingWeight;
    s.ringColor = _AngelRingColor.rgb;
    s.ringPower = _AngelRingPower;
    s.ringOffset = _AngelRingOffset;
    return s;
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
    float shOcclusion,
    float specScale)
{
    float3 L = AS_SafeNormalize(light.direction, N_smooth);
    float3 H = AS_SafeNormalize(L + V, N_smooth);
    float atten = light.distanceAttenuation * light.shadowAttenuation * shOcclusion;

    // --- Diffuse: Realistic (Physical or Approximate) vs 7:3 Anime Toon Ramp ---
    float ndlSmooth = dot(N_smooth, L);
    float ndlGeo = dot(N_geo, L);

    AS_HairDiffuseStyle diffStyle = HairDiffuseStyle();
    float3 finalDiffuse;
    #if defined(_HAIR_PHYSICAL_MODE)
        // Wrapped-Lambert multiple scattering boosted for lighter (low-melanin) hair
        float lightness = saturate(dot(albedo, float3(0.299, 0.587, 0.114)));
        float wrap = lerp(_MultiScatterWrap * 0.5, _MultiScatterWrap, lightness);
        float wrapped = saturate((ndlSmooth + wrap) / ((1.0 + wrap) * (1.0 + wrap)));
        // Subtle TT backlit transmission lobe using geometric normal & flow tangent
        float cosPhi = saturate(dot(-V, L));
        float ttTrans = pow(cosPhi, 4.0) * (0.25 + 0.5 * lightness) * saturate(1.0 - abs(dot(T_flow, H)));
        float3 realisticDiffuse = albedo * (wrapped + ttTrans * albedo);
        // 7:3 Light-to-Shadow Toon Ramp on N_smooth, blended by _StyleDial (0.0 realistic <-> 1.0 anime)
        float halfLambert = ndlSmooth * 0.5 + 0.5;
        float toonMask = smoothstep(_ToonThreshold - _ToonFeather, _ToonThreshold + _ToonFeather, halfLambert);
        float3 animeDiffuse = lerp(AS_HairAutoShadowColor(albedo, diffStyle), albedo, toonMask);
        finalDiffuse = lerp(realisticDiffuse, animeDiffuse, _StyleDial);
    #else
        // Approximate Kajiya-Kay diffuse + 7:3 toon ramp, shared with the scalp fade paint
        finalDiffuse = AS_HairDiffuseApprox(albedo, N_smooth, T_flow, L, diffStyle);
    #endif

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
            specularSum += AS_HairKKApprox(T_flow, N_geo, V, L, albedo, strandJitter, HairHighlightStyle());
        #endif
    }

    // Mode 2: Procedural Angel Ring: Kajiya-Kay band on the dome-projected flow tangent (AS_HairAngelRing)
    if (_HighlightRingWeight > 1e-4)
    {
        specularSum += AS_HairAngelRing(T_flow, N_smooth, V, L, HairHighlightStyle());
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
    return (finalDiffuse + specularSum * specScale * saturate(ndlGeo * 0.5 + 0.5)) * light.color * atten;
}

// ---------------------------------------------------------------------
// L1 SH self-shadow: 4 floats, L0 in UV1.z and L1 in UV3.xyz (red-team fix 2).
// Unbaked meshes carry L0 = 1, L1 = 0, so this returns 1 (no darkening).
// ---------------------------------------------------------------------
float HairShVisibility(VaryingsV2 IN, float3 lightDir)
{
    #if defined(_USE_SH_SELF_SHADOW)
        float vis = saturate(IN.uv1.z + dot(IN.uv3.xyz, AS_SafeNormalize(lightDir, float3(0.0, 0.0, 0.0))));
        return lerp(1.0, vis, _SHShadowStrength);
    #else
        return 1.0;
    #endif
}

// ---------------------------------------------------------------------
// Track 1b: V3 Marschner-Inspired Per-Strand Card Shading (_AS_HAIR_V3)
// Ported from AnyHair / HairDeck Track 1b spec (Apache-2.0, modified by AetherStrand).
// Budget: 3 atlas fetches (color, normal, data), 2 pow per light, zero new passes.
// ---------------------------------------------------------------------
float AS_V3StrandHash(float x)
{
    return frac(sin(x * 91.7 + 13.1) * 43758.5453);
}

float3 EvaluateHairLightV3(
    Light light,
    float3 N,
    float3 N_smooth,
    float3 T_flow,
    float3 V,
    float3 albedo,
    float diffuseAo,
    float specOcc,
    float depth,
    float rootShade,
    float jR,
    float jT,
    float sparkle,
    float shOcclusion)
{
    float3 L = AS_SafeNormalize(light.direction, N_smooth);
    float atten = light.distanceAttenuation * light.shadowAttenuation * shOcclusion;

    // Wrapped per-strand diffuse blended with Kajiya-Kay sin(T, L) so grazing side clumps stay readable
    // (matching V2 diffuse energy) while preserving per-strand normal relief, plus optional 7:3 toon ramp.
    float wrap = saturate((dot(N, L) + 0.42) / 1.42);
    float dotTL = dot(T_flow, L);
    float sinTL = sqrt(max(0.0, 1.0 - dotTL * dotTL));
    float3 realisticDiffuse = albedo * lerp(wrap, sinTL, 0.30);
    AS_HairDiffuseStyle diffStyle = HairDiffuseStyle();
    float halfLambert = dot(N_smooth, L) * 0.5 + 0.5;
    float toonMask = smoothstep(diffStyle.toonThreshold - diffStyle.toonFeather, diffStyle.toonThreshold + diffStyle.toonFeather, halfLambert);
    float3 animeDiffuse = lerp(AS_HairAutoShadowColor(albedo, diffStyle), albedo, toonMask);
    // Keep V3 diffuse closer to realistic response while still honouring _StyleDial.
    float3 finalDiffuse = lerp(realisticDiffuse, animeDiffuse, diffStyle.styleDial * 0.65) * diffuseAo;

    // Marschner-inspired R (narrow, untinted, shifted -alpha toward root) and TRT (broad, albedo-tinted,
    // shifted +1.5*alpha toward tip with per-strand sparkle). Exactly 2 pow per light.
    // Compensate for StrandSpecularKK's dirAtten=0.5 at dot(T,H)=0 so clump sheen matches V2/Live Viewer.
    float alphaRad = radians(_V3CuticleAngleDeg);
    float3 T_R = AS_ShiftTangent(T_flow, N, -alphaRad + jR);
    float3 T_TRT = AS_ShiftTangent(T_flow, N, 1.5 * alphaRad + jT);
    float sR = StrandSpecularKK(T_R, V, L, _V3PrimaryExp);
    float sTRT = StrandSpecularKK(T_TRT, V, L, _V3SecondaryExp);
    float3 spec = (_SpecColor1.rgb * sR * (1.05 + _HighlightRingWeight * 1.15)
                 + _SpecColor2.rgb * albedo * sTRT * 2.1 * sparkle) * _HighlightKKWeight;

    // Specular occluded by specOcc (strandAo^2 * depthOcc * mild bakedAO) so inner strands do not glitter (AET-44).
    float specFacing = saturate(dot(N_smooth, L) + 0.25);
    float3 specTerm = specOcc * spec * rootShade * specFacing;

    // TT back-light transmission (0 pow): thin outer strands only (1 - depth).
    float3 tt = albedo * albedo * smoothstep(-0.2, 0.6, -dot(L, V)) * (1.0 - depth) * _V3TTStrength;

    return (finalDiffuse + specTerm + tt) * light.color * atten;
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
    float bakedAO = saturate(IN.uv0.z);   // ambient-only AO (UV0.z)
    float3 outColor = float3(0.0, 0.0, 0.0);

    #if defined(_AS_HAIR_V3)
        // Exactly 3 atlas fetches: color (sRGB->linear + alpha), normal (linear OpenGL Y+), data (linear R=id G=tip B=depth A=ao).
        float2 auv = HairAlphaUV(IN.uv0.xy, float2(IN.uv1.w, IN.uv3.w));
        float4 colorT = SAMPLE_TEXTURE2D(_V3ColorMap, sampler_V3ColorMap, auv);
        float4 normalT = SAMPLE_TEXTURE2D(_V3NormalMap, sampler_V3NormalMap, auv);
        float4 dataT = SAMPLE_TEXTURE2D(_V3DataMap, sampler_V3DataMap, auv);

        float3 Nc = AS_SafeNormalize(lerp(N_geo, N_smooth, _V3NormalBlend), N_smooth);
        float3 Bx = AS_SafeNormalize(cross(Nc, T_flow), float3(1.0, 0.0, 0.0));
        float3 nt = normalT.xyz * 2.0 - 1.0; // OpenGL Y+
        float3 N = AS_SafeNormalize(Bx * nt.x + T_flow * nt.y + Nc * nt.z, Nc);

        float id = dataT.r;
        float tip = dataT.g;
        float depth = dataT.b;
        float strandAo = clamp(dataT.a / 0.78, 0.0, 1.25);
        // Depth occlusion stays on specular + TT only (not diffuse) so cards match V2/ScalpFade luminance.
        float depthOcc = lerp(1.0, 1.0 - depth * 0.45, _V3DepthOcclusion);
        float shade = lerp(1.0, clamp(colorT.r / 0.52, 0.45, 1.6), _V3ShadeStrength);
        float rootShade = lerp(1.0 - _V3RootDarken, 1.0, smoothstep(0.0, 0.42, tip));
        float3 albedo = _BaseColor.rgb * rootShade * lerp(1.0, 1.18, tip) * shade;
        float diffuseAo = lerp(0.88, 1.0, bakedAO) * strandAo;
        float ambientAo = lerp(1.0, bakedAO, _BakedAOStrength) * strandAo;
        float specOcc = strandAo * strandAo * depthOcc * lerp(0.60, 1.0, bakedAO);

        #if defined(_AS_HAIR_V3_PACKED)
            // Opt-in packed-v1 highlight controls (precomputed per-strand LUT, GPU-filtered without hashing):
            //   Data.R  = primary lobe jitter (linear), Color.G = secondary jitter (sRGB->linear), Color.B = filtered sparkle.
            float jR = (dataT.r - 0.5) * 0.05;
            float jT = (colorT.g - 0.5) * 0.08;
            float sparkle = lerp(1.0, lerp(0.75, 1.55, colorT.b), _V3SparkleStrength);
        #else
            float jR = (AS_V3StrandHash(id) - 0.5) * 0.05;
            float jT = (AS_V3StrandHash(id + 0.37) - 0.5) * 0.08;
            float sparkle = lerp(1.0, lerp(0.75, 1.55, step(0.62, AS_V3StrandHash(id + 0.71))), _V3SparkleStrength);
        #endif

        float4 shadowCoord = TransformWorldToShadowCoord(IN.positionWS);
        Light mainLight = GetMainLight(shadowCoord, IN.positionWS, half4(1, 1, 1, 1));

        if (_HairDebugView > 10.5)
        {
            if (_HairDebugView < 11.5) outColor = albedo;
            else if (_HairDebugView < 14.5) outColor = SampleSH(N) * albedo * ambientAo;
            else if (_HairDebugView < 16.5) outColor = N * 0.5 + 0.5;
            else if (_HairDebugView < 17.5) outColor = N_geo * 0.5 + 0.5;
            else if (_HairDebugView < 20.5) outColor = T_flow * 0.5 + 0.5;
            else outColor = specOcc.xxx;
        }
        else
        {
            outColor = EvaluateHairLightV3(
                mainLight, N, N_smooth, T_flow, V, albedo, diffuseAo, specOcc, depth, rootShade,
                jR, jT, sparkle, HairShVisibility(IN, mainLight.direction));

            // Indirect SH ambient
            outColor += SampleSH(N) * albedo * ambientAo;

            // Forward+ additional lights (extra directional lights + cluster loop, fixes AET-53 on cards).
            #if defined(_ADDITIONAL_LIGHTS) || defined(_CLUSTER_LIGHT_LOOP)
                InputData inputData = (InputData)0;
                inputData.positionWS = IN.positionWS;
                inputData.normalWS = N_smooth;
                inputData.viewDirectionWS = V;
                inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(IN.positionCS);

                #if USE_CLUSTER_LIGHT_LOOP
                    UNITY_LOOP for (uint dirIndex = 0; dirIndex < min(URP_FP_DIRECTIONAL_LIGHTS_COUNT, MAX_VISIBLE_LIGHTS); dirIndex++)
                    {
                        Light dirLight = GetAdditionalLight(dirIndex, IN.positionWS, half4(1, 1, 1, 1));
                        outColor += EvaluateHairLightV3(
                            dirLight, N, N_smooth, T_flow, V, albedo, diffuseAo, specOcc, depth, rootShade,
                            jR, jT, sparkle, HairShVisibility(IN, dirLight.direction));
                    }
                #endif

                uint pixelLightCount = GetAdditionalLightsCount();
                LIGHT_LOOP_BEGIN(pixelLightCount)
                    Light addLight = GetAdditionalLight(lightIndex, IN.positionWS, half4(1, 1, 1, 1));
                    outColor += EvaluateHairLightV3(
                        addLight, N, N_smooth, T_flow, V, albedo, diffuseAo, specOcc, depth, rootShade,
                        jR, jT, sparkle, HairShVisibility(IN, addLight.direction));
                LIGHT_LOOP_END
            #endif
        }
    #else

    float4 baseSample = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, TRANSFORM_TEX(IN.uv0.xy, _BaseMap));
    #if defined(_HAIR_PHYSICAL_MODE)
        float3 albedo = ComputeChiangAlbedo(_Melanin, _MelaninRedness, _DyeTint.rgb) * baseSample.rgb;
    #else
        float3 albedo = _BaseColor.rgb * baseSample.rgb;
    #endif

    float perStrandSeed = IN.uv1.w;
    float4 shiftSample = SAMPLE_TEXTURE2D(_ShiftMap, sampler_ShiftMap, TRANSFORM_TEX(IN.uv0.xy, _ShiftMap));
    float shiftTex = shiftSample.r - 0.5;
    float strandJitter = ((perStrandSeed - 0.5) * 2.0 + shiftTex) * _StrandJitterAmp;

    // One highlight per lock (lockStage.shade.highlight, UV0.w): on these cards the highlights take the lock's rounded
    // smooth normal instead of the card's own tilt, keep no per-strand jitter, and fade toward the card's side edges,
    // so each lock carries one highlight shaped to it. Other cards (h = 0) are shaded exactly as before. Only the lock's
    // outer (front) face takes it: the underside of a lifted lock keeps the card's flipped normal and stays in shade.
    float specScale = 1.0;
    float lockH = isFrontFace ? AS_LockHighlight(IN.uv0.w) : 0.0;
    if (lockH > 0.0)
    {
        N_geo = AS_SafeNormalize(lerp(N_geo, N_smooth, lockH), N_smooth);
        strandJitter *= 1.0 - lockH;
        // Per-strand breakup on lock cards (opt-in, _LockStrandShift > 0): the shift map's strand streaks (R) move each
        // strand's highlight along the lock, so the one highlight per lock breaks into strands instead of one smooth
        // stripe. 0 (the default) keeps the lock highlight free of per-strand shift, as before.
        strandJitter += shiftTex * 2.0 * _LockStrandShift * lockH;
        // The lock highlight fades out over _LockEdgeSpecFade of the card width on each side (default 0.4, the value
        // this used to hard-code). Narrow lock cards read as framed by a dark border at 0.4; a smaller fade keeps the
        // highlight across more of the card. Clamped above 0 so smoothstep never gets an empty range.
        float lockU = saturate(IN.uv0.x);
        float edgeFade = max(_LockEdgeSpecFade, 1e-4);
        specScale = lerp(1.0, smoothstep(0.0, edgeFade, lockU) * smoothstep(0.0, edgeFade, 1.0 - lockU), lockH);
    }
    // Per-strand highlight strength (opt-in, _StrandSpecVar > 0): the shift map's G streaks brighten or dim each strand's
    // highlight. The default gray map (G = 0.5) or 0 leaves the highlight unchanged.
    specScale *= max(0.0, 1.0 + (shiftSample.g - 0.5) * 2.0 * _StrandSpecVar);

    // Main directional light
    float4 shadowCoord = TransformWorldToShadowCoord(IN.positionWS);
    Light mainLight = GetMainLight(shadowCoord, IN.positionWS, half4(1, 1, 1, 1));

    // Debug terms (same numbering as the scalp paint's _PaintDebugView): 11 albedo, 12 main-light diffuse, 13 main-light
    // highlights (KK + ring; views 12 and 13 show the approximate-mode terms, also under _HAIR_PHYSICAL_MODE), 14 SH ambient, 15 main-light L1 SH visibility, 16 N_smooth, 17 N_geo, 18 T_flow (xyz*0.5+0.5).
    if (_HairDebugView > 10.5)
    {
        float3 Ld = AS_SafeNormalize(mainLight.direction, N_smooth);
        float lightScale = mainLight.distanceAttenuation * mainLight.shadowAttenuation;
        if (_HairDebugView < 11.5) outColor = albedo;
        else if (_HairDebugView < 12.5) outColor = AS_HairDiffuseApprox(albedo, N_smooth, T_flow, Ld, HairDiffuseStyle()) * mainLight.color * lightScale;
        else if (_HairDebugView < 13.5)
            outColor = AS_HairHighlightsApprox(T_flow, N_geo, N_smooth, V, Ld, albedo, strandJitter, HairHighlightStyle())
                * specScale * saturate(dot(N_geo, Ld) * 0.5 + 0.5) * mainLight.color * lightScale;
        else if (_HairDebugView < 14.5) outColor = SampleSH(N_smooth) * albedo * lerp(1.0, bakedAO, _BakedAOStrength);
        else if (_HairDebugView < 15.5) outColor = HairShVisibility(IN, Ld).xxx;
        else if (_HairDebugView < 16.5) outColor = N_smooth * 0.5 + 0.5;
        else if (_HairDebugView < 17.5) outColor = N_geo * 0.5 + 0.5;
        else if (_HairDebugView < 20.5) outColor = T_flow * 0.5 + 0.5;
        // AET-53, same numbers as the scalp paint: 21 main-light shadow attenuation, 22 (paint only) white,
        // 23 highlights with the main light's colour but no shadow or distance attenuation.
        else if (_HairDebugView < 21.5) outColor = mainLight.shadowAttenuation.xxx;
        else if (_HairDebugView < 22.5) outColor = float3(1.0, 1.0, 1.0);
        // AET-32 alpha checks: 24 alpha at the hardware mip, 25 alpha at mip 0 (the full-res tile), 26 mip level / 8,
        // 27 alpha after the mip coverage boost (what the depth pass clips against). The lit pass is drawn where depth
        // passed, so these read inside the visible cards only.
        else if (_HairDebugView > 23.5)
        {
            float2 aUV = HairAlphaUV(IN.uv0.xy, float2(IN.uv1.w, IN.uv3.w));
            if (_HairDebugView < 24.5) outColor = SAMPLE_TEXTURE2D(_AlphaMap, sampler_AlphaMap, aUV).rrr;
            else if (_HairDebugView < 25.5) outColor = SAMPLE_TEXTURE2D_LOD(_AlphaMap, sampler_AlphaMap, aUV, 0.0).rrr;
            else
            {
                float2 tc = aUV * _AlphaMap_TexelSize.zw;
                float mip = max(0.0, 0.5 * log2(max(max(dot(ddx(tc), ddx(tc)), dot(ddy(tc), ddy(tc))), 1.0)));
                if (_HairDebugView < 26.5) outColor = (mip / 8.0).xxx;
                else outColor = SampleHairAlphaCard(IN.uv0, float2(IN.uv1.w, IN.uv3.w)).xxx;
            }
        }
        else
        {
            outColor = AS_HairHighlightsApprox(T_flow, N_geo, N_smooth, V, Ld, albedo, strandJitter, HairHighlightStyle())
                * specScale * saturate(dot(N_geo, Ld) * 0.5 + 0.5) * mainLight.color;
        }
    }
    else
    {
        outColor = EvaluateHairLight(
            mainLight, N_geo, N_smooth, T_flow, V,
            albedo, strandJitter, IN.ringUV, HairShVisibility(IN, mainLight.direction), specScale);

        // Indirect SH ambient
        float3 ambientSH = SampleSH(N_smooth) * albedo * lerp(1.0, bakedAO, _BakedAOStrength);
        outColor += ambientSH;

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
                    outColor += EvaluateHairLight(
                        dirLight, N_geo, N_smooth, T_flow, V,
                        albedo, strandJitter, IN.ringUV, HairShVisibility(IN, dirLight.direction), specScale);
                }
            #endif

            uint pixelLightCount = GetAdditionalLightsCount();
            LIGHT_LOOP_BEGIN(pixelLightCount)
                Light addLight = GetAdditionalLight(lightIndex, IN.positionWS, half4(1, 1, 1, 1));
                outColor += EvaluateHairLight(
                    addLight, N_geo, N_smooth, T_flow, V,
                    albedo, strandJitter, IN.ringUV, HairShVisibility(IN, addLight.direction), specScale);
            LIGHT_LOOP_END
        #endif
    }
    #endif

    return outColor;
}

#endif

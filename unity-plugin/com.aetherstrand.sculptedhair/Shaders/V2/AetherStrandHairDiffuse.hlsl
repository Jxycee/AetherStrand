#ifndef AETHERSTRAND_HAIR_DIFFUSE_INCLUDED
#define AETHERSTRAND_HAIR_DIFFUSE_INCLUDED

// Hair diffuse response shared by the hair cards (AetherStrandHairV2Common.hlsl, approximate mode) and the scalp fade paint
// (AetherStrand_ScalpFadeV2_URP.shader), so one hair colour shades to one tone on cards and on paint (AET-46). Pure
// functions: no material properties are read here; each shader passes its own values (SRP Batcher safe in both).

struct AS_HairDiffuseStyle
{
    float styleDial;          // 0 = realistic (Kajiya-Kay approx), 1 = anime 7:3 toon ramp
    float toonThreshold;
    float toonFeather;
    float shadowDarkness;
    float shadowHueShift;
    float3 shadowOverrideColor;
    float shadowOverrideWeight;
};

// Auto-derived anime shadow hue (cooler, slightly richer shadow color)
float3 AS_HairAutoShadowColor(float3 baseAlbedo, AS_HairDiffuseStyle s)
{
    float3 coolTint = float3(0.78, 0.80, 1.05);
    float3 autoShadow = baseAlbedo * s.shadowDarkness * lerp(float3(1.0, 1.0, 1.0), coolTint, s.shadowHueShift);
    return lerp(autoShadow, s.shadowOverrideColor, s.shadowOverrideWeight);
}

// Approximate Kajiya-Kay diffuse (sin(T, L) blended with a wrapped smooth normal), blended by the style dial with the
// 7:3 toon ramp on the smooth normal. Multiply by the light colour and attenuation outside.
float3 AS_HairDiffuseApprox(float3 albedo, float3 N_smooth, float3 T_flow, float3 L, AS_HairDiffuseStyle s)
{
    float ndlSmooth = dot(N_smooth, L);
    float dotTL = dot(T_flow, L);
    float sinTL = sqrt(max(0.0, 1.0 - dotTL * dotTL));
    float approxDiff = lerp(saturate(ndlSmooth * 0.5 + 0.5), sinTL, 0.45);
    float3 realisticDiffuse = albedo * approxDiff;

    float halfLambert = ndlSmooth * 0.5 + 0.5;
    float toonMask = smoothstep(s.toonThreshold - s.toonFeather, s.toonThreshold + s.toonFeather, halfLambert);
    float3 animeDiffuse = lerp(AS_HairAutoShadowColor(albedo, s), albedo, toonMask);
    return lerp(realisticDiffuse, animeDiffuse, s.styleDial);
}

// ---------------------------------------------------------------------
// Highlights shared by the cards (approximate mode) and the scalp fade paint
// ---------------------------------------------------------------------
struct AS_HairHighlightStyle
{
    float kkWeight;
    float primaryShift;
    float secondaryShift;
    float primaryExp;
    float secondaryExp;
    float3 specColor1;        // primary lobe tint (the preset highlight colour)
    float3 specColor2;        // secondary lobe tint, multiplied by albedo
    float ringWeight;
    float3 ringColor;
    float ringPower;
    float ringOffset;
};

// normalize() of a zero vector is undefined in HLSL (NaN on most GPUs); these call sites can meet one.
float3 AS_SafeNormalize(float3 v, float3 fallback)
{
    float len2 = dot(v, v);
    return len2 > 1e-12 ? v * rsqrt(len2) : fallback;
}

float3 AS_ShiftTangent(float3 T, float3 N, float shift)
{
    // A shift that cancels the tangent (T and N not orthogonal) keeps the unshifted tangent.
    return AS_SafeNormalize(T + N * shift, T);
}

float StrandSpecularKK(float3 T, float3 V, float3 L, float exponent)
{
    // L = -V (light straight behind the surface from the eye): no half vector, no reflection toward the eye.
    float3 LV = L + V;
    if (dot(LV, LV) < 1e-12) return 0.0;
    float3 H = normalize(LV);
    float dotTH = dot(T, H);
    float sinTH = sqrt(max(0.0, 1.0 - dotTH * dotTH));
    float dirAtten = smoothstep(-1.0, 0.0, dotTH);
    return dirAtten * pow(sinTH, exponent);
}

// Mode 1, approximate: dual shifted-tangent Kajiya-Kay.
float3 AS_HairKKApprox(float3 T_flow, float3 N_geo, float3 V, float3 L, float3 albedo, float strandJitter, AS_HairHighlightStyle s)
{
    float3 T1 = AS_ShiftTangent(T_flow, N_geo, s.primaryShift + strandJitter);
    float3 T2 = AS_ShiftTangent(T_flow, N_geo, s.secondaryShift + strandJitter * 1.15);
    float spec1 = StrandSpecularKK(T1, V, L, s.primaryExp);
    float spec2 = StrandSpecularKK(T2, V, L, s.secondaryExp);
    return (spec1 * s.specColor1 + spec2 * albedo * s.specColor2) * s.kkWeight;
}

// Mode 2: procedural angel ring on the smooth (dome) normal: (1 - |dot(T_ring, H)|)^ringPower, with T_ring the flow tangent
// projected onto the dome and shifted along the dome normal by ringOffset (moves the band toward root or tip). It is lit
// where the strands are perpendicular to H: a band across the strands, a ring round the head. The linear-in-cosine falloff
// keeps the width that _AngelRingPower (2..128) was set for; a sin^power (Kajiya-Kay) falloff is far wider at the same power.
// (Before AET-46 the term used B = N x T, the across-strand direction, instead of T: it peaked along the meridian facing H,
// a stripe running with the strands, broken up on the cards and drawn as one long line on the scalp paint.)
float3 AS_HairAngelRing(float3 T_flow, float3 N_smooth, float3 V, float3 L, AS_HairHighlightStyle s)
{
    float3 LV = L + V;
    if (dot(LV, LV) < 1e-12) return float3(0.0, 0.0, 0.0);
    float3 H = normalize(LV);
    float3 T_proj = T_flow - N_smooth * dot(T_flow, N_smooth);
    // A flow tangent along the normal has no direction on the dome: no ring there (instead of an arbitrary one).
    float projLen2 = dot(T_proj, T_proj);
    if (projLen2 < 1e-8) return float3(0.0, 0.0, 0.0);
    float3 T_ring = AS_ShiftTangent(T_proj * rsqrt(projLen2), N_smooth, s.ringOffset);
    float ringTerm = pow(saturate(1.0 - abs(dot(T_ring, H))), s.ringPower);
    float facing = smoothstep(-0.1, 0.35, dot(N_smooth, L));
    return s.ringColor * ringTerm * facing * s.ringWeight;
}

// The approximate-mode highlights as the cards add them: Kajiya-Kay on N_geo and the ring on N_smooth, each skipped at
// zero weight. Shared by the scalp paint and both debug views. View 13 shows only these two terms,
// not the painted ring mask that view 0 also adds.
float3 AS_HairHighlightsApprox(float3 T_flow, float3 N_geo, float3 N_smooth, float3 V, float3 L, float3 albedo,
    float strandJitter, AS_HairHighlightStyle s)
{
    float3 highlight = float3(0.0, 0.0, 0.0);
    if (s.kkWeight > 1e-4)
        highlight += AS_HairKKApprox(T_flow, N_geo, V, L, albedo, strandJitter, s);
    if (s.ringWeight > 1e-4)
        highlight += AS_HairAngelRing(T_flow, N_smooth, V, L, s);
    return highlight;
}

#endif

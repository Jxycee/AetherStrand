#ifndef AETHERSTRAND_HAT_VOLUME_INCLUDED
#define AETHERSTRAND_HAT_VOLUME_INCLUDED

// AetherStrand 2.0 hat / helmet exclusion volume, evaluated per vertex on the GPU (AET-34, red-team fix 4).
// Mirrors AetherStrandHatVolume.EvaluateVertex in C#. Zero mesh mutation: AetherStrandHatVolume pushes these
// values to the hair renderers with a MaterialPropertyBlock, so equipping or removing a hat is instant and the
// AET-24 vertex colour channel is never touched.
//
// Kept outside UnityPerMaterial on purpose: they are per renderer (MaterialPropertyBlock), not per material.
// A renderer with a property block drops out of the SRP Batcher; hair is one or two renderers per character.
float4x4 _HatWorldToHead;     // world -> head-local (HeadSpaceReference.worldToLocalMatrix)
float4x4 _HatHeadToWorld;     // head-local -> world
float4x4 _HatHeadToHat;       // head-local direction -> hat-local (transpose of the Z->X->Y tilt matrix)
float4   _HatCenterShape;     // xyz = brim centre (head-local, metres), w = shape (0 Dome, 1 Cylinder, 2 Capsule, 3 EllipsoidCap)
float4   _HatRadii;           // x = RadiusX, y = Height, z = RadiusZ, w = enabled (0 or 1)
float4   _HatSoftness;        // x = BrimSoftness, y = ShellSoftness, z = ShrinkInset, w = ShrinkStrength
float4   _HatCull;            // x = CullThreshold

float AS_HatShellSdf(float3 q)
{
    float rx = max(_HatRadii.x, 1e-4);
    float h  = max(_HatRadii.y, 1e-4);
    float rz = max(_HatRadii.z, 1e-4);
    int shape = (int)round(_HatCenterShape.w);

    if (shape == 0) // Dome
    {
        float sy = q.y * (rx / h);
        return sqrt(q.x * q.x + q.z * q.z + sy * sy) - rx;
    }
    if (shape == 1) // Cylinder
    {
        float rho = sqrt((q.x / rx) * (q.x / rx) + (q.z / rz) * (q.z / rz));
        float sdRad = (rho - 1.0) * 0.5 * (rx + rz);
        float sdTop = q.y - h;
        float2 d = max(float2(sdRad, sdTop), 0.0);
        return length(d) + min(max(sdRad, sdTop), 0.0);
    }
    if (shape == 2) // Capsule
    {
        float r = 0.5 * (rx + rz);
        float cy = clamp(q.y, 0.0, max(0.0, h - r));
        return length(float3(q.x, q.y - cy, q.z)) - r;
    }
    // EllipsoidCap
    float3 n = q / float3(rx, h, rz);
    float k0 = length(n);
    if (k0 < 1e-6) return -min(rx, min(h, rz));
    float k1 = length(q / float3(rx * rx, h * h, rz * rz));
    return (k0 * (k0 - 1.0)) / max(k1, 1e-6);
}

// Displaces positionWS out of the hat cavity and returns hatMask (1 = free hair, 0 = fully under the hat).
float AS_ApplyHatVolume(inout float3 positionWS)
{
    if (_HatRadii.w < 0.5) return 1.0;

    float3 headPos = mul(_HatWorldToHead, float4(positionWS, 1.0)).xyz;
    float3 q = mul((float3x3)_HatHeadToHat, headPos - _HatCenterShape.xyz);

    float sdShell = AS_HatShellSdf(q);
    float brimSoft = max(_HatSoftness.x, 1e-4);
    float shellSoft = max(_HatSoftness.y, 1e-4);
    float brimFactor = smoothstep(-brimSoft, 0.0, q.y);
    float insideShell = 1.0 - smoothstep(-shellSoft, shellSoft, sdShell);
    float occlusion = saturate(insideShell * brimFactor);

    float strength = saturate(_HatSoftness.w);
    if (occlusion > 1e-6 && strength > 1e-6)
    {
        float h = max(_HatRadii.y, 1e-4);
        float coreY = clamp(q.y * 0.25, 0.0, h * 0.25);
        float3 toVert = float3(q.x, q.y - coreY, q.z);
        float dist = length(toVert);
        float3 inwardDir = dist > 1e-6 ? -toVert / dist : float3(0.0, -1.0, 0.0);
        float inset = max(_HatSoftness.z, 0.0);
        float rawPull = (max(0.0, -sdShell) * 0.25 + inset) * occlusion * strength;
        float pullDist = min(rawPull, dist > 1e-6 ? dist * 0.85 : inset);
        // hat-local -> head-local is the transpose of _HatHeadToHat
        float3 dispHead = mul(transpose((float3x3)_HatHeadToHat), inwardDir * pullDist);
        headPos += dispHead;
        positionWS = mul(_HatHeadToWorld, float4(headPos, 1.0)).xyz;
    }
    return saturate(1.0 - occlusion);
}

#endif

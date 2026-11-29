Shader "AetherStrand/URP/FringeShadowAndBrows"
{
    Properties
    {
        [Header(Surface)]
        _BaseMap ("Base Map", 2D) = "white" {}
        _BaseColor ("Base Color", Color) = (1, 1, 1, 1)
        _AlphaCutoff ("Alpha Cutoff (brows)", Range(0.0, 1.0)) = 0.05

        [Header(Hair Card Alpha (read from each hair material via overrideShader))]
        _AlphaMap ("Hair Alpha Map (R)", 2D) = "white" {}
        _A2CCutoff ("Hair Alpha Cutoff", Range(0.2, 0.8)) = 0.5

        [Header(Stencil References)]
        [IntRange] _FaceStencilRef ("Face Stencil Ref", Range(1, 255)) = 1
        [IntRange] _HairStencilRef ("Hair Stencil Ref", Range(1, 255)) = 2

        [Header(Pass 1 Fringe Shadow)]
        _FringeShadowTint ("Fringe Shadow Tint", Color) = (0.18, 0.14, 0.24, 0.55)
        _FringeOffsetScale ("Fringe Offset Scale", Range(0.0, 0.1)) = 0.015
        _FringeDepthBias ("Fringe Depth Bias", Range(-0.02, 0.02)) = 0.0005
        _FringeSoftness ("Fringe Edge Softness", Range(0.0, 1.0)) = 0.15

        [Header(Pass 2 Brows Through Bangs)]
        _BrowAlpha ("Brow Overlay Alpha", Range(0.0, 1.0)) = 0.65
        _CosineFadeEnd ("Cosine Fade End (Zero Alpha)", Range(-1.0, 1.0)) = 0.0
        _CosineFadeStart ("Cosine Fade Start (Full Alpha)", Range(-1.0, 1.0)) = 0.4
        _FaceForwardWS ("Face Forward (World Space)", Vector) = (0, 0, 1, 0)
        _FaceRightWS ("Face Right (World Space)", Vector) = (1, 0, 0, 0)
        _UseObjectSpaceAxes ("Use Object Space Forward/Right", Float) = 1.0
        _BrowSideSign ("Brow Side Sign (-1 Left, 0 Auto, +1 Right)", Range(-1.0, 1.0)) = 0.0
        _FarSideFadeStart ("Far-Side Brow Fade Start", Range(-1.0, 1.0)) = -0.15
        _FarSideFadeEnd ("Far-Side Brow Fade End", Range(-1.0, 1.0)) = 0.10
        _FarSideNormalThreshold ("Far-Side Normal Threshold", Range(-1.0, 1.0)) = 0.05
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "Transparent"
            "RenderPipeline" = "UniversalPipeline"
            "Queue" = "Geometry+50"
        }

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

        TEXTURE2D(_BaseMap);
        SAMPLER(sampler_BaseMap);
        // Hair passes 1 and 2 run as an override shader on the hair's own material, so these
        // come from the hair material (same names as AetherStrand_HairV2_URP). V1 hair has
        // _AlphaMap but no _A2CCutoff and falls back to the 0.5 default here.
        TEXTURE2D(_AlphaMap);
        SAMPLER(sampler_AlphaMap);

        CBUFFER_START(UnityPerMaterial)
            float4 _BaseMap_ST;
            float4 _AlphaMap_ST;
            half _A2CCutoff;
            half4 _BaseColor;
            half _AlphaCutoff;
            float _FaceStencilRef;
            float _HairStencilRef;
            half4 _FringeShadowTint;
            float _FringeOffsetScale;
            float _FringeDepthBias;
            half _FringeSoftness;
            half _BrowAlpha;
            half _CosineFadeEnd;
            half _CosineFadeStart;
            float4 _FaceForwardWS;
            float4 _FaceRightWS;
            half _UseObjectSpaceAxes;
            half _BrowSideSign;
            half _FarSideFadeStart;
            half _FarSideFadeEnd;
            half _FarSideNormalThreshold;
        CBUFFER_END

        // Global uniforms set per-pass by AetherStrandAnimeOverlayFeature (outside UnityPerMaterial for SRP Batcher safety)
        float4 _AetherFringeLightDirVS;
        float4 _AetherFringeShadowTint;
        float4 _AetherFringeShadowParams;
        float4 _AetherCameraForwardWS;
        float4 _AetherBrowsParams;
        float4 _AetherBrowsExtraParams;
        ENDHLSL

        // -------------------------------------------------------------------------
        // Pass 0: FaceStencilWrite
        // Writes configurable face stencil reference (default 1) into stencil buffer
        // -------------------------------------------------------------------------
        Pass
        {
            Name "FaceStencilWrite"
            Tags { "LightMode" = "AetherStrandFaceStencilWrite" }

            ColorMask 0
            ZWrite Off
            ZTest LEqual
            Cull Back

            Stencil
            {
                Ref [_FaceStencilRef]
                ReadMask 255
                WriteMask 255
                Comp Always
                Pass Replace
                ZFail Keep
            }

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex VertFaceStencil
            #pragma fragment FragFaceStencil

            struct Attributes
            {
                float4 positionOS : POSITION;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
            };

            Varyings VertFaceStencil(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                return output;
            }

            half4 FragFaceStencil(Varyings input) : SV_Target
            {
                return half4(0.0h, 0.0h, 0.0h, 0.0h);
            }
            ENDHLSL
        }

        // -------------------------------------------------------------------------
        // Pass 1: FringeShadowOffset
        // Offsets hair or shadow-proxy geometry in view space along the main
        // directional light and tints strictly where face stencil matches.
        // Stencil Pass Zero prevents overlapping hair layers from double-darkening.
        // -------------------------------------------------------------------------
        Pass
        {
            Name "FringeShadowOffset"
            Tags { "LightMode" = "AetherStrandFringeShadow" }

            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off
            ZTest LEqual
            Cull Off

            Stencil
            {
                Ref [_FaceStencilRef]
                ReadMask 255
                WriteMask 255
                Comp Equal
                Pass Zero
                ZFail Keep
            }

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex VertFringeShadow
            #pragma fragment FragFringeShadow

            struct Attributes
            {
                float4 positionOS : POSITION;
                float2 uv : TEXCOORD0;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
            };

            Varyings VertFringeShadow(Attributes input)
            {
                Varyings output;

                float3 positionWS = TransformObjectToWorld(input.positionOS.xyz);
                float3 positionVS = TransformWorldToView(positionWS);

                float useGlobal = step(0.5, _AetherFringeLightDirVS.w);
                float2 lightDirVS = lerp(float2(0.0, -1.0), _AetherFringeLightDirVS.xy, useGlobal);
                float offsetScale = lerp(_FringeOffsetScale, _AetherFringeShadowParams.x, useGlobal);
                float depthBias = lerp(_FringeDepthBias, _AetherFringeShadowParams.y, useGlobal);

                positionVS.xy += lightDirVS * offsetScale;
                positionVS.z += depthBias;

                output.positionCS = TransformWViewToHClip(positionVS);
                output.uv = TRANSFORM_TEX(input.uv, _AlphaMap);
                return output;
            }

            half4 FragFringeShadow(Varyings input) : SV_Target
            {
                half useGlobal = step(0.5h, (half)_AetherFringeLightDirVS.w);
                half isProxyMode = step(0.5h, (half)_AetherFringeShadowParams.w) * useGlobal;

                half4 tint = lerp(_FringeShadowTint, (half4)_AetherFringeShadowTint, useGlobal);
                half softness = lerp(_FringeSoftness, (half)_AetherFringeShadowParams.z, useGlobal);

                half sampleAlpha = 1.0h;
                if (isProxyMode < 0.5h)
                {
                    sampleAlpha = SAMPLE_TEXTURE2D(_AlphaMap, sampler_AlphaMap, input.uv).r;
                    clip(sampleAlpha - _A2CCutoff);
                }

                half edgeAlpha = smoothstep(_A2CCutoff, saturate(_A2CCutoff + max(softness, 0.001h)), sampleAlpha);
                half finalAlpha = saturate(edgeAlpha * tint.a);
                return half4(tint.rgb, finalAlpha);
            }
            ENDHLSL
        }

        // -------------------------------------------------------------------------
        // Pass 2: HairStencilWrite
        // Writes configurable hair stencil reference (default 2) for brow overlay
        // -------------------------------------------------------------------------
        Pass
        {
            Name "HairStencilWrite"
            Tags { "LightMode" = "AetherStrandHairStencilWrite" }

            ColorMask 0
            ZWrite Off
            ZTest LEqual
            Cull Off

            Stencil
            {
                Ref [_HairStencilRef]
                ReadMask 255
                WriteMask 255
                Comp Always
                Pass Replace
                ZFail Keep
            }

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex VertHairStencil
            #pragma fragment FragHairStencil

            struct Attributes
            {
                float4 positionOS : POSITION;
                float2 uv : TEXCOORD0;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
            };

            Varyings VertHairStencil(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.uv = TRANSFORM_TEX(input.uv, _AlphaMap);
                return output;
            }

            half4 FragHairStencil(Varyings input) : SV_Target
            {
                half alpha = SAMPLE_TEXTURE2D(_AlphaMap, sampler_AlphaMap, input.uv).r;
                clip(alpha - _A2CCutoff);
                return half4(0.0h, 0.0h, 0.0h, 0.0h);
            }
            ENDHLSL
        }

        // -------------------------------------------------------------------------
        // Pass 3: BrowsThroughBangs
        // Renders brow geometry over hair where hair stencil matches, ZTest Always,
        // with camera-angle cosine fade (0.4 -> 0.0) and clean far-side brow hiding.
        // -------------------------------------------------------------------------
        Pass
        {
            Name "BrowsThroughBangs"
            Tags { "LightMode" = "AetherStrandBrowsThroughBangs" }

            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off
            ZTest Always
            Cull Back

            Stencil
            {
                Ref [_HairStencilRef]
                ReadMask 255
                WriteMask 255
                Comp Equal
                Pass Keep
                ZFail Keep
            }

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex VertBrows
            #pragma fragment FragBrows

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                float2 uv : TEXCOORD0;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                float3 positionOS : TEXCOORD1;
                float3 positionWS : TEXCOORD2;
                float3 normalWS : TEXCOORD3;
            };

            Varyings VertBrows(Attributes input)
            {
                Varyings output;
                VertexPositionInputs posInputs = GetVertexPositionInputs(input.positionOS.xyz);
                VertexNormalInputs normInputs = GetVertexNormalInputs(input.normalOS);

                output.positionCS = posInputs.positionCS;
                output.uv = TRANSFORM_TEX(input.uv, _BaseMap);
                output.positionOS = input.positionOS.xyz;
                output.positionWS = posInputs.positionWS;
                output.normalWS = normInputs.normalWS;
                return output;
            }

            half4 FragBrows(Varyings input) : SV_Target
            {
                half4 texColor = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, input.uv) * _BaseColor;
                clip(texColor.a - _AlphaCutoff);

                half useGlobal = step(0.5h, (half)_AetherCameraForwardWS.w);

                // Resolve face forward & right axes in world space
                float3 objFwdWS = SafeNormalize(TransformObjectToWorldDir(float3(0.0, 0.0, 1.0)));
                float3 objRightWS = SafeNormalize(TransformObjectToWorldDir(float3(1.0, 0.0, 0.0)));
                float3 faceFwd = lerp(SafeNormalize(_FaceForwardWS.xyz), objFwdWS, step(0.5h, _UseObjectSpaceAxes));
                float3 faceRight = lerp(SafeNormalize(_FaceRightWS.xyz), objRightWS, step(0.5h, _UseObjectSpaceAxes));

                // Camera-facing vector and per-pixel view direction
                float3 viewDirWS = SafeNormalize(GetWorldSpaceViewDir(input.positionWS));
                float3 camFwd = lerp(viewDirWS, SafeNormalize(_AetherCameraForwardWS.xyz), useGlobal);

                half browAlpha = lerp(_BrowAlpha, (half)_AetherBrowsParams.x, useGlobal);
                half fadeEnd = lerp(_CosineFadeEnd, (half)_AetherBrowsParams.y, useGlobal);
                half fadeStart = lerp(_CosineFadeStart, (half)_AetherBrowsParams.z, useGlobal);
                half farSideStart = lerp(_FarSideFadeStart, (half)_AetherBrowsParams.w, useGlobal);
                half farSideEnd = lerp(_FarSideFadeEnd, (half)_AetherBrowsExtraParams.x, useGlobal);
                half farSideNormalThreshold = lerp(_FarSideNormalThreshold, (half)_AetherBrowsExtraParams.y, useGlobal);

                // Smooth camera-angle cosine fade: smoothstep(0.0, 0.4, dot(faceFwd, camFwd))
                half facingDot = (half)dot(faceFwd, camFwd);
                half cosineFade = smoothstep(fadeEnd, fadeStart, facingDot);

                // Far-side brow hiding: combine sagittal-plane side alignment with surface normal facing
                half autoSide = input.positionOS.x >= 0.0 ? 1.0h : -1.0h;
                half browSide = abs(_BrowSideSign) > 0.01h ? sign(_BrowSideSign) : autoSide;
                half sideAlignment = (half)dot(faceRight, viewDirWS) * browSide;
                half sideVisibility = smoothstep(farSideStart, farSideEnd, sideAlignment);

                float3 normalWS = SafeNormalize(input.normalWS);
                half normalDot = (half)dot(normalWS, viewDirWS);
                half normalVisibility = smoothstep(farSideNormalThreshold - 0.15h, farSideNormalThreshold + 0.15h, normalDot);

                half farSideMask = saturate(sideVisibility * normalVisibility);
                half finalAlpha = saturate(texColor.a * browAlpha * cosineFade * farSideMask);

                return half4(texColor.rgb, finalAlpha);
            }
            ENDHLSL
        }
    }

    Fallback Off
}

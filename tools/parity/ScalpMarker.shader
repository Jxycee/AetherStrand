// Scratch shader for the look harness pixel coverage (V2LookRender.PixelCoverage). Not game code.
// Unlit: colour = lerp(_Color, vertex colour, _UseVC). The scalp marker patch lies exactly on the skin, so it
// draws with a polygon offset toward the camera to win the depth test against the coincident head surface;
// anything really in front of the skin (hair, the V1 scalp paint shell at 0.6 mm) still hides it.
Shader "Hidden/AetherStrand/ScalpMarker"
{
    Properties
    {
        _Color ("Color", Color) = (0, 0, 0, 1)
        _UseVC ("Use vertex colour", Float) = 0
        _OffsetUnits ("Depth offset units", Float) = -8
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "Queue" = "Geometry" "RenderPipeline" = "UniversalPipeline" }
        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        CBUFFER_START(UnityPerMaterial)
            float4 _Color;
            float _UseVC;
            float _OffsetUnits;
        CBUFFER_END
        struct A { float4 pos : POSITION; float4 col : COLOR; };
        struct V { float4 pos : SV_POSITION; float4 col : COLOR; };
        V vert(A i) { V o; o.pos = TransformObjectToHClip(i.pos.xyz); o.col = i.col; return o; }
        half4 frag(V i) : SV_Target { return half4(lerp(_Color.rgb, i.col.rgb, _UseVC), 1); }
        ENDHLSL
        Pass
        {
            Name "Unlit"
            Tags { "LightMode" = "UniversalForward" }
            Cull Off ZWrite On ZTest LEqual
            Offset -1, [_OffsetUnits]
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            ENDHLSL
        }
        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode" = "DepthOnly" }
            Cull Off ZWrite On ColorMask R
            Offset -1, [_OffsetUnits]
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            ENDHLSL
        }
    }
}

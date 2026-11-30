// Scratch shader for the look harness pixel coverage (V2LookRender.PixelCoverage). Not game code.
// Unlit: colour = lerp(_Color, vertex colour, _UseVC). The scalp marker patch lies exactly on the skin and draws
// at its true depth (offset 0). The black stand-in for the coincident head surface is pushed away from the camera
// instead (offset +1, +8), so the marker wins against the skin while hair is judged against the real skin depth.
// (An offset toward the camera on the marker beat cards hovering millimetres above the skin at grazing views.)
Shader "Hidden/AetherStrand/ScalpMarker"
{
    Properties
    {
        _Color ("Color", Color) = (0, 0, 0, 1)
        _UseVC ("Use vertex colour", Float) = 0
        _OffsetFactor ("Depth offset factor", Float) = 0
        _OffsetUnits ("Depth offset units", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "Queue" = "Geometry" "RenderPipeline" = "UniversalPipeline" }
        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        CBUFFER_START(UnityPerMaterial)
            float4 _Color;
            float _UseVC;
            float _OffsetFactor;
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
            Offset [_OffsetFactor], [_OffsetUnits]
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
            Offset [_OffsetFactor], [_OffsetUnits]
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            ENDHLSL
        }
    }
}

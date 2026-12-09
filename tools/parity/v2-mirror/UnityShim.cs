using System;
using System.Text.Json;
using System.Text.Json.Serialization;

// The production compiler runs unchanged. Only the Unity API surface it calls is
// provided here. Mesh upload is outside the harness and fails if called.
namespace UnityEngine
{
    public struct Vector2(float x, float y)
    {
        public float x = x, y = y;
        public static Vector2 zero => default;
    }

    public partial struct Vector3(float x, float y, float z)
    {
        public float x = x, y = y, z = z;
        public static Vector3 up => new(0, 1, 0);
        public static Vector3 right => new(1, 0, 0);
        public static Vector3 forward => new(0, 0, 1);

        [JsonIgnore]
        public float sqrMagnitude => Dot(this, this);
        [JsonIgnore]
        public float magnitude => MathF.Sqrt(sqrMagnitude);
        [JsonIgnore]
        public Vector3 normalized => magnitude > 1e-5f ? this / magnitude : default;
        public void Normalize() => this = normalized;

        public static Vector3 operator +(Vector3 a, Vector3 b) => new(a.x + b.x, a.y + b.y, a.z + b.z);
        public static Vector3 operator -(Vector3 a, Vector3 b) => new(a.x - b.x, a.y - b.y, a.z - b.z);
        public static Vector3 operator *(Vector3 a, float b) => new(a.x * b, a.y * b, a.z * b);
        public static Vector3 operator /(Vector3 a, float b) => new(a.x / b, a.y / b, a.z / b);
        public static float Dot(Vector3 a, Vector3 b) => a.x * b.x + a.y * b.y + a.z * b.z;
        public static Vector3 Cross(Vector3 a, Vector3 b) =>
            new(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
        public static float Distance(Vector3 a, Vector3 b) => (a - b).magnitude;
        public static Vector3 Lerp(Vector3 a, Vector3 b, float t) => a + (b - a) * Mathf.Clamp01(t);
    }

    public struct Vector4(float x, float y, float z, float w)
    {
        public float x = x, y = y, z = z, w = w;
    }

    public readonly record struct Vector3Int(int x, int y, int z);

    public struct Color(float r, float g, float b, float a)
    {
        public float r = r, g = g, b = b, a = a;
    }

    public static class Mathf
    {
        public const float PI = (float)Math.PI;
        public const float Rad2Deg = 1f / (PI * 2f / 360f);

        public static float Abs(float value) => MathF.Abs(value);
        public static float Acos(float value) => (float)Math.Acos(value);
        public static float Asin(float value) => (float)Math.Asin(value);
        public static float Atan2(float y, float x) => (float)Math.Atan2(y, x);
        public static int CeilToInt(float value) => (int)Math.Ceiling(value);
        public static float Clamp(float value, float min, float max) => Math.Clamp(value, min, max);
        public static int Clamp(int value, int min, int max) => Math.Clamp(value, min, max);
        public static float Clamp01(float value) => Clamp(value, 0, 1);
        public static float Cos(float value) => (float)Math.Cos(value);
        public static float Floor(float value) => (float)Math.Floor(value);
        public static int FloorToInt(float value) => (int)Floor(value);
        public static float Max(float a, float b) => a > b ? a : b;
        public static int Max(int a, int b) => Math.Max(a, b);
        public static float Min(float a, float b) => a < b ? a : b;
        public static int Min(int a, int b) => Math.Min(a, b);
        public static float Pow(float value, float power) => (float)Math.Pow(value, power);
        public static int RoundToInt(float value) => (int)Math.Round(value);
        public static float Sin(float value) => (float)Math.Sin(value);
        public static float Sqrt(float value) => (float)Math.Sqrt(value);
    }

    public static class JsonUtility
    {
        private static readonly JsonSerializerOptions Options = new() { IncludeFields = true };
        public static T FromJson<T>(string json) => JsonSerializer.Deserialize<T>(json, Options);
    }

    public sealed class RangeAttribute : Attribute
    {
        public RangeAttribute(float min, float max) { }
    }

    public partial class Mesh
    {
        public string name;
        public Rendering.IndexFormat indexFormat;
        public void SetVertices(Vector3[] values) => throw new NotSupportedException();
        public void SetNormals(Vector3[] values) => throw new NotSupportedException();
        public void SetTangents(Vector4[] values) => throw new NotSupportedException();
        public void SetUVs(int channel, Vector4[] values) => throw new NotSupportedException();
        public void SetColors(Color[] values) => throw new NotSupportedException();
        public void SetTriangles(int[] indices, int submesh, bool calculateBounds) => throw new NotSupportedException();
        public void RecalculateBounds() => throw new NotSupportedException();
    }
}

namespace UnityEngine.Rendering
{
    public enum IndexFormat { UInt16, UInt32 }
}

using System;
using UnityEngine;

namespace AetherStrand.V2
{
    [Serializable]
    public struct Vector2d
    {
        public double x, y;

        public Vector2d(double x, double y)
        {
            this.x = x;
            this.y = y;
        }
    }

    [Serializable]
    public struct Vector3d
    {
        public double x, y, z;

        public Vector3d(double x, double y, double z)
        {
            this.x = x;
            this.y = y;
            this.z = z;
        }

        internal static Vector3d Up => new Vector3d(0, 1, 0);
        internal static Vector3d Right => new Vector3d(1, 0, 0);

        internal double LengthSquared => Dot(this, this);
        internal double Length => Math.Sqrt(LengthSquared);
        internal Vector3d Normalized
        {
            get
            {
                double length = Length;
                return length < 1e-8 ? Up : this / length;
            }
        }

        public static implicit operator Vector3d(Vector3 v) => new Vector3d(v.x, v.y, v.z);

        public Vector3 ToUnityVector() => new Vector3((float)x, (float)y, (float)z);

        public static Vector3d operator +(Vector3d a, Vector3d b) => new Vector3d(a.x + b.x, a.y + b.y, a.z + b.z);
        public static Vector3d operator -(Vector3d a, Vector3d b) => new Vector3d(a.x - b.x, a.y - b.y, a.z - b.z);
        public static Vector3d operator *(Vector3d a, double b) => new Vector3d(a.x * b, a.y * b, a.z * b);
        public static Vector3d operator /(Vector3d a, double b) => new Vector3d(a.x / b, a.y / b, a.z / b);

        public static double Dot(Vector3d a, Vector3d b) => a.x * b.x + a.y * b.y + a.z * b.z;
        internal static Vector3d Cross(Vector3d a, Vector3d b) =>
            new Vector3d(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
        internal static double Distance(Vector3d a, Vector3d b) => (a - b).Length;
        internal static Vector3d Lerp(Vector3d a, Vector3d b, double t) => a + (b - a) * t;
    }

    internal static class Mathd
    {
        internal static double Clamp01(double value) => Math.Clamp(value, 0.0, 1.0);
    }
}

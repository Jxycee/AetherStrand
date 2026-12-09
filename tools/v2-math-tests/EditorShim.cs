// Math uses the shared V2 parity shim. Native entry points throw if the
// Unity-free suite calls them; real skinning is exercised by the EditMode suite.
namespace UnityEngine
{
    public partial struct Vector3
    {
        public static Vector3 zero => default;
        public static Vector3 one => new(1, 1, 1);
        public static Vector3 positiveInfinity => new(float.PositiveInfinity, float.PositiveInfinity, float.PositiveInfinity);
        public static Vector3 negativeInfinity => -positiveInfinity;

        public static Vector3 operator -(Vector3 v) => new(-v.x, -v.y, -v.z);
        public static Vector3 operator *(float a, Vector3 b) => b * a;
        public static Vector3 Scale(Vector3 a, Vector3 b) => new(a.x * b.x, a.y * b.y, a.z * b.z);
        public static Vector3 Min(Vector3 a, Vector3 b) => new(Mathf.Min(a.x, b.x), Mathf.Min(a.y, b.y), Mathf.Min(a.z, b.z));
        public static Vector3 Max(Vector3 a, Vector3 b) => new(Mathf.Max(a.x, b.x), Mathf.Max(a.y, b.y), Mathf.Max(a.z, b.z));
    }

    public partial class Mesh
    {
        public Vector3[] vertices => throw new System.NotSupportedException();
        public int vertexCount => throw new System.NotSupportedException();
        public int[] triangles => throw new System.NotSupportedException();
        public Matrix4x4[] bindposes { get => throw new System.NotSupportedException(); set => throw new System.NotSupportedException(); }
        public BoneWeight[] boneWeights { set => throw new System.NotSupportedException(); }
        public Bounds bounds => throw new System.NotSupportedException();
        public int blendShapeCount => throw new System.NotSupportedException();
        public string GetBlendShapeName(int index) => throw new System.NotSupportedException();
        public BoneWeight1[] GetAllBoneWeights() => throw new System.NotSupportedException();
        public byte[] GetBonesPerVertex() => throw new System.NotSupportedException();
        public void SetVertices(System.Collections.Generic.List<Vector3> vertices) => throw new System.NotSupportedException();
        public void SetTriangles(int[] triangles, int submesh) => throw new System.NotSupportedException();
    }

    public class Object
    {
        public static void DestroyImmediate(object target) => throw new System.NotSupportedException();
    }

    public class GameObject
    {
        public GameObject(string name) => throw new System.NotSupportedException();
        public Transform transform => throw new System.NotSupportedException();
        public T[] GetComponentsInChildren<T>(bool includeInactive) => throw new System.NotSupportedException();
        public T AddComponent<T>() => throw new System.NotSupportedException();
    }

    public class Transform
    {
        public Vector3 position => throw new System.NotSupportedException();
        public Quaternion rotation => throw new System.NotSupportedException();
        public Quaternion localRotation { get => throw new System.NotSupportedException(); set => throw new System.NotSupportedException(); }
        public Matrix4x4 worldToLocalMatrix => throw new System.NotSupportedException();
        public Matrix4x4 localToWorldMatrix => throw new System.NotSupportedException();
        public void SetParent(Transform parent, bool worldPositionStays) => throw new System.NotSupportedException();
        public Vector3 TransformPoint(Vector3 p) => throw new System.NotSupportedException();
        public Vector3 InverseTransformPoint(Vector3 p) => throw new System.NotSupportedException();
    }

    public readonly struct Quaternion
    {
        public static Quaternion Euler(Vector3 euler) => throw new System.NotSupportedException();
        public static Quaternion operator *(Quaternion a, Quaternion b) => throw new System.NotSupportedException();
    }

    public readonly struct Matrix4x4
    {
        public static Matrix4x4 TRS(Vector3 p, Quaternion r, Vector3 s) => throw new System.NotSupportedException();
        public Vector3 MultiplyPoint3x4(Vector3 p) => throw new System.NotSupportedException();
        public static Matrix4x4 identity => throw new System.NotSupportedException();
        public static Matrix4x4 operator *(Matrix4x4 a, Matrix4x4 b) => throw new System.NotSupportedException();
    }

    public struct BoneWeight1
    {
        public int boneIndex { get; set; }
        public float weight { get; set; }
    }

    // Card skinning (AttachSkinnedHair) types: compile-only, exercised by the EditMode suite.
    public struct BoneWeight
    {
        public int boneIndex0, boneIndex1, boneIndex2, boneIndex3;
        public float weight0, weight1, weight2, weight3;
    }

    public enum SkinQuality { Bone4 = 4 }

    public readonly struct Bounds { }

    public class SkinnedMeshRenderer
    {
        public Mesh sharedMesh { get => throw new System.NotSupportedException(); set => throw new System.NotSupportedException(); }
        public Transform[] bones { get => throw new System.NotSupportedException(); set => throw new System.NotSupportedException(); }
        public Transform rootBone { set => throw new System.NotSupportedException(); }
        public SkinQuality quality { set => throw new System.NotSupportedException(); }
        public Bounds localBounds { set => throw new System.NotSupportedException(); }
        public bool updateWhenOffscreen { set => throw new System.NotSupportedException(); }
        public Transform transform => throw new System.NotSupportedException();
        public string name => throw new System.NotSupportedException();
        public void BakeMesh(Mesh scratch, bool useScale) => throw new System.NotSupportedException();
        public float GetBlendShapeWeight(int index) => throw new System.NotSupportedException();
        public void SetBlendShapeWeight(int index, float value) => throw new System.NotSupportedException();
        public Material[] sharedMaterials { get => throw new System.NotSupportedException(); set => throw new System.NotSupportedException(); }
    }

    public class Material { }

    public class MeshCollider
    {
        public Mesh sharedMesh { set => throw new System.NotSupportedException(); }
        public bool convex { set => throw new System.NotSupportedException(); }
        public Vector3 ClosestPoint(Vector3 p) => throw new System.NotSupportedException();
        public bool Raycast(Ray ray, out RaycastHit hit, float maxDistance) => throw new System.NotSupportedException();
    }

    public readonly struct Ray
    {
        public Ray(Vector3 origin, Vector3 direction) => throw new System.NotSupportedException();
    }

    public readonly struct RaycastHit
    {
        public Vector3 point => throw new System.NotSupportedException();
    }
}

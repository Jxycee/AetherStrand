#if UNITY_EDITOR
using System;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using AetherStrand.V2;
using UnityEditor;
using UnityEngine;

// Native JsonUtility verification; the standalone mirror's JSON shim cannot cover this contract.
public static class V2RealHeadJsonCheck
{
    static string MeshHash(CompiledHairMeshData m)
    {
        using(var bytes=new MemoryStream())using(var w=new BinaryWriter(bytes,Encoding.UTF8,true))
        {
            foreach(var p in m.Positions){w.Write(p.x);w.Write(p.y);w.Write(p.z);}
            foreach(var p in m.Normals){w.Write(p.x);w.Write(p.y);w.Write(p.z);}
            foreach(var p in m.Tangents){w.Write(p.x);w.Write(p.y);w.Write(p.z);w.Write(p.w);}
            foreach(var channel in new[]{m.Uv0,m.Uv1,m.Uv2,m.Uv3})foreach(var p in channel){w.Write(p.x);w.Write(p.y);w.Write(p.z);w.Write(p.w);}
            foreach(var p in m.Colors){w.Write(p.r);w.Write(p.g);w.Write(p.b);w.Write(p.a);}
            foreach(int i in m.Indices)w.Write(i);w.Flush();
            using(var hash=SHA256.Create())return BitConverter.ToString(hash.ComputeHash(bytes.ToArray())).Replace("-","").ToLowerInvariant();
        }
    }
    internal static string[] Hashes(HairPresetV2 p)=>AetherStrandUniversalCompiler.CompileLods(p).Lods.Select(l=>MeshHash(l.Mesh)).ToArray();
    public static void Run()
    {
        try
        {
            const string folder="Packages/com.aetherstrand.sculptedhair/Presets/V2/";
            string json=File.ReadAllText(folder+"nobleHimeSimpleV2Preset.json");
            var original=AetherStrandPresetV2Json.FromJson(json);
            if(original.UseCustomRealHead)throw new Exception("Absent block enabled custom collision");
            string[] expected=Hashes(original);
            var poisoned=AetherStrandPresetV2Json.FromJson(json);
            poisoned.HeadSdf.RealHead=new RealHeadGrid();poisoned.HeadSdf.ExactRealHead=true;poisoned.HeadSdf.SolidRealHead=true;
            if(!Hashes(poisoned).SequenceEqual(expected))throw new Exception("Runtime state leaked through a disabled preset block");
            string serialized=JsonUtility.ToJson(poisoned.HeadSdf);
            if(serialized.Contains("\"RealHead\"")||serialized.Contains("\"ExactRealHead\"")||serialized.Contains("\"SolidRealHead\""))throw new Exception("Runtime collision state was serialized");
            string disabled=json.TrimEnd();disabled=disabled.Substring(0,disabled.Length-1)+",\"useCustomRealHead\":false,\"realHead\":{\"version\":0}}";
            if(!Hashes(AetherStrandPresetV2Json.FromJson(disabled)).SequenceEqual(expected))throw new Exception("Explicit false did not preserve the legacy mesh");
            var enabled=AetherStrandPresetV2Json.FromJson(File.ReadAllText(folder+"undercutFadeV2Preset.json"));
            if(!enabled.UseCustomRealHead||enabled.RealHead==null||enabled.RealHead.Source==null||enabled.RealHead.Source.Caps==null||enabled.RealHead.Source.Caps.Length==0)throw new Exception("Enabled block did not deserialize");
            var result=AetherStrandUniversalCompiler.Compile(enabled);
            if(result.Stats.ValidationErrors.Count!=0||result.Stats.MinVertexSdf<0)throw new Exception("Enabled block did not compile clear valid geometry");
            string output=Environment.GetEnvironmentVariable("SC_PARITY_OUT");Directory.CreateDirectory(output);
            File.WriteAllText(Path.Combine(output,"serialization-check.json"),"{\"absentBlock\":true,\"explicitFalse\":true,\"runtimeStateIgnored\":true,\"runtimeStateNotSerialized\":true,\"enabledBlock\":true,\"allFiveLodsByteIdentical\":true}\n");
            Debug.Log("REALHEAD_JSON PASS: native absent/false/enabled flags and all five legacy LODs");
            EditorApplication.Exit(0);
        }
        catch(Exception e){Debug.LogError("REALHEAD_JSON FAIL: "+e);EditorApplication.Exit(1);}
    }
}
#endif

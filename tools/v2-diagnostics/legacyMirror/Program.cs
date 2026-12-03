using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using AetherStrand.V2;

static string MeshHash(CompiledHairMeshData mesh)
{
    using var bytes=new MemoryStream();using var w=new BinaryWriter(bytes,Encoding.UTF8,true);
    void Key(string s)=>w.Write(Encoding.UTF8.GetBytes(s));
    Key("positions");foreach(var p in mesh.Positions){w.Write(p.x);w.Write(p.y);w.Write(p.z);}
    Key("normals");foreach(var p in mesh.Normals){w.Write(p.x);w.Write(p.y);w.Write(p.z);}
    Key("tangents");foreach(var p in mesh.Tangents){w.Write(p.x);w.Write(p.y);w.Write(p.z);w.Write(p.w);}
    foreach(var channel in new[]{("uv0",mesh.Uv0),("uv1",mesh.Uv1),("uv2",mesh.Uv2),("uv3",mesh.Uv3)})
    {Key(channel.Item1);foreach(var p in channel.Item2){w.Write(p.x);w.Write(p.y);w.Write(p.z);w.Write(p.w);}}
    Key("colors");foreach(var p in mesh.Colors){w.Write(p.r);w.Write(p.g);w.Write(p.b);w.Write(p.a);}
    Key("indices");foreach(var i in mesh.Indices)w.Write(i);
    w.Flush();return Convert.ToHexString(SHA256.HashData(bytes.ToArray())).ToLowerInvariant();
}
var report=new Dictionary<string,string[]>();
foreach(var file in new[]{"undercutFadeV2Preset.json","undercutLocksV2Preset.json","nobleHimeV2Preset.json","nobleHimeSimpleV2Preset.json"})
{
    var preset=AetherStrandPresetV2Json.FromJson(File.ReadAllText(Path.Combine(args[0],file)));
    report[file]=AetherStrandUniversalCompiler.CompileLods(preset).Lods.Select(lod=>MeshHash(lod.Mesh)).ToArray();
}
Console.WriteLine(JsonSerializer.Serialize(report));

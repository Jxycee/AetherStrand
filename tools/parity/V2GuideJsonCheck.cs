#if UNITY_EDITOR
using System;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using AetherStrand.V2;
using UnityEditor;
using UnityEngine;

public static class V2GuideJsonCheck
{
    public static void Run()
    {
        try
        {
            const string package="Packages/com.aetherstrand.sculptedhair/";
            string legacy=File.ReadAllText(package+"Presets/V2/nobleHimeSimpleV2Preset.json");
            var original=AetherStrandPresetV2Json.FromJson(legacy);
            if(original.UseLockGuides)throw new Exception("Absent guide block enabled");
            var expected=V2RealHeadJsonCheck.Hashes(original);
            string disabled=legacy.TrimEnd();disabled=disabled.Substring(0,disabled.Length-1)+",\"useLockGuides\":false,\"lockGuides\":{\"version\":0}}";
            if(!V2RealHeadJsonCheck.Hashes(AetherStrandPresetV2Json.FromJson(disabled)).SequenceEqual(expected))throw new Exception("Explicit false changed legacy LODs");
            string json=File.ReadAllText(package+"Presets/V2GuideProofs/UndercutGuideProof.json");
            var enabled=AetherStrandPresetV2Json.FromJson(json);
            var compile=AetherStrandUniversalCompiler.CompileLods(enabled);
            if(!enabled.UseLockGuides||enabled.LockGuides.Guides.Length!=10||compile.Guides.Count(g=>g.AuthoredGuide!=null)!=10||compile.Stats.ValidationErrors.Count!=0)throw new Exception("Enabled guide data did not compile");
            string curveJson=JsonUtility.ToJson(compile.Guides.First(g=>g.AuthoredGuide!=null));
            if(curveJson.Contains("\"AuthoredGuide\"")||curveJson.Contains("\"UsesGuidePath\""))throw new Exception("Runtime authoring provenance serialized");
            string implicitJson=Regex.Replace(json,"\"useLockGuides\"\\s*:\\s*true\\s*,","");
            implicitJson=Regex.Replace(implicitJson,"\"(samplesPerSpan|interpolationGuides)\"\\s*:\\s*[0-9]+\\s*,","");
            var implicitPreset=AetherStrandPresetV2Json.FromJson(implicitJson);
            if(!implicitPreset.UseLockGuides||implicitPreset.LockGuides.SamplesPerSpan!=4||implicitPreset.LockGuides.InterpolationGuides!=3)throw new Exception("Implicit flags/defaults do not match TS");
            if(!V2RealHeadJsonCheck.Hashes(implicitPreset).SequenceEqual(V2RealHeadJsonCheck.Hashes(enabled)))throw new Exception("Implicit defaults changed guide LODs");
            var rowPreset=AetherStrandPresetV2Json.FromJson(File.ReadAllText(package+"Presets/V2GuideProfiles/UndercutSweptGuideProfile.json"));
            var rowCompile=AetherStrandUniversalCompiler.Compile(rowPreset);
            var rows=rowCompile.Guides.Where(g=>g.IsHairlineRow).ToArray();
            if(!rowPreset.LockGuides.InterpolateHairline||rows.Length==0||rows.Any(g=>!g.UsesGuidePath||g.AuthoredGuide!=null))throw new Exception("Hairline path did not preserve fine-card identity");
            string output=Environment.GetEnvironmentVariable("SC_PARITY_OUT");Directory.CreateDirectory(output);
            File.WriteAllText(Path.Combine(output,"guide-json-check.json"),"{\"absentBlock\":true,\"explicitFalse\":true,\"enabledGuides\":10,\"runtimeStateNotSerialized\":true,\"implicitDefaults\":true,\"allFiveLodsByteIdentical\":true,\"hairlinePaths\":true}\n");
            Debug.Log("GUIDE_JSON PASS");EditorApplication.Exit(0);
        }
        catch(Exception e){Debug.LogError("GUIDE_JSON FAIL: "+e);EditorApplication.Exit(1);}
    }
}
#endif

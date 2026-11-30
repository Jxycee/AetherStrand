using System.Text.RegularExpressions;
using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// Loads the camelCase HairPresetV2 JSON that the web tool writes (same file the TS compiler
    /// reads) into the PascalCase C# preset. JsonUtility is case-sensitive and cannot tell a missing
    /// field from a default one, so this:
    /// - capitalises every key except the x/y/z/w components of vectors;
    /// - sets UseCustom* from the JSON when the flag is written, otherwise from whether the block
    ///   is present (the same fallback the TS compiler uses);
    /// - sets HasTipTrimPlaneY on each modifier that carries a numeric tipTrimPlaneY.
    /// No new package dependency (Newtonsoft is not required).
    /// </summary>
    public static class AetherStrandPresetV2Json
    {
        private static readonly Regex s_Key = new Regex("\"([a-z])([A-Za-z0-9_]*)\"\\s*:", RegexOptions.Compiled);
        private static readonly Regex s_TipTrimNull = new Regex("\"TipTrimPlaneY\"\\s*:\\s*null", RegexOptions.Compiled);
        private static readonly Regex s_TipTrim = new Regex("\"TipTrimPlaneY\"\\s*:\\s*(-?[0-9.eE+-]+)", RegexOptions.Compiled);
        private static readonly Regex s_RibbonStyle = new Regex("\"RibbonStyle\"\\s*:\\s*\\{[^{}]*\\}", RegexOptions.Compiled);

        public static HairPresetV2 FromJson(string json)
        {
            if (string.IsNullOrEmpty(json)) return null;

            string pascal = s_Key.Replace(json, m =>
            {
                string rest = m.Groups[2].Value;
                string first = m.Groups[1].Value;
                bool vectorComponent = rest.Length == 0 && (first == "x" || first == "y" || first == "z" || first == "w");
                return vectorComponent ? m.Value : "\"" + first.ToUpperInvariant() + rest + "\":";
            });
            pascal = s_TipTrim.Replace(pascal, m => "\"HasTipTrimPlaneY\": true, " + m.Value);
            // After the flag pass: TS allows null (no plane); JsonUtility needs a number.
            pascal = s_TipTrimNull.Replace(pascal, "\"TipTrimPlaneY\": 0");

            // JsonUtility reads compiler scalars and vector components directly into double fields.
            HairPresetV2 preset = JsonUtility.FromJson<HairPresetV2>(pascal);
            if (preset == null) return null;

            if (!pascal.Contains("\"UseCustomScalpSurface\"")) preset.UseCustomScalpSurface = pascal.Contains("\"ScalpSurface\"");
            if (!pascal.Contains("\"UseCustomHeadSdf\"")) preset.UseCustomHeadSdf = pascal.Contains("\"HeadSdf\"");
            if (!pascal.Contains("\"UseCustomDomeNormals\"")) preset.UseCustomDomeNormals = pascal.Contains("\"DomeNormals\"");

            // TS leaves omitted ribbon-style tapers/bias undefined and the mesher falls back to its
            // defaults; JsonUtility reads 0, which the mesher would take as authored. Resolve them here.
            // Scoped to the RibbonStyle block (InnerMass also has a TipTaper key). Authored zeroes stay.
            Match rs = s_RibbonStyle.Match(pascal);
            string rsText = rs.Success ? rs.Value : "";
            if (!rsText.Contains("\"RootTaper\"")) preset.RibbonStyle.RootTaper = AetherStrandRibbonGeometry.DefaultRootTaper;
            if (!rsText.Contains("\"TipTaper\""))
                preset.RibbonStyle.TipTaper = preset.RibbonStyle.BluntTip
                    ? AetherStrandRibbonGeometry.DefaultBluntTipTaper
                    : AetherStrandRibbonGeometry.DefaultTipTaper;
            if (!rsText.Contains("\"ScalpAlignBias\"")) preset.RibbonStyle.ScalpAlignBias = AetherStrandRibbonGeometry.DefaultScalpAlignBias;
            return preset;
        }
    }
}

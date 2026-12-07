using System.Collections.Generic;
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
            // Only keys written directly in the RibbonStyle object count (InnerMass also has a TipTaper key, and
            // a nested object inside RibbonStyle must not hide or fake one). Authored zeroes stay.
            // The preset root's own ribbonStyle (a copy under metadata or elsewhere must not stand in for it).
            int root = pascal.IndexOf('{');
            Dictionary<string, int> rootKeys = root >= 0 ? DirectKeys(pascal, root) : new Dictionary<string, int>();
            if (!rootKeys.ContainsKey("UseCustomRealHead")) preset.UseCustomRealHead = rootKeys.ContainsKey("RealHead");
            if (!rootKeys.ContainsKey("UseLockGuides")) preset.UseLockGuides = rootKeys.ContainsKey("LockGuides");
            if (preset.UseLockGuides && preset.LockGuides != null && rootKeys.TryGetValue("LockGuides", out int lgOpen) && pascal[lgOpen] == '{')
            {
                var guideKeys = DirectKeys(pascal, lgOpen);
                if (!guideKeys.ContainsKey("SamplesPerSpan")) preset.LockGuides.SamplesPerSpan = 4;
                if (!guideKeys.ContainsKey("InterpolationGuides")) preset.LockGuides.InterpolationGuides = 3;
                // taperStart is optional per guide; JsonUtility reads an omitted key as 0 (and may not keep the field's
                // NaN initialiser), so mark omitted ones NaN: the width evaluator then keeps the original midpoint knot.
                // An authored value, valid or not, is kept for validation, like TS.
                if (preset.LockGuides.Guides != null && guideKeys.TryGetValue("Guides", out int gOpen) && pascal[gOpen] == '[')
                {
                    List<int> objects = ArrayObjects(pascal, gOpen);
                    for (int gi = 0; gi < preset.LockGuides.Guides.Length; gi++)
                    {
                        if (preset.LockGuides.Guides[gi] == null) continue;
                        bool authored = gi < objects.Count && DirectKeys(pascal, objects[gi]).TryGetValue("TaperStart", out int tsAt) && pascal[tsAt] != 'n';
                        if (!authored) preset.LockGuides.Guides[gi].TaperStart = double.NaN;
                    }
                }
            }
            // An authored short-lock ledge of zero still enables trimming.
            preset.ShortLocks.HasLedge = rootKeys.TryGetValue("ShortLocks", out int slOpen) && pascal[slOpen] == '{'
                && DirectKeys(pascal, slOpen).TryGetValue("Ledge", out int ledgeAt)
                && (pascal[ledgeAt] == '-' || (pascal[ledgeAt] >= '0' && pascal[ledgeAt] <= '9'));
            int rsOpen;
            Dictionary<string, int> rsKeys = rootKeys.TryGetValue("RibbonStyle", out rsOpen) && pascal[rsOpen] == '{'
                ? DirectKeys(pascal, rsOpen)
                : new Dictionary<string, int>();
            if (!rsKeys.ContainsKey("RootTaper")) preset.RibbonStyle.RootTaper = AetherStrandRibbonGeometry.DefaultRootTaper;
            if (!rsKeys.ContainsKey("TipTaper"))
                preset.RibbonStyle.TipTaper = preset.RibbonStyle.BluntTip
                    ? AetherStrandRibbonGeometry.DefaultBluntTipTaper
                    : AetherStrandRibbonGeometry.DefaultTipTaper;
            // Appearance: JsonUtility may build an empty object (or read 0) for an omitted angelRingWeight; 0 would
            // switch the ring off, so an omitted weight means "shader default" (negative).
            int apOpen;
            bool hasAppearance = rootKeys.TryGetValue("Appearance", out apOpen) && pascal[apOpen] == '{';
            if (preset.Appearance == null) preset.Appearance = new HairAppearanceConfig();
            Dictionary<string, int> apKeys = hasAppearance ? DirectKeys(pascal, apOpen) : new Dictionary<string, int>();
            if (!apKeys.ContainsKey("AngelRingWeight")) preset.Appearance.AngelRingWeight = -1.0;
            // Scalp paint (CL-6): omitted means "default" (negative), not 0.
            if (!apKeys.ContainsKey("ScalpFadeStart")) preset.Appearance.ScalpFadeStart = -1.0;
            if (!apKeys.ContainsKey("ScalpFadeFull")) preset.Appearance.ScalpFadeFull = -1.0;
            if (!apKeys.ContainsKey("ScalpFadeCurve")) preset.Appearance.ScalpFadeCurve = -1.0;
            if (!apKeys.ContainsKey("ScalpFadeEdgeSoftness")) preset.Appearance.ScalpFadeEdgeSoftness = -1.0;
            if (!apKeys.ContainsKey("ScalpHairlineSoftness")) preset.Appearance.ScalpHairlineSoftness = -1.0;
            if (!apKeys.ContainsKey("ScalpEdgeBreakup")) preset.Appearance.ScalpEdgeBreakup = -1.0;
            if (!apKeys.ContainsKey("ScalpEdgeOutward")) preset.Appearance.ScalpEdgeOutward = -1.0;
            // Crown whorl (AET-45): JsonUtility builds the object even when the key is absent and reads an omitted
            // LiftScale as 0 (fully flat). Absent block = no whorl; omitted LiftScale = 1.
            int ggOpen, cwOpen; // GuideGeneration is a struct, always present
            Dictionary<string, int> ggKeys = rootKeys.TryGetValue("GuideGeneration", out ggOpen) && pascal[ggOpen] == '{'
                ? DirectKeys(pascal, ggOpen)
                : new Dictionary<string, int>();
            if (ggKeys.TryGetValue("CrownWhorl", out cwOpen) && pascal[cwOpen] == '{')
            {
                Dictionary<string, int> cwKeys = DirectKeys(pascal, cwOpen);
                if (preset.GuideGeneration.CrownWhorl == null) preset.GuideGeneration.CrownWhorl = new CrownWhorlConfig();
                if (!cwKeys.ContainsKey("LiftScale")) preset.GuideGeneration.CrownWhorl.LiftScale = 1.0;
            }
            else preset.GuideGeneration.CrownWhorl = null;
            if (ggKeys.TryGetValue("HairlineRow", out int rowOpen) && pascal[rowOpen] == '{')
            {
                Dictionary<string, int> keys = DirectKeys(pascal, rowOpen);
                HairlineRowConfig row = preset.GuideGeneration.HairlineRow ?? new HairlineRowConfig();
                if (!keys.TryGetValue("Mask", out int maskAt) || pascal[maskAt] == 'n') row.Mask = preset.GuideGeneration.MinFollicleMask;
                if (!keys.TryGetValue("Spacing", out int spacingAt) || pascal[spacingAt] == 'n') row.Spacing = 1.0;
                if (!keys.TryGetValue("MinKeep", out int keepAt) || pascal[keepAt] == 'n') row.MinKeep = 0.5;
                if (!keys.TryGetValue("HalfWidth", out int widthAt) || pascal[widthAt] == 'n') row.HalfWidth = HairlineRowConfig.DefaultHalfWidth;
                preset.GuideGeneration.HairlineRow = row;
            }
            else preset.GuideGeneration.HairlineRow = null;
            if (!rsKeys.ContainsKey("TipTaperPower")) preset.RibbonStyle.TipTaperPower = AetherStrandRibbonGeometry.DefaultTipTaperPower;
            // Fade-cap overrides fall back to the (resolved) main-lock values.
            if (!rsKeys.ContainsKey("FadeTipTaper")) preset.RibbonStyle.FadeTipTaper = preset.RibbonStyle.TipTaper;
            if (!rsKeys.ContainsKey("FadeTipTaperPower")) preset.RibbonStyle.FadeTipTaperPower = preset.RibbonStyle.TipTaperPower;
            // Fade-cap thinning (CL-6): omitted keeps every card. The start defaults to 0 like the TS "?? 0".
            if (!rsKeys.ContainsKey("FadeCardKeepFull")) preset.RibbonStyle.FadeCardKeepFull = -1.0;
            if (!rsKeys.ContainsKey("FadeCardKeepStart")) preset.RibbonStyle.FadeCardKeepStart = 0.0;
            if (!rsKeys.ContainsKey("ScalpAlignBias")) preset.RibbonStyle.ScalpAlignBias = AetherStrandRibbonGeometry.DefaultScalpAlignBias;
            return preset;
        }

        /// <summary>
        /// Indices of the '{' of each object written directly in the JSON array whose '[' is at <paramref name="open"/>,
        /// in order. Strings and escapes are skipped; the JSON is already valid.
        /// </summary>
        private static List<int> ArrayObjects(string json, int open)
        {
            var result = new List<int>();
            int depth = 0;
            bool inString = false;
            for (int i = open; i < json.Length; i++)
            {
                char ch = json[i];
                if (inString) { if (ch == '\\') i++; else if (ch == '"') inString = false; continue; }
                if (ch == '"') { inString = true; continue; }
                if (ch == '[' || ch == '{')
                {
                    if (depth == 1 && ch == '{') result.Add(i);
                    depth++;
                }
                else if (ch == ']' || ch == '}')
                {
                    depth--;
                    if (depth == 0) break;
                }
            }
            return result;
        }

        /// <summary>
        /// Keys written directly in the JSON object whose '{' is at <paramref name="open"/> (depth 1 only, so a
        /// nested object's keys do not count), each mapped to the index of its value's first character.
        /// Strings and escapes are skipped; the JSON is already valid.
        /// </summary>
        private static Dictionary<string, int> DirectKeys(string json, int open)
        {
            var keys = new Dictionary<string, int>();
            int depth = 0;
            bool expectKey = false;
            string pending = null;
            for (int i = open; i < json.Length; i++)
            {
                char c = json[i];
                if (pending != null && c == ':' && depth == 1)
                {
                    int v = i + 1;
                    while (v < json.Length && char.IsWhiteSpace(json[v])) v++;
                    keys[pending] = v;
                    pending = null;
                    continue;
                }
                if (c == '"')
                {
                    int start = i + 1;
                    i = start;
                    while (i < json.Length && json[i] != '"') i += json[i] == '\\' ? 2 : 1;
                    if (depth == 1 && expectKey)
                    {
                        pending = json.Substring(start, i - start);
                        expectKey = false;
                    }
                }
                else if (c == '{' || c == '[')
                {
                    depth++;
                    expectKey = c == '{' && depth == 1;
                }
                else if (c == '}' || c == ']')
                {
                    if (--depth == 0) break;
                }
                else if (c == ',' && depth == 1)
                {
                    expectKey = true;
                }
            }
            return keys;
        }
    }
}

using System;
using System.Collections.Generic;

namespace AetherStrand.V2
{
    public sealed class CardLodLevel
    {
        public readonly double KeepFraction;
        public readonly int[] CardIndices;
        public readonly IReadOnlyDictionary<CardLayerId, double> WidthScales;

        internal CardLodLevel(double keepFraction, int[] cardIndices, IReadOnlyDictionary<CardLayerId, double> widthScales)
        {
            KeepFraction = keepFraction;
            CardIndices = cardIndices;
            WidthScales = widthScales;
        }
    }

    public static class AetherStrandCardLod
    {
        private static readonly double[] KeepFractions = { 1, 0.75, 0.5, 0.25, 0 };

        private static (double RankBias, double MaxWidthScale) Policy(CardLayerId layer)
        {
            switch (layer)
            {
                case CardLayerId.InnerMass: return (-0.85, 2);
                case CardLayerId.MainLocks: return (-0.45, 2);
                case CardLayerId.EdgeCards: return (0.25, 1.5);
                case CardLayerId.StrandCards: return (0.9, 1.5);
                case CardLayerId.FadeCaps: return (0.8, 1.4);
                default: throw new ArgumentOutOfRangeException(nameof(layer), layer, null);
            }
        }

        private static uint ShuffleKey(RibbonCardInput card)
        {
            // The seed is packed into UV1.w as float32. Match TS's wrapping 32-bit multiplication.
            unchecked
            {
                uint bits = (uint)BitConverter.SingleToInt32Bits((float)card.Seed);
                uint key = bits ^ (((uint)card.LayerId + 1) * 0x9e3779b9u);
                key = (key ^ (key >> 16)) * 0x7feb352du;
                key = (key ^ (key >> 15)) * 0x846ca68bu;
                return key ^ (key >> 16);
            }
        }

        /// <summary>Plan nested sets of whole cards in LOD0 mesh order.</summary>
        public static (double[] Ranks, CardLodLevel[] Levels) PlanCardLods(IReadOnlyList<RibbonCardInput> cards)
        {
            var groups = new Dictionary<CardLayerId, List<(uint Key, int Index)>>();
            for (int i = 0; i < cards.Count; i++)
            {
                var card = cards[i];
                if (!groups.TryGetValue(card.LayerId, out var group))
                {
                    group = new List<(uint Key, int Index)>();
                    groups.Add(card.LayerId, group);
                }
                group.Add((ShuffleKey(card), i));
            }

            // ValueTuple compares in field order, so ties use the unsigned key and then the original index.
            var order = new List<(double Priority, uint Key, int Index)>(cards.Count);
            foreach (var pair in groups)
            {
                var group = pair.Value;
                group.Sort();
                double bias = Policy(pair.Key).RankBias;
                for (int ordinal = 0; ordinal < group.Count; ordinal++)
                {
                    double p = (ordinal + 0.5) / group.Count;
                    var entry = group[ordinal];
                    order.Add((p + bias * p * (1 - p), entry.Key, entry.Index));
                }
            }
            order.Sort();

            var ranks = new double[cards.Count];
            for (int ordinal = 0; ordinal < order.Count; ordinal++)
                ranks[order[ordinal].Index] = (ordinal + 0.5) / cards.Count;

            var levels = new CardLodLevel[KeepFractions.Length];
            for (int level = 0; level < levels.Length; level++)
            {
                double fraction = KeepFractions[level];
                var indices = new List<int>();
                var keptByLayer = new Dictionary<CardLayerId, int>();
                for (int i = 0; i < cards.Count; i++)
                {
                    if (ranks[i] >= fraction) continue;
                    indices.Add(i);
                    CardLayerId layer = cards[i].LayerId;
                    keptByLayer.TryGetValue(layer, out int count);
                    keptByLayer[layer] = count + 1;
                }

                var scales = new Dictionary<CardLayerId, double>();
                foreach (var pair in keptByLayer)
                    scales.Add(pair.Key, Math.Min((double)groups[pair.Key].Count / pair.Value, Policy(pair.Key).MaxWidthScale));

                levels[level] = new CardLodLevel(fraction, indices.ToArray(), scales);
            }
            return (ranks, levels);
        }
    }
}

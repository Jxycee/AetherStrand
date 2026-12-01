import { CardLayerId } from "./meshSchema";
import type { RibbonCardInput } from "./ribbonGeometry";

export const CARD_LOD_KEEP_FRACTIONS = [1, 0.75, 0.5, 0.25, 0] as const;

// Negative bias keeps a layer longer. Preserve scalp coverage and the main silhouette,
// then edge breakup. Paint can carry short hair and flyaways are the first detail to go.
const layerPolicy = {
  [CardLayerId.InnerMass]: { rankBias: -0.85, maxWidthScale: 2 },
  [CardLayerId.MainLocks]: { rankBias: -0.45, maxWidthScale: 2 },
  [CardLayerId.EdgeCards]: { rankBias: 0.25, maxWidthScale: 1.5 },
  [CardLayerId.StrandCards]: { rankBias: 0.9, maxWidthScale: 1.5 },
  [CardLayerId.FadeCaps]: { rankBias: 0.8, maxWidthScale: 1.4 },
} satisfies Record<CardLayerId, { rankBias: number; maxWidthScale: number }>;

type CardIdentity = Pick<RibbonCardInput, "seed" | "layerId">;

function shuffleKey({ seed, layerId }: CardIdentity): number {
  // Float32 bits of UV1.w, salted by UV3.w. Use a 32-bit integer avalanche.
  const bits = new DataView(new ArrayBuffer(4));
  bits.setFloat32(0, seed, true);
  let key = bits.getUint32(0, true) ^ Math.imul(layerId + 1, 0x9e3779b9);
  key = Math.imul(key ^ (key >>> 16), 0x7feb352d);
  key = Math.imul(key ^ (key >>> 15), 0x846ca68b);
  return (key ^ (key >>> 16)) >>> 0;
}

/** Plan a nested set of whole cards. Input order is the LOD0 mesh's card order. */
export function planCardLods(cards: readonly CardIdentity[]) {
  const groups = new Map<CardLayerId, { index: number; key: number }[]>();
  for (const [index, card] of cards.entries()) {
    const group = groups.get(card.layerId);
    const entry = { index, key: shuffleKey(card) };
    if (group) group.push(entry);
    else groups.set(card.layerId, [entry]);
  }

  const order = Array.from(groups).flatMap(([layer, group]) => {
    group.sort((a, b) => a.key - b.key || a.index - b.index);
    return group.map(({ index, key }, ordinal) => {
      const p = (ordinal + 0.5) / group.length;
      // This curve is monotone within each layer and shares both endpoints across layers.
      return { index, key, priority: p + layerPolicy[layer].rankBias * p * (1 - p) };
    });
  }).sort((a, b) => a.priority - b.priority || a.key - b.key || a.index - b.index);

  const ranks = new Float64Array(cards.length);
  for (const [ordinal, { index }] of order.entries()) {
    ranks[index] = (ordinal + 0.5) / cards.length;
  }

  const levels = CARD_LOD_KEEP_FRACTIONS.map(keepFraction => {
    const cardIndices: number[] = [];
    const keptByLayer = new Map<CardLayerId, number>();
    for (const [index, card] of cards.entries()) {
      if (ranks[index] >= keepFraction) continue;
      cardIndices.push(index);
      keptByLayer.set(card.layerId, (keptByLayer.get(card.layerId) ?? 0) + 1);
    }
    const widthScales = new Map<CardLayerId, number>();
    for (const [layer, group] of groups) {
      const count = keptByLayer.get(layer) ?? 0;
      if (count > 0) widthScales.set(layer, Math.min(group.length / count, layerPolicy[layer].maxWidthScale));
    }
    return { keepFraction, cardIndices, widthScales };
  });
  return { ranks, levels };
}

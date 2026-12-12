// Track 1a atlas3 (tools/card-atlas3/bake.py): the 3-map PBR card atlas on the canonical tile grid. Baked variants
// live in the gitignored work/atlas3/<variant>/ of the viewer repo and are picked like any other atlas (atlas=atlas3,
// atlas3-hd, atlas3-hybrid, or opt-in atlas3-hybrid-packed). They are candidates only: never committed, bundled or
// synced, and the canonical atlas stays the default (promoting an atlas needs Jaycee's approval).
import fs from 'node:fs';
import path from 'node:path';
import {
  ATLAS3_MAPS, ATLAS3_VARIANTS, PACKED_HIGHLIGHT_LUT_SHA256, PACKED_HIGHLIGHT_VERSION,
  isAtlas3, isPackedAtlas3, type Atlas3Name,
} from './atlas3Names';

export {
  ATLAS3_MAPS, ATLAS3_VARIANTS, PACKED_HIGHLIGHT_LUT_SHA256, PACKED_HIGHLIGHT_VERSION,
  isAtlas3, isPackedAtlas3, type Atlas3Name,
};

export interface Atlas3Validation {
  ok: boolean;
  packed: boolean;
  reason?: string;
}

/**
 * Fail-closed version check on a baked atlas3 variant's report.json.
 * - Packed slots (atlas3-hybrid-packed) MUST carry highlightControls === 'packed-v1' and the frozen LUT sha256.
 * - Legacy slots (atlas3, atlas3-hd, atlas3-hybrid) MUST NOT carry packed-v1 metadata (prevents hashing jitter as ID).
 */
export function validateAtlas3Variant(dir: string, name: Atlas3Name): Atlas3Validation {
  const variantDir = path.join(dir, ATLAS3_VARIANTS[name]);
  const packedSlot = isPackedAtlas3(name);
  const reportPath = path.join(variantDir, 'report.json');
  let report: Record<string, unknown> | null = null;
  if (fs.existsSync(reportPath)) {
    try { report = JSON.parse(fs.readFileSync(reportPath, 'utf8')); }
    catch { return { ok: false, packed: packedSlot, reason: `${name}: unreadable report.json` }; }
  }
  if (packedSlot) {
    if (!report) return { ok: false, packed: true, reason: `${name}: missing report.json metadata (fail closed)` };
    if (report.highlightControls !== PACKED_HIGHLIGHT_VERSION) {
      return { ok: false, packed: true, reason: `${name}: expected highlightControls=${PACKED_HIGHLIGHT_VERSION}, got ${String(report.highlightControls ?? 'none')}` };
    }
    if (report.lookupSha256 !== PACKED_HIGHLIGHT_LUT_SHA256) {
      return { ok: false, packed: true, reason: `${name}: packed highlight lookupSha256 mismatch` };
    }
    return { ok: true, packed: true };
  }
  if (report?.highlightControls === PACKED_HIGHLIGHT_VERSION) {
    return { ok: false, packed: false, reason: `${name}: legacy slot contains packed-v1 atlas metadata (refusing mixed version)` };
  }
  return { ok: true, packed: false };
}

/** The atlas3 names whose three maps are all on disk and pass version validation. */
export function availableAtlas3(dir: string): Atlas3Name[] {
  return (Object.keys(ATLAS3_VARIANTS) as Atlas3Name[])
    .filter(n => ATLAS3_MAPS.every(m => fs.existsSync(path.join(dir, ATLAS3_VARIANTS[n], m))) && validateAtlas3Variant(dir, n).ok);
}

/** Absolute path of one map, or null when the name or map is not on the allowlist. */
export function atlas3File(dir: string, name: string, map: string): string | null {
  if (!isAtlas3(name) || !(ATLAS3_MAPS as readonly string[]).includes(map)) return null;
  return path.join(dir, ATLAS3_VARIANTS[name], map);
}

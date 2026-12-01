// npx tsx --test tools/parity/lockTips.test.ts
// Synthetic fixture for the lock-tip scorer: a disk (the head) with N triangular locks of known base width and length.
// For a triangle the chord at half its depth is half its base, so the scorer's width should read base / 2 and its
// depth the lock's length, in head units, once the mask is blurred the way the gate blurs it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { blurThreshold, contourProfile, findLockTips } from './lockTips';

const W = 600, H = 600, CX = 300, CY = 300, UNIT = 100; // px per head unit (ear top to chin)

function diskWithLocks(radius: number, locks: { angle: number; base: number; length: number }[]) {
  const mask = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - CX, dy = y + 0.5 - CY, r = Math.hypot(dx, dy);
    let inside = r <= radius;
    for (const l of locks) {
      // Lock frame: t along the lock axis from the disk edge, s across it.
      const ax = Math.cos(l.angle), ay = Math.sin(l.angle);
      const t = dx * ax + dy * ay - radius, s = Math.abs(-dx * ay + dy * ax);
      if (t >= -2 && t <= l.length && s <= (l.base / 2) * (1 - Math.max(0, t) / l.length)) inside = true;
    }
    mask[y * W + x] = inside ? 1 : 0;
  }
  return mask;
}

function score(mask: Uint8Array, scale = 2) {
  const panel = new Uint8Array(W * H).fill(1);
  const blurred = blurThreshold(mask, W, H, scale / 2);
  const minProminence = Math.max(2 * scale, 0.03 * UNIT);
  return findLockTips(contourProfile(blurred, panel, W, H, CX, CY), UNIT, CY, minProminence);
}

test('counts N locks and reads their half-depth width and length', () => {
  const locks = [0, 1, 2, 3, 4].map((i) => ({ angle: Math.PI * (0.15 + 0.17 * i), base: 30, length: 40 }));
  const stats = score(diskWithLocks(120, locks));
  assert.equal(stats.tips.length, 5, JSON.stringify(stats.tips));
  for (const t of stats.tips) {
    assert.ok(Math.abs(t.width - 0.15) < 0.03, `width ${t.width} vs 0.15`);
    // Neighbouring locks inside the window shift the baseline: depth reads within about 15%.
    assert.ok(Math.abs(t.depth - 0.40) < 0.07, `depth ${t.depth} vs 0.40`);
  }
});

test('wider locks read wider, longer locks read deeper', () => {
  const narrow = score(diskWithLocks(120, [{ angle: Math.PI / 2, base: 20, length: 40 }]));
  const wide = score(diskWithLocks(120, [{ angle: Math.PI / 2, base: 40, length: 40 }]));
  const long = score(diskWithLocks(120, [{ angle: Math.PI / 2, base: 20, length: 70 }]));
  assert.equal(narrow.tips.length, 1); assert.equal(wide.tips.length, 1); assert.equal(long.tips.length, 1);
  assert.ok(wide.tips[0].width > narrow.tips[0].width * 1.6, `${wide.tips[0].width} vs ${narrow.tips[0].width}`);
  assert.ok(long.tips[0].depth > narrow.tips[0].depth * 1.4, `${long.tips[0].depth} vs ${narrow.tips[0].depth}`);
});

test('a lock up to about 0.6 head units long reads within 20% of its length (LOCK_WINDOW)', () => {
  const stats = score(diskWithLocks(120, [{ angle: Math.PI / 2, base: 20, length: 60 }]));
  assert.equal(stats.tips.length, 1);
  assert.ok(stats.tips[0].depth > 0.6 * 0.8, `depth ${stats.tips[0].depth} vs 0.60`);
});

test('a plain disk and detail finer than the minimum prominence give no tips', () => {
  assert.equal(score(diskWithLocks(120, [])).tips.length, 0);
  const fine = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ angle: (Math.PI / 4) * i, base: 3, length: 2 }));
  assert.equal(score(diskWithLocks(120, fine)).tips.length, 0);
});

test('locks below the ear-top row count as lower, above it as top', () => {
  const stats = score(diskWithLocks(120, [{ angle: Math.PI / 2, base: 30, length: 40 }, { angle: -Math.PI / 2, base: 30, length: 40 }]));
  assert.deepEqual(stats.count, { top: 1, lower: 1 });
});

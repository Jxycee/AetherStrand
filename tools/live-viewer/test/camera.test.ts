// Plan §7.3 / §14 C5b: the Unity camera maths reproduces every tools/scorer/cameras/tobin.json matrix to 1e-5, with the
// radius solved per view and the target = head + head-local up * 0.08 from Tobin's real head matrix.
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { loadContract } from '../server/contract';
import { headAnchors } from '../server/headAssets';
import { cameraPositionFromWorldToClip, headTarget, parseView, shotFor, transpose, unityFrameRadius, unityLookAt, yawDirection, type V3 } from '../web/camera';
import { config, exists, readJson, root } from './helpers';

const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('yaw 0 faces +z, positive yaw swings toward +x', () => {
  const d = yawDirection([0, 0, 1], 90);
  assert.ok(Math.abs(d[0] - 1) < 1e-12 && Math.abs(d[2]) < 1e-12);
});

test('tobin.json scorer cameras are reproduced to 1e-5', async () => {
  const c = await loadContract(root);
  const head = c.loadHead(path.join(root, config.head.obj), path.join(root, config.head.render));
  const a = headAnchors(head.headToWorld);
  const target = headTarget(a.position, a.up, 0.08);
  assert.ok(dist(target, [0, 1.8004, -0.0217]) < 1e-4, `target ${target}`);
  const cams = readJson(config.cameras);
  assert.equal(cams.views.length, 4);
  for (const v of cams.views) {
    const pos = cameraPositionFromWorldToClip(v.worldToClip);
    const radius = dist(pos, target);
    assert.ok(Math.abs(radius - 1.7508) < 1e-3, `${v.name} radius ${radius}`);
    const m = unityLookAt({ target, forward: [0, 0, 1], yawDeg: v.yawDeg, pitchDeg: 8, radius, fovDeg: 33, aspect: 1, near: 0.02, far: 20 }).worldToClip;
    const err = Math.max(...m.map((x, i) => Math.abs(x - v.worldToClip[i])));
    assert.ok(err < 1e-5, `${v.name} max element error ${err}`);
  }
});

test('named views use the V2LookRender sheet and proof cameras', () => {
  const pos: V3 = [0, 1.721, -0.0119], up: V3 = [0, 0.99255, -0.12187];
  const s = shotFor(parseView('look:side'), pos, up);
  assert.equal(s.radius, 0.68); assert.equal(s.yawDeg, 90); assert.equal(s.pitchDeg, 8);
  const p = shotFor(parseView('proof:34'), pos, up);
  assert.equal(p.radius, 0.408); assert.equal(p.yawDeg, 35);
  assert.ok(dist(p.target, headTarget(pos, up, 0.06)) < 1e-12);
  const o = parseView('orbit:yaw=-120:pitch=-30:dist=0.9');
  assert.deepEqual(o, { kind: 'orbit', yawDeg: -120, pitchDeg: -30, radius: 0.9 });
  assert.throws(() => parseView('look:nowhere'));
});

test('top and under (plan §7.2): pitch +-89.9 at the sheet radius, under aims lower, both still a valid camera', () => {
  const pos: V3 = [0, 1.721, -0.0119], up: V3 = [0, 0.99255, -0.12187];
  const top = shotFor(parseView('top'), pos, up), under = shotFor(parseView('under'), pos, up);
  assert.deepEqual(parseView('look:top'), parseView('top'));
  assert.equal(top.pitchDeg, 89.9); assert.equal(under.pitchDeg, -89.9);
  assert.equal(top.radius, 0.68); assert.equal(under.radius, 0.68);
  assert.ok(dist(top.target, headTarget(pos, up, 0.08)) < 1e-12);
  assert.ok(under.target[1] < top.target[1] - 0.1, 'under looks up from the jaw line, below the sheet target');
  for (const s of [top, under]) {
    const { position, worldToClip } = unityLookAt(s);
    assert.ok(Math.abs(Math.abs(position[1] - s.target[1]) - 0.68) < 1e-3, 'camera straight above / below the target');
    assert.ok(worldToClip.every(Number.isFinite));
    // The target projects to the image centre.
    const t = s.target, m = worldToClip, w = m[12] * t[0] + m[13] * t[1] + m[14] * t[2] + m[15];
    assert.ok(w > 0 && Math.abs((m[0] * t[0] + m[1] * t[1] + m[2] * t[2] + m[3]) / w) < 1e-9 && Math.abs((m[4] * t[0] + m[5] * t[1] + m[6] * t[2] + m[7]) / w) < 1e-9);
  }
});

test('unityFrameRadius keeps fitting hair at 0.68 m and backs off for big bounds', () => {
  const base = { target: [0, 1.8004, -0.0217] as V3, forward: [0, 0, 1] as V3, yawDeg: 0, pitchDeg: 8, radius: 0.68 };
  assert.equal(unityFrameRadius(base, { center: [0, 1.85, 0], size: [0.18, 0.14, 0.25] }), 0.68);
  const r = unityFrameRadius(base, { center: [0, 1.6, 0], size: [0.5, 0.9, 0.5] });
  assert.ok(r > 0.68);
});

test('legend look cameras are column-major (mq16b), unlike row-major outline files', async t => {
  const rel = 'work/unity-results/mq16b/mq16b_id_legend.json';
  if (!exists(rel)) return t.skip(`${rel} is local to guide-fit`);
  const legend = readJson(rel);
  const front = legend.views.front?.worldToClip ?? legend.views[0]?.worldToClip;
  const m = transpose(front);
  // Row-major after transposing: the w row is (0, -sin p*..., -cos..., d) with w-row x = 0 for the front view.
  assert.ok(Math.abs(m[12]) < 1e-3 && m[14] < 0, `transposed w row ${m.slice(12)}`);
  const pos = cameraPositionFromWorldToClip(m);
  assert.ok(pos[2] > 0.3, `front look camera sits in front of the face (${pos})`);
});

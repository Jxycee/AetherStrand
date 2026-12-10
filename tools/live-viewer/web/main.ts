// Page entry: loads the rig, head, preset list and mesh, and keeps the view in the URL so every view is a link.
//   ?preset=<contentRoot-relative path>&view=look:front|orbit:yaw=..:pitch=..:dist=..&pass=look&atlas=default&head=1
//   &frame=cx,cy,cz,sx,sy,sz  look views back off as Unity's V2OutlineCapture.Frame does for these pinned bounds (C5c)
import { parseView, shotFor, SHEET, unityFrameRadius, type V3, type ViewSpec } from './camera';
import { PASSES, ViewerScene, type MeshState, type PassName } from './scene';
import { Panel } from './ui/panel';
import type { Rig } from './passes/look';

declare global { interface Window { __aetherReady?: string; __aetherState?: MeshState } }

const DEFAULT_PRESET = 'unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutLocksV2Preset.json';

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${(await r.json().catch(() => ({}))).error ?? r.status}`);
  return r.json();
}
async function getBin(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${(await r.json().catch(() => ({}))).error ?? r.status}`);
  return r.arrayBuffer();
}

interface RigResponse { lights: Rig; lookBg: string; anchors: { position: V3; up: V3 }; atlases: string[] }

async function main() {
  const params = new URLSearchParams(location.search);
  const state = {
    preset: params.get('preset') ?? DEFAULT_PRESET,
    view: params.get('view') ?? 'look:front',
    pass: (PASSES as readonly string[]).includes(params.get('pass') ?? '') ? (params.get('pass') as PassName) : 'look',
    atlas: params.get('atlas') ?? 'default',
    head: params.get('head') !== '0',
  };
  const size = Number(params.get('w') ?? 0);
  const frameParam = params.get('frame');
  const frame = frameParam ? frameParam.split(',').map(Number) : null;
  if (frame && (frame.length !== 6 || frame.some(v => !Number.isFinite(v)))) throw new Error('frame= needs cx,cy,cz,sx,sy,sz');

  const [rig, presetList, headBuf] = await Promise.all([
    getJson<RigResponse>('/api/rig'), getJson<{ presets: string[] }>('/api/presets'), getBin('/api/head'),
  ]);
  const stage = document.getElementById('stage')!;
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  stage.style.background = rig.lookBg;
  const scene = new ViewerScene(canvas, rig.lights);
  scene.lookBg = rig.lookBg;
  scene.setHead(headBuf);
  scene.setPass(state.pass);
  scene.setShowHead(state.head);

  let spec: ViewSpec = parseView(state.view);
  let meshState: MeshState | null = null;
  let version = 0;

  const writeUrl = () => {
    const p = new URLSearchParams({ preset: state.preset, view: state.view, pass: state.pass });
    if (state.atlas !== 'default') p.set('atlas', state.atlas);
    if (!state.head) p.set('head', '0');
    if (size) p.set('w', String(size));
    if (frameParam) p.set('frame', frameParam);
    history.replaceState(null, '', '?' + p.toString());
  };

  const draw = () => {
    const shot = shotFor(spec, rig.anchors.position, rig.anchors.up);
    if (frame && spec.kind === 'look') shot.radius = unityFrameRadius(shot, { center: [frame[0], frame[1], frame[2]], size: [frame[3], frame[4], frame[5]] });
    scene.setShot(shot);
    scene.render();
  };

  const resize = () => {
    const px = size || Math.max(256, Math.floor(Math.min(stage.clientWidth, stage.clientHeight)));
    canvas.style.width = canvas.style.height = px + 'px';
    scene.setSize(px, px); // Unity sheets are square (aspect 1)
    draw();
  };

  const panel = new Panel(document.body, presetList.presets, rig.atlases, {
    onPreset: p => { state.preset = p; loadPreset(); },
    onView: v => { state.view = v; spec = parseView(v); sync(); },
    onPass: p => { state.pass = p; scene.setPass(p); sync(); },
    onAtlas: a => { state.atlas = a; loadAtlas().then(sync); },
    onHead: v => { state.head = v; scene.setShowHead(v); sync(); },
    onCapture: () => capture(),
  });
  const sync = () => { panel.sync(state); writeUrl(); draw(); };

  async function loadAtlas() {
    if (!meshState) return;
    const url = state.atlas === 'default' ? '/api/atlas' : `/api/atlas?name=${encodeURIComponent(state.atlas)}`;
    await scene.loadAtlas(url, meshState.atlasLayout as any);
  }

  async function loadPreset() {
    const v = ++version;
    window.__aetherReady = undefined;
    panel.setStatus(`Compiling ${state.preset.split('/').pop()}…`);
    try {
      const q = encodeURIComponent(state.preset);
      const [st, buf] = await Promise.all([getJson<MeshState>(`/api/state?preset=${q}`), getBin(`/api/mesh?preset=${q}`)]);
      if (v !== version) return; // a newer request won
      meshState = st;
      window.__aetherState = st;
      scene.setHair(buf, st);
      await loadAtlas();
      panel.showStats(st);
      panel.setStatus(`${st.counts.cards} cards, compiled in ${st.compileMs} ms`);
      sync();
      window.__aetherReady = `${state.preset}#${v}`;
    } catch (err) {
      panel.setStatus(String((err as Error).message ?? err), true);
    }
  }

  /** PNG of the current view with the page background composited in (the look canvas is transparent there). */
  const snapshot = () => {
    const out = document.createElement('canvas');
    out.width = canvas.width; out.height = canvas.height;
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = state.pass === 'id' ? '#000000' : rig.lookBg;
    ctx.fillRect(0, 0, out.width, out.height);
    draw();
    ctx.drawImage(canvas, 0, 0);
    return out.toDataURL('image/png');
  };
  (window as any).__aetherCapture = snapshot;
  /** Saves the current view through POST /api/capture (gitignored captures folder); returns the server's answer. */
  (window as any).__aetherSave = async (name: string) => {
    const blob = await (await fetch(snapshot())).blob();
    const r = await fetch(`/api/capture?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob, headers: { 'Content-Type': 'image/png' } });
    return r.json();
  };
  function capture() {
    const a = document.createElement('a');
    a.download = `${state.preset.split('/').pop()!.replace(/\.json$/, '')}_${state.pass}_${state.view.replace(/[:=]/g, '-')}.png`;
    a.href = snapshot();
    a.click();
  }

  // Orbit: pointer input only; the camera is always rebuilt through unityLookAt (plan §7.2).
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  const toOrbit = (): Extract<ViewSpec, { kind: 'orbit' }> =>
    spec.kind === 'orbit' ? spec : { kind: 'orbit', yawDeg: spec.yawDeg, pitchDeg: 8, radius: spec.kind === 'proof' ? 0.408 : SHEET.radius };
  const setOrbit = (o: Extract<ViewSpec, { kind: 'orbit' }>) => {
    o.pitchDeg = Math.max(-89.9, Math.min(89.9, o.pitchDeg));
    o.radius = Math.max(0.15, Math.min(4, o.radius));
    spec = o;
    state.view = `orbit:yaw=${o.yawDeg.toFixed(1)}:pitch=${o.pitchDeg.toFixed(1)}:dist=${o.radius.toFixed(3)}`;
    panel.sync(state);
    draw();
  };
  let urlTimer = 0;
  const throttledUrl = () => { if (!urlTimer) urlTimer = window.setTimeout(() => { urlTimer = 0; writeUrl(); }, 250); };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  canvas.addEventListener('pointerup', e => { pointers.delete(e.pointerId); pinch = 0; });
  canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const o = toOrbit();
    if (pointers.size === 1) {
      o.yawDeg = ((o.yawDeg - (e.clientX - prev.x) * 0.4) % 360 + 540) % 360 - 180;
      o.pitchDeg += (e.clientY - prev.y) * 0.4;
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) o.radius *= pinch / d;
      pinch = d;
    }
    setOrbit(o);
    throttledUrl();
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); const o = toOrbit(); o.radius *= Math.exp(e.deltaY * 0.001); setOrbit(o); throttledUrl(); }, { passive: false });

  window.addEventListener('resize', resize);
  resize();
  panel.sync(state);
  await loadPreset();
}

main().catch(err => {
  document.body.insertAdjacentHTML('beforeend', `<pre class="fatal">${String(err?.stack ?? err)}</pre>`);
});

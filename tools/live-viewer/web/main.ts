// Page entry: loads the rig, head, preset list and mesh, and keeps the view in the URL so every view is a link.
//   ?preset=<contentRoot-relative path>&view=look:front|orbit:yaw=..:pitch=..:dist=..&pass=look&atlas=default&head=1
//   &frame=cx,cy,cz,sx,sy,sz  look views back off as Unity's V2OutlineCapture.Frame does for these pinned bounds (C5c)
//   &fade=0  ScalpFade off (look, silhouette)   &draft=1|0  quick draft first (default: on when a full compile is slow)
//   &fadeMode=procedural|pbr&fadeTile=6    look-pass fade source (pbr = the optional PBR Fade Pack in work/fade-pack)
// Live reload (M2): the server pushes 'aether:live' events over Vite's WebSocket; the tab refetches the mesh and keeps
// its camera, pass and toggles. A broken preset file shows a toast and the last good mesh stays on screen.
import { parseView, shotFor, SHEET, unityFrameRadius, unityLookAt, type V3, type ViewSpec } from './camera';
import { PASSES, ViewerScene, type MeshState, type PassName } from './scene';
import { Panel } from './ui/panel';
import { isCardShading, type CardShading, type Rig } from './passes/look';
import { isAtlas3, isPackedAtlas3 } from '../server/atlas3Names';
import { FADE_PACK_TILING, type FadeMode } from '../server/fadePack';

declare global { interface Window { __aetherReady?: string; __aetherState?: MeshState } }

/** What headless captures (cli/capture.ts) ask the page for, one shot at a time. */
export interface ShotRequest {
  view?: string; pass?: PassName; fade?: boolean; fadeMode?: FadeMode; fadeTile?: number; head?: boolean;
  cardShading?: CardShading; subpixel?: [number, number];
}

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
    fade: params.get('fade') !== '0',
    draft: params.get('draft') === '1',
    fadeMode: (params.get('fadeMode') === 'pbr' ? 'pbr' : 'procedural') as FadeMode,
    cardShading: (isCardShading(params.get('cardShading') ?? '') ? (params.get('cardShading') as CardShading) : 'm3') as CardShading,
    fadeTile: Math.min(FADE_PACK_TILING.max, Math.max(FADE_PACK_TILING.min, Number(params.get('fadeTile') ?? FADE_PACK_TILING.default) || FADE_PACK_TILING.default)),
  };
  const anisoParam = Number(params.get('aniso') ?? 0);
  const draftPinned = params.has('draft'); // the URL decided; auto mode won't flip it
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
  scene.setScalpFadeOn(state.fade);
  scene.setHeadUp(rig.anchors.up);
  const fadePack = await getJson<{ available: boolean }>('/api/fade-pack').catch(() => ({ available: false }));
  if (fadePack.available) await scene.loadFadePack();
  scene.setFadeMode(state.fadeMode, state.fadeTile);
  scene.cardShading = state.cardShading; // applied when the atlas loads
  if (anisoParam > 0 && Number.isFinite(anisoParam)) scene.atlasAnisotropy = Math.min(16, Math.max(1, Math.round(anisoParam)));
  state.fadeMode = scene.fadeMode; // pbr without the pack falls back to procedural
  const badgeDraft = document.getElementById('badge-draft')!;
  const toast = document.getElementById('toast')!;
  const showToast = (text: string | null) => { toast.hidden = !text; toast.textContent = text ?? ''; };

  let spec: ViewSpec = parseView(state.view);
  let meshState: MeshState | null = null;
  let version = 0;
  /** Mode and server version of the mesh on screen. */
  let shown: { mode: 'full' | 'draft'; version: number } | null = null;

  const writeUrl = () => {
    const p = new URLSearchParams({ preset: state.preset, view: state.view, pass: state.pass });
    if (state.atlas !== 'default') p.set('atlas', state.atlas);
    if (!state.head) p.set('head', '0');
    if (!state.fade) p.set('fade', '0');
    if (draftPinned || state.draft) p.set('draft', state.draft ? '1' : '0');
    if (state.fadeMode === 'pbr') { p.set('fadeMode', 'pbr'); p.set('fadeTile', String(state.fadeTile)); }
    if (state.cardShading !== 'm3') p.set('cardShading', state.cardShading);
    if (anisoParam > 0 && Number.isFinite(anisoParam)) p.set('aniso', String(scene.atlasAnisotropy));
    if (size) p.set('w', String(size));
    if (frameParam) p.set('frame', frameParam);
    history.replaceState(null, '', '?' + p.toString());
  };

  const shotOf = (s: ViewSpec) => {
    const shot = shotFor(s, rig.anchors.position, rig.anchors.up);
    if (frame && s.kind === 'look') shot.radius = unityFrameRadius(shot, { center: [frame[0], frame[1], frame[2]], size: [frame[3], frame[4], frame[5]] });
    return shot;
  };
  const draw = (subpixel?: [number, number]) => {
    scene.setShot(shotOf(spec), subpixel, canvas.width, canvas.height);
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
    onAtlas: a => { state.atlas = a; loadAtlas().then(() => { showToast(null); sync(); }, err => showToast(String(err?.message ?? err))); },
    onCardShading: c => {
      const prev = state.cardShading;
      try { state.cardShading = c; scene.setCardShading(c); showToast(null); sync(); }
      catch (err: any) { state.cardShading = prev; panel.sync(state); showToast(String(err?.message ?? err)); }
    },
    onHead: v => { state.head = v; scene.setShowHead(v); sync(); },
    onScalpFade: v => { state.fade = v; scene.setScalpFadeOn(v); sync(); },
    onFadeMode: (m, t) => { scene.setFadeMode(m, t); state.fadeMode = scene.fadeMode; state.fadeTile = t; sync(); },
    onDraft: v => { state.draft = v; subscribe(); sync(); },
    onCapture: () => { capture().catch(err => showToast(String(err?.message ?? err))); },
  });
  panel.setFadePackAvailable(scene.fadePackAvailable);
  const sync = () => { panel.sync(state); writeUrl(); draw(); };

  async function loadAtlas() {
    if (!meshState) return;
    if (isAtlas3(state.atlas)) {
      const map = (m: string) => `/api/atlas3/${encodeURIComponent(state.atlas)}/${m}`;
      await scene.loadAtlas(map('atlas3_color.png'), meshState.atlasLayout as any, {
        normal: map('atlas3_normal.png'), data: map('atlas3_data.png'), packed: isPackedAtlas3(state.atlas),
      });
      return;
    }
    const url = state.atlas === 'default' ? '/api/atlas' : `/api/atlas?name=${encodeURIComponent(state.atlas)}`;
    await scene.loadAtlas(url, meshState.atlasLayout as any);
  }

  const errorText = (e: { kind: string; message: string; line: number | null; column: number | null }) =>
    `${e.kind === 'parse' ? 'Preset JSON is invalid' : e.kind === 'read' ? 'Preset could not be read' : 'Compile failed'}` +
    `${e.line ? ` at line ${e.line}, column ${e.column}` : ''}: ${e.message}\nShowing the last good mesh.`;

  /** Fetches and shows one mode of the current preset; returns false if a newer request won or it failed. */
  async function fetchMesh(mode: 'full' | 'draft', v: number): Promise<boolean> {
    const q = `preset=${encodeURIComponent(state.preset)}${mode === 'draft' ? '&mode=draft' : ''}`;
    const r = await fetch(`/api/state?${q}`);
    const body = await r.json();
    if (v !== version) return false;
    if (!r.ok) {
      if (body.detail) showToast(errorText(body.detail));
      else panel.setStatus(String(body.error ?? r.status), true);
      return false;
    }
    let st = body as MeshState & { live: { version: number; mode: 'full' | 'draft'; error: any } };
    // State and mesh come from two requests: if a newer version landed in between, fetch the state again so the card
    // list (__aetherState) always matches the mesh on screen.
    let buf: ArrayBuffer | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const r2 = await fetch(`/api/mesh?${q}`);
      if (!r2.ok) throw new Error(`/api/mesh: ${(await r2.json().catch(() => ({}))).error ?? r2.status}`);
      const meshVersion = Number(r2.headers.get('X-Aether-Version'));
      buf = await r2.arrayBuffer();
      if (v !== version) return false;
      if (meshVersion === st.live.version) break;
      const again = await fetch(`/api/state?${q}`);
      if (!again.ok || v !== version) return false;
      st = await again.json();
      buf = null;
    }
    if (!buf) return false;
    meshState = st;
    window.__aetherState = st;
    scene.setHair(buf, st);
    await loadAtlas();
    shown = { mode: st.live.mode, version: st.live.version };
    badgeDraft.hidden = st.live.mode !== 'draft';
    panel.showStats(st);
    panel.setStatus(`${st.live.mode === 'draft' ? 'DRAFT: ' : ''}${st.counts.cards} cards, compiled in ${st.compileMs} ms (v${st.live.version})`);
    showToast(st.live.error ? errorText(st.live.error) : null);
    // auto: a slow full compile turns quick drafts on for this tab (unless the URL pinned draft=)
    if (st.live.mode === 'full' && !draftPinned && !state.draft && st.compileMs > 1500 && st.live.progressive !== 'off') {
      state.draft = true; subscribe();
    }
    sync();
    return true;
  }

  /** While loadPreset runs, mesh events wait here; the newest is handled once the load is done. */
  let loading = false;
  let parked: any = null;

  async function loadPreset(onlyFull = false) {
    const v = ++version;
    loading = true;
    parked = null;
    window.__aetherReady = undefined;
    subscribe();
    panel.setStatus(`Compiling ${state.preset.split('/').pop()}…`);
    try {
      if (state.draft && !onlyFull) await fetchMesh('draft', v);
      if (v !== version) return;
      if (!(await fetchMesh('full', v))) return;
      window.__aetherReady = `${state.preset}#${v}`;
    } catch (err) {
      if (v === version) panel.setStatus(String((err as Error).message ?? err), true);
    } finally {
      if (v === version) { loading = false; const e = parked; parked = null; if (e) onMesh(e); }
    }
  }

  function onMesh(e: any) {
    if (shown && (e.version < shown.version || (e.version === shown.version && e.mode === shown.mode))) return;
    if (e.mode === 'draft' && !state.draft) return;
    if (e.mode === 'draft' && shown?.mode === 'full' && shown.version === e.version) return;
    if (loading) { if (!parked || e.version > parked.version || e.mode === 'full') parked = e; return; }
    const v = ++version;
    window.__aetherReady = undefined;
    fetchMesh(e.mode, v).then(ok => { if (ok && e.mode === 'full') window.__aetherReady = `${state.preset}#${v}`; }, err => panel.setStatus(String(err?.message ?? err), true));
  }

  // Live events from the server (watcher + worker), over Vite's HMR WebSocket.
  function subscribe() { import.meta.hot?.send('aether:subscribe', { preset: state.preset, draft: state.draft }); }
  const samePreset = (p: string) => p.replace(/\\/g, '/').toLowerCase() === state.preset.replace(/\\/g, '/').toLowerCase();
  import.meta.hot?.on('aether:live', (e: any) => {
    if (!samePreset(e.preset)) return;
    if (e.type === 'compiling') panel.setStatus(`Recompiling (${e.mode}, v${e.version})…`);
    else if (e.type === 'error') { showToast(errorText(e.error)); panel.setStatus('Kept the last good mesh', true); }
    else if (e.type === 'mesh') onMesh(e);
  });
  import.meta.hot?.on('aether:presets-changed', (e: { presets: string[] }) => panel.setPresets(e.presets, state.preset));
  import.meta.hot?.on('vite:ws:connect', () => {
    subscribe();
    // Files may have come and gone while the socket was down.
    getJson<{ presets: string[] }>('/api/presets').then(r => panel.setPresets(r.presets, state.preset), () => {});
  });

  /** Captures and agent renders always use the full compile (plan §6.3): wait for it when a draft is on screen. */
  async function ensureFull() {
    if (shown?.mode === 'full') return;
    const v = ++version;
    if (!(await fetchMesh('full', v))) throw new Error('Full compile not available; capture refused');
  }

  /** PNG of the current view with the page background composited in (the look canvas is transparent there). */
  const snapshot = (subpixel?: [number, number]) => {
    const out = document.createElement('canvas');
    out.width = canvas.width; out.height = canvas.height;
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = state.pass === 'id' ? '#000000' : rig.lookBg;
    ctx.fillRect(0, 0, out.width, out.height);
    draw(subpixel);
    ctx.drawImage(canvas, 0, 0);
    return out.toDataURL('image/png');
  };
  (window as any).__aetherCapture = snapshot;
  /** Saves the current view through POST /api/capture (gitignored captures folder); returns the server's answer. */
  (window as any).__aetherSave = async (name: string) => {
    await ensureFull();
    const blob = await (await fetch(snapshot())).blob();
    const r = await fetch(`/api/capture?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob, headers: { 'Content-Type': 'image/png' } });
    return r.json();
  };
  /** Headless: set view / pass / fade, draw with the full compile, return the PNG data URL (and the camera used). */
  (window as any).__aetherShot = async (r: ShotRequest) => {
    await ensureFull();
    if (r.view) { state.view = r.view; spec = parseView(r.view); }
    if (r.pass) { state.pass = r.pass; scene.setPass(r.pass); }
    if (r.fade !== undefined) { state.fade = r.fade; scene.setScalpFadeOn(r.fade); }
    if (r.head !== undefined) { state.head = r.head; scene.setShowHead(r.head); }
    if (r.cardShading) { state.cardShading = r.cardShading; scene.setCardShading(r.cardShading); }
    if (r.fadeMode) { scene.setFadeMode(r.fadeMode, r.fadeTile ?? state.fadeTile); state.fadeMode = scene.fadeMode; state.fadeTile = r.fadeTile ?? state.fadeTile; }
    sync();
    if (r.fadeMode === 'pbr' && scene.fadeMode !== 'pbr') throw new Error('PBR Fade Pack requested but not installed');
    return { png: snapshot(r.subpixel), camera: shotOf(spec), mode: shown?.mode, version: shown?.version, fadeMode: scene.fadeMode, fadeTile: state.fadeTile, size: canvas.width };
  };
  /** Headless: the id legend's per-view camera (column-major worldToClip, as V2LookRender writes it) and card tips. */
  (window as any).__aetherLegend = (views: string[]) => {
    const out: Record<string, { worldToClip: number[]; tips: [number, number, number][] }> = {};
    for (const v of views) {
      const shot = shotOf(parseView(v));
      const m = unityLookAt(shot).worldToClip;
      out[v] = { worldToClip: [0, 1, 2, 3].flatMap(c => [0, 1, 2, 3].map(r => +m[r * 4 + c].toFixed(6))), tips: scene.cardTips(shot, canvas.width) };
    }
    return out;
  };
  (window as any).__aetherFadePack = () => scene.fadePackAvailable;

  async function capture() {
    await ensureFull();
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

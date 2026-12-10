// Side panel (plain DOM): preset picker, views, pass, atlas, head toggle, and the compile numbers next to CompilerStats.
import { PASSES, type MeshState, type PassName } from '../scene';

export interface PanelHandlers {
  onPreset(path: string): void;
  onView(view: string): void;
  onPass(pass: PassName): void;
  onAtlas(name: string): void;
  onHead(show: boolean): void;
  onScalpFade(on: boolean): void;
  onDraft(on: boolean): void;
  onCapture(): void;
}

const VIEWS = ['look:front', 'look:34', 'look:side', 'look:back', 'proof:front', 'proof:34'];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

export class Panel {
  readonly root: HTMLElement;
  private preset: HTMLSelectElement;
  private pass: HTMLSelectElement;
  private atlas: HTMLSelectElement;
  private head: HTMLInputElement;
  private fade: HTMLInputElement;
  private draft: HTMLInputElement;
  private stats: HTMLElement;
  private status: HTMLElement;
  private viewButtons = new Map<string, HTMLButtonElement>();

  constructor(parent: HTMLElement, presets: string[], atlases: string[], h: PanelHandlers) {
    this.root = el('aside', { id: 'panel' });
    this.root.append(el('h1', {}, 'AetherStrand live viewer'));

    this.root.append(el('label', { for: 'preset' }, 'Preset'));
    this.preset = el('select', { id: 'preset' });
    for (const p of presets) this.preset.append(el('option', { value: p }, p.replace(/^unity-plugin\/com\.aetherstrand\.sculptedhair\/Presets\//, '')));
    this.preset.onchange = () => h.onPreset(this.preset.value);
    this.root.append(this.preset);

    this.root.append(el('label', {}, 'View'));
    const views = el('div', { class: 'buttons' });
    for (const v of VIEWS) {
      const b = el('button', { type: 'button', 'data-view': v }, v);
      b.onclick = () => h.onView(v);
      this.viewButtons.set(v, b);
      views.append(b);
    }
    this.root.append(views, el('p', { class: 'hint' }, 'Drag to orbit, wheel or pinch to zoom.'));

    this.root.append(el('label', { for: 'pass' }, 'Pass'));
    this.pass = el('select', { id: 'pass' });
    for (const p of PASSES) this.pass.append(el('option', { value: p }, p));
    this.pass.onchange = () => h.onPass(this.pass.value as PassName);
    this.root.append(this.pass);

    this.root.append(el('label', { for: 'atlas' }, 'Atlas'));
    this.atlas = el('select', { id: 'atlas' });
    for (const a of atlases) this.atlas.append(el('option', { value: a }, a));
    this.atlas.onchange = () => h.onAtlas(this.atlas.value);
    this.root.append(this.atlas);

    const headRow = el('label', { class: 'row' });
    this.head = el('input', { type: 'checkbox', id: 'head' });
    this.head.checked = true;
    this.head.onchange = () => h.onHead(this.head.checked);
    headRow.append(this.head, document.createTextNode(' Show Tobin'));
    this.root.append(headRow);

    const fadeRow = el('label', { class: 'row' });
    this.fade = el('input', { type: 'checkbox', id: 'scalpfade' });
    this.fade.checked = true;
    this.fade.onchange = () => h.onScalpFade(this.fade.checked);
    fadeRow.append(this.fade, document.createTextNode(' ScalpFade (look, silhouette)'));
    this.root.append(fadeRow);

    const draftRow = el('label', { class: 'row' });
    this.draft = el('input', { type: 'checkbox', id: 'draft' });
    this.draft.onchange = () => h.onDraft(this.draft.checked);
    draftRow.append(this.draft, document.createTextNode(' Quick draft first (analytic head)'));
    this.root.append(draftRow);

    const capture = el('button', { type: 'button', id: 'capture' }, 'Save PNG');
    capture.onclick = () => h.onCapture();
    this.root.append(capture);

    this.status = el('p', { id: 'status' });
    this.stats = el('div', { id: 'stats' });
    this.root.append(this.status, this.stats);
    parent.append(this.root);
  }

  sync(s: { preset: string; view: string; pass: PassName; atlas: string; head: boolean; fade: boolean; draft: boolean }) {
    this.preset.value = s.preset;
    this.pass.value = s.pass;
    this.atlas.value = s.atlas;
    this.head.checked = s.head;
    this.fade.checked = s.fade;
    this.draft.checked = s.draft;
    for (const [v, b] of this.viewButtons) b.classList.toggle('active', v === s.view);
  }

  setStatus(text: string, error = false) {
    this.status.textContent = text;
    this.status.classList.toggle('error', error);
  }

  showStats(st: MeshState) {
    const c = st.counts, s = st.stats;
    const check = (a: number, b: number) => (a === b ? '✓' : '✗');
    const rows: [string, string][] = [
      ['Vertices', `${c.vertices.toLocaleString()} (stats ${s.vertexCount.toLocaleString()}) ${check(c.vertices, s.vertexCount)}`],
      ['Triangles', `${c.triangles.toLocaleString()} (stats ${s.triangleCount.toLocaleString()}) ${check(c.triangles, s.triangleCount)}`],
      ['Guides', String(c.guides)], ['Children', String(c.children)], ['InnerMass', String(c.innerMass)], ['Cards', String(c.cards)],
      ['Compile', `${st.compileMs} ms`],
      ['Max Bishop step', `${Number(st.maxCardBishopDeg).toFixed(2)}°`],
      ['Preset sha256', String(st.presetSha256).slice(0, 12)],
      ['Source', `${(st.source as any)?.branch ?? '?'} @ ${String((st.source as any)?.head ?? '?').slice(0, 7)}${(st.source as any)?.dirty ? ' (dirty)' : ''}`],
    ];
    this.stats.replaceChildren();
    const table = el('table', { id: 'stats-table' });
    for (const [k, v] of rows) {
      const tr = el('tr');
      tr.append(el('th', {}, k), el('td', { 'data-key': k }, v));
      table.append(tr);
    }
    this.stats.append(table);
    const fam = el('div', { class: 'families' });
    for (const [name, rgb] of Object.entries(st.families)) {
      const chip = el('span', { class: 'chip' }, name);
      chip.style.setProperty('--c', `rgb(${rgb.join(',')})`);
      fam.append(chip);
    }
    this.stats.append(el('h2', {}, 'Families'), fam);
    if (s.validationErrors?.length) {
      const ul = el('ul', { class: 'warnings' });
      for (const w of s.validationErrors) ul.append(el('li', {}, w));
      this.stats.append(el('h2', {}, `Warnings (${s.validationErrors.length})`), ul);
    }
  }
}

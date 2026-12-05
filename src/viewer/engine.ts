import {
  RenderingEngine,
  Enums as csEnums,
  init as csInit,
  volumeLoader,
  setVolumesForViewports,
  cache,
  metaData,
  utilities as csUtils,
  type Types,
} from '@cornerstonejs/core';
import * as cst from '@cornerstonejs/tools';
import vtkPlane from '@kitware/vtk.js/Common/DataModel/Plane';
import vtkColorTransferFunction from '@kitware/vtk.js/Rendering/Core/ColorTransferFunction';
import vtkPiecewiseFunction from '@kitware/vtk.js/Common/DataModel/PiecewiseFunction';
import { useStore, type Tool, type ViewId } from '../store';
import type { LoadedLevel, Vec3, VolumeData } from '../data/volumeTypes';
import { ijkToWorld, sampleAt, dot3 } from '../data/geometry';

const { ViewportType, OrientationAxis, BlendModes, Events } = csEnums;
const { MouseBindings, SegmentationRepresentations } = cst.Enums;

export const VIEWS_2D: ViewId[] = ['axial', 'coronal', 'sagittal'];
export const ALL_VIEWS: ViewId[] = ['axial', 'coronal', 'sagittal', '3d'];
const ENGINE_ID = 'atlas-engine';
const TG2D = 'atlas-2d';
const TG3D = 'atlas-3d';
const LUT_INDEX = 7;

const TOOL_NAMES: Record<Exclude<Tool, 'pointer'>, string> = {
  wl: cst.WindowLevelTool.toolName,
  pan: cst.PanTool.toolName,
  zoom: cst.ZoomTool.toolName,
  scroll: cst.StackScrollTool.toolName,
  length: cst.LengthTool.toolName,
  angle: cst.AngleTool.toolName,
  roi: cst.EllipticalROITool.toolName,
  probe: cst.ProbeTool.toolName,
  arrow: cst.ArrowAnnotateTool.toolName,
  text: cst.LabelTool.toolName,
};
export const ANNOTATION_TOOLS: Tool[] = ['length', 'angle', 'roi', 'probe', 'arrow', 'text'];

type RenderListener = () => void;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

class AtlasViewer {
  engine: RenderingEngine | null = null;
  elements: Partial<Record<ViewId, HTMLDivElement>> = {};
  private initPromise: Promise<void> | null = null;
  private viewportsReady = false;
  private counter = 0;
  ctVolumeId: string | null = null;
  segVolumeId: string | null = null;
  seg3dVolumeId: string | null = null;
  segmentationId: string | null = null;
  level: LoadedLevel | null = null;
  private renderListeners = new Map<ViewId, Set<RenderListener>>();
  private resizeObs: ResizeObserver | null = null;
  private cineTimer: ReturnType<typeof setInterval> | null = null;
  private pendingLevel: LoadedLevel | null = null;
  private frameOfReference = 'atlas-for';
  private resizeRaf = 0;

  init() {
    if (!this.initPromise) {
      this.initPromise = (async () => {
        await csInit();
        cst.init();
        [
          cst.WindowLevelTool, cst.PanTool, cst.ZoomTool, cst.StackScrollTool, cst.LengthTool, cst.AngleTool,
          cst.EllipticalROITool, cst.ProbeTool, cst.ArrowAnnotateTool, cst.LabelTool, cst.TrackballRotateTool,
        ].forEach((T) => cst.addTool(T));
        // CT modality for HU units in measurement tools
        metaData.addProvider((type: string, imageId: string) => {
          if (type === 'generalSeriesModule' && /^ct_\d+/.test(imageId)) return { modality: 'CT' };
          return undefined;
        }, 9999);
      })();
    }
    return this.initPromise;
  }

  /** Called by each viewport pane once its element exists. */
  async attach(view: ViewId, el: HTMLDivElement) {
    this.elements[view] = el;
    await this.init();
    if (this.viewportsReady) return;
    if (ALL_VIEWS.every((v) => this.elements[v])) this.setupViewports();
  }

  private setupViewports() {
    this.viewportsReady = true;
    this.engine = new RenderingEngine(ENGINE_ID);
    const bg: Types.Point3 = [0, 0, 0];
    this.engine.setViewports([
      { viewportId: 'axial', type: ViewportType.ORTHOGRAPHIC, element: this.elements.axial!, defaultOptions: { orientation: OrientationAxis.AXIAL, background: bg } },
      { viewportId: 'coronal', type: ViewportType.ORTHOGRAPHIC, element: this.elements.coronal!, defaultOptions: { orientation: OrientationAxis.CORONAL, background: bg } },
      { viewportId: 'sagittal', type: ViewportType.ORTHOGRAPHIC, element: this.elements.sagittal!, defaultOptions: { orientation: OrientationAxis.SAGITTAL, background: bg } },
      { viewportId: '3d', type: ViewportType.VOLUME_3D, element: this.elements['3d']!, defaultOptions: { orientation: OrientationAxis.CORONAL, background: [0.02, 0.03, 0.05] } },
    ]);

    const tg = cst.ToolGroupManager.createToolGroup(TG2D)!;
    Object.values(TOOL_NAMES).forEach((n) => tg.addTool(n));
    tg.setToolConfiguration(cst.ArrowAnnotateTool.toolName, {
      getTextCallback: (cb: (t: string) => void) => cb(window.prompt(useStore.getState().lang === 'th' ? 'ข้อความ' : 'Text') || ''),
      changeTextCallback: (_d: unknown, _e: unknown, cb: (t: string) => void) => cb(window.prompt('Text') || ''),
    });
    tg.setToolConfiguration(cst.LabelTool.toolName, {
      getTextCallback: (cb: (t: string) => void) => cb(window.prompt(useStore.getState().lang === 'th' ? 'ข้อความ' : 'Text') || ''),
      changeTextCallback: (_d: unknown, _e: unknown, cb: (t: string) => void) => cb(window.prompt('Text') || ''),
    });
    VIEWS_2D.forEach((v) => tg.addViewport(v, ENGINE_ID));

    const tg3 = cst.ToolGroupManager.createToolGroup(TG3D)!;
    tg3.addTool(cst.TrackballRotateTool.toolName);
    tg3.addTool(cst.ZoomTool.toolName);
    tg3.addTool(cst.PanTool.toolName);
    tg3.setToolActive(cst.TrackballRotateTool.toolName, { bindings: [{ mouseButton: MouseBindings.Primary }, { numTouchPoints: 1 }] });
    tg3.setToolActive(cst.ZoomTool.toolName, { bindings: [{ mouseButton: MouseBindings.Secondary }, { mouseButton: MouseBindings.Wheel }, { numTouchPoints: 2 }] });
    tg3.setToolActive(cst.PanTool.toolName, { bindings: [{ mouseButton: MouseBindings.Auxiliary }] });
    tg3.addViewport('3d', ENGINE_ID);

    this.applyTool(useStore.getState().tool);

    ALL_VIEWS.forEach((v) => {
      const el = this.elements[v]!;
      el.addEventListener(Events.IMAGE_RENDERED, () => this.emitRender(v));
      if (v !== '3d') {
        el.addEventListener(Events.CAMERA_MODIFIED, () => this.onCameraModified(v));
        el.addEventListener(Events.VOI_MODIFIED, ((e: CustomEvent) => this.onVoiModified(v, e)) as EventListener);
      }
      el.addEventListener('contextmenu', (e) => e.preventDefault());
      if (v === '3d') {
        el.addEventListener('pointerdown', () => { this.user3d = true; });
        el.addEventListener('wheel', () => { this.user3d = true; }, { passive: true });
      }
    });

    this.resizeObs = new ResizeObserver(() => {
      cancelAnimationFrame(this.resizeRaf);
      this.resizeRaf = requestAnimationFrame(() => this.handleResize());
    });
    ALL_VIEWS.forEach((v) => this.resizeObs!.observe(this.elements[v]!));

    this.subscribeStore();
    if (this.pendingLevel) {
      const l = this.pendingLevel;
      this.pendingLevel = null;
      void this.showLevel(l);
    }
  }

  /** Resize canvases; viewports that were hidden (zero size) when the volume loaded get a fresh camera. */
  private wasEmpty = new Set<ViewId>();
  /** true once the user rotated/zoomed the 3D view; until then it is re-fitted on resize */
  user3d = false;
  private handleResize() {
    if (!this.engine) return;
    this.engine.resize(true, true);
    if (!this.isReady()) return;
    ALL_VIEWS.forEach((v) => {
      const el = this.elements[v]!;
      const empty = el.clientWidth < 2 || el.clientHeight < 2;
      if (empty) { this.wasEmpty.add(v); return; }
      if (v === '3d' && !this.user3d && !this.wasEmpty.has(v)) { this.reset3d(); return; }
      if (this.wasEmpty.has(v)) {
        this.wasEmpty.delete(v);
        const vp = this.engine!.getViewport(v) as Types.IVolumeViewport;
        if (v === '3d') { this.reset3d(); return; }
        vp.resetCamera();
        const p = useStore.getState().crosshair;
        if (p) this.jumpTo(p);
        vp.render();
      }
    });
  }

  // ---------------------------------------------------------------- data
  async showLevel(level: LoadedLevel) {
    if (!this.viewportsReady || !this.engine) {
      this.pendingLevel = level;
      return;
    }
    const st = useStore.getState();
    this.frameOfReference = 'atlas-for-' + (st.caseManifest?.id ?? 'local');
    const n = ++this.counter;
    const oldIds = [this.ctVolumeId, this.segVolumeId, this.seg3dVolumeId];
    const oldSeg = this.segmentationId;

    const ctId = `ct_${n}`;
    this.createVolume(ctId, level.ct, false);
    let segId: string | null = null;
    let seg3dId: string | null = null;
    if (level.seg) {
      segId = `seg_${n}`;
      this.createVolume(segId, level.seg, true);
      seg3dId = `seg3d_${n}`;
      this.createVolume(seg3dId, { ...level.seg, data: new Uint8Array(level.seg.data) }, false);
    }

    if (oldSeg) {
      try { cst.segmentation.removeSegmentation(oldSeg); } catch { /* ignore */ }
    }

    await setVolumesForViewports(this.engine, [{ volumeId: ctId, actorUID: ctId }], VIEWS_2D);
    const vp3 = this.vp3d();
    const vols3d: Types.IVolumeInput[] = [{ volumeId: ctId, actorUID: ctId }];
    if (seg3dId) vols3d.push({ volumeId: seg3dId, actorUID: seg3dId });
    await vp3.setVolumes(vols3d);

    this.ctVolumeId = ctId;
    this.segVolumeId = segId;
    this.seg3dVolumeId = seg3dId;
    this.level = level;
    this.segmentationId = null;

    if (segId) {
      const segmentationId = `segmentation_${n}`;
      const labels = st.labels;
      const segments: Record<number, Partial<{ segmentIndex: number; label: string; locked: boolean; active: boolean; cachedStats: Record<string, unknown> }>> = {};
      const maxId = Math.max(1, ...[...labels.keys()], ...Object.keys(level.stats).map(Number));
      for (let i = 1; i <= maxId; i++) {
        segments[i] = { segmentIndex: i, label: labels.get(i)?.key ?? `label_${i}`, locked: true, active: false, cachedStats: {} };
      }
      cst.segmentation.addSegmentations([
        {
          segmentationId,
          representation: { type: SegmentationRepresentations.Labelmap, data: { volumeId: segId } },
          config: { segments, label: 'anatomy' },
        },
      ]);
      const map: Record<string, { segmentationId: string; config: { colorLUTOrIndex: number } }[]> = {};
      this.updateLut();
      VIEWS_2D.forEach((v) => { map[v] = [{ segmentationId, config: { colorLUTOrIndex: LUT_INDEX } }]; });
      await cst.segmentation.addLabelmapRepresentationToViewportMap(map);
      this.segmentationId = segmentationId;
      this.applyOverlay();
    }

    // free the previous level
    oldIds.forEach((id) => { if (id) try { cache.removeVolumeLoadObject(id); } catch { /* ignore */ } });

    // window / camera
    VIEWS_2D.forEach((v) => {
      const vp = this.vp(v);
      vp.resetCamera();
    });
    this.applyVoi();
    this.apply3d();
    this.reset3d();
    ALL_VIEWS.forEach((v) => {
      const el = this.elements[v]!;
      if (el.clientWidth < 2 || el.clientHeight < 2) this.wasEmpty.add(v);
    });

    let p = st.crosshair;
    if (!p) {
      const [nx, ny, nz] = level.ct.dimensions;
      p = ijkToWorld(level.ct, [(nx - 1) / 2, (ny - 1) / 2, (nz - 1) / 2]);
    }
    this.jumpTo(p);
    this.engine.render();
  }

  private createVolume(id: string, v: VolumeData, labelmap: boolean) {
    const isSeg = v.data instanceof Uint8Array;
    const opts = {
      metadata: {
        BitsAllocated: isSeg ? 8 : 16,
        BitsStored: isSeg ? 8 : 16,
        SamplesPerPixel: 1,
        HighBit: isSeg ? 7 : 15,
        PhotometricInterpretation: 'MONOCHROME2',
        PixelRepresentation: isSeg ? 0 : 1,
        Modality: isSeg ? 'SEG' : 'CT',
        ImageOrientationPatient: v.direction.slice(0, 6),
        PixelSpacing: [v.spacing[1], v.spacing[0]],
        FrameOfReferenceUID: this.frameOfReference,
        Columns: v.dimensions[0],
        Rows: v.dimensions[1],
        voiLut: [{ windowWidth: 400, windowCenter: 40 }],
        VOILUTFunction: 'LINEAR',
      },
      dimensions: v.dimensions as Types.Point3,
      spacing: v.spacing as Types.Point3,
      origin: v.origin as Types.Point3,
      direction: v.direction as unknown as Types.Mat3,
      scalarData: v.data as Types.PixelDataTypedArray,
    };
    if (labelmap) volumeLoader.createLocalLabelmapVolume(opts, id);
    else volumeLoader.createLocalVolume(id, opts);
  }

  // ---------------------------------------------------------------- accessors
  vp(view: ViewId) { return this.engine!.getViewport(view) as Types.IVolumeViewport; }
  vp3d() { return this.engine!.getViewport('3d') as Types.IVolumeViewport; }
  isReady() { return !!(this.engine && this.ctVolumeId); }

  onRendered(view: ViewId, fn: RenderListener) {
    if (!this.renderListeners.has(view)) this.renderListeners.set(view, new Set());
    this.renderListeners.get(view)!.add(fn);
    return () => this.renderListeners.get(view)!.delete(fn);
  }
  private emitRender(view: ViewId) { this.renderListeners.get(view)?.forEach((f) => f()); }

  canvasToWorld(view: ViewId, x: number, y: number): Vec3 | null {
    if (!this.isReady() || view === '3d') return null;
    return this.vp(view).canvasToWorld([x, y]) as Vec3;
  }
  worldToCanvas(view: ViewId, w: Vec3): [number, number] | null {
    if (!this.isReady() || view === '3d') return null;
    return this.vp(view).worldToCanvas(w as Types.Point3) as [number, number];
  }

  sliceInfo(view: ViewId) {
    if (!this.isReady() || view === '3d') return { index: 0, count: 1 };
    const vp = this.vp(view);
    return { index: vp.getSliceIndex(), count: vp.getNumberOfSlices() };
  }
  setSlice(view: ViewId, index: number) {
    if (!this.isReady() || view === '3d') return;
    const vp = this.vp(view);
    const { index: cur } = this.sliceInfo(view);
    if (index !== cur) csUtils.scroll(vp as unknown as Parameters<typeof csUtils.scroll>[0], { delta: index - cur });
  }
  scroll(view: ViewId, delta: number, wrap = false) {
    if (!this.isReady() || view === '3d') return;
    const { index, count } = this.sliceInfo(view);
    let target = index + delta;
    if (wrap) target = ((target % count) + count) % count;
    else target = Math.max(0, Math.min(count - 1, target));
    this.setSlice(view, target);
  }

  // ---------------------------------------------------------------- crosshair / navigation
  /** Move every 2D viewport so that it shows world point p; optionally centre the point in view. */
  jumpTo(p: Vec3, opts: { center?: boolean; except?: ViewId } = {}) {
    if (!this.isReady()) return;
    useStore.getState().set({ crosshair: p });
    VIEWS_2D.forEach((v) => {
      if (v === opts.except) return;
      const vp = this.vp(v);
      const cam = vp.getCamera();
      const fp = cam.focalPoint as Vec3, pos = cam.position as Vec3, n = cam.viewPlaneNormal as Vec3;
      let newFp: Vec3, newPos: Vec3;
      if (opts.center) {
        newFp = [...p] as Vec3;
        newPos = [p[0] + pos[0] - fp[0], p[1] + pos[1] - fp[1], p[2] + pos[2] - fp[2]];
      } else {
        const d = dot3([p[0] - fp[0], p[1] - fp[1], p[2] - fp[2]], n);
        newFp = [fp[0] + n[0] * d, fp[1] + n[1] * d, fp[2] + n[2] * d];
        newPos = [pos[0] + n[0] * d, pos[1] + n[1] * d, pos[2] + n[2] * d];
      }
      vp.setCamera({ focalPoint: newFp as Types.Point3, position: newPos as Types.Point3 });
      vp.render();
    });
  }

  jumpToLabel(id: number, center = true) {
    const st = useStore.getState();
    const s = st.level?.stats[id];
    if (!s || !st.level) return false;
    this.jumpTo(ijkToWorld(st.level.ct, s.anchor), { center });
    return true;
  }

  /** Identify what is under a canvas point; also moves the crosshair there. */
  pick(view: ViewId, x: number, y: number) {
    const w = this.canvasToWorld(view, x, y);
    const st = useStore.getState();
    if (!w || !st.level) return null;
    this.jumpTo(w, { except: view });
    const label = sampleAt(st.level.seg, w) ?? 0;
    const hu = sampleAt(st.level.ct, w);
    return { world: w, label, hu };
  }

  private onCameraModified(view: ViewId) {
    const st = useStore.getState();
    const p = st.crosshair;
    if (!p || !this.isReady()) return;
    const cam = this.vp(view).getCamera();
    const n = cam.viewPlaneNormal as Vec3, fp = cam.focalPoint as Vec3;
    const d = dot3([fp[0] - p[0], fp[1] - p[1], fp[2] - p[2]], n);
    if (Math.abs(d) > 1e-3) {
      st.set({ crosshair: [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d] });
      VIEWS_2D.forEach((v) => v !== view && this.emitRender(v));
    }
  }

  private voiGuard = false;
  private onVoiModified(_view: ViewId, e: CustomEvent) {
    // only follow VOI changes made interactively with the W/L tool
    if (this.voiGuard || useStore.getState().tool !== 'wl') return;
    const r = e.detail?.range as { lower: number; upper: number } | undefined;
    if (!r) return;
    const ww = Math.round(r.upper - r.lower), wl = Math.round((r.upper + r.lower) / 2);
    const st = useStore.getState();
    if (ww !== st.ww || wl !== st.wl) st.set({ ww, wl, presetId: null });
  }

  // ---------------------------------------------------------------- store → render
  private subscribeStore() {
    useStore.subscribe((s, prev) => {
      if (s.tool !== prev.tool) this.applyTool(s.tool);
      if (s.ww !== prev.ww || s.wl !== prev.wl) { this.applyVoi(); if (s.vr.mode === 'mip' || s.vr.mode === 'minip') this.apply3d(); }
      if (s.hidden !== prev.hidden || s.highlight !== prev.highlight || s.labels !== prev.labels) { this.updateLut(); this.apply3d(); }
      if (s.overlayOn !== prev.overlayOn || s.overlayOpacity !== prev.overlayOpacity || s.selected !== prev.selected) this.applyOverlay();
      if (s.vr !== prev.vr) this.apply3d();
      if (s.cine !== prev.cine || s.activeView !== prev.activeView) this.applyCine();
      if (s.crosshair !== prev.crosshair) VIEWS_2D.forEach((v) => this.emitRender(v));
    });
  }

  applyTool(tool: Tool) {
    const tg = cst.ToolGroupManager.getToolGroup(TG2D);
    if (!tg) return;
    const want: Record<string, cst.Types.IToolBinding[]> = {};
    Object.values(TOOL_NAMES).forEach((n) => (want[n] = []));
    want[TOOL_NAMES.scroll].push({ mouseButton: MouseBindings.Wheel });
    want[TOOL_NAMES.zoom].push({ mouseButton: MouseBindings.Secondary }, { numTouchPoints: 2 });
    want[TOOL_NAMES.pan].push({ mouseButton: MouseBindings.Auxiliary }, { numTouchPoints: 3 });
    if (tool !== 'pointer') want[TOOL_NAMES[tool]].push({ mouseButton: MouseBindings.Primary }, { numTouchPoints: 1 });
    Object.entries(want).forEach(([name, bindings]) => {
      tg.setToolPassive(name, { removeAllBindings: true });
      if (bindings.length) tg.setToolActive(name, { bindings });
    });
  }

  applyVoi() {
    if (!this.isReady()) return;
    const { ww, wl } = useStore.getState();
    this.voiGuard = true;
    VIEWS_2D.forEach((v) => {
      const vp = this.vp(v);
      vp.setProperties({ voiRange: { lower: wl - ww / 2, upper: wl + ww / 2 } }, this.ctVolumeId!);
      vp.render();
    });
    this.voiGuard = false;
  }

  private updateLut() {
    const { labels, hidden, highlight } = useStore.getState();
    const maxId = Math.max(1, ...labels.keys());
    const lut: Types.Color[] = [[0, 0, 0, 0]];
    const hl = new Set(highlight);
    for (let i = 1; i <= Math.max(maxId, 255); i++) {
      const l = labels.get(i);
      const rgb = l ? hexToRgb(l.color) : [((i * 97) % 200) + 55, ((i * 57) % 200) + 55, ((i * 31) % 200) + 55];
      let a = 255;
      if (hidden[i]) a = 0;
      else if (hl.size && !hl.has(i)) a = 50;
      lut.push([rgb[0], rgb[1], rgb[2], a] as Types.Color);
    }
    cst.segmentation.config.color.addColorLUT(lut as unknown as Types.ColorLUT, LUT_INDEX);
    if (this.segmentationId) {
      VIEWS_2D.forEach((v) => cst.segmentation.config.color.setColorLUT(v, this.segmentationId!, LUT_INDEX));
    }
  }

  applyOverlay() {
    if (!this.segmentationId || !this.engine) return;
    const { overlayOn, overlayOpacity, selected } = useStore.getState();
    const segId = this.segmentationId;
    cst.segmentation.segmentationStyle.setStyle(
      { type: SegmentationRepresentations.Labelmap },
      {
        renderFill: true,
        fillAlpha: overlayOpacity,
        fillAlphaInactive: overlayOpacity,
        renderOutline: true,
        outlineWidth: 0,
        outlineOpacity: 1,
        activeSegmentOutlineWidthDelta: selected ? 2 : 0,
      },
    );
    try { cst.segmentation.segmentIndex.setActiveSegmentIndex(segId, selected ?? 255); } catch { /* ignore */ }
    VIEWS_2D.forEach((v) => {
      cst.segmentation.config.visibility.setSegmentationRepresentationVisibility(v, { segmentationId: segId, type: SegmentationRepresentations.Labelmap }, overlayOn);
    });
    this.engine.render();
  }

  // ---------------------------------------------------------------- 3D
  apply3d() {
    if (!this.isReady()) return;
    const st = useStore.getState();
    const { vr } = st;
    const vp = this.vp3d();
    const ctEntry = vp.getActor(this.ctVolumeId!);
    if (!ctEntry) return;
    const ctActor = ctEntry.actor as unknown as Types.VolumeActor;
    const segEntry = this.seg3dVolumeId ? vp.getActor(this.seg3dVolumeId) : undefined;
    const segActor = segEntry?.actor as unknown as Types.VolumeActor | undefined;

    const ctMapper = ctActor.getMapper() as unknown as { setBlendMode: (m: number) => void };
    if (vr.mode === 'mip' || vr.mode === 'minip') {
      // VolumeViewport3D.setBlendMode is a no-op, so set it on the vtk mapper directly
      ctMapper.setBlendMode(vr.mode === 'mip' ? BlendModes.MAXIMUM_INTENSITY_BLEND : BlendModes.MINIMUM_INTENSITY_BLEND);
      const lo = st.wl - st.ww / 2, hi = st.wl + st.ww / 2;
      const cfun = vtkColorTransferFunction.newInstance();
      cfun.addRGBPoint(lo, 0, 0, 0);
      cfun.addRGBPoint(hi, 1, 1, 1);
      const ofun = vtkPiecewiseFunction.newInstance();
      ofun.addPoint(-3024, 1);
      ofun.addPoint(4000, 1);
      const prop = ctActor.getProperty();
      prop.setRGBTransferFunction(0, cfun);
      prop.setScalarOpacity(0, ofun);
      prop.setShade(false);
      prop.setUseGradientOpacity(0, false);
      ctActor.setVisibility(true);
      segActor?.setVisibility(false);
    } else {
      ctMapper.setBlendMode(BlendModes.COMPOSITE);
      vp.setProperties({ preset: vr.preset }, this.ctVolumeId!);
      ctActor.setVisibility(vr.mode === 'vr' || vr.organsWithCt);
      if (segActor) {
        segActor.setVisibility(vr.mode === 'organs');
        if (vr.mode === 'organs') this.styleSegActor(segActor);
      }
    }
    this.applyClipping();
    vp.render();
  }

  private styleSegActor(actor: Types.VolumeActor) {
    const { labels, hidden, highlight } = useStore.getState();
    const present = this.level?.stats ?? {};
    const hl = new Set(highlight);
    const cfun = vtkColorTransferFunction.newInstance();
    const ofun = vtkPiecewiseFunction.newInstance();
    cfun.addRGBPoint(0, 0, 0, 0);
    ofun.addPoint(0, 0);
    for (let i = 1; i <= 255; i++) {
      const l = labels.get(i);
      const visible = !!present[i] && !hidden[i];
      const [r, g, b] = l ? hexToRgb(l.color) : [200, 200, 200];
      cfun.addRGBPoint(i, r / 255, g / 255, b / 255);
      ofun.addPoint(i - 0.5, 0);
      const a = visible ? (hl.size && !hl.has(i) ? 0.08 : 1) : 0;
      ofun.addPoint(i - 0.49, a);
      ofun.addPoint(i + 0.49, a);
      ofun.addPoint(i + 0.5, 0);
    }
    const prop = actor.getProperty();
    prop.setRGBTransferFunction(0, cfun);
    prop.setScalarOpacity(0, ofun);
    prop.setInterpolationTypeToNearest();
    prop.setShade(true);
    prop.setAmbient(0.3);
    prop.setDiffuse(0.8);
    prop.setSpecular(0.2);
    prop.setUseGradientOpacity(0, false);
  }

  private applyClipping() {
    if (!this.level) return;
    const { clip } = useStore.getState().vr;
    const vp = this.vp3d();
    const ct = this.level.ct;
    const [nx, ny, nz] = ct.dimensions;
    // world bounds along LPS axes from the 8 corners
    const corners: Vec3[] = [];
    for (const i of [0, nx - 1]) for (const j of [0, ny - 1]) for (const k of [0, nz - 1]) corners.push(ijkToWorld(ct, [i, j, k]));
    const min = [0, 1, 2].map((a) => Math.min(...corners.map((c) => c[a])));
    const max = [0, 1, 2].map((a) => Math.max(...corners.map((c) => c[a])));
    const ranges = [clip.x, clip.y, clip.z];
    const planes: ReturnType<typeof vtkPlane.newInstance>[] = [];
    ranges.forEach((r, a) => {
      if (r[0] > 0) {
        const o: Vec3 = [0, 0, 0], nrm: Vec3 = [0, 0, 0];
        o[a] = min[a] + (max[a] - min[a]) * r[0]; nrm[a] = 1;
        planes.push(vtkPlane.newInstance({ origin: o, normal: nrm }));
      }
      if (r[1] < 1) {
        const o: Vec3 = [0, 0, 0], nrm: Vec3 = [0, 0, 0];
        o[a] = min[a] + (max[a] - min[a]) * r[1]; nrm[a] = -1;
        planes.push(vtkPlane.newInstance({ origin: o, normal: nrm }));
      }
    });
    vp.getActors().forEach((entry) => {
      const mapper = (entry.actor as unknown as Types.VolumeActor).getMapper() as unknown as {
        removeAllClippingPlanes: () => void; addClippingPlane: (p: unknown) => void;
      };
      mapper.removeAllClippingPlanes();
      planes.forEach((p) => mapper.addClippingPlane(p));
    });
  }

  reset3d() {
    if (!this.isReady()) return;
    const vp = this.vp3d();
    vp.resetCamera();
    const cam = vp.getCamera();
    if (cam.parallelScale) vp.setCamera({ parallelScale: cam.parallelScale * 1.12 });
    vp.render();
  }

  resetViews() {
    if (!this.isReady()) return;
    VIEWS_2D.forEach((v) => this.vp(v).resetCamera());
    const p = useStore.getState().crosshair;
    if (p) this.jumpTo(p);
    this.engine!.render();
  }

  // ---------------------------------------------------------------- cine
  private applyCine() {
    const { cine, activeView } = useStore.getState();
    if (this.cineTimer) clearInterval(this.cineTimer);
    this.cineTimer = null;
    if (!cine.playing) return;
    const view = activeView === '3d' ? 'axial' : activeView;
    this.cineTimer = setInterval(() => this.scroll(view, 1, true), 1000 / Math.max(1, cine.fps));
  }

  // ---------------------------------------------------------------- annotations
  clearAnnotations() {
    cst.annotation.state.removeAllAnnotations();
    this.engine?.render();
  }
  exportAnnotations() {
    return JSON.stringify(cst.annotation.state.getAllAnnotations());
  }
  importAnnotations(json: string) {
    try {
      const list = JSON.parse(json) as cst.Types.Annotation[];
      list.forEach((a) => cst.annotation.state.addAnnotation(a, a.metadata?.FrameOfReferenceUID ?? this.frameOfReference));
      this.engine?.render();
      return list.length;
    } catch {
      return 0;
    }
  }

  // ---------------------------------------------------------------- export
  async exportPng(view: ViewId, overlaySvg?: SVGSVGElement | null, caption?: string) {
    if (!this.engine) return;
    const vp = this.engine.getViewport(view);
    const src = vp.canvas as HTMLCanvasElement;
    const w = src.width, h = src.height;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(src, 0, 0);
    const svgs: SVGSVGElement[] = [];
    const csSvg = this.elements[view]?.querySelector('svg.svg-layer') as SVGSVGElement | null;
    if (csSvg) svgs.push(csSvg);
    if (overlaySvg) svgs.push(overlaySvg);
    for (const s of svgs) {
      const clone = s.cloneNode(true) as SVGSVGElement;
      const rect = s.getBoundingClientRect();
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(w));
      clone.setAttribute('height', String(h));
      if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
      const blob = new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      await new Promise<void>((res) => {
        const img = new Image();
        img.onload = () => { ctx.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url); res(); };
        img.onerror = () => { URL.revokeObjectURL(url); res(); };
        img.src = url;
      });
    }
    const scale = w / (src.clientWidth || w);
    ctx.font = `${Math.round(12 * scale)}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    if (caption) ctx.fillText(caption, 8 * scale, h - 26 * scale);
    ctx.fillStyle = 'rgba(255,200,80,0.85)';
    ctx.fillText('CT Anatomy Atlas – for education only, not for diagnosis', 8 * scale, h - 10 * scale);
    const a = document.createElement('a');
    a.download = `ct-atlas-${view}-${Date.now()}.png`;
    a.href = out.toDataURL('image/png');
    a.click();
  }
}

export const viewer = new AtlasViewer();
if (import.meta.env.DEV) (window as unknown as { __viewer: AtlasViewer }).__viewer = viewer;

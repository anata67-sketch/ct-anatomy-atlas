import { useStore, type Tool, type Layout, type VrMode } from '../store';
import { useT, type DictKey } from '../i18n';
import { WINDOW_PRESETS, VR_PRESETS } from '../viewer/presets';
import { viewer } from '../viewer/engine';
import { applyPreset, copyText, shareUrl } from './actions';
import { overlayRefs } from './ViewportPane';
import Popover from './Popover';
import { labelName } from '../store';

const TOOLS: { id: Tool; icon: string; key: string }[] = [
  { id: 'pointer', icon: '⌖', key: 'Esc' },
  { id: 'wl', icon: '◐', key: 'W' },
  { id: 'pan', icon: '✥', key: 'P' },
  { id: 'zoom', icon: '⌕', key: 'Z' },
  { id: 'scroll', icon: '⇕', key: 'S' },
];
const MEASURE: { id: Tool; icon: string; key: string }[] = [
  { id: 'length', icon: '📏', key: 'M' },
  { id: 'angle', icon: '∠', key: 'A' },
  { id: 'roi', icon: '◯', key: 'R' },
  { id: 'probe', icon: '•', key: 'H' },
  { id: 'arrow', icon: '➚', key: '' },
  { id: 'text', icon: 'T', key: '' },
];
const LAYOUTS: { id: Layout; icon: string }[] = [
  { id: '1x1', icon: '▣' },
  { id: '2x2', icon: '⊞' },
  { id: '1x3', icon: '◫' },
];

export default function Toolbar() {
  const t = useT();
  const tool = useStore((s) => s.tool);
  const layout = useStore((s) => s.layout);
  const ww = useStore((s) => s.ww);
  const wl = useStore((s) => s.wl);
  const presetId = useStore((s) => s.presetId);
  const lang = useStore((s) => s.lang);
  const cine = useStore((s) => s.cine);
  const vr = useStore((s) => s.vr);
  const set = useStore((s) => s.set);
  const setVr = useStore((s) => s.setVr);
  const notify = useStore((s) => s.notify);
  const isMeasure = MEASURE.some((m) => m.id === tool);

  const exportPng = () => {
    const st = useStore.getState();
    const v = st.activeView;
    const l = st.selected ? st.labels.get(st.selected) : undefined;
    void viewer.exportPng(v, overlayRefs[v], l && !st.hideLabelNames ? labelName(l, st.lang) : undefined);
  };
  const saveAnn = () => {
    const id = useStore.getState().caseManifest?.id ?? 'local';
    localStorage.setItem('ct-atlas-ann-' + id, viewer.exportAnnotations());
    notify(lang === 'th' ? 'บันทึกการวัดแล้ว' : 'Annotations saved');
  };
  const loadAnn = () => {
    const id = useStore.getState().caseManifest?.id ?? 'local';
    const s = localStorage.getItem('ct-atlas-ann-' + id);
    const n = s ? viewer.importAnnotations(s) : 0;
    notify(lang === 'th' ? `เรียกคืน ${n} รายการ` : `Restored ${n} annotations`);
  };

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-zinc-800 bg-zinc-950 px-2 py-1">
      {TOOLS.map((x) => (
        <button key={x.id} className={`tb-btn ${tool === x.id ? 'tb-on' : ''}`} title={`${t(x.id as DictKey)} (${x.key})`} onClick={() => set({ tool: x.id })}>
          <span className="text-base leading-none">{x.icon}</span>
          <span className="hidden xl:inline">{t(x.id as DictKey)}</span>
        </button>
      ))}
      <Popover label={<><span>📐</span><span className="hidden md:inline">{t('tools')}</span>{isMeasure && <span className="text-sky-400">●</span>}</>} title={t('tools')}>
        <div className="grid grid-cols-2 gap-1">
          {MEASURE.map((x) => (
            <button key={x.id} className={`tb-btn justify-start ${tool === x.id ? 'tb-on' : ''}`} onClick={() => set({ tool: x.id })}>
              <span className="w-4 text-center">{x.icon}</span>{t(x.id as DictKey)}{x.key && <kbd className="ml-auto">{x.key}</kbd>}
            </button>
          ))}
        </div>
        <div className="mt-2 grid gap-1 border-t border-zinc-800 pt-2">
          <button className="tb-btn justify-start" onClick={saveAnn}>💾 {t('saveMeasure')}</button>
          <button className="tb-btn justify-start" onClick={loadAnn}>↺ {t('loadMeasure')}</button>
          <button className="tb-btn justify-start" onClick={() => viewer.clearAnnotations()}>🗑 {t('clearMeasure')}</button>
          <button className="tb-btn justify-start" onClick={exportPng}>🖼 {t('exportPng')}</button>
        </div>
      </Popover>

      <div className="mx-1 h-6 w-px bg-zinc-800" />

      <select
        className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-1 text-xs"
        value={presetId ?? ''}
        title={t('window')}
        onChange={(e) => applyPreset(e.target.value)}
      >
        <option value="" disabled>{t('window')}: {lang === 'th' ? 'กำหนดเอง' : 'Custom'}</option>
        {WINDOW_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>{p.key}. {p.name[lang]} ({p.ww}/{p.wl})</option>
        ))}
      </select>
      <Popover label={<span className="font-mono text-[11px]">W {ww} L {wl}</span>} title="W/L">
        <WLControls />
      </Popover>

      <div className="mx-1 h-6 w-px bg-zinc-800" />
      {LAYOUTS.map((x) => (
        <button key={x.id} className={`tb-btn ${layout === x.id ? 'tb-on' : ''}`} title={`${t('layout')} ${x.id} (L)`} onClick={() => set({ layout: x.id })}>
          <span className="text-base leading-none">{x.icon}</span><span className="hidden lg:inline text-[11px]">{x.id}</span>
        </button>
      ))}

      <Popover label={<><span>🧊</span><span className="hidden md:inline">3D</span></>} title="3D" wide>
        <div className="space-y-3">
          <div>
            <div className="mb-1 text-xs text-zinc-400">{t('vrMode')}</div>
            <div className="grid grid-cols-4 gap-1">
              {(['vr', 'mip', 'minip', 'organs'] as VrMode[]).map((m) => (
                <button key={m} className={`tb-btn justify-center ${vr.mode === m ? 'tb-on' : ''}`} onClick={() => setVr({ mode: m })}>{t(m)}</button>
              ))}
            </div>
          </div>
          {(vr.mode === 'vr' || (vr.mode === 'organs' && vr.organsWithCt)) && (
            <label className="block text-xs text-zinc-400">{t('preset')}
              <select className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 px-1.5 py-1 text-zinc-200" value={vr.preset} onChange={(e) => setVr({ preset: e.target.value })}>
                {VR_PRESETS.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
          )}
          {vr.mode === 'organs' && (
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={vr.organsWithCt} onChange={(e) => setVr({ organsWithCt: e.target.checked })} />{t('withCt')}</label>
          )}
          {(vr.mode === 'mip' || vr.mode === 'minip') && (
            <p className="text-xs text-zinc-500">{lang === 'th' ? 'ใช้ค่า W/L ปัจจุบัน ใช้ร่วมกับการตัดชั้นเพื่อดู slab' : 'Uses the current W/L. Combine with clipping for a slab.'}</p>
          )}
          <div>
            <div className="mb-1 text-xs text-zinc-400">{t('clipping')}</div>
            {(['x', 'y', 'z'] as const).map((ax) => (
              <RangeRow key={ax} label={t(ax === 'x' ? 'lr' : ax === 'y' ? 'ap' : 'si')} value={vr.clip[ax]}
                onChange={(r) => setVr({ clip: { ...vr.clip, [ax]: r } })} />
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn-xs" onClick={() => setVr({ clip: { x: [0, 1], y: [0, 1], z: [0, 1] } })}>{lang === 'th' ? 'ล้างการตัด' : 'Reset clip'}</button>
            <button className="btn-xs" onClick={() => viewer.reset3d()}>{t('reset')}</button>
          </div>
        </div>
      </Popover>

      <div className="mx-1 h-6 w-px bg-zinc-800" />
      <button className={`tb-btn ${cine.playing ? 'tb-on' : ''}`} title={`${t('cine')} (Space)`} onClick={() => set({ cine: { ...cine, playing: !cine.playing } })}>
        <span>{cine.playing ? '⏸' : '▶'}</span><span className="hidden lg:inline">{t('cine')}</span>
      </button>
      {cine.playing && (
        <label className="flex items-center gap-1 text-[11px] text-zinc-400">
          <input type="range" min={1} max={30} value={cine.fps} className="w-16" onChange={(e) => set({ cine: { ...cine, fps: Number(e.target.value) } })} />
          {cine.fps} {t('fps')}
        </label>
      )}
      <button className="tb-btn" title={t('reset')} onClick={() => viewer.resetViews()}>⟲</button>
      <button className="tb-btn" title={t('exportPng')} onClick={exportPng}>🖼</button>
      <button className="tb-btn" title={t('share')} onClick={async () => { await copyText(shareUrl()); notify(t('copied')); }}>🔗</button>
    </div>
  );
}

function WLControls() {
  const ww = useStore((s) => s.ww);
  const wl = useStore((s) => s.wl);
  const set = useStore((s) => s.set);
  const lang = useStore((s) => s.lang);
  return (
    <div className="space-y-2 text-xs">
      <label className="flex items-center gap-2">W
        <input type="range" min={1} max={4000} value={ww} className="flex-1" onChange={(e) => set({ ww: Number(e.target.value), presetId: null })} />
        <input type="number" value={ww} className="w-16 rounded bg-zinc-950 px-1" onChange={(e) => set({ ww: Math.max(1, Number(e.target.value)), presetId: null })} />
      </label>
      <label className="flex items-center gap-2">L
        <input type="range" min={-1200} max={1500} value={wl} className="flex-1" onChange={(e) => set({ wl: Number(e.target.value), presetId: null })} />
        <input type="number" value={wl} className="w-16 rounded bg-zinc-950 px-1" onChange={(e) => set({ wl: Number(e.target.value), presetId: null })} />
      </label>
      <p className="text-zinc-500">{lang === 'th' ? 'หรือเลือกเครื่องมือ W/L แล้วลากบนภาพ' : 'Or pick the W/L tool and drag on the image.'}</p>
    </div>
  );
}

function RangeRow({ label, value, onChange }: { label: string; value: [number, number]; onChange: (v: [number, number]) => void }) {
  return (
    <div className="mb-1 grid grid-cols-[4.5rem_1fr_1fr] items-center gap-1 text-[11px] text-zinc-400">
      <span>{label}</span>
      <input type="range" min={0} max={1} step={0.01} value={value[0]} onChange={(e) => onChange([Math.min(Number(e.target.value), value[1] - 0.02), value[1]])} />
      <input type="range" min={0} max={1} step={0.01} value={value[1]} onChange={(e) => onChange([value[0], Math.max(Number(e.target.value), value[0] + 0.02)])} />
    </div>
  );
}

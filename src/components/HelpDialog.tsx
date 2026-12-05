import { useStore } from '../store';
import { useT } from '../i18n';
import { WINDOW_PRESETS } from '../viewer/presets';

export default function HelpDialog() {
  const t = useT();
  const open = useStore((s) => s.helpOpen);
  const lang = useStore((s) => s.lang);
  const set = useStore((s) => s.set);
  if (!open) return null;
  const th = lang === 'th';
  const rows: [string, string][] = [
    ['Click / tap', th ? 'ระบุชื่ออวัยวะ + ย้ายกากบาททุกระนาบ' : 'Identify structure + move crosshair in all planes'],
    ['Wheel / drag ↕ / swipe', th ? 'เลื่อน slice' : 'Scroll slices'],
    ['↑ ↓ / PgUp PgDn', th ? 'เลื่อน slice ในช่องที่เลือก' : 'Scroll active viewport'],
    [th ? 'คลิกขวาลาก / บีบนิ้ว' : 'Right-drag / pinch', th ? 'ซูม' : 'Zoom'],
    [th ? 'ปุ่มกลางลาก / 3 นิ้ว' : 'Middle-drag / 3 fingers', th ? 'เลื่อนภาพ' : 'Pan'],
    [th ? 'ดับเบิลคลิกช่องภาพ' : 'Double-click a viewport', th ? 'ขยายเต็ม / กลับ' : 'Maximise / restore'],
    ['1–7', WINDOW_PRESETS.map((p) => p.name[lang]).join(', ')],
    ['Esc', t('pointer')], ['W', t('wl')], ['P', t('pan')], ['Z', t('zoom')], ['S', t('scroll')],
    ['M', t('length')], ['A', t('angle')], ['R', t('roi')], ['H', t('probe')],
    ['L', th ? 'สลับเลย์เอาต์ 1x1 / 2x2 / 1x3' : 'Cycle layout 1x1 / 2x2 / 1x3'],
    ['O', t('overlay')], ['[ ]', t('opacity') + ' −/+'],
    ['Space', t('cine')], ['B', t('addBookmark')], ['F or /', t('search')],
    ['T', th ? 'สลับภาษา' : 'Toggle language'], ['?', t('help')],
  ];
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => set({ helpOpen: false })}>
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-950 p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('help')}</h2>
          <button className="tb-btn" onClick={() => set({ helpOpen: false })}>✕</button>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k} className="border-b border-zinc-900">
                <td className="py-1 pr-3 align-top"><kbd className="whitespace-nowrap text-[11px]">{k}</kbd></td>
                <td className="py-1 text-zinc-300">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-xs leading-relaxed text-zinc-500">
          {th
            ? 'สีของเส้นกากบาท: แดง = Axial, เขียว = Coronal, เหลือง = Sagittal ภาพแสดงตามแบบรังสีวิทยา (ด้านขวาของผู้ป่วยอยู่ซ้ายของจอ)'
            : 'Crosshair colours: red = axial, green = coronal, yellow = sagittal. Images use radiological convention (patient right on screen left).'}
        </p>
        <p className="mt-2 text-xs text-amber-300/90">⚠ {t('disclaimerLong')}</p>
      </div>
    </div>
  );
}

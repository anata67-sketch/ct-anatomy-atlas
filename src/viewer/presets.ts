import type { I18nText } from '../data/catalog';

export interface WindowPreset { id: string; name: I18nText; ww: number; wl: number; key: string }

export const WINDOW_PRESETS: WindowPreset[] = [
  { id: 'soft', name: { en: 'Soft tissue', th: 'เนื้อเยื่ออ่อน' }, ww: 400, wl: 40, key: '1' },
  { id: 'abdomen', name: { en: 'Abdomen', th: 'ช่องท้อง' }, ww: 350, wl: 50, key: '2' },
  { id: 'liver', name: { en: 'Liver', th: 'ตับ' }, ww: 150, wl: 60, key: '3' },
  { id: 'mediastinum', name: { en: 'Mediastinum', th: 'ช่องกลางทรวงอก' }, ww: 350, wl: 40, key: '4' },
  { id: 'lung', name: { en: 'Lung', th: 'ปอด' }, ww: 1500, wl: -600, key: '5' },
  { id: 'bone', name: { en: 'Bone', th: 'กระดูก' }, ww: 1800, wl: 400, key: '6' },
  { id: 'brain', name: { en: 'Brain', th: 'สมอง' }, ww: 80, wl: 40, key: '7' },
];

export const VR_PRESETS = [
  'CT-Bone', 'CT-Soft-Tissue', 'CT-Muscle', 'CT-Lung', 'CT-AAA', 'CT-Chest-Contrast-Enhanced',
  'CT-Cardiac', 'CT-Fat', 'CT-Liver-Vasculature', 'CT-Air',
];

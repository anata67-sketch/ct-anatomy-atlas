# CT Anatomy Atlas

เว็บแอปแผนที่กายวิภาคจากภาพ CT จริง สำหรับนักศึกษาแพทย์ รังสีเทคนิค และกายวิภาคศาสตร์
ดูภาพ MPR 3 ระนาบพร้อม 3D, ป้ายกำกับอวัยวะ (TotalSegmentator, 117 โครงสร้าง), เครื่องมือวัด และโหมดการเรียน (ทัวร์, แบบทดสอบ, แฟลชการ์ด, เปรียบเทียบกับภาพวาด atlas) ใช้งานได้ทั้งเดสก์ท็อป แท็บเล็ต และมือถือ และเปิดแบบออฟไลน์ได้ (PWA)

> ⚠️ **เพื่อการศึกษาเท่านั้น ไม่ใช้เพื่อการวินิจฉัย** ป้ายกำกับในเคสตัวอย่างสร้างอัตโนมัติด้วย AI จึงอาจคลาดเคลื่อน
> *For education only – not for diagnosis or clinical decisions.*

![ค้นหา "ตับอ่อน" แล้วไฮไลต์ทุกระนาบ](docs/screenshots/explore-search-th.png)

| วัดระยะ / มุม / ROI แล้ว export PNG | Compare: CT ↔ ภาพวาด atlas | Quiz บนมือถือ |
|---|---|---|
| ![](docs/screenshots/measurements-export.png) | ![](docs/screenshots/compare-atlas.png) | ![](docs/screenshots/mobile-quiz-th.png) |

---

## เริ่มใช้งาน (Quick start)

ต้องมี Node.js 20 ขึ้นไป

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # สร้างไฟล์ production ไว้ที่ dist/
npm run preview    # ทดสอบ build (service worker / offline ทำงานในโหมดนี้)
```

ถ้า deploy ไว้ใต้ sub-path (เช่น GitHub Pages `https://user.github.io/ct-atlas/`) ให้ build ด้วย
`BASE_PATH=/ct-atlas/ npm run build` โฟลเดอร์ `dist/` เป็น static ล้วน นำไปวางบน web server ใดก็ได้

## ฟังก์ชันที่ทำแล้ว

| หมวด | สถานะ |
|---|---|
| **MVP** – โหลดเคส, MPR Axial/Coronal/Sagittal, windowing, overlay ป้ายกำกับ, คลิกดูชื่อ | ✅ |
| Layout 1x1 / 2x2 / 1x3 (ดับเบิลคลิกช่องภาพเพื่อขยาย), crosshair เชื่อมทุกระนาบ (แดง = axial, เขียว = coronal, เหลือง = sagittal) | ✅ |
| เลื่อน slice: ล้อเมาส์, ลากขึ้นลง, swipe บนมือถือ, แถบเลื่อนข้างภาพ, ลูกศร/PgUp/PgDn | ✅ |
| Window preset 7 แบบ (Soft tissue, Abdomen, Liver, Mediastinum, Lung, Bone, Brain) + ปรับ W/L เอง (ลาก หรือพิมพ์ค่า) + ค่า HU ใต้ตัวชี้ | ✅ |
| Overlay: เปิด/ปิดรายอวัยวะ/รายระบบ, ความทึบ, tree ตามระบบอวัยวะ 9 ระบบ | ✅ |
| คลิกที่ภาพ → ชื่อ TH/EN, คำอธิบาย, ระบบ, ปริมาตร (mL) | ✅ |
| ค้นหา TH/EN (เช่น "ตับอ่อน", "pancreas") → กระโดดไปตำแหน่ง + ไฮไลต์ทุกระนาบ | ✅ |
| 3D: volume rendering (พรีเซ็ต CT), MIP, MinIP, โหมดแสดงเฉพาะอวัยวะ (ตามที่เปิดใน tree), clipping 3 แกน, หมุน/ซูม/แพน | ✅ |
| เครื่องมือวัด: ระยะ, มุม, ROI (HU mean/SD/min/max/area), จุดวัด HU, ลูกศร, ข้อความ, บันทึก/เรียกคืน, export PNG | ✅ |
| Quiz (ซ่อนชื่อ ชี้ตำแหน่ง ให้เลือกคำตอบ, คะแนน, ทบทวนข้อที่ผิด, สถิติสะสม) | ✅ |
| Flashcard (หน้า: ภาพ CT จริง + เส้นขอบ / หลัง: ชื่อ คำอธิบาย ปริมาตร) | ✅ |
| Guided tour (ระดับ L1, ช่องท้องส่วนบน, mediastinum, เชิงกราน) ทีละขั้นพร้อมคำอธิบาย | ✅ |
| Bookmark + โน้ตส่วนตัว (เก็บในเบราว์เซอร์) + แชร์ลิงก์ view | ✅ |
| Compare: CT ↔ ภาพวาด atlas แบบ schematic ที่สร้างจาก label map ในระดับเดียวกัน + ช่องสำหรับภาพอ้างอิงที่มีสิทธิ์ใช้งาน | ✅ |
| Cine mode (ปรับ fps ได้) | ✅ |
| Dark theme, responsive, touch gesture, คีย์ลัด, สลับภาษา TH/EN, คำเตือนการใช้งาน | ✅ |
| PWA ออฟไลน์ (app shell precache + cache ภาพเคสหลังเปิดครั้งแรก) | ✅ |
| โหลดแบบ progressive (preview ความละเอียดต่ำก่อน แล้วสลับเป็นความละเอียดเต็ม) | ✅ |
| เปิดไฟล์ในเครื่อง: NIfTI (.nii/.nii.gz) และ DICOM series (uncompressed, JPEG 2000, JPEG-LS, JPEG lossless, RLE) + label map | ✅ |

### คีย์ลัด

| คีย์ | ทำอะไร | คีย์ | ทำอะไร |
|---|---|---|---|
| `1`–`7` | window preset | `L` | สลับ layout |
| `Esc` | เครื่องมือชี้ดูชื่อ | `O` | เปิด/ปิด overlay |
| `W` `P` `Z` `S` | W/L, pan, zoom, scroll | `[` `]` | ความทึบ overlay |
| `M` `A` `R` `H` | วัดระยะ, มุม, ROI, จุด HU | `Space` | cine |
| `↑` `↓` `PgUp` `PgDn` | เลื่อน slice | `B` | บุ๊กมาร์ก |
| `F` หรือ `/` | ค้นหา | `T` | สลับภาษา |
| `?` | วิธีใช้ | | |

เมาส์: คลิกขวาลาก = ซูม, ปุ่มกลางลาก = แพน, ล้อ = เลื่อน slice — ทัชสกรีน: แตะ = ระบุชื่อ, ปัดขึ้นลง = เลื่อน slice, บีบ 2 นิ้ว = ซูม, 3 นิ้ว = แพน

---

## ข้อมูล (Data)

### เคสตัวอย่างที่แนบมา

`public/datasets/totalsegmentator/cases/example-abdomen/`

- **ภาพ CT**: `tests/reference_files/example_ct.nii.gz` จาก [TotalSegmentator repository](https://github.com/wasserth/TotalSegmentator) (Apache-2.0) – CT ช่องท้อง–เชิงกรานจริงที่ลบข้อมูลระบุตัวตนแล้ว ความละเอียด 3 มม. (122×101×112)
- **ป้ายกำกับ**: สร้างด้วย `TotalSegmentator --fast --ml` (โมเดล 3 มม.) จึงหยาบและอาจผิดพลาดได้ พบ 61 โครงสร้าง
- เคสนี้เล็กพอจะใส่ใน repo ได้ (~2 MB) ใช้เป็นตัวอย่างการทำงานของแอป ถ้าต้องการภาพ whole body ความละเอียดสูง ให้เพิ่มเคสจาก TotalSegmentator dataset ตามหัวข้อถัดไป

### เพิ่มเคสจาก TotalSegmentator dataset

1. ดาวน์โหลด TotalSegmentator dataset (CT 1,228 ราย พร้อม mask 117 โครงสร้าง) จาก Zenodo (ค้นหา "TotalSegmentator dataset") ตรวจสอบสัญญาอนุญาตของ record ที่ดาวน์โหลด (เวอร์ชันที่เผยแพร่ใช้ CC BY 4.0) และใส่ attribution ตามที่กำหนด
2. แต่ละ subject มี `ct.nii.gz` และโฟลเดอร์ `segmentations/<ชื่อโครงสร้าง>.nii.gz` ชื่อไฟล์ตรงกับ `key` ใน `labels.json`
3. แปลงด้วยสคริปต์ (ต้องมี Python 3 + `pip install numpy nibabel scipy`):

```bash
python3 scripts/prepare_case.py \
  --ct /data/Totalsegmentator_dataset/s0011/ct.nii.gz \
  --seg-dir /data/Totalsegmentator_dataset/s0011/segmentations \
  --out public/datasets/totalsegmentator/cases/s0011 \
  --id s0011 --title-en "Subject s0011" --title-th "ผู้ป่วย s0011" \
  --source "TotalSegmentator dataset (Zenodo)" --license "CC BY 4.0" \
  --spacing 1.5 --preview-factor 3 \
  --register totalsegmentator
```

ถ้ามี label map ไฟล์เดียวอยู่แล้ว (เช่นจาก `TotalSegmentator -i ct.nii.gz -o seg.nii.gz --ml`) ใช้ `--seg seg.nii.gz` แทน `--seg-dir`

สคริปต์จะ:
- จัด orientation เป็น RAS canonical, แปลง CT เป็น int16 (HU) และ label เป็น uint8 บน grid เดียวกัน
- `--spacing` resample เป็น isotropic (แนะนำ 1.5–2 มม. สำหรับมือถือ; 512×512×800 ที่ 0.8 มม. ใหญ่เกินไปสำหรับมือถือ)
- `--preview-factor` สร้างชุดความละเอียดต่ำสำหรับ progressive loading (0 = ไม่สร้าง)
- เขียน `case.json` และ (เมื่อใส่ `--register`) เพิ่มเคสลงใน `public/datasets/index.json`

**ขนาดโดยประมาณ** (gzip): whole body ที่ 1.5 มม. ≈ 30–60 MB, ที่ 3 มม. ≈ 5–10 MB ชุด preview ทำให้เปิดภาพแรกได้ภายในไม่กี่วินาทีบนมือถือ แล้วค่อยโหลดความละเอียดเต็มเบื้องหลัง

### รูปแบบไฟล์

```
public/datasets/
  index.json                      รายการ dataset และเคส
  <dataset>/labels.json           ตารางป้ายกำกับของ dataset
  <dataset>/tours.json            ทัวร์นำชม (ไม่บังคับ)
  <dataset>/cases/<case>/case.json
  <dataset>/cases/<case>/ct.nii.gz, seg.nii.gz, ct_preview.nii.gz, seg_preview.nii.gz
```

**index.json**
```json
{ "datasets": [ {
  "id": "totalsegmentator",
  "name": { "en": "TotalSegmentator", "th": "TotalSegmentator" },
  "labels": "datasets/totalsegmentator/labels.json",
  "tours": "datasets/totalsegmentator/tours.json",
  "cases": [ { "id": "example-abdomen", "title": { "en": "…", "th": "…" },
               "manifest": "datasets/totalsegmentator/cases/example-abdomen/case.json" } ]
} ] }
```

**labels.json** – สร้างจาก `scripts/build_labels.mjs` (`node scripts/build_labels.mjs`)
```json
{ "systems": [ { "id": "digestive", "en": "Digestive", "th": "ระบบทางเดินอาหาร" } ],
  "labels": [ { "id": 7, "key": "pancreas", "name": { "en": "Pancreas", "th": "ตับอ่อน" },
                "system": "digestive", "color": "#f2c14e",
                "description": { "en": "…", "th": "…" } } ] }
```
`id` คือค่า voxel ใน label map (1–255), `key` คือชื่อไฟล์ mask (ใช้กับ `--seg-dir` และ tours)

**case.json**
```json
{ "id": "s0011", "title": { "en": "…", "th": "…" }, "description": { "en": "…", "th": "…" },
  "levels": [ { "name": "preview", "ct": "ct_preview.nii.gz", "seg": "seg_preview.nii.gz" },
              { "name": "full",    "ct": "ct.nii.gz",         "seg": "seg.nii.gz" } ],
  "source": "…", "license": "…",
  "references": [] }
```
`levels` โหลดตามลำดับ ระดับสุดท้ายคือความละเอียดเต็ม

**references** (ภาพอ้างอิงสำหรับ Compare mode) – ใส่ได้ **เฉพาะภาพที่มีสิทธิ์ใช้งาน** (เช่น ภาพที่วาดเอง, ภาพ public domain, หรือ CC ที่อนุญาต) พร้อม license และ attribution:
```json
{ "url": "refs/axial-L1.png", "sliceRange": [60, 66],
  "title": { "en": "Axial section at L1", "th": "ภาพตัดขวางระดับ L1" },
  "license": "CC BY 4.0", "attribution": "ชื่อผู้สร้าง / แหล่งที่มา" }
```
`sliceRange` คือช่วง slice แนว axial (นับจากล่างขึ้นบนตาม voxel k) ที่ภาพนั้นตรงกัน ไฟล์ภาพวางไว้ในโฟลเดอร์เคส

**tours.json** – แต่ละขั้นอ้างโครงสร้างด้วย `key` จึงใช้ได้กับทุกเคสใน dataset (ขั้นที่ไม่มีโครงสร้างในเคสจะแจ้งว่าไม่มี)
```json
{ "tours": [ { "id": "l1-level", "title": {…}, "summary": {…}, "steps": [
  { "title": {…}, "text": {…}, "focus": "vertebrae_L1",
    "highlight": ["vertebrae_L1", "rib_left_12"], "show": ["…"], "window": "bone", "view": "sagittal" } ] } ] }
```

### เพิ่ม dataset อื่น (ป้ายกำกับชุดอื่น)

1. สร้างโฟลเดอร์ `public/datasets/<id>/` พร้อม `labels.json` ของ dataset นั้น (id ต้องตรงกับค่าใน label map)
2. เพิ่ม entry ใน `public/datasets/index.json` (`cases: []`)
3. เตรียมเคสด้วย `prepare_case.py --labels public/datasets/<id>/labels.json --register <id>`

แอปไม่ผูกกับ TotalSegmentator: ระบบอวัยวะ, สี, ชื่อ, คำอธิบาย และทัวร์มาจากไฟล์ของ dataset ทั้งหมด

### เปิดไฟล์ในเครื่อง

ปุ่ม 📂 เปิด NIfTI หนึ่งไฟล์ หรือโฟลเดอร์ DICOM (series 16-bit; ถ้ามีหลาย series จะเลือก series ที่มีภาพมากที่สุด) และ label map แบบ NIfTI (ไม่บังคับ ต้องอยู่บน voxel grid เดียวกับ CT) ไฟล์ไม่ถูกส่งออกจากเครื่อง

---

## สถาปัตยกรรม

| ส่วน | ไฟล์ |
|---|---|
| State (Zustand, persist: ภาษา, บุ๊กมาร์ก, สถิติ quiz) | `src/store.ts` |
| Rendering: Cornerstone3D viewports (3 × orthographic + VOLUME_3D บน vtk.js), tools, labelmap overlay, crosshair, 3D modes, clipping, export | `src/viewer/engine.ts` |
| โหลดข้อมูลใน Web Worker: fetch + progress, gunzip (DecompressionStream), parse NIfTI/DICOM, คำนวณปริมาตร/centroid/bbox/slice ที่ตัดผ่านกว้างสุดของทุกโครงสร้าง | `src/data/volumeWorker.ts`, `nifti.ts`, `dicom.ts`, `codecs.ts` |
| Progressive loading + เปิดไฟล์ในเครื่อง | `src/data/loader.ts` |
| Render slice 2D (แฟลชการ์ด) และภาพวาด atlas แบบ schematic | `src/viewer/sliceRender.ts` |
| UI | `src/components/*`, โหมดการเรียนใน `src/components/modes/*` |
| ข้อความ TH/EN | `src/i18n.ts`, ข้อมูลอวัยวะใน `labels.json` |
| PWA (vite-plugin-pwa / Workbox) | `vite.config.ts` |

พิกัด: volume เก็บแบบ LPS (แบบ DICOM/Cornerstone) แปลงจาก affine RAS ของ NIfTI ภาพแสดงแบบรังสีวิทยา (ด้านขวาผู้ป่วยอยู่ซ้ายจอ)

## ข้อจำกัดที่ทราบ

- เคสตัวอย่างความละเอียด 3 มม. และ label จากโมเดล fast จึงหยาบ ใช้เคสจาก dataset จริงเพื่อคุณภาพที่ดีกว่า
- โหมด 3D "อวัยวะ" ใช้ volume rendering ของ label map (nearest-neighbour) ยังไม่ใช่ surface mesh จึงเห็นเป็นขั้นบันไดที่ความละเอียดต่ำ
- Flashcard / Compare render slice แนว axial และรองรับ volume ที่วางแนวใกล้แกนหลัก (ข้อมูลที่ผ่าน `prepare_case.py` เป็นแบบนี้แล้ว)
- DICOM: รองรับ single-frame 16-bit grayscale; DICOM SEG ยังไม่รองรับ (แปลงเป็น NIfTI label map ก่อน)
- บุ๊กมาร์ก/โน้ต/การวัดเก็บใน localStorage ของเบราว์เซอร์ (ยังไม่มี sync ข้ามเครื่อง) ลิงก์แชร์เก็บเฉพาะตำแหน่ง/หน้าต่าง/โครงสร้างที่เลือก
- ขนาด bundle หลัก ~1 MB (gzip) จาก Cornerstone3D/vtk.js โหลดครั้งแรกบนมือถือ 3G อาจช้า หลังจากนั้นใช้ cache

## แนวทางพัฒนาต่อ

- Surface mesh ของอวัยวะ (marching cubes ล่วงหน้าใน `prepare_case.py`) สำหรับ 3D ที่เนียนขึ้น
- แบ่ง volume เป็น chunk ตาม slice เพื่อ streaming ที่ละเอียดกว่า 2 ระดับ
- Quiz แบบพิมพ์ชื่อ / คลิกหาตำแหน่ง, spaced repetition สำหรับแฟลชการ์ด
- ซิงก์บุ๊กมาร์กและโน้ตผ่านบัญชีผู้ใช้

## สัญญาอนุญาตของข้อมูล

- ภาพและ label ตัวอย่าง: จาก TotalSegmentator repository (Apache-2.0) – Wasserthal J. et al., *TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images*, Radiology: AI 2023
- เมื่อเพิ่มข้อมูลใหม่ ตรวจสอบว่ามีสิทธิ์เผยแพร่ ข้อมูลต้องลบข้อมูลระบุตัวตนแล้ว และใส่ `source` / `license` ใน `case.json` (แสดงที่ footer ของแอป)

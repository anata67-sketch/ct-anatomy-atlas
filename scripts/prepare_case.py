#!/usr/bin/env python3
"""Prepare a CT + segmentation case for CT Anatomy Atlas.

Converts a CT NIfTI and a segmentation (one multi-label NIfTI, or a folder of
binary masks such as TotalSegmentator's default output) into the files the web
app reads:

  <out>/ct.nii.gz            int16 HU, canonical RAS orientation
  <out>/seg.nii.gz           uint8 label map on the same grid
  <out>/ct_preview.nii.gz    down-sampled copies for fast first paint (optional)
  <out>/seg_preview.nii.gz
  <out>/case.json            case manifest

Requirements: python3, numpy, nibabel, scipy  (pip install numpy nibabel scipy)

Examples
  # multi-label file (TotalSegmentator --ml)
  python3 scripts/prepare_case.py --ct ct.nii.gz --seg seg.nii.gz \
      --out public/datasets/totalsegmentator/cases/s0011 --id s0011 \
      --title-en "Subject s0011" --title-th "ผู้ป่วย s0011" --register totalsegmentator

  # folder of binary masks (TotalSegmentator dataset layout: segmentations/*.nii.gz)
  python3 scripts/prepare_case.py --ct s0011/ct.nii.gz --seg-dir s0011/segmentations \
      --labels public/datasets/totalsegmentator/labels.json --out ... --id s0011 --spacing 1.5
"""
import argparse
import json
import os
import sys

import nibabel as nib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def resample(img, spacing, order):
    from scipy.ndimage import zoom

    data = np.asanyarray(img.dataobj)
    zooms = np.array(img.header.get_zooms()[:3], dtype=float)
    factors = zooms / np.array(spacing, dtype=float)
    out = zoom(data, factors, order=order, mode="nearest", prefilter=False)
    aff = img.affine.copy()
    aff[:3, :3] = img.affine[:3, :3] @ np.diag(1.0 / factors)
    # align the outer edge of the new grid with the old one
    aff[:3, 3] = img.affine[:3, 3] + img.affine[:3, :3] @ ((1.0 / factors - 1) / 2)
    return nib.Nifti1Image(out, aff)


def save(arr, affine, path, dtype):
    img = nib.Nifti1Image(arr.astype(dtype), affine)
    img.header.set_xyzt_units("mm")
    img.set_qform(affine, code=1)
    img.set_sform(affine, code=1)
    nib.save(img, path)
    return os.path.getsize(path)


def load_seg_dir(seg_dir, labels_path, ref):
    with open(labels_path, encoding="utf-8") as f:
        labels = json.load(f)["labels"]
    by_key = {l["key"]: l["id"] for l in labels}
    out = np.zeros(ref.shape[:3], dtype=np.uint8)
    missing = []
    for fn in sorted(os.listdir(seg_dir)):
        if not fn.endswith((".nii", ".nii.gz")):
            continue
        key = fn.replace(".nii.gz", "").replace(".nii", "")
        if key not in by_key:
            missing.append(key)
            continue
        m = nib.as_closest_canonical(nib.load(os.path.join(seg_dir, fn)))
        mask = np.asanyarray(m.dataobj) > 0
        if mask.shape != out.shape:
            sys.exit(f"mask {fn} shape {mask.shape} != CT shape {out.shape}")
        out[mask] = by_key[key]
    if missing:
        print("warning: masks without a label id were skipped:", ", ".join(missing))
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--ct", required=True)
    g = p.add_mutually_exclusive_group(required=True)
    g.add_argument("--seg", help="multi-label segmentation NIfTI")
    g.add_argument("--seg-dir", help="folder of binary masks named <label key>.nii.gz")
    p.add_argument("--labels", default=os.path.join(ROOT, "public/datasets/totalsegmentator/labels.json"))
    p.add_argument("--out", required=True)
    p.add_argument("--id", required=True)
    p.add_argument("--title-en", default=None)
    p.add_argument("--title-th", default=None)
    p.add_argument("--description-en", default="")
    p.add_argument("--description-th", default="")
    p.add_argument("--source", default="")
    p.add_argument("--license", default="")
    p.add_argument("--spacing", type=float, default=None, help="resample to isotropic spacing (mm)")
    p.add_argument("--preview-factor", type=int, default=2, help="down-sampling factor for the preview level (0 = none)")
    p.add_argument("--register", metavar="DATASET_ID", help="add/update this case in public/datasets/index.json")
    a = p.parse_args()

    os.makedirs(a.out, exist_ok=True)
    ct = nib.as_closest_canonical(nib.load(a.ct))
    if a.seg:
        seg = nib.as_closest_canonical(nib.load(a.seg))
        seg_arr = np.asanyarray(seg.dataobj)
        if seg_arr.shape[:3] != ct.shape[:3]:
            sys.exit(f"segmentation shape {seg_arr.shape} != CT shape {ct.shape}")
        if not np.allclose(seg.affine, ct.affine, atol=1e-3):
            print("warning: CT and segmentation affines differ; using the CT affine")
    else:
        seg_arr = load_seg_dir(a.seg_dir, a.labels, ct)
    if seg_arr.max() > 255:
        sys.exit("label ids above 255 are not supported")
    seg = nib.Nifti1Image(seg_arr.astype(np.uint8), ct.affine)

    if a.spacing:
        ct = resample(ct, [a.spacing] * 3, order=1)
        seg = resample(seg, [a.spacing] * 3, order=0)

    ct_arr = np.clip(np.rint(np.asanyarray(ct.get_fdata(dtype=np.float32))), -1024, 3071)
    seg_arr = np.asanyarray(seg.dataobj).astype(np.uint8)
    levels = []
    if a.preview_factor and a.preview_factor > 1:
        f = a.preview_factor
        pct = ct_arr[::f, ::f, ::f]
        pseg = seg_arr[::f, ::f, ::f]
        paff = ct.affine.copy()
        paff[:3, :3] = ct.affine[:3, :3] * f
        s1 = save(pct, paff, os.path.join(a.out, "ct_preview.nii.gz"), np.int16)
        s2 = save(pseg, paff, os.path.join(a.out, "seg_preview.nii.gz"), np.uint8)
        levels.append({"name": "preview", "ct": "ct_preview.nii.gz", "seg": "seg_preview.nii.gz", "bytes": s1 + s2})
    s1 = save(ct_arr, ct.affine, os.path.join(a.out, "ct.nii.gz"), np.int16)
    s2 = save(seg_arr, ct.affine, os.path.join(a.out, "seg.nii.gz"), np.uint8)
    levels.append({"name": "full", "ct": "ct.nii.gz", "seg": "seg.nii.gz", "bytes": s1 + s2})

    present = sorted(int(v) for v in np.unique(seg_arr) if v)
    zooms = [round(float(z), 3) for z in ct.header.get_zooms()[:3]]
    case = {
        "id": a.id,
        "title": {"en": a.title_en or a.id, "th": a.title_th or a.title_en or a.id},
        "description": {"en": a.description_en, "th": a.description_th or a.description_en},
        "modality": "CT",
        "dimensions": list(ct_arr.shape[:3]),
        "spacing": zooms,
        "levels": levels,
        "labelsPresent": present,
        "source": a.source,
        "license": a.license,
        "references": [],
    }
    with open(os.path.join(a.out, "case.json"), "w", encoding="utf-8") as f:
        json.dump(case, f, ensure_ascii=False, indent=1)
    print(f"case {a.id}: dims {case['dimensions']} spacing {zooms} labels {len(present)}")
    print("levels:", ", ".join(f"{l['name']} {l['bytes'] / 1e6:.1f} MB" for l in levels))

    if a.register:
        idx_path = os.path.join(ROOT, "public/datasets/index.json")
        with open(idx_path, encoding="utf-8") as f:
            idx = json.load(f)
        ds = next((d for d in idx["datasets"] if d["id"] == a.register), None)
        if ds is None:
            sys.exit(f"dataset '{a.register}' not found in {idx_path}; add it first (see README)")
        rel = os.path.relpath(os.path.join(a.out, "case.json"), os.path.join(ROOT, "public")).replace(os.sep, "/")
        entry = {"id": a.id, "title": case["title"], "manifest": rel}
        ds["cases"] = [c for c in ds.get("cases", []) if c["id"] != a.id] + [entry]
        with open(idx_path, "w", encoding="utf-8") as f:
            json.dump(idx, f, ensure_ascii=False, indent=1)
        print("registered in", idx_path)


if __name__ == "__main__":
    main()

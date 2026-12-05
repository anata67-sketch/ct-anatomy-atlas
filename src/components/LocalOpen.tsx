import { useState } from 'react';
import { useT } from '../i18n';
import { openLocalFiles } from '../data/loader';

export default function LocalOpen() {
  const t = useT();
  const [ct, setCt] = useState<File[]>([]);
  const [seg, setSeg] = useState<File | undefined>();
  return (
    <div className="space-y-3 text-xs">
      <div className="font-medium text-zinc-100">{t('openLocal')}</div>
      <label className="block text-zinc-400">{t('ctFiles')}
        <input type="file" multiple accept=".nii,.gz,.dcm,application/dicom,*/*" className="mt-1 block w-full text-zinc-300"
          onChange={(e) => setCt([...(e.target.files ?? [])])} />
      </label>
      <label className="block text-zinc-400">DICOM folder
        <input type="file" className="mt-1 block w-full text-zinc-300"
          {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
          onChange={(e) => setCt([...(e.target.files ?? [])])} />
      </label>
      <label className="block text-zinc-400">{t('segFile')}
        <input type="file" accept=".nii,.gz" className="mt-1 block w-full text-zinc-300" onChange={(e) => setSeg(e.target.files?.[0])} />
      </label>
      <button className="btn-primary w-full" disabled={!ct.length} onClick={() => void openLocalFiles(ct, seg)}>{t('open')} ({ct.length})</button>
      <p className="text-[11px] leading-relaxed text-zinc-500">
        Files stay on this device. DICOM: one 16-bit series (uncompressed, JPEG 2000, JPEG-LS, JPEG lossless, RLE). The label map must be on the same voxel grid as the CT.
      </p>
    </div>
  );
}

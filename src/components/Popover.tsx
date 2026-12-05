import { useEffect, useRef, useState, type ReactNode } from 'react';

export default function Popover({ label, title, children, align = 'left', wide }: { label: ReactNode; title?: string; children: ReactNode; align?: 'left' | 'right'; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button className={`tb-btn ${open ? 'tb-on' : ''}`} title={title} aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && (
        <div className={`absolute top-full z-40 mt-1 ${wide ? 'w-80' : 'w-64'} max-w-[92vw] rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-sm shadow-2xl ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {children}
        </div>
      )}
    </div>
  );
}

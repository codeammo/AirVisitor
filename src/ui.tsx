import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import LoaderOne from './components/ui/loader-one'

const glyphs = {
  switch: <><path d="M3 8h17m-5-5 5 5-5 5M21 16H4m5-5-5 5 5 5" /></>,
  kitchen: <><path d="M3 11h18v3H3zM5 14v7m14-7v7M8 7h8m-4-4v4"/><path d="M6 11V9m12 2V9"/></>,
  bath: <><path d="M3 12h18v2a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6v-2Zm3 8-1 2m13-2 1 2M6 12V6a3 3 0 0 1 6 0v1"/><path d="M10 8h4"/></>,
  sofa: <><path d="M5 12V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M5 18v3m14-3v3"/><path d="M5 12a2 2 0 0 0-3 2v4h20v-4a2 2 0 0 0-4 0v1H6v-1a2 2 0 0 0-1-2Z"/></>,
  leaf: <><path d="M20 3C9 3 4 7 4 14a6 6 0 0 0 6 6c7 0 10-8 10-17ZM4 22c2-6 6-10 12-14"/></>,
  pool: <><path d="M3 17c2 0 2 2 5 2s3-2 5-2 3 2 5 2 3-2 4-2M3 21c2 0 2 2 5 2s3-2 5-2 3 2 5 2 3-2 4-2M7 14V6a3 3 0 0 1 6 0m3 8V6a3 3 0 0 1 6 0M7 9h9m-9 4h9"/></>,
  balcony: <><path d="M3 12h18M4 20h16M5 12v8m5-8v8m4-8v8m5-8v8M7 9V3h10v6"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  wallet: <><path d="M20 8V5a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a2 2 0 0 0 2-2v-3"/><path d="M3 6a3 3 0 0 0 3 3h15v7h-5a3.5 3.5 0 0 1 0-7"/><path d="M16 12.5h.01"/></>,
  users: <><circle cx="9" cy="7" r="3.5"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M16 4a3.5 3.5 0 0 1 0 7m2 3a6 6 0 0 1 4 6"/></>,
  clipboard: <><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1.5"/><path d="M9 12h6m-6 4h6"/></>,
  pin: <><path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  back: <path d="M20 12H5m6 6-6-6 6-6"/>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
  eyeOff: <><path d="m3 3 18 18M10.5 6.1C11 6 11.5 6 12 6c6.5 0 10 6 10 6a15 15 0 0 1-3 3.3M6.3 7.5A15 15 0 0 0 2 12s3.5 6 10 6c1.4 0 2.7-.3 3.8-.7"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  user: <><circle cx="12" cy="7" r="3.5"/><path d="M4 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2"/></>,
  home: <><path d="m3 11 9-8 9 8M5 10v10h14V10m-9 10v-6h4v6"/></>,
  phone: <><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 5-2 7-3 8h18c-1-1-3-3-3-8m-9 11a3 3 0 0 0 6 0"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  pencil: <><path d="m4 20 4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z"/><path d="m14.5 7 3 3"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  camera: <><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="3.5"/></>,
  shield: <><path d="m12 2 8 4v5c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V6Z"/><path d="m8 12 3 3 5-6"/></>,
  upload: <path d="M12 16V3M7 8l5-5 5 5M4 15v5h16v-5"/>,
  menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
  sliders: <path d="M4 8h5m4 0h7M4 16h9m4 0h3M9 5v6m8 2v6"/>,
  bed: <path d="M3 18V8m18 10v-5a2 2 0 0 0-2-2h-8v5M3 16h18M7 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/>,
  bunk: <path d="M4 3v18m16-18v18M4 10h16M4 18h16M4 7h5m3 0h8M4 15h5m3 0h8m-5-5v8"/>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/></>,
  printer: <><path d="M7 8V3h10v5M7 17H4a2 2 0 0 1-2-2v-4a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v4a2 2 0 0 1-2 2h-3"/><path d="M7 14h10v7H7zM18 11h.01"/></>,
  message: <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.3-3a7.5 7.5 0 1 1 13.7-4.5Z"/>,
}

export function Icon({ name, className = 'size-5' }: { name: keyof typeof glyphs; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{glyphs[name]}</svg>
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ComponentProps<'button'> & { variant?: 'primary' | 'secondary' | 'quiet' }) {
  const tone = variant === 'primary' ? 'bg-accent text-on-accent hover:brightness-95' : variant === 'secondary' ? 'border border-line bg-white text-ink hover:bg-icon' : 'text-ink hover:bg-icon'
  return <button type={type} className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold disabled:cursor-not-allowed ${tone} ${className}`} {...props} />
}

export const selectStyle = 'min-h-11 rounded-xl border border-line bg-white px-3 text-sm font-bold text-ink'

export function Field({ id, label, icon, trailing, children }: { id: string; label: string; icon?: keyof typeof glyphs; trailing?: ReactNode; children: ReactNode }) {
  return <div className="min-w-0">
    <div className="mb-2 flex min-h-5 items-center justify-between gap-2">
      <label htmlFor={id} className="text-sm font-bold">{label}</label>{trailing}
    </div>
    <div className="relative">
      {icon && <Icon name={icon} className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted" />}
      {children}
    </div>
  </div>
}

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input className={`min-h-[50px] w-full rounded-xl border border-line bg-white px-3.5 text-base text-ink placeholder:text-muted ${className}`} {...props} />
}

export function Password({ name = 'password', label = 'Password', placeholder = 'Enter your password', minLength, trailing }: { name?: string; label?: string; placeholder?: string; minLength?: number; trailing?: ReactNode }) {
  const [visible, setVisible] = useState(false)
  return <Field id={name} label={label} icon="lock" trailing={trailing}>
    <Input id={name} name={name} required type={visible ? 'text' : 'password'} minLength={minLength} autoComplete="off" placeholder={placeholder} className="pr-12 pl-11" />
    <button type="button" aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} aria-controls={name} onClick={() => setVisible(!visible)} className="absolute inset-y-[3px] right-[3px] grid w-11 cursor-pointer place-items-center rounded-lg text-muted hover:bg-icon"><Icon name={visible ? 'eyeOff' : 'eye'} className="size-[18px]" /></button>
  </Field>
}

export function Note({ children, secure = false }: { children: ReactNode; secure?: boolean }) {
  return <div className="flex items-start gap-2.5 rounded-xl bg-icon px-3.5 py-3 text-sm leading-relaxed text-muted"><Icon name={secure ? 'shield' : 'info'} className="mt-0.5 size-[17px] shrink-0" /><div>{children}</div></div>
}

export function ErrorState({ children }: { children: ReactNode }) {
  return <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-relaxed text-red-900"><Icon name="info" className="mt-0.5 size-[17px] shrink-0" /><div>{children}</div></div>
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return <div className="grid justify-items-center gap-3 rounded-xl border border-line p-8 text-center"><span className="grid size-12 place-items-center rounded-full bg-icon"><Icon name="search" /></span><p className="font-bold">{title}</p><p className="text-sm text-muted">{children}</p></div>
}

export function LoadingState({ children }: { children: ReactNode }) {
  return <div role="status" className="flex items-center gap-3 rounded-xl border border-line p-4 text-sm text-muted"><LoaderOne />{children}</div>
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${status === 'Verified' || status === 'Active' ? 'bg-accent text-on-accent' : status === 'Rejected' ? 'bg-red-50 text-red-900' : 'bg-icon text-ink'}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{status}</span>
}

export function DataTable({ caption, cols, rows }: { caption: string; cols: string[]; rows: { id: string; cells: ReactNode[] }[] }) {
  return <div className="overflow-x-auto rounded-xl border border-line"><table className="w-full text-left text-sm"><caption className="sr-only">{caption}</caption>
    <thead className="bg-icon"><tr>{cols.map((column) => <th key={column} scope="col" className="px-3 py-3 font-bold sm:px-5">{column}</th>)}</tr></thead>
    <tbody>{rows.map(({ id, cells }) => <tr key={id} className="border-t border-line">{cells.map((cell, index) => <td key={cols[index]} className="px-3 py-3 sm:px-5">{cell}</td>)}</tr>)}</tbody>
  </table></div>
}

export function Modal({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
    return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); onClose() }} className={`fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-line bg-white p-5 text-ink shadow-xl backdrop:bg-ink/45 ${className}`}>
    <div className="mb-4 flex items-center justify-between gap-3"><h2 id="dialog-title" className="text-xl font-bold">{title}</h2><Button variant="quiet" className="w-11 shrink-0 !px-0" onClick={onClose} aria-label="Close dialog" autoFocus><Icon name="close" /></Button></div>{children}
  </dialog>
}

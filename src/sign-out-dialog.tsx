import { useEffect, useRef } from 'react'
import { Icon } from './ui'

export function SignOutDialog({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog?.showModal()
    cancelRef.current?.focus()
    return () => {
      dialog?.close()
      if (previous?.isConnected) previous.focus()
    }
  }, [])

  return <dialog ref={dialogRef} aria-labelledby="sign-out-title" aria-describedby="sign-out-description"
    onCancel={(event) => { event.preventDefault(); onClose() }}
    className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-[360px] rounded-2xl border border-line bg-white p-6 text-ink shadow-lg backdrop:bg-ink/35">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 id="sign-out-title" className="text-xl font-normal text-accent">Sign out?</h2>
      <button type="button" onClick={onClose} aria-label="Close dialog" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-icon">
        <Icon name="close" className="size-4" />
      </button>
    </div>
    <p id="sign-out-description" className="text-sm leading-relaxed text-muted">You’ll need to sign in again to access your account.</p>
    <div className="mt-6 flex justify-end gap-2">
      <button ref={cancelRef} type="button" onClick={onClose} className="min-h-10 rounded-lg border border-line px-4 text-sm text-ink hover:bg-icon">Cancel</button>
      <button type="button" onClick={onConfirm} className="min-h-10 rounded-lg bg-accent px-4 text-sm text-on-accent hover:brightness-95">Sign out</button>
    </div>
  </dialog>
}

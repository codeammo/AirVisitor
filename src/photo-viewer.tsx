import { useEffect, useRef } from 'react'
import { type Photo } from './traveler-data'
import { Icon } from './ui'

export function PhotoViewer({ photos, index, onChange, onClose, label = 'Property photo viewer' }: {
  photos: Photo[]; index: number; onChange: (index: number) => void; onClose: () => void; label?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const thumbnails = useRef<HTMLDivElement>(null)
  const touchStart = useRef<number | null>(null)
  useEffect(() => {
    const element = dialog.current
    const previousOverflow = document.body.style.overflow
    element?.showModal()
    document.body.style.overflow = 'hidden'
    return () => { element?.close(); document.body.style.overflow = previousOverflow }
  }, [])
  useEffect(() => {
    const strip = thumbnails.current
    const active = strip?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!strip || !active) return
    const left = active.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft - (strip.clientWidth - active.offsetWidth) / 2
    strip.scrollTo({ left: Math.max(0, left), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [index])
  const move = (direction: number) => onChange((index + direction + photos.length) % photos.length)
  const photo = photos[index]
  if (!photo) return null
  return <dialog ref={dialog} aria-label={label} className="photo-viewer" onCancel={(event) => { event.preventDefault(); onClose() }} onKeyDown={(event) => {
    if (photos.length < 2) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1) }
  }}>
    <button type="button" autoFocus aria-label="Close photo viewer" onClick={onClose} className="photo-viewer-close"><Icon name="close" className="size-6" /></button>
    <div className="photo-viewer-stage">
      {photos.length > 1 && <button type="button" aria-label="Previous photo" onClick={() => move(-1)} className="photo-viewer-prev"><Icon name="back" className="size-6" /></button>}
      <img key={photo.src} src={photo.src} alt={photo.alt} className="photo-viewer-image" draggable={false} onTouchStart={(event) => { touchStart.current = event.touches[0].clientX }} onTouchEnd={(event) => {
        if (touchStart.current === null || photos.length < 2) return
        const distance = touchStart.current - event.changedTouches[0].clientX
        if (Math.abs(distance) > 50) move(distance > 0 ? 1 : -1)
        touchStart.current = null
      }} />
      {photos.length > 1 && <button type="button" aria-label="Next photo" onClick={() => move(1)} className="photo-viewer-next"><Icon name="arrow" className="size-6" /></button>}
    </div>
    {photos.length > 0 && <div ref={thumbnails} className="photo-viewer-thumbnails" aria-label="Choose a photo">
      {photos.map((item, position) => <button key={`${item.src}-${position}`} type="button" aria-label={`Show photo ${position + 1}: ${item.alt}`} aria-current={position === index ? 'true' : undefined} onClick={() => onChange(position)} className="photo-viewer-thumbnail">
        <img src={item.src} alt="" loading="lazy" decoding="async" />
      </button>)}
    </div>}
    <span className="sr-only" aria-live="polite">Photo {index + 1} of {photos.length}</span>
  </dialog>
}

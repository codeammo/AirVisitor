import { type Photo } from './traveler-data'
import { StayPhoto } from './traveler-discover'
import { Icon } from './ui'

export function PhotoTile({ photo, index, onRemove, onCover, disabled = false }: {
  photo: Photo; index: number; onRemove: () => void; onCover?: () => void; disabled?: boolean
}) {
  return <li className="min-w-0 overflow-hidden rounded-xl border border-line">
    <div className="relative">
      <StayPhoto photo={photo} className="aspect-[1.4]" />
      {onCover && index === 0 && <span className="absolute bottom-2 left-2 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink">Cover</span>}
      <button type="button" disabled={disabled} aria-label={`Remove photo ${index + 1}`} title="Remove photo" onClick={onRemove} className="absolute top-2 right-2 grid size-9 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-sm hover:text-red-700 disabled:opacity-50"><Icon name="close" className="size-4" /></button>
    </div>
    {onCover && index > 0 && <button type="button" disabled={disabled} onClick={onCover} aria-label={`Make photo ${index + 1} the cover`} className="flex min-h-10 w-full cursor-pointer items-center justify-center px-2 text-xs font-semibold text-accent hover:underline disabled:opacity-50">Set as cover</button>}
  </li>
}

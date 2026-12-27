import { useState } from 'react'
import { SpaceIcon } from './photo-tour'
import { PhotoTile } from './photo-tile'
import { photoCategories, type PhotoCategory, type PhotoSpace } from './traveler-data'
import { Button, Field, Icon, Input } from './ui'

export function PhotoSpaceEditor({ spaces, reading, onAdd, onChange, onRemove, onUpload }: {
  spaces: PhotoSpace[]; reading: boolean; onAdd: (category: PhotoCategory) => void
  onChange: (id: string, partial: Partial<PhotoSpace>) => void; onRemove: (id: string) => void
  onUpload: (id: string, files: File[]) => Promise<string>
}) {
  return <section className="space-y-4" aria-label="Rooms and spaces">
    <p className="text-sm font-medium text-muted">Optional · Select a category to add a space.</p>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Add room or space">
      {photoCategories.map((category) => <button key={category} type="button" disabled={reading} onClick={() => onAdd(category)} className="flex min-h-16 items-center gap-2 rounded-xl border border-line px-3 text-left text-sm font-medium text-ink hover:border-accent hover:text-accent">
        <span className="text-accent"><SpaceIcon category={category} /></span>{category}
      </button>)}
    </div>
    {spaces.map((space) => <SpaceEditor key={space.id} space={space} reading={reading} onChange={onChange} onRemove={onRemove} onUpload={onUpload} />)}
  </section>
}

function SpaceEditor({ space, reading, onChange, onRemove, onUpload }: {
  space: PhotoSpace; reading: boolean; onChange: (id: string, partial: Partial<PhotoSpace>) => void
  onRemove: (id: string) => void; onUpload: (id: string, files: File[]) => Promise<string>
}) {
  const [error, setError] = useState('')
  return <div className="space-y-3 rounded-xl border border-line p-4">
    <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-sm font-semibold text-accent"><SpaceIcon category={space.category} />{space.category}</span><Button variant="quiet" disabled={reading} onClick={() => onRemove(space.id)} className="!text-xs !text-red-700">Remove space</Button></div>
    <Field id={`space-name-${space.id}`} label="Space name"><Input id={`space-name-${space.id}`} maxLength={60} value={space.name} onChange={(event) => onChange(space.id, { name: event.target.value })} placeholder="e.g. Main bedroom" /></Field>
    <label className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold ${reading || space.photos.length >= 6 ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-icon'}`}>
      <Icon name="upload" className="size-4" /> Add photos
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={reading || space.photos.length >= 6} onChange={async (event) => {
        const files = Array.from(event.target.files ?? [])
        event.target.value = ''
        if (files.length) setError(await onUpload(space.id, files))
      }} />
    </label>
    <p className="text-xs text-muted">{space.photos.length}/6 photos · JPEG, PNG or WebP · 3 MB each</p>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">{space.photos.map((photo, index) => <PhotoTile key={`${photo.src.slice(0, 80)}-${index}`} photo={photo} index={index} disabled={reading} onRemove={() => onChange(space.id, { photos: space.photos.filter((_, i) => i !== index) })} onCover={() => onChange(space.id, { photos: [photo, ...space.photos.filter((_, i) => i !== index)] })} />)}</ul>
  </div>
}

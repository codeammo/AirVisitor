import { useState } from 'react'
import { PhotoViewer } from './photo-viewer'
import { type PhotoCategory, type PhotoSpace } from './traveler-data'
import { StayPhoto } from './traveler-discover'
import { Icon } from './ui'

const categoryIcons = {
  Bedroom: 'bed', Kitchen: 'kitchen', Bathroom: 'bath', 'Living room': 'sofa',
  Garden: 'leaf', Pool: 'pool', Balcony: 'balcony', Other: 'home',
} as const satisfies Record<PhotoCategory, React.ComponentProps<typeof Icon>['name']>

export function SpaceIcon({ category }: { category: PhotoCategory }) {
  return <Icon name={categoryIcons[category]} className="size-5" />
}

export function PhotoTourCards({ spaces, onSelect }: { spaces: PhotoSpace[]; onSelect: (space: PhotoSpace) => void }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{spaces.filter((space) => space.photos.length).map((space) => <button key={space.id} type="button" onClick={() => onSelect(space)} className="overflow-hidden rounded-xl border border-line text-left hover:border-accent focus-visible:outline-accent">
    <StayPhoto photo={space.photos[0]} className="aspect-[1.6]" />
    <span className="flex items-center gap-2 px-3 py-3"><span className="text-accent"><SpaceIcon category={space.category} /></span><span><strong className="block text-sm">{space.name}</strong><span className="text-xs text-muted">{space.photos.length} {space.photos.length === 1 ? 'photo' : 'photos'}</span></span></span>
  </button>)}</div>
}

export function SpaceViewer({ space, onClose }: { space: PhotoSpace; onClose: () => void }) {
  const [index, setIndex] = useState(0)
  if (!space.photos.length) return null
  return <PhotoViewer photos={space.photos} index={index} onChange={setIndex} onClose={onClose} label={`${space.name} photo viewer`} />
}

export function PhotoTour({ spaces }: { spaces: PhotoSpace[] }) {
  const [selected, setSelected] = useState<PhotoSpace | null>(null)
  return <><PhotoTourCards spaces={spaces} onSelect={setSelected} />{selected && <SpaceViewer key={selected.id} space={selected} onClose={() => setSelected(null)} />}</>
}

import { useId, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { Button } from './ui'

const WIDTH = 1000
const HEIGHT = 520
const arrowDirections: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
export type Camera = { x: number; y: number; zoom: number }
export const fullMap: Camera = { x: WIDTH / 2, y: HEIGHT / 2, zoom: 1 }
type Pin = { id: string; x: number; y: number; label: string; caption: string }

function clamp(value: number, min: number, max: number) { return Math.max(min, Math.min(value, max)) }
function bound(camera: Camera): Camera {
  const w = WIDTH / camera.zoom / 2
  const h = HEIGHT / camera.zoom / 2
  return { ...camera, x: clamp(camera.x, w, WIDTH - w), y: clamp(camera.y, h, HEIGHT - h) }
}
export function mapPosition(camera: Camera, point: {x: number; y: number}) {
  return { x: 50 + (point.x - camera.x) * camera.zoom * 100 / WIDTH, y: 50 + (point.y - camera.y) * camera.zoom * 100 / HEIGHT }
}
export function inView(camera: Camera, point: {x: number; y: number}) {
  const p = mapPosition(camera, point)
  return p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100
}

const province = 'M74 162 105 107 169 73 221 89 270 53 327 73 381 63 424 113 466 93 521 122 554 96 596 123 639 87 680 106 733 70 779 83 817 54 883 87 923 149 955 161 926 238 878 270 847 293 812 307 772 309 731 345 692 350 651 365 610 412 565 393 530 416 478 414 437 440 395 448 357 458 324 459 305 438 255 434 239 410 208 399 184 365 155 361 130 315 92 285 87 249 62 212Z'
const road = 'M91 275Q133 288 155 336T237 394Q277 412 332 423T418 422Q471 397 521 408T598 384Q649 351 705 337T784 294Q832 281 880 248T922 184'
const inlandRoad = 'M107 276Q174 220 238 223T356 201Q405 168 489 176T602 172Q682 116 742 144T907 163'

export default function SouthernMap({ camera, onCamera, pins, selected, highlighted, onSelect, onPick, className = 'min-h-[470px]' }: { camera: Camera; onCamera: (camera: Camera) => void; pins: Pin[]; selected?: string; highlighted?: string; onSelect?: (id: string) => void; onPick?: (point: { x: number; y: number }) => void; className?: string }) {
  const mapId = useId()
  const drag = useRef<{ x: number; y: number; camera: Camera } | null>(null)
  const width = WIDTH / camera.zoom
  const height = HEIGHT / camera.zoom

  function zoom(delta: number) {
    onCamera(bound({ ...camera, zoom: clamp(camera.zoom + delta, 1, 4) }))
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return
    const direction = arrowDirections[event.key]
    if (direction) {
      event.preventDefault()
      onCamera(bound({ ...camera, x: camera.x + direction[0] * width / 7, y: camera.y + direction[1] * height / 7 }))
    } else if (event.key === '+' || event.key === '-' || event.key === '=') {
      event.preventDefault()
      zoom(event.key === '-' ? -0.5 : 0.5)
    } else if (event.key === 'Home') {
      event.preventDefault()
      onCamera(fullMap)
    } else if (onPick && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      onPick({ x: Math.round(camera.x), y: Math.round(camera.y) })
    }
  }
  function dragStart(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || (event.target as Element).closest('button')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, y: event.clientY, camera }
  }
  function dragMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return
    const base = drag.current
    onCamera(bound({ ...base.camera, x: base.camera.x - (event.clientX - base.x) / event.currentTarget.clientWidth * width, y: base.camera.y - (event.clientY - base.y) / event.currentTarget.clientHeight * height }))
  }

  function dragEnd(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    drag.current = null
    if (!start || !onPick || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = start.camera.x + ((event.clientX - rect.left) / rect.width - 0.5) * WIDTH / start.camera.zoom
    const y = start.camera.y + ((event.clientY - rect.top) / rect.height - 0.5) * HEIGHT / start.camera.zoom
    onPick({ x: Math.round(clamp(x, 0, WIDTH)), y: Math.round(clamp(y, 0, HEIGHT)) })
  }

  return <div className={`relative isolate overflow-hidden rounded-xl border border-line bg-[#dbeaf0] ${className}`}>
    <div role="region" aria-label={onPick ? 'Location map. Click to place a pin, or use arrow keys to pan and Enter to pin the center.' : 'Interactive Southern Province map. Use arrow keys to pan and plus or minus to zoom.'} tabIndex={0} onKeyDown={keyboard}
      onPointerDown={dragStart} onPointerMove={dragMove} onLostPointerCapture={() => { drag.current = null }} onPointerUp={dragEnd} onPointerCancel={() => { drag.current = null }}
      className={`absolute inset-0 touch-none outline-offset-[-3px] focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing ${onPick ? 'cursor-crosshair' : 'cursor-grab'}`}>
      <svg aria-hidden="true" viewBox={`${camera.x - width / 2} ${camera.y - height / 2} ${width} ${height}`} preserveAspectRatio="none" className="size-full">
        <defs><clipPath id={mapId}><path d={province} /></clipPath></defs>
        <rect width={WIDTH} height={HEIGHT} fill="#dbeaf0" />
        <path d="M0 0H1000V204L943 199 911 249 824 299 720 340 651 368 605 409 537 422 435 443 353 460 301 438 224 410 170 366 150 349 95 293 0 244Z" fill="#edf0e7" />
        <g clipPath={`url(#${mapId})`}>
          <rect width={WIDTH} height={HEIGHT} fill="#e7eddd" />
          <path d="M54 122 222 74 295 246 279 464 85 406Z" fill="#e6ebd8" /><path d="M450 118 632 70 669 417 504 469 470 314Z" fill="#e3ebd9" />
          <path d="M187 75q-43 79 20 109t133-16l55-65 44-52H232ZM665 100q-45 48-13 84t120-4l45-110ZM822 121q-58 35-31 82t95 6l64-43-63-75Z" fill="#cbdcbe" />
          <path d="M219 88 255 177 276 252 274 345 293 435M452 97 473 183 504 244 517 322 540 414" fill="none" stroke="#9aa89a" strokeWidth="2" strokeDasharray="5 6" />
          <path d={`${road} ${inlandRoad} M162 180 155 336M267 225 256 398M393 210 418 422M519 170 521 408M645 162 651 353M758 143 784 294`} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
          <path d={`${road} ${inlandRoad}`} fill="none" stroke="#d0a87d" strokeWidth="2" />
          <path d="M349 91q-2 30 26 53t-4 59q-25 42 21 63t47 176M714 137q-20 44 16 64t4 46" fill="none" stroke="#a9cbd4" strokeWidth="3" />
        </g>
        <path d={province} fill="none" stroke="#87978a" strokeWidth="2" />
        <g fill="#425649" fontFamily="DejaVu Sans, sans-serif" fontWeight="700" fontSize="19" letterSpacing="2" textAnchor="middle">
          <text x="175" y="230">GALLE</text><text x="373" y="322">MATARA</text><text x="672" y="254">HAMBANTOTA</text>
        </g>
        <text x="195" y="479" fill="#395868" fontFamily="DejaVu Sans, sans-serif" fontSize="18" fontStyle="italic" letterSpacing="2">Indian Ocean</text>
      </svg>
      {pins.filter((pin) => inView(camera, pin)).map((pin) => {
        const { x, y } = mapPosition(camera, pin)
        if (onPick) return <span key={pin.id} title={pin.caption} style={{ left: `${x}%`, top: `${y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-full text-accent drop-shadow-md"><svg viewBox="0 0 24 32" className="h-9 w-7" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-12 12c0 8 12 20 12 20s12-12 12-20A12 12 0 0 0 12 0Z" /><circle cx="12" cy="12" r="4.5" fill="white" /></svg><span className="sr-only">{pin.caption}</span></span>
        const style = { left: `${clamp(x, 8, 92)}%`, top: `${clamp(y, 7, 93)}%` }
        if (!onSelect) return <span key={pin.id} title={pin.caption} style={style} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent px-3 py-1.5 text-sm font-bold text-on-accent shadow-md ring-2 ring-white">{pin.label}</span>
        return <button type="button" key={pin.id} aria-label={pin.caption} title={pin.caption} aria-pressed={selected === pin.id} onClick={() => onSelect(pin.id)}
          className={`absolute grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full px-2 hover:z-10 focus-visible:z-20 ${(highlighted || selected) === pin.id ? 'z-10' : ''}`}
          style={style}>
          <span className={`rounded-full px-3 py-1.5 text-sm font-bold whitespace-nowrap shadow-md ${(highlighted || selected) === pin.id ? 'bg-accent text-on-accent ring-2 ring-ink' : 'bg-white text-ink ring-1 ring-ink/10'}`}>{pin.label}</span>
        </button>
      })}
    </div>
    <div className="pointer-events-none absolute inset-0">
      <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1.5 text-xs font-bold shadow-sm">Southern Province</span>
      <div className="pointer-events-auto absolute top-3 right-3 flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <Button variant="quiet" className="size-11 !rounded-none !px-0 !text-lg" onClick={() => zoom(0.5)} aria-label="Zoom in">+</Button>
        <Button variant="quiet" className="size-11 !rounded-none !border-t !border-line !px-0 !text-lg" onClick={() => zoom(-0.5)} aria-label="Zoom out">−</Button>
      </div>
      <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-2">
        <span className="rounded-md bg-white px-2 py-1 text-xs text-muted">Illustrated map · approximate locations</span>
        {camera.zoom !== 1 && <Button variant="secondary" className="pointer-events-auto shadow-sm" onClick={() => onCamera(fullMap)}>Reset map</Button>}
      </div>
    </div>
  </div>
}

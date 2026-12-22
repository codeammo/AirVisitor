import { useState } from "react"
import { Icon } from "./Icon"

export function Photo({ image, alt, className }: { image: string; alt: string; className: string }) {
  const [failed, setFailed] = useState(false)
  return failed ? <div role={alt ? 'img' : undefined} aria-label={alt ? `${alt} — photo unavailable` : undefined} className={`${className} grid place-items-center bg-[#294c62] text-icon`}><Icon name="compass" size={44} /></div> :
    <img className={className} src={`${import.meta.env.BASE_URL}images/${image}.webp`} alt={alt} onError={() => setFailed(true)} />
}

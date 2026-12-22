import { useState } from "react"

export function Brand({ header = false }: { header?: boolean }) {
  const [logoFailed, setLogoFailed] = useState(false)
  return <a href="#" className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg" aria-label="Air Visitor home">
    {!logoFailed && <img src={`${import.meta.env.BASE_URL}images/air-visitor-logo.png`} alt="" width={40} height={40} className="size-10 shrink-0 object-contain" onError={() => setLogoFailed(true)} />}
    <span className={`${header ? "text-[28px]" : "text-[21px]"} font-bold tracking-[-.075em] text-ink`}>air<span className="text-winter">visitor.com</span></span>
  </a>
}

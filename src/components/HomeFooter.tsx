import { Icon } from "./Icon"

export type Season = "" | "winter" | "spring" | "summer" | "autumn"
export const currentSeason = (): Exclude<Season, ""> => {
  const month = new Date().getMonth()
  return month === 11 || month < 2 ? "winter" : month < 5 ? "spring" : month < 8 ? "summer" : "autumn"
}
export default function HomeFooter({ season, setSeason }: { season: Season; setSeason: (season: Season) => void }) {
  return <footer className="mx-auto w-full max-w-[1600px] px-5 sm:px-9 lg:px-12">
    <div className="flex min-h-[78px] flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line py-2.5">
      <p className="text-sm text-muted">© {new Date().getFullYear()} Air Visitor</p>
      <div className="flex items-center gap-2.5">
        <Icon name="sun" size={18} />
        <label htmlFor="season" className="text-sm text-muted">Season preview</label>
        <div className="relative">
          <select id="season" value={season} onChange={(event) => setSeason(event.target.value as Season)} className="min-h-11 cursor-pointer appearance-none rounded-lg border border-line bg-white py-2 pr-8 pl-3 text-sm">
            <option value="">Auto ({currentSeason()})</option>
            {(["winter", "spring", "summer", "autumn"] as const).map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}
          </select>
          <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted"><Icon name="chevron" size={15} /></span>
        </div>
      </div>
    </div>
  </footer>
}

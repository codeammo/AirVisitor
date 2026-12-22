import { useState } from "react"
import { day as todayString } from "../data/stays"
import { Icon } from "./Icon"
import { primary } from "../styles/classes"

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
const monthLabel = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" })
const dateValue = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
const nightsBetween = (start: string, end: string) => Math.max(0, Math.round((Date.parse(`${end}T12:00:00`) - Date.parse(`${start}T12:00:00`)) / 86_400_000))

export function StayDatePicker({ start, end, onChange, onClear, onAddTrip }: { start: string; end: string; onChange: (start: string, end: string) => void; onClear: () => void; onAddTrip: () => void }) {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const nights = start && end ? nightsBetween(start, end) : 0
  const shiftMonth = (amount: number) => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + amount, 1))
  const selectDate = (value: string) => {
    if (!start || (start && end)) onChange(value, "")
    else if (value >= start) onChange(start, value)
    else onChange(value, "")
  }

  return <section id="checkin-dates" aria-labelledby="checkin-dates-title" className="scroll-mt-6 rounded-[24px] border border-[#d8e4f5] bg-gradient-to-br from-[#f5f9ff] via-white to-[#eef6ff] p-4 shadow-[0_8px_24px_#426ab315] sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="checkin-dates-title" className="text-xl font-bold tracking-tight">Select your check-in dates</h2><p className="mt-1 text-sm text-muted">{nights} {nights === 1 ? "night" : "nights"} selected</p></div>
      {(start || end) && <button type="button" onClick={onClear} className="min-h-11 rounded-xl px-3 text-sm font-bold text-winter transition hover:bg-[#e6effc]">Clear dates</button>}
    </div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      {[0, 1].map((offset) => {
        const month = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + offset, 1)
        const firstWeekday = month.getDay()
        const firstGridDate = new Date(month.getFullYear(), month.getMonth(), 1 - firstWeekday)
        const dates = Array.from({ length: 42 }, (_, index) => new Date(firstGridDate.getFullYear(), firstGridDate.getMonth(), firstGridDate.getDate() + index))
        return <div key={offset} className="rounded-xl border border-[#dce6f2] bg-white/90 p-3 shadow-[0_3px_12px_#25334a08] sm:p-4">
          <div className="mb-3 flex min-h-10 items-center justify-between">
            {offset === 0 ? <button type="button" onClick={() => shiftMonth(-1)} aria-label="Show previous month" className="grid size-10 place-items-center rounded-xl text-winter transition hover:bg-[#edf3fb]"><span className="rotate-180"><Icon name="arrow" size={19} /></span></button> : <span className="size-10" />}
            <h3 className="text-sm font-bold text-ink">{monthLabel.format(month)}</h3>
            {offset === 1 ? <button type="button" onClick={() => shiftMonth(1)} aria-label="Show next month" className="grid size-10 place-items-center rounded-xl text-winter transition hover:bg-[#edf3fb]"><Icon name="arrow" size={19} /></button> : <span className="size-10" />}
          </div>
          <div className="grid grid-cols-7 text-center">{weekdays.map((weekday) => <span key={weekday} className="pb-2 text-xs font-semibold text-muted">{weekday}</span>)}
            {dates.map((date) => {
              const value = dateValue(date)
              const inMonth = date.getMonth() === month.getMonth()
              const unavailable = value < todayString()
              const selected = value === start || value === end
              const inRange = Boolean(start && end && value > start && value < end)
              return <button key={value} type="button" disabled={!inMonth || unavailable} onClick={() => selectDate(value)} aria-label={`${monthLabel.format(date)} ${date.getDate()}${selected ? ", selected" : ""}`} aria-pressed={selected} className={`aspect-square min-h-9 rounded-lg text-sm transition focus-visible:relative focus-visible:z-10 ${selected ? "bg-winter font-bold text-white shadow-sm" : inRange ? "rounded-none bg-[#dce9fa] text-winter" : inMonth ? "text-ink hover:bg-[#edf3fb]" : "text-slate-300"} ${unavailable ? "cursor-not-allowed text-slate-300" : "cursor-pointer"}`}>{date.getDate()}</button>
            })}
          </div>
        </div>
      })}
    </div>
    {start && end && nights > 0 && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#e8f2ff] p-3 sm:px-4"><p className="text-sm font-medium text-[#315796]">{nights} {nights === 1 ? "night" : "nights"} selected · Ready to plan your stay</p><button type="button" onClick={onAddTrip} className={primary}>Add to My trips <Icon name="arrow" size={17} /></button></div>}
  </section>
}

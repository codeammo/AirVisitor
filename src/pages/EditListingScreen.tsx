import { useState, type FormEvent } from "react"
import type { Stay } from "../data/stays"
import { Icon } from "../components/Icon"
import { Photo } from "../components/Photo"

const tabs = ["Place details", "Booking info", "Additional info"] as const
type Tab = typeof tabs[number]

export function EditListingScreen({ stay, onClose }: { stay: Stay; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("Place details")
  const [placeName, setPlaceName] = useState(stay.name)
  const [description, setDescription] = useState(stay.description)
  const [saved, setSaved] = useState(false)
  const [editing, setEditing] = useState(false)
  const photos = [stay.img, "winter", "summer", "spring", "autumn"]
  const save = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setSaved(true); setEditing(false) }
  const discard = () => { setPlaceName(stay.name); setDescription(stay.description); setEditing(false); setSaved(false) }

  return <section aria-labelledby="edit-listing-title" className="flex min-h-[calc(100dvh-140px)] flex-1 flex-col overflow-hidden rounded-[20px] border border-line bg-white shadow-[0_8px_28px_#25334a0c]">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-[#f2f7ff] via-white to-[#f3faf6] px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3"><button type="button" onClick={onClose} aria-label="Back to My Listings" className="grid size-10 shrink-0 place-items-center rounded-xl text-winter transition hover:bg-[#edf3fb]"><span className="rotate-180"><Icon name="arrow" size={18} /></span></button><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.15em] text-winter">Host dashboard · Edit listing</p><h2 id="edit-listing-title" className="truncate text-lg font-bold sm:text-xl">{stay.name}</h2></div></div>
        {editing ? <span className="hidden shrink-0 rounded-full bg-[#fff4df] px-3 py-1.5 text-xs font-bold text-autumn sm:inline-flex">Editing details</span> : <button type="button" onClick={() => { setEditing(true); setSaved(false) }} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-winter px-4 text-sm font-bold text-white transition hover:bg-[#34599b]">Edit details</button>}
      </header>

      <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
          <div className="min-w-0 border-b border-line p-4 sm:p-6 lg:border-r lg:border-b-0">
            <Photo image={stay.img} alt={stay.name} className="aspect-[2.2] w-full rounded-2xl object-cover" />
            <div role="tablist" aria-label="Listing information" className="mt-5 flex w-full gap-1 overflow-x-auto rounded-xl bg-[#edf3fb] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {tabs.map((item) => <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => { setTab(item); setSaved(false) }} className={`min-h-10 shrink-0 flex-1 rounded-lg px-3 text-xs font-bold transition sm:text-sm ${tab === item ? "bg-winter text-white shadow-sm" : "text-muted hover:text-winter"}`}>{item}</button>)}
            </div>

            {tab === "Place details" && <div className="mt-5 space-y-5">
              <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-bold">Place details</h3>{saved && <span className="text-sm font-semibold text-spring">Changes saved</span>}</div>
              <label className="block text-sm font-bold">Place name<input readOnly={!editing} value={placeName} onChange={(event) => setPlaceName(event.target.value)} className={`mt-1.5 block min-h-11 w-full rounded-xl border border-line px-3 font-normal ${editing ? "bg-white" : "cursor-default bg-[#f8fafc] text-muted"}`} /></label>
              <label className="block text-sm font-bold">About the place<textarea readOnly={!editing} value={description} onChange={(event) => setDescription(event.target.value)} rows={4} className={`mt-1.5 block w-full resize-y rounded-xl border border-line px-3 py-2.5 text-sm font-normal leading-6 ${editing ? "bg-white" : "cursor-default bg-[#f8fafc] text-muted"}`} /></label>
              <div className="grid gap-4 sm:grid-cols-2"><div><h4 className="text-sm font-bold">Keywords</h4><div className="mt-2 flex flex-wrap gap-2"><span className="rounded-full border border-winter/30 bg-[#f3f7ff] px-3 py-1 text-xs text-winter">Relaxing</span><span className="rounded-full border border-winter/30 bg-[#f3f7ff] px-3 py-1 text-xs text-winter">Coastal</span><button type="button" disabled={!editing} aria-label="Add keyword" className="grid size-7 place-items-center rounded-full border border-dashed border-winter text-winter disabled:opacity-50"><Icon name="plus" size={15} /></button></div></div>
                <div><h4 className="text-sm font-bold">Address</h4><p className="mt-2 text-xs text-muted">{stay.location}</p><button type="button" className="mt-1 text-xs font-bold text-winter hover:underline">View in Map</button></div></div>
              <div><div className="flex items-center justify-between"><h4 className="text-sm font-bold">Amenities</h4><span className="text-xs text-muted">Choose what guests can use</span></div><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{["Wifi", "Air conditioning", "Kitchen", "Free parking", "Pool", "Breakfast"].map((item, index) => <label key={item} className={`flex min-h-10 items-center gap-2 rounded-lg border border-line px-2.5 text-xs ${!editing ? "bg-[#f8fafc] text-muted" : ""}`}><input type="checkbox" disabled={!editing} defaultChecked={index < 3} className="accent-[#426ab3]" />{item}</label>)}<button type="button" disabled={!editing} className="flex min-h-10 items-center justify-center rounded-lg border border-dashed border-winter text-winter disabled:opacity-50"><Icon name="plus" size={17} /></button></div></div>
              <AvailabilityCalendar />
              <div><h4 className="text-sm font-bold">Accessibility features</h4><div className="mt-2 grid gap-2 sm:grid-cols-2">{["Step-free entrance", "Wide doorways", "Accessible bathroom", "Dedicated parking"].map((item) => <label key={item} className={`flex items-start gap-2 rounded-lg bg-[#f8fafc] p-2.5 text-xs ${!editing ? "text-muted" : ""}`}><input type="checkbox" disabled={!editing} className="mt-0.5 accent-[#426ab3]" /><span><strong className="block">{item}</strong><span className="text-muted">Add a short description</span></span></label>)}</div></div>
            </div>}

            {tab === "Booking info" && <div className="mt-5 space-y-5"><div><h3 className="text-lg font-bold">Booking information</h3><p className="mt-1 text-sm text-muted">Set guest capacity, availability, and nightly pricing.</p></div><div className="grid gap-4 sm:grid-cols-2"><PriceField label="Price per adult" disabled={!editing} /><PriceField label="Price per child" disabled={!editing} /><PriceField label="Price per night" disabled={!editing} /><PriceField label="Weekend price" disabled={!editing} /></div><div className="grid gap-4 sm:grid-cols-2"><NumberField label="Minimum nights" value="2" disabled={!editing} /><NumberField label="Maximum nights" value="365" disabled={!editing} /><NumberField label="Maximum overnight guests" value={String(stay.guests)} disabled={!editing} /><NumberField label="Advance notice (days)" value="2" disabled={!editing} /></div><AvailabilityCalendar /></div>}

            {tab === "Additional info" && <div className="mt-5 space-y-5"><div><h3 className="text-lg font-bold">Additional information</h3><p className="mt-1 text-sm text-muted">Help guests understand what makes this place special.</p></div><label className="block text-sm font-bold">House rules<textarea readOnly={!editing} rows={4} placeholder="Add any rules guests should know" className={`mt-1.5 block w-full rounded-xl border border-line px-3 py-2.5 text-sm font-normal ${!editing ? "bg-[#f8fafc] text-muted" : "bg-white"}`} /></label><label className="block text-sm font-bold">Guest access<textarea readOnly={!editing} rows={3} placeholder="Describe which areas guests can use" className={`mt-1.5 block w-full rounded-xl border border-line px-3 py-2.5 text-sm font-normal ${!editing ? "bg-[#f8fafc] text-muted" : "bg-white"}`} /></label><label className="block text-sm font-bold">Other things to note<textarea readOnly={!editing} rows={3} placeholder="Share any extra details" className={`mt-1.5 block w-full rounded-xl border border-line px-3 py-2.5 text-sm font-normal ${!editing ? "bg-[#f8fafc] text-muted" : "bg-white"}`} /></label><div className="rounded-xl bg-[#f3f8ff] p-4 text-sm leading-6 text-muted"><span className="font-bold text-winter">Tip:</span> Clear details help guests know what to expect before they book.</div></div>}
          </div>

          <aside className="min-w-0 bg-[#f8fafc] p-4 sm:p-6">
            <div className="flex items-center justify-between"><div><h3 className="font-bold">Photos of the place</h3><p className="mt-1 text-xs text-muted">Add up to 10 photos</p></div><span className="rounded-full bg-[#edf3fb] px-3 py-1 text-xs font-bold text-winter">5 / 10</span></div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">{photos.map((image, index) => <div key={`${image}-${index}`} className="group relative overflow-hidden rounded-xl border border-line bg-white"><Photo image={image} alt={`${stay.name} photo ${index + 1}`} className="aspect-[1.25] w-full object-cover" /><button type="button" disabled={!editing} aria-label={`Remove photo ${index + 1}`} className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg bg-white/90 text-ink shadow-sm transition hover:bg-[#fff0e5] hover:text-autumn disabled:opacity-50"><Icon name="close" size={15} /></button></div>)}<button type="button" disabled={!editing} className="grid aspect-[1.25] place-items-center rounded-xl border border-dashed border-winter bg-white text-winter transition hover:bg-[#edf3fb] disabled:opacity-50"><span className="grid justify-items-center gap-1"><Icon name="plus" size={23} /><span className="text-xs font-semibold">Add more photos</span></span></button></div>
            <div className="mt-7"><h3 className="font-bold">Add more space to this place</h3><p className="mt-1 text-xs text-muted">Show guests additional areas included in their stay.</p><button type="button" disabled={!editing} className="mt-3 grid aspect-[1.8] w-full place-items-center rounded-xl border border-dashed border-winter bg-white text-winter transition hover:bg-[#edf3fb] disabled:opacity-50"><span className="grid justify-items-center gap-1"><Icon name="plus" size={24} /><span className="text-xs font-semibold">Add a space</span></span></button></div>
          </aside>
        </div>
        <footer className="flex min-h-16 shrink-0 items-center justify-end gap-3 border-t border-line bg-white px-4 py-3 sm:px-6">{editing ? <><button type="button" onClick={discard} className="min-h-10 rounded-xl border border-line px-4 text-sm font-bold text-muted transition hover:bg-[#f3f6fa]">Discard changes</button><button type="submit" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-winter px-4 text-sm font-bold text-white transition hover:bg-[#34599b]">Save changes</button></> : saved ? <p aria-live="polite" className="text-sm font-semibold text-spring">Your changes are saved.</p> : null}</footer>
      </form>
  </section>
}

function PriceField({ label, disabled }: { label: string; disabled: boolean }) {
  return <label className="text-sm font-semibold">{label}<div className={`mt-1.5 flex min-h-11 items-center rounded-xl border border-line px-3 ${disabled ? "bg-[#f8fafc]" : "bg-white"}`}><span className="text-sm text-muted">$</span><input type="number" disabled={disabled} className="min-w-0 flex-1 border-0 bg-transparent pl-2 text-sm focus-visible:outline-none disabled:text-muted" placeholder="0" /></div></label>
}

function NumberField({ label, value, disabled }: { label: string; value: string; disabled: boolean }) {
  return <label className="text-sm font-semibold">{label}<input type="number" disabled={disabled} defaultValue={value} className={`mt-1.5 block min-h-11 w-full rounded-xl border border-line px-3 text-sm font-normal disabled:text-muted ${disabled ? "bg-[#f8fafc]" : "bg-white"}`} /></label>
}

function AvailabilityCalendar() {
  const month = new Date()
  const title = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(month)
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const days = [...Array.from({ length: firstDay }, () => null), ...Array.from({ length: count }, (_, index) => index + 1)]
  return <div><div className="flex items-center justify-between"><h4 className="text-sm font-bold">View availability</h4><span className="text-xs text-muted">{title}</span></div><div className="mt-2 grid grid-cols-7 gap-1 rounded-xl border border-line bg-white p-3 text-center text-xs">{["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day} className="pb-1 font-bold text-muted">{day}</span>)}{days.map((day, index) => <span key={index} className={`grid aspect-square place-items-center rounded-md ${day && day >= 9 && day <= 13 ? "bg-winter font-bold text-white" : "text-ink"}`}>{day}</span>)}</div></div>
}
